# Drum Training App

## Project Overview

A React-based drum training app that deploys to both web and mobile (iOS/Android) via Capacitor.

## Tech Stack

- **Framework:** React 18 + TypeScript + Vite
- **Mobile:** Capacitor (iOS/Android)
- **Styling:** TailwindCSS
- **Local Storage:** SQLite with vector extension (`data/vectors.db`)
- **Agent Memory:** Supabase-backed memory-graph (shared across all projects)

## Project Structure

```
src/              React components
data/             Local SQLite databases (vectors.db, app.db)
.drum-notify-helper.sh  Shell helper for terminal notifications
.drum-icon.png          Drum emoji icon for notifications
```

## Terminal Notifications

Source the helper to enable the `drum` alias:
```bash
source ~/Projects/drum-training-app/.drum-notify-helper.sh
```

Usage:
```bash
drum "Build complete!"           # send notification
tmux setenv TMUX_SESSION_NAME drum  # set session name for notification title
```

For tmux auto-prefix, add to `~/.tmux.conf`:
```bash
set-environment -g TMUX_SESSION_NAME "drum"
```

## Agent Memory

- Coding + review agents use Supabase-backed memory-graph
- Shared conventions/decisions stored in memory-graph
- See `~/.claude/skills/coding-agent.md` and `~/.claude/skills/review-agent.md`

## Local Development

```bash
npm install
npm run dev        # Web dev server
npx cap sync       # Sync to native
npx cap open ios   # Open iOS project
npx cap open android  # Open Android project
```
