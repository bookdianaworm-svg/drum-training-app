#!/bin/bash
# Drum Training App - Terminal Notifier Helper
# Source this in your shell profile or tmux config:
#   source ~/Projects/drum-training-app/.drum-notify-helper.sh
# Or use from tmux: $(cat ~/Projects/drum-training-app/.drum-notify-helper.sh)
#
# For tmux integration, add to ~/.tmux.conf:
#   run-shell "source ~/Projects/drum-training-app/.drum-notify-helper.sh"

PROJECT_DIR="$HOME/Projects/drum-training-app"
ICON_PATH="$PROJECT_DIR/.drum-icon.png"

# Unique sound for drum project - Funk.aiff is punchy and distinctive
DRUM_SOUND="Funk"

drum-notify() {
  local msg="$*"
  local session_name="${TMUX_SESSION_NAME:-drum}"

  terminal-notifier \
    -title "🥁 $session_name" \
    -message "$msg" \
    -contentImage "$ICON_PATH" \
    -sound "$DRUM_SOUND" \
    2>/dev/null
}

# Export for use in tmux
export -f drum-notify 2>/dev/null

# Bash alias
alias drum='drum-notify'
