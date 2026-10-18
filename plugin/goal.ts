import { tool, type Plugin } from "@opencode-ai/plugin"
import { z } from "zod"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

type Status = "active" | "paused" | "complete" | "blocked" | "stopped"

type Goal = {
  objective: string
  status: Status
  note: string
  turn: number
  startedAt: number
  updatedAt: number
  maxTurns: number
  maxSeconds: number
  history: Turn[]
}

type Turn = {
  turn: number
  model: string
  at: number
}

const STATE_DIR =
  process.env.OPENCODE_GOAL_STATE_DIR ??
  join(process.env.XDG_STATE_HOME ?? join(homedir(), ".local", "state"), "opencode-goal")

const MIN_FIRE_GAP_MS = 1500

function envNum(name: string, fallback: number) {
  const value = Number(process.env[name])
  return Number.isFinite(value) && value > 0 ? value : fallback
}

const DEFAULT_MAX_TURNS = Math.min(500, Math.max(1, Math.round(envNum("OPENCODE_GOAL_MAX_TURNS", 25))))
const DEFAULT_MAX_SECONDS = Math.max(60, Math.round(envNum("OPENCODE_GOAL_MAX_SECONDS", 3600)))

const statePath = (sessionID: string) => join(STATE_DIR, `${sessionID}.json`)

function read(sessionID: string): Goal | undefined {
  try {
    const parsed = JSON.parse(readFileSync(statePath(sessionID), "utf8")) as Goal
    return typeof parsed?.objective === "string" && parsed.objective.length > 0 ? parsed : undefined
  } catch {
    return undefined
  }
}

function write(sessionID: string, goal: Goal): Goal {
  const next = { ...goal, updatedAt: Date.now() }
  mkdirSync(STATE_DIR, { recursive: true })
  writeFileSync(statePath(sessionID), JSON.stringify(next, null, 2))
  return next
}

function drop(sessionID: string) {
  try {
    rmSync(statePath(sessionID), { force: true })
  } catch {}
}

function parseArguments(raw: string) {
  let text = (raw ?? "").trim()
  let maxTurns = DEFAULT_MAX_TURNS
  let maxSeconds = DEFAULT_MAX_SECONDS

  text = text
    .replace(/--turns[= ]+(\d+)/gi, (_, n) => {
      maxTurns = Math.min(500, Math.max(1, Number(n)))
      return " "
    })
    .replace(/--minutes[= ]+(\d+(?:\.\d+)?)/gi, (_, n) => {
      maxSeconds = Math.max(60, Math.round(Number(n) * 60))
      return " "
    })
    .replace(/--seconds[= ]+(\d+(?:\.\d+)?)/gi, (_, n) => {
      maxSeconds = Math.max(60, Math.round(Number(n)))
      return " "
    })

  return { text: text.replace(/\s+/g, " ").trim(), maxTurns, maxSeconds }
}

function remainingMinutes(goal: Goal, now: number) {
  return Math.max(0, Math.round((goal.startedAt + goal.maxSeconds * 1000 - now) / 60000))
}

function describe(goal: Goal, now = Date.now()) {
  const lines = [
    `objective: ${goal.objective}`,
    `status: ${goal.status}`,
    `continuation turns used: ${goal.turn}/${goal.maxTurns}`,
    `time budget remaining: ${remainingMinutes(goal, now)} min`,
  ]
  const last = goal.history?.at(-1)
  if (last) lines.push(`last continuation model: ${last.model}`)
  if (goal.note) lines.push(`note: ${goal.note}`)
  return lines.join("\n")
}

function attribution(goal: Goal) {
  const history = goal.history ?? []
  if (!history.length) return "no continuation turns have run yet"
  return history.map((entry) => `turn ${entry.turn}: ${entry.model}`).join("\n")
}

function systemBlock(goal: Goal) {
  if (goal.status !== "active" && goal.status !== "paused") {
    return `<goal-loop>\n${describe(goal)}\nThis goal loop is ${goal.status}. Do not continue working on it.\n</goal-loop>`
  }

  return `<goal-loop>\n${describe(goal)}\n\nA long-running goal loop is driving this session. Each time you finish a turn the loop automatically starts another one until a stop condition is hit.\n\nProtocol:\n- Work autonomously. Do not ask the user questions; state your assumptions inline and proceed.\n- Re-read the objective with goal_get at the start of each turn.\n- When the objective is met AND verified, call goal_update with status "complete" and a note giving concrete evidence (commands run and their results).\n- If you are genuinely blocked by something outside your control, call goal_update with status "blocked" and a note naming exactly what is needed.\n- Never call goal_update otherwise, and never mark complete on partial progress.\n- Prefer finishing and verifying existing work over starting something new.\n</goal-loop>`
}

function continuation(goal: Goal) {
  return `GOAL LOOP — CONTINUATION ${goal.turn}/${goal.maxTurns}

${describe(goal)}

Continue autonomously. Do not ask the user questions — make reasonable assumptions, state them, and proceed.

1. Establish ground truth: inspect what has actually changed so far (git status, git diff, files you wrote, last command output). Do not rely on your own recollection.
2. Pick the single highest-value next action toward the objective.
3. Execute it.
4. Verify with real evidence — run the build, typecheck, lint, and tests that apply to the change.

Then do exactly one of:
- Objective met and verified → call goal_update with status "complete" and a note stating the evidence.
- Genuinely blocked by something you cannot decide or access → call goal_update with status "blocked" and a note naming exactly what is needed.
- Otherwise take no special action; the loop will continue.

Do not call goal_update unless one of those two applies.`
}

function startDirective(goal: Goal) {
  return `A long-running goal loop is now active for this session.

${describe(goal)}

Begin working on it now: establish ground truth, then take the highest-value next action and verify it. The loop will automatically continue after this turn until you call goal_update, or a stop condition is reached.`
}

export const GoalLoop: Plugin = async ({ client, directory }) => {
  let configuredDefault: string | undefined
  const lastFire = new Map<string, number>()
  const lastModel = new Map<string, { providerID: string; modelID: string }>()

  async function toast(title: string, message: string, variant: "info" | "success" | "warning" | "error") {
    try {
      await client.tui.showToast({ query: { directory }, body: { title, message, variant, duration: 8000 } })
    } catch {}
  }

  async function halt(sessionID: string, goal: Goal, reason: string) {
    write(sessionID, { ...goal, status: "stopped", note: reason })
    try {
      await client.tui.appendPrompt({ query: { directory }, body: { text: `Goal loop stopped — ${reason}` } })
    } catch {}
    await toast("Goal loop stopped", reason, "warning")
  }

  function handleCommand(sessionID: string, raw: string): string {
    const existing = read(sessionID)
    const { text, maxTurns, maxSeconds } = parseArguments(raw)
    const first = text.split(" ")[0]?.toLowerCase() ?? ""
    const known = existing && ["status", "show", "pause", "resume", "clear", "stop"].includes(first)

    if (known && ["status", "show"].includes(first)) {
      return `Report the goal loop status for this session back to the user. State it exactly as recorded, in at most four short lines. Take no other action.\n\n${describe(existing!)}\n\nModel attribution per continuation turn:\n${attribution(existing!)}`
    }

    if (known && ["clear", "stop"].includes(first)) {
      drop(sessionID)
      lastFire.delete(sessionID)
      return "The goal loop has been cleared. No further work will be done. Confirm this to the user in one short sentence and stop."
    }

    if (known && first === "pause") {
      write(sessionID, { ...existing!, status: "paused", note: "paused by user" })
      return "The goal loop is paused and will not continue on its own. Confirm this in one short sentence."
    }

    if (known && first === "resume") {
      write(sessionID, { ...existing!, status: "active", startedAt: Date.now(), note: "resumed by user" })
      lastFire.delete(sessionID)
      return "The goal loop is resumed and its time budget has been restarted. Confirm this in one short sentence and then continue working toward the objective."
    }

    const objective = known ? existing!.objective : text
    if (!objective) {
      return "No goal loop is active and no objective was given. Tell the user the usage: /goal <objective> [--turns N] [--minutes N], with subcommands status, pause, resume, clear. Then stop."
    }

    const goal = write(sessionID, {
      objective,
      status: "active",
      note: "",
      turn: 0,
      startedAt: Date.now(),
      updatedAt: Date.now(),
      maxTurns,
      maxSeconds,
      history: [],
    })
    lastFire.delete(sessionID)
    void toast("Goal loop started", objective, "info")
    return startDirective(goal)
  }

  return {
    config: async (cfg) => {
      configuredDefault = cfg.model
    },

    tool: {
      goal_get: tool({
        description:
          "Read the active goal loop state for this session: objective, status, turns used, and remaining budget. Call this at the start of each goal-loop turn to re-read the objective.",
        args: {},
        async execute(_args, ctx) {
          const goal = read(ctx.sessionID)
          return goal ? describe(goal) : "No goal loop is active for this session."
        },
      }),
      goal_start: tool({
        description:
          "Start a long-running goal loop for this session. The loop automatically continues with a new turn each time you finish, until you call goal_update or a turn/time budget is exhausted. Use this when the user asks you to keep working autonomously toward an objective.",
        args: {
          objective: z.string().describe("What must be true when the goal is done."),
          maxTurns: z.number().int().min(1).max(500).optional().describe("Continuation turns. Default 25."),
          maxMinutes: z.number().min(1).optional().describe("Wall-clock budget in minutes. Default 60."),
        },
        async execute({ objective, maxTurns, maxMinutes }, ctx) {
          const goal = write(ctx.sessionID, {
            objective,
            status: "active",
            note: "",
            turn: 0,
            startedAt: Date.now(),
            updatedAt: Date.now(),
            maxTurns: Math.min(500, Math.max(1, Math.round(maxTurns ?? DEFAULT_MAX_TURNS))),
            maxSeconds: Math.max(60, Math.round((maxMinutes ?? DEFAULT_MAX_SECONDS / 60) * 60)),
            history: [],
          })
          lastFire.delete(ctx.sessionID)
          await toast("Goal loop started", objective, "info")
          return `Goal loop started.\n${describe(goal)}`
        },
      }),
      goal_update: tool({
        description:
          'Stop the goal loop. Use status "complete" ONLY when the objective is met and verified — the note must carry concrete evidence (commands run and their results). Use status "blocked" when you cannot proceed without a decision or access you do not have — the note must name exactly what is needed. Never call this for partial progress.',
        args: {
          status: z.enum(["complete", "blocked"]).describe("complete = objective met and verified; blocked = cannot proceed"),
          note: z.string().describe("Evidence for complete, or the specific thing needed for blocked."),
        },
        async execute({ status, note }, ctx) {
          const goal = read(ctx.sessionID)
          if (!goal) return "No goal loop is active for this session, so nothing changed."
          write(ctx.sessionID, { ...goal, status, note: note || "" })
          await toast(status === "complete" ? "Goal complete" : "Goal blocked", `${goal.objective}\n${note}`, status === "complete" ? "success" : "error")
          return `Goal loop stopped as ${status}.\n${describe(read(ctx.sessionID)!)}`
        },
      }),
    },

    "chat.params": async (input) => {
      const model = input.model
      if (model?.providerID && model?.id) {
        lastModel.set(input.sessionID, { providerID: model.providerID, modelID: model.id })
      }
    },

    "experimental.chat.messages.transform": async (_input, output) => {
      for (let index = output.messages.length - 1; index >= 0; index--) {
        const message = output.messages[index]
        if (message.info.role !== "user") continue

        const part = message.parts.find((candidate) => {
          if (candidate.type !== "text") return false
          const text = (candidate as { text?: unknown }).text
          return typeof text === "string" && /^\s*["']?\s*\/goal(\s|$)/.test(text)
        }) as { text: string } | undefined
        if (!part) continue

        const args = part.text.replace(/^\s*["']?\s*\/goal\s*/, "").replace(/["']?\s*$/, "").trim()
        try {
          part.text = handleCommand(message.info.sessionID, args)
        } catch (error) {
          part.text = `The goal plugin failed to apply this command: ${String(error).slice(0, 300)}. Tell the user, then stop.`
        }
        return
      }
    },

    "experimental.chat.system.transform": async (input, output) => {
      const sessionID = input.sessionID
      if (!sessionID) return
      const goal = read(sessionID)
      if (!goal) return
      output.system = [...output.system, systemBlock(goal)]
    },

    event: async ({ event }) => {
      const type = event.type as string
      const properties = (event as { properties?: Record<string, unknown> }).properties ?? {}
      const sessionID = properties.sessionID as string | undefined
      if (!sessionID) return

      if (type === "session.deleted") {
        drop(sessionID)
        lastFire.delete(sessionID)
        return
      }

      if (type === "session.error") {
        const goal = read(sessionID)
        if (goal?.status === "active") {
          write(sessionID, { ...goal, status: "paused", note: "paused automatically: session error" })
          await toast("Goal loop paused", "A session error occurred, so the loop was paused.", "error")
        }
        return
      }

      if (type !== "session.idle") return

      const goal = read(sessionID)
      if (!goal || goal.status !== "active") return

      const now = Date.now()

      if (now - goal.startedAt >= goal.maxSeconds * 1000) {
        await halt(sessionID, goal, `time budget of ${Math.round(goal.maxSeconds / 60)} minutes is used up. Run /goal resume with a larger --minutes if you want more.`)
        return
      }

      if (goal.turn >= goal.maxTurns) {
        await halt(sessionID, goal, `turn budget of ${goal.maxTurns} continuation turns is used up. Run /goal resume with a larger --turns if you want more.`)
        return
      }

      const previous = lastFire.get(sessionID) ?? 0
      if (now - previous < MIN_FIRE_GAP_MS) return
      lastFire.set(sessionID, now)

      const model = lastModel.get(sessionID)
      if (!model) {
        await halt(
          sessionID,
          goal,
          `I could not confirm which model is active, so I stopped instead of guessing. Your config default is ${configuredDefault ?? "unset"}, but I will not switch to it on my own. Pick a model with /models, then run /goal resume.`,
        )
        return
      }

      const label = `${model.providerID}/${model.modelID}`
      const next = write(sessionID, {
        ...goal,
        turn: goal.turn + 1,
        history: [...(goal.history ?? []), { turn: goal.turn + 1, model: label, at: now }],
      })

      client.session
        .promptAsync({
          path: { id: sessionID },
          query: { directory },
          body: {
            model,
            parts: [{ type: "text", text: continuation(next) }],
          },
        })
        .catch(async (error: unknown) => {
          lastFire.delete(sessionID)
          write(sessionID, { ...next, status: "paused", note: "paused automatically: continuation failed to start" })
          await toast("Goal loop paused", `Could not start the next turn: ${String(error).slice(0, 200)}`, "error")
        })
    },
  }
}

export default GoalLoop