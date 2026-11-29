# 04 - CSS and design

## Tailwind CSS v4
- We write classes like `px-4 text-lg font-semibold` directly on the HTML.
- There is no separate CSS file per component. Less code, fewer surprises.
- Colours and fonts are **tokens** in `app/src/app/globals.css` (for example `--primary`, `--background`).
  When we change a token once, the whole app updates. Dark mode uses the same tokens.

## Fonts
- **Geist** for text and **Geist Mono** for code and terminal text. Next.js loads them, so the page does not jump.

## Design rules for KnackUp
| Rule | Why |
|---|---|
| Feels like a game: XP, levels, streaks, rewards | Games bring people back every day |
| Clean and calm, not noisy | Learning needs focus |
| Big tap targets (44px or more) | Most users are on a phone |
| Good contrast in light and dark mode | Easy to read for everyone |
| One brand colour + neutral greys | Looks premium, not like a template |

The final colours and logo get picked when we design the screens (the KnackUp logo is parked for now).
