# 05 - Backend and API

KnackUp has **no separate backend app**. The server side lives inside Next.js.

| Way | When we use it | Example |
|---|---|---|
| **Route Handlers** (`src/app/api/.../route.ts`) | A URL that returns JSON | `/api/health` for Kubernetes probes |
| **Server Actions** | A form or button that saves data | "Save my quiz score" (Season 2) |
| **Server Components** | Reading data while the page is built | Show the leaderboard |

## Rules
- Check every input with **Zod** before using it.
- Secrets (database password, API keys) go only in environment variables, never in code.
  In Kubernetes they come from a **Secret**, which is a Season 2 video topic.
- `/api/health` must stay fast and simple, because Kubernetes calls it every few seconds.

## Why not a separate backend?
One app means one image and one Deployment. It is easier to build alone and easier to explain in videos.
If one part ever needs to scale on its own (for example the status checker), we split it out
as its own service, and that split becomes a video too.
