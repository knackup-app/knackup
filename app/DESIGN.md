---
name: KnackUp
description: Learn DevOps by playing. Sail Harbor Island, break Kubernetes on purpose, watch it heal.
colors:
  brand: "#1f6bff"
  heal: "#0fa47a"
  danger: "#e8395a"
  load: "#d98a00"
  coin: "#ffb31a"
  streak-flame: "#ff8a1f"
  sea: "#4cb8f5"
  sand: "#f6d58e"
  leaf: "#46c37b"
  page-bg: "#eef3fa"
  surface: "#ffffff"
  subtle: "#e3eaf4"
  border: "#d3ddea"
  text: "#14213d"
  text-soft: "#56657f"
  challenge-from: "#2a6bff"
  challenge-to: "#7a4dff"
  dark-page-bg: "#0c1322"
  dark-surface: "#16203a"
typography:
  display:
    fontFamily: "Fredoka, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.1
  headline:
    fontFamily: "Fredoka, sans-serif"
    fontSize: "22px"
    fontWeight: 700
  body:
    fontFamily: "Geist, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Geist, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  code:
    fontFamily: "Geist Mono, monospace"
    fontSize: "12px"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  2xl: "26px"
spacing:
  tap: "44px"
  action: "56px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.surface}"
    typography: "{typography.headline}"
    rounded: "{rounded.2xl}"
    height: "{spacing.action}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
---

# Design System: KnackUp (v2, "Kubernetes Harbor")

## Overview

**Creative North Star: "Kubernetes Harbor"**

Kubernetes means "helmsman", so the world is a harbor. Season 1 is an island. A winding dock road visits one stop per disaster and ends at a lighthouse. Ships carry containers (pods). Later seasons are islands waiting in the fog.

The style follows the big learning apps the user asked for: bright, friendly, rounded, chunky buttons, a mascot, sounds, coins, streaks and a daily challenge. It is bright by default with a dark mode switch. Everything is drawn in code (SVG), and no art is copied from any game.

**Key Characteristics:**
- An illustrated roadmap with level nodes: live nodes pulse, cleared nodes get a check, locked nodes show a lock.
- Kubo the mascot (a round pod with a captain's cap and a ship's-wheel badge) talks in speech bubbles.
- Every action has a sound (Web Audio, made in code), with soft music and a mute switch.
- Rewards: XP, coins, a level ring, a streak flame, confetti on wins.

## Colors

### Primary
- **Brand Blue** (#1f6bff): primary buttons, live node, progress, active nav.
- **Heal Green** (#0fa47a): cleared, right answers, healthy pods.
- **Alert Red** (#e8395a): crashes, wrong answers.
- **Coin Gold** (#ffb31a) and **Streak Orange** (#ff8a1f): coins, the streak flame and calendar.

### World
- **Sea** (#4cb8f5), **Sand** (#f6d58e), **Leaf** (#46c37b): only inside the map.

### Neutral
- **Page** (#eef3fa), **Surface** (#ffffff), **Subtle** (#e3eaf4), **Border** (#d3ddea), **Text** (#14213d), **Text soft** (#56657f).
- Dark mode remaps the same tokens (page #0c1322, surface #16203a).

### Named Rules
**The One Meaning Rule.** Green means healthy or right, red means failing or wrong, gold means coins or XP.

## Typography

**Display:** Fredoka (rounded, friendly, game-like). **Body:** Geist. **Code:** Geist Mono, only for real kubectl lines.

## Layout

- On phones: a top bar (coins, streak, level ring, sound, theme), content, then a bottom nav (Home, Roadmap, Challenge, Profile).
- On laptops: a left side menu and a 2-column home (roadmap left, challenge and week right).
- Tap targets are 44px or more. Primary actions are 52-56px tall.

## Elevation & Depth

Cards are white with soft layered shadows (`--card-shadow`). Primary buttons are "3D": a solid bottom edge (`--edge`) that sinks when pressed.

## Components

- **Map node:** a 50px circle with a coloured ring, a glyph, a name flag above, and a soft ground shadow.
- **Kubo bubble:** a mascot plus a card bubble. The text animates in when it changes.
- **Challenge card:** a blue-to-violet gradient card, a countdown chip and a white 3D button.
- **Quiz option:** a lettered, chunky option. Green when right, red with a shake when wrong.
- **Live log:** a dark terminal in both themes, with real kubectl lines in mono and plain-English notes in sans.

## Do's and Don'ts

### Do:
- **Do** give every action feedback: a sound, a motion and a word from Kubo.
- **Do** keep reduced motion working (all loops stop, confetti is off).
- **Do** show real progress only: no fake players, no fake leaderboard.

### Don't:
- **Don't** copy names, art or phrases from existing games.
- **Don't** put a small label above a heading.
- **Don't** use mono for anything other than command output.
