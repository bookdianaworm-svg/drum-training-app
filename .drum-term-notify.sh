#!/bin/bash
# Drum Project - Terminal Bell Notifier
# Usage: source drum-term-notify.sh
#
# Sets up terminal bell + tmux visual alerts for the drum project.
# tmux bell monitoring is already ON (monitor-bell on).
#
# This script:
#   1. Sends ^G (bell) to trigger tmux monitor-bell alert
#   2. Updates tmux status bar with project indicator
#   3. Shows terminal notification via terminal-notifier

ICON="$HOME/Projects/drum-training-app/.drum-icon.png"
SOUND="Funk"

drum-term-notify() {
  local msg="$*"
  local session="${TMUX_SESSION_NAME:-drum}"

  # 1. Terminal bell character (^G) - triggers tmux monitor-bell
  printf '\a'

  # 2. tmux visual bell (if in tmux) - flashes status bar
  if [ -n "$TMUX" ]; then
    tmux rename-session "$session" 2>/dev/null
    tmux set-window-option -t "$session" monitor-bell on 2>/dev/null
  fi

  # 3. terminal-notifier as backup/supplemental
  terminal-notifier \
    -title "🥁 $session" \
    -message "$msg" \
    -contentImage "$ICON" \
    -sound "$SOUND" \
    2>/dev/null
}

export -f drum-term-notify 2>/dev/null
alias drum-term='drum-term-notify'
