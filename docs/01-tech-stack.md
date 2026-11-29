# 01 - Tech stack

**Main rule:** use what most teams use in 2026, with a big community and few complaints.
If you get stuck, thousands of people have already solved the same problem.

## The stack at a glance

| Part | Tool | Version (29 Nov 2026) | Why this one |
|---|---|---|---|
| Framework | **Next.js** (App Router) | 16.4 | The most used React framework. Screens + server API in ONE app, so ONE Docker image. |
| UI library | **React** | 19.3 | The most used UI library. Most frontend jobs ask for it. |
| Language | **TypeScript** | 5 | Catches mistakes before the app runs. Standard in every serious project. |
| CSS | **Tailwind CSS** | 4.3 | The most used CSS tool now. Styles sit next to the HTML, no giant CSS files. |
| Components | **shadcn/ui** | 4 | Ready buttons, cards, dialogs. The code is copied INTO our project, so we own it and can change anything. |
| Icons | **lucide-react** | 1.x | Clean, free icon set. The default for shadcn/ui. |
| Animation | **Motion** (was Framer Motion) | 14 | The most used React animation library. Needed for the "feels like a game" part. |
| App state | **Zustand** | 5 | Tiny and simple. Saves XP and progress in the browser in v1. |
| Validation | **Zod** | 4 | Checks that data has the right shape (forms, API input). |
| Toasts | **Sonner** | 2 | Small pop-up messages like "+20 XP". |
| Unit tests | **Vitest** + Testing Library | 5 | Fast, modern replacement for Jest, with the same style of tests. |
| Browser tests | **Playwright** | 1.65 | Opens a real browser (desktop + phone size) and clicks through the app. |
| Code style | **ESLint** + **Prettier** | 9 / 3 | Finds bugs and formats code the same way every time. |
| Database (Season 2) | **PostgreSQL** + **Prisma** | - | The most trusted free database + the most used TypeScript database tool. See [06](06-database.md). |
| Container | **Docker** | - | One image runs the same on the laptop, kind, k3s and any cloud. |
| Orchestration | **Kubernetes** | - | The topic of the channel. kind on the laptop, k3s when live. |

## Things we did NOT pick (and why)

| Option | Why not (for now) |
|---|---|
| Separate React + Python/Node backend | Two apps to build, deploy and debug. Too much for one person. Next.js does both. |
| Vue / Angular / Svelte | Good tools, but fewer jobs and fewer ready components than React. |
| Plain CSS / Bootstrap | Slower to build modern screens, and Bootstrap sites all look the same. |
| Redux | Much more code for the same result as Zustand. |
| MongoDB | Our data (users, lessons, scores) has clear links between tables. PostgreSQL fits better. |
| Firebase / Supabase | We want to run everything ourselves on Kubernetes, because that is the channel's lesson. |

## One small change we made

shadcn/ui now ships a very new helper package called `cn` (version 0.5).
We replaced it with the classic **clsx + tailwind-merge** helper in `app/src/lib/utils.ts`,
because almost every shadcn project uses that one and it is proven.
