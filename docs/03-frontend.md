# 03 - Frontend

## How a page is made
- Every folder in `app/src/app/` is a URL. `src/app/learn/page.tsx` becomes `/learn`.
- Pages are **Server Components** by default. They run on the server and send ready HTML, so the first load is fast and Google can read the page.
- Anything that the user clicks, drags or animates is a **Client Component** (the file starts with `"use client"`).

## Building blocks
| Need | Use |
|---|---|
| Buttons, cards, dialogs, tabs | `src/components/ui/` (shadcn/ui) |
| Icons | `lucide-react` |
| Animations (XP pop, level-up, pod restart) | `motion` |
| Saved progress (XP, streak) | Zustand store with `persist` (browser storage) |
| Pop-up messages | `sonner` (`toast("+20 XP")`) |

## Rules
1. Mobile first. Most users open it on a phone, so we test at phone size every time.
2. Every screen is designed with the design skills (impeccable, frontend-design, taste) before coding.
3. Motion must have a purpose: feedback, reward, or showing what changed. We respect the "reduce motion" setting.
4. No login in v1. Progress lives in the browser. Login comes in Season 2.
