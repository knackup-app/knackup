# 06 - Database (Season 2)

v1 has **no database**. Progress is saved in the browser.
The database arrives in Season 2, together with login. That becomes the video topic
(StatefulSet, PersistentVolume, Secrets).

## Choice: PostgreSQL + Prisma

| Tool | Why |
|---|---|
| **PostgreSQL** | Free, open source, and the most trusted database for apps like ours. It runs well on Kubernetes, and every cloud sells it as a managed service later. |
| **Prisma** | The most used TypeScript database tool. You describe the tables in one file, and it writes safe queries and handles table changes ("migrations"). |

Backup option: **Drizzle** (lighter, closer to plain SQL). We pick Prisma for its larger community and docs.

## First tables (plan)
| Table | Holds |
|---|---|
| `User` | name, email, created date |
| `Progress` | user, lesson, level done, XP earned |
| `QuizAttempt` | user, quiz, score, date |
| `Streak` | user, current streak, best streak |

## Login (Season 2)
We decide then between **Auth.js** (most used) and **Better Auth** (newer, fewer complaints lately).
We compare both at that time and write the reason here.
