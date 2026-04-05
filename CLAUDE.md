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
capacitor.config.ts  Capacitor configuration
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
