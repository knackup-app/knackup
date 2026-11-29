---
name: KnackUp
description: Learn DevOps by playing. A city at night, broken in four places.
colors:
  night: "#0f1420"
  night-deep: "#0a0e17"
  block: "#1a2335"
  street: "#23304a"
  line: "#2e3d5c"
  danger: "#ff3b6b"
  heal: "#20e3b2"
  load: "#ffc23d"
  paper: "#f7f3e8"
  ink: "#0f1420"
  ink-soft: "#4a5263"
  haze: "#a3adc2"
  window-lit: "#ffd98a"
typography:
  display:
    fontFamily: "Big Shoulders, sans-serif"
    fontSize: "56px"
    fontWeight: 900
    lineHeight: 0.88
  headline:
    fontFamily: "Big Shoulders, sans-serif"
    fontSize: "38px"
    fontWeight: 900
    lineHeight: 0.95
  title:
    fontFamily: "Big Shoulders, sans-serif"
    fontSize: "21px"
    fontWeight: 800
    letterSpacing: "0.05em"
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
  sm: "4px"
  md: "8px"
  lg: "12px"
  xl: "18px"
  sheet: "22px"
spacing:
  gutter: "20px"
  tap: "44px"
  action: "56px"
components:
  button-primary-on-paper:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.title}"
    rounded: "{rounded.lg}"
    height: "{spacing.action}"
  button-primary-on-night:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.lg}"
    height: "{spacing.action}"
  briefing-sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
  panel:
    backgroundColor: "{colors.block}"
    textColor: "{colors.paper}"
    rounded: "{rounded.xl}"
---

# Design System: KnackUp

## Overview

**Creative North Star: "The City at Night"**

KnackUp is a city at night that is broken in four places. Every disaster is a mission in its own district. Fixing it lifts the fog and lights the windows. The interface is the city plus a paper briefing sheet. It is dark, calm and full of small lights, and it gets loud only at the moments that earn it: a crash, a fix, a level up.

The look is original. It copies no game's names, art or phrases. It is phone first, and it is always night.

**Key Characteristics:**
- An SVG night map as the ground, with fog over places not yet reached.
- A paper sheet for briefings, set in tall signage letters.
- One meaning per colour across the whole app.
- Springy, physical motion, with one big reveal per mission.

## Colors

The palette is a dark navy ground with three signal colours that always mean the same thing.

### Primary
- **Signal Red** (#ff3b6b): live disaster pins, crashed copies, wrong answers, mission progress.
- **Heal Mint** (#20e3b2): healthy copies, cleared districts, right answers, focus rings.
- **Load Amber** (#ffc23d): XP, CPU under load, warnings, the streak flame.

### Neutral
- **Night** (#0f1420): every screen's ground.
- **Block / Street** (#1a2335 / #23304a): panels, city blocks, roads, inactive tracks.
- **Paper** (#f7f3e8): the briefing sheet and primary buttons on night.
- **Haze** (#a3adc2): secondary text on night.

### Named Rules
**The One Meaning Rule.** Green is healthy, amber is under load, red is failing, everywhere. Never use them for decoration.

## Typography

**Display Font:** Big Shoulders (city-signage letters)
**Body Font:** Geist
**Code Font:** Geist Mono, only for real kubectl lines and Kubernetes events

### Hierarchy
- **Display** (900, 56-72px, 0.85-0.9): mission titles, "Disaster fixed", rank names. Uppercase.
- **Headline** (900, 34-44px): screen titles and concepts. Uppercase.
- **Title** (800, 19-22px, tracked): button labels and panel names. Uppercase.
- **Body** (400, 15-17px, 1.45): stories, explanations, quiz answers.
- **Label** (600, 12-13px): metadata lines below titles, never above them.

### Named Rules
**The No-Eyebrow Rule.** Never put a small label above a heading. Metadata goes below the title.

## Layout

- On phones, everything sits in one column up to 480px wide, with a 20px gutter.
- The home map fills the screen, and the briefing sheet rises from the bottom with a 20px overlap.
- On laptops (1024px and up), the map box keeps its 400:560 shape in the centre, the city keeps going past it on every side, and the briefing sheet floats at the bottom right (420px wide).
- Tap targets are 44px or more. Primary actions are 56px tall.

## Elevation & Depth

Depth comes from layers in the city (ground, blocks, districts, fog, labels, pins) plus soft, offset shadows on floating paper.

### Shadow Vocabulary
- **Sheet** (`0 -12px 40px rgba(0,0,0,0.45)`): the briefing sheet over the map.
- **Floating sheet** (`0 24px 60px rgba(0,0,0,0.55)`): the desktop briefing card.
- **Chip** (`0 4px 16px rgba(0,0,0,0.35)`): HUD chips.
- **Glow**: a blurred circle under live (red) and cleared (mint) pins only.

## Shapes

Shapes use soft rectangles: 12px for buttons, 18px for panels, 22px for the sheet. Pods are rounded tiles with a 3x3 window grid. District patches are shield shapes.

## Components

### Buttons
- **Primary:** a full-width, 56px bar with uppercase Big Shoulders text and an arrow on the right. It is ink on paper or paper on night. Pressed, it scales to 0.98.
- **Disabled:** a street-coloured fill, haze text and no arrow. The label says what is missing ("Finish the goals to continue").

### Pod (signature)
- A rounded tile with a 3x3 window grid and its state underneath.
- It is mint when running, amber when starting, red (with a shake) when crashed, and grey when unknown.
- It springs in and blurs out.

### Live log
- A dark terminal panel that shows the last 5 lines.
- Real kubectl or event lines are in mono. Plain-English notes are in sans.

### City map (signature)
- Districts have name bands, lit windows, pins (red pulse = live, mint check = cleared, lock = locked) and fog with a cool blue-grey veil.
- **Reveal:** when a district is cleared, the fog hole grows, the windows light up one by one outward from the pin, and the "District restored" banner lands after the windows finish while the other districts dim.

### Navigation
- A bottom nav with City, Missions and Profile, using an icon and an uppercase label.
- The active item is mint on night, or ink on paper.

## Do's and Don'ts

### Do:
- **Do** keep one meaning per colour (mint, amber, red).
- **Do** give every mission one orchestrated moment, not scattered effects.
- **Do** make every motion instant when "reduce motion" is on.
- **Do** write labels in plain English that a fresher understands.

### Don't:
- **Don't** put kickers or eyebrows above headings.
- **Don't** use the big-number-plus-small-label "hero metric" layout. Put numbers in sentences.
- **Don't** use mono for anything that is not real command output.
- **Don't** use grid-line backgrounds outside the map, gradient text, or glass for decoration.
- **Don't** copy names, art or phrases from existing games.
