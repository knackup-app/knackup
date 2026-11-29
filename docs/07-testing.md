# 07 - Testing

| Type | Tool | Where | Run with |
|---|---|---|---|
| Unit tests (small logic, like the XP maths) | Vitest | `app/tests/unit/` | `npm test` |
| Browser tests (real clicks, desktop + phone) | Playwright | `app/tests/e2e/` | `npm run test:e2e` |
| Types | TypeScript | whole app | `npm run typecheck` |
| Code problems | ESLint | whole app | `npm run lint` |

`npm run check` runs types + lint + unit tests together. Run it before every commit.
Later, GitHub Actions will run the same checks on every push (Season 5 CI/CD video).
