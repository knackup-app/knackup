# 04 - CSS and design

## The look: "Open World Map" (picked 29 Nov 2026)
KnackUp is **a city at night that is broken in four places**.
Each disaster is a mission in its own district. When you fix it, the fog lifts and that district lights up.

How we chose it: the impeccable design skill rolled several looks at random (so we don't end up with
the same look every AI app has). The user saw them on a choice page and picked this one.

## Colours (tokens in `app/src/app/globals.css`)
| Token | Colour | Used for |
|---|---|---|
| `night` | `#0f1420` | The ground of every screen |
| `block` / `street` | `#1a2335` / `#23304a` | City blocks, panels, roads |
| `danger` | `#ff3b6b` | Live disaster pins, crashed copies, wrong answers |
| `heal` | `#20e3b2` | Healthy copies, cleared districts, right answers |
| `load` | `#ffc23d` | XP, CPU under load, warnings |
| `paper` | `#f7f3e8` | The briefing sheet and main buttons |

**One meaning per colour, everywhere:** green = healthy, amber = under load, red = failing.

## Fonts
| Font | Used for | Why |
|---|---|---|
| **Big Shoulders** | Titles, district names, big numbers | Tall, bold city-signage letters. Gives the "hype" feeling. |
| **Geist** | Normal text | Clean and easy to read on phones. |
| **Geist Mono** | Only real `kubectl` lines and the live log | Code should look like code. |

## Motion (the "smooth" part)
- Library: **Motion**. Springs for pods and sheets, so things feel physical.
- One big moment per mission: **the fog lifts** over the fixed district, and "District restored" appears.
- XP counts up on the reward screen. Wrong quiz answers shake a little.
- If the phone has "reduce motion" switched on, all of this becomes instant.

## Rules we follow (from the design skills)
| Rule | Why |
|---|---|
| No small label above a heading | It is a typical "AI template" pattern |
| No grid-line backgrounds except on the map itself | Same reason |
| No gradient text, no glass effects for decoration | Looks generic |
| Tap targets 44px or bigger | Phone users |
| Only night mode | The game is set at night; one theme done well |

`DESIGN.md` inside `app/` holds the full design system for future screens.
