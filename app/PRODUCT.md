# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: college students, freshers and job seekers in India who want a first DevOps job.
Many are Tamil speakers who found KnackUp through the "DevOps with Rajesh" YouTube channel.
They are beginners: they need simple steps, plain English and a reason to come back daily.
Main device: the phone, in short sessions (5 minutes on a bus or a break). Desktop must also work.

## Product Purpose

KnackUp teaches DevOps (starting with Kubernetes) by playing instead of memorising.
Short lessons, small interactive games that show how a system reacts, quick quizzes, XP, levels and daily streaks.
Success = a learner finishes a level, understands the concept well enough to explain it, and comes back the next day.

## Positioning

The app is built live on a YouTube channel. Every long video adds a new feature to the app, and each lesson
replays a real disaster from the video (app crash, bad update, traffic rush, dead server) as a game where
the learner breaks the system and watches Kubernetes fix it.

## Operating Context

- Learners watch a video on YouTube, then open KnackUp to play the same disaster.
- The public GitHub repo (knackup-app/knackup) holds learning notes and labs per video (`learn/Lxx`).
- v1 has no login; progress (XP, level, streak, finished levels) is saved in the browser.

## Capabilities and Constraints

- v1 = "Kubernetes Disaster Lab": 4 levels from video L01 (self-healing, rolling update + rollback,
  autoscaling, rescheduling after a node failure). Each level: story -> mini game -> 3-question quiz -> XP.
- Screens: Home, Learn map, Level, Profile.
- Stack: Next.js + TypeScript + Tailwind + shadcn/ui + Motion + Zustand (see ../docs/01-tech-stack.md).
- Must run in Docker/Kubernetes; port 3100 locally.
- Later seasons: login + database, status checker, monitoring tracks, a paid "My Sites" monitoring plan.
- Undecided: final logo (parked), brand colours, domain purchase.

## Brand Commitments

- Name: KnackUp ("level up your knack"). Creator brand: DevOps with Rajesh.
- UI text is English only, simple words. No emojis in public text.
- The user wants an epic, hyped, cinematic game feeling like top AAA games. It must be an ORIGINAL world:
  no names, characters, art or look copied from any existing game or show.
- Never show employer or client names, IPs or work details.

## Evidence on Hand

- L01 video script and lab (`../learn/L01-kubernetes-4-disasters/`).
- No users, testimonials, numbers or reviews exist yet. Do not invent any.

## Product Principles

1. Play first, read second: every concept is felt through an interaction before it is explained.
2. One idea per level, finishable in about 5 minutes on a phone.
3. Reward progress clearly (XP, levels, streaks) so learners return daily.
4. Plain English a fresher understands; analogies over jargon.
5. Every feature connects to a video on the channel.

## Accessibility & Inclusion

Readable on low-cost Android phones and slow networks. Respect reduced-motion settings.
Strong contrast; large tap targets.
