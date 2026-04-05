#!/bin/bash
# Drum Training App - Terminal Notifier
# Usage: source drum-notify.sh && drum-notify "message"

PROJECT_ICON="$HOME/Projects/drum-training-app/.drum-icon.png"
PROJECT_SOUND="$HOME/Projects/drum-training-app/.drum-sound.aiff"

drum-notify() {
  local title="${TMUX_SESSION_NAME:-drum}: $*"
  local icon_flag=""
  local sound_flag=""

  if [ -f "$PROJECT_ICON" ]; then
    icon_flag="-contentImage '$PROJECT_ICON'"
  fi

  if [ -f "$PROJECT_SOUND" ]; then
    sound_flag="-sound '$PROJECT_SOUND'"
  else
    sound_flag="-sound default"
  fi

  terminal-notifier -title "$title" -message "$*" $icon_flag $sound_flag 2>/dev/null
}

# Alias for tmux sessions
alias drum="drum-notify"
