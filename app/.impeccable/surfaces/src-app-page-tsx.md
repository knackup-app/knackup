---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/missions","src/app/mission","src/app/profile"]
---

# KnackUp v1 app (Home map, Missions, Mission flow, Profile)

Mode: Experience (the learner is inside the game). Phone first, 390px; desktop centres a phone-width column over the full-bleed map.
Audience: freshers and job seekers learning Kubernetes. Job: clear one disaster in about 5 minutes and understand it.
Content: the 4 L01 disasters (self-healing, rolling update + rollback, autoscaling, node failure), 3 quiz questions each, from learn/L01.
Constraints: no login, progress in browser storage; plain English; no copied game names, art or phrases.

## Direction contract

THESIS: KnackUp is a city at night that is broken in four places. Each disaster is a mission in its own district; fixing it lifts the fog and lights that district. Refuses the category default of a winding level path with cartoon nodes.

OWN-WORLD: Night ground #0f1420, block and street navy #23304a, danger marker hot pink-red #ff3b6b, healthy/cleared mint #20e3b2, paper briefing sheet #f7f3e8, amber #ffc23d only for load/XP. Big Shoulders Display (city signage voice) for district names, titles and numbers; Geist for body; Geist Mono only for real kubectl lines. Components: map districts as SVG blocks, pulsing mission pins, a paper briefing sheet that slides up from the bottom, HUD chips at the top edge, pods drawn as small lit windows/boxes.

STORY: Learner sees the broken city, understands there are 4 missions, taps the live marker, reads a 2-line briefing, plays the disaster with their finger, answers 3 questions, gets XP, and watches the fog lift off that district. Comes back tomorrow for the streak.

FIRST VIEWPORT: Full-bleed SVG city map with 4 districts; the next mission's district glows behind a pulsing pin; locked districts sit under fog. Top edge: KnackUp wordmark left, level + XP + streak chips right. Bottom: paper briefing sheet covering about one third, district name, disaster title in display type, one line of story, START MISSION as the primary action. Bottom nav (Map, Missions, Profile) under the sheet.

FORM: Open World Map, IMPECCABLE'S PICK (grounded candidate 1 of 7, re-roll round 2), seed: be17ba45bf1059e0. Signature interaction: the fog-lift reveal when a mission is cleared. Motion grammar: springs for sheets and pods, one orchestrated reveal per clear, reduced motion = instant states.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
