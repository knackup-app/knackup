# 09 - v1 plan

## The idea
**KnackUp = learn DevOps by playing.**
Short lessons, quick tests and small games. You earn XP, keep a daily streak and level up.
Every long video on the channel adds a new feature to the app, like a new building in a city.

## v1 = "Kubernetes Disaster Lab" (from video L01)

| Screen | Address | What the user does |
|---|---|---|
| City (home) | `/` | Sees the night city, the live mission pin, level, XP and streak. Taps START MISSION |
| Missions | `/missions` | The mission log: cleared, live and locked missions with best scores |
| Mission | `/mission/<id>` | Briefing -> play the game -> how it works (+ kubectl commands) -> 3 questions -> reward |
| Profile | `/profile` | Rank title, XP bar, streaks, and one patch per fixed district |

### The 4 levels (same as the L01 video)
| Level | Disaster | The small game | Concept learned |
|---|---|---|---|
| 1 | The app crashes | Tap to "kill" a pod and watch a new one start | Self-healing |
| 2 | A bad update goes out | Push a broken version, then press rollback | Rolling update + rollback |
| 3 | A sudden traffic rush | Drag the traffic slider and watch the pods multiply | Autoscaling |
| 4 | A server dies | Switch off a node and watch the pods move | Rescheduling |

There is no login. Progress is saved in the browser, and it works well on a phone.

## Build order
1. ~~Set up the project, tools, tests, Docker file and guides~~ (done 29 Nov 2026)
2. ~~Design the screens with the design skills~~ (done 29 Nov 2026: "Open World Map" look, see [04](04-css-design.md))
3. ~~Progress system: XP, levels, streak (Zustand, saved in the browser)~~ (done)
4. ~~Lesson data for L01 (story, quiz questions)~~ (done: `app/src/content/missions.ts`)
5. ~~All 4 mission games~~ (done: crash a pod, roll back a bad update, drag the crowd, unplug a server)
6. Polish: design review fixes, test on a real phone
7. Docker image + run on kind (this ties into the videos)
8. Go live on k3s + the knackup.app domain

## After v1 (one feature per season)
| Season | New in the app | Video topic |
|---|---|---|
| S2 | Login + progress saved in a database | DB, Secrets, StatefulSet |
| S3 | Status checker for popular sites | CronJob, autoscaling |
| S4 | Monitoring learning track + alerts | Prometheus, Grafana |
| S5 | Auto deploy on every push | Helm, GitOps, CI/CD |
| S6 | Paid "My Sites" monitoring plan | Managed Kubernetes, going live |
