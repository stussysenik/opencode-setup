#!/bin/bash
# sync-skills.sh — clone or update the vendored skill libraries and link every
# stable skill into ~/.agents/skills (used by OpenCode). With --claude, mirror
# the catalog into ~/.claude/skills without touching existing Claude-owned skills.
set -euo pipefail

AGENTS_DIR="$HOME/.agents"
SKILLS_DIR="$AGENTS_DIR/skills"
mkdir -p "$SKILLS_DIR"

sync_vendor() {
  local name="$1" url="$2"; shift 2
  local dest="$AGENTS_DIR/$name"
  if [ ! -d "$dest/.git" ]; then
    git clone --depth 1 "$url" "$dest"
  else
    git -C "$dest" pull --ff-only
  fi
  for sub in "$@"; do
    for d in "$dest"/$sub/*/; do
      [ -d "$d" ] || continue
      local skill target
      skill="$(basename "$d")"
      target="$SKILLS_DIR/$skill"
      if [ -L "$target" ]; then
        ln -sfn "$d" "$target"
      elif [ -e "$target" ]; then
        if diff -rq "$d" "$target" >/dev/null 2>&1; then
          rm -rf "$target" && ln -s "$d" "$target"
          echo "replaced identical copy: $skill"
        else
          echo "KEPT local dir (content differs): $skill" >&2
        fi
      else
        ln -s "$d" "$target"
        echo "linked: $skill"
      fi
    done
  done
}

sync_vendor agent-skills  https://github.com/addyosmani/agent-skills skills
sync_vendor expo-skills   https://github.com/expo/skills plugins/expo/skills
sync_vendor mattpocock-skills https://github.com/mattpocock/skills engineering productivity

if [ "${1:-}" = "--claude" ]; then
  mkdir -p "$HOME/.claude/skills"
  for d in "$SKILLS_DIR"/*/; do
    name="$(basename "$d")"
    [ -e "$HOME/.claude/skills/$name" ] && { echo "claude kept: $name"; continue; }
    ln -sfn "$d" "$HOME/.claude/skills/$name"
  done
fi

echo "skills in catalog: $(ls "$SKILLS_DIR" | wc -l)"
