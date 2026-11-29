# 02 - Folder structure

```
knackup/                      <- the GitHub repo
|-- README.md                 <- front page of the repo
|-- docs/                     <- THESE build guides
|-- learn/                    <- learning notes + labs for every long video (L01, L02...)
`-- app/                      <- the KnackUp app (Next.js)
    |-- src/
    |   |-- app/              <- pages (routes). Each folder = one URL
    |   |   |-- layout.tsx    <- the frame around every page
    |   |   |-- page.tsx      <- home page "/"
    |   |   |-- globals.css   <- Tailwind + colour tokens
    |   |   `-- api/health/   <- "/api/health" for Kubernetes probes
    |   |-- components/
    |   |   |-- ui/           <- shadcn/ui parts (button, card, dialog...)
    |   |   `-- layout/       <- header, bottom nav, page shell
    |   |-- features/         <- one folder per feature ("building")
    |   |   |-- learn/        <- lessons, levels, quizzes
    |   |   |-- progress/     <- XP, levels, streaks, badges
    |   |   `-- status/       <- site status checks (later season)
    |   |-- content/lessons/  <- lesson + quiz text (data, not code)
    |   |-- store/            <- Zustand stores (saved progress)
    |   |-- hooks/            <- shared React hooks
    |   `-- lib/              <- small shared helpers
    |-- tests/
    |   |-- unit/             <- Vitest tests
    |   `-- e2e/              <- Playwright browser tests
    |-- public/               <- images, logo, icons
    |-- Dockerfile            <- builds the production image
    `-- package.json          <- dependencies + commands
```

## Why "features" folders

Each feature keeps its own screens, logic and tests together.
When a new video adds a new feature, we add ONE new folder, and nothing else gets messy.
