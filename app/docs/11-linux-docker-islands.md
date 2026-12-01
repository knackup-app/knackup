# 11. Linux and Docker islands

Agreed 1 Dec 2026. The world is 3 islands in a recommended order:

| # | Island | Teaches | Picture | Status |
|---|---|---|---|---|
| 1 | Linux Isle | The server itself | Engine room inside a ship | Built (phase 1 + 2) |
| 2 | Docker Yard | Packing apps into containers | Container yard, crane builds images | Built (phase 3) |
| 3 | Kubernetes Harbor | Running many containers | The harbor | Built |

Decisions:
- Free choice of island, with the recommended path shown (progress is kept per island).
- Terminal game: tap command chips on phones, type on laptops (chips appear on laptops after 2 misses or on request).
- Linux first.

## Mission flow (same on every island)

Incident story (timed log) -> Inside the backend (3D, captain, real command output, tap actions, predictions)
-> Your turn (mini game; Linux and Docker use the practice terminal) -> Close the incident (ticket quiz) -> Debrief.

## Linux Isle (built)

| Stop | Situation 1 | Situation 2 |
|---|---|---|
| Cargo Hold: the disk is full | A giant log file (df, du, truncate) | Logs never rotate (logrotate) |
| Engine Room: the website is down | Config typo (systemctl, journalctl, nginx -t) | Port taken (ss -tlnp, disable --now) |
| Key Lockers: permission denied | Config owned by root (ls -l, chown) | Script won't run (chmod +x) |
| Crew Deck: the server is crawling | Runaway process (top, kill) | Out of memory (free, dmesg, ps --sort) |

Where things live:
- Content: `src/content/linux.ts` (missions, situations, terminal levels), `src/content/room.ts` (engine-room scene type),
  `src/content/terminal.ts` (terminal level type), `src/content/islands.ts` (island list, lookups).
- 3D engine room: `src/features/story/room-scene.tsx`. Practice shell: `src/features/terminal/terminal-game.tsx`.

## Docker Yard (built)

| Stop | Situation 1 | Situation 2 |
|---|---|---|
| Container won't start | Wrong setting, exits at once | "port is already allocated" |
| Data lost on restart | No volume | Bind mount to the wrong folder |
| Huge, slow image | Big base image | COPY order breaks the build cache |
| Containers can't talk | Default bridge has no name lookup | App listens on 127.0.0.1 inside the container |

Every command, status name and error message is checked against the official docs before it goes in.

Where things live:
- Content: `src/content/docker.ts` (missions, situations, terminal levels), `src/content/yard.ts` (yard scene type).
- 3D container yard: `src/features/story/yard-scene.tsx`.
- `docker ps` output in the stories leaves out the COMMAND and CREATED columns so lines fit a phone.
