# 09 - v1 plan

## The idea
**KnackUp = learn DevOps by playing.**
Short lessons, quick tests and small games. You earn XP, keep a daily streak and level up.
Every long video on the channel adds a new feature to the app, like a new building in a city.

## v1 = "Kubernetes Disaster Lab" (from video L01)

| Screen | What the user does |
|---|---|
| Home | Sees their level, XP bar, daily streak and "Today's challenge" |
| Learn map | 4 levels on a path. The next one unlocks when one is done |
| Level | 1-minute story card -> a small game -> 3-question quiz -> XP reward |
| Profile | XP, level and the badges earned |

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
2. Design the 4 screens with the design skills (look and feel, colours, logo placeholder)
3. Progress system: XP, levels, streak (Zustand, saved in the browser)
4. Lesson data for L01 (story, quiz questions) in `app/src/content/lessons/`
5. Level 1 game (pod crash), then levels 2, 3 and 4
6. Polish: animations, phone testing, design audit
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
