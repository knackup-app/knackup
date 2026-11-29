# 10 - Run it on your laptop

You need **Node.js 24 or newer** (we use 26).

```
cd app
npm install                        # first time only
npx playwright install chromium    # first time only, for browser tests
npm run dev                        # then open http://localhost:3100
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app with live reload on port 3100 |
| `npm run build` | Makes the production build |
| `npm start` | Runs the production build on port 3100 |
| `npm run check` | Types + lint + unit tests |
| `npm run test:e2e` | Browser tests (desktop + phone) |
| `npm run format` | Formats all code |

**Why port 3100 and not 3000?** Other tools on this laptop already use port 3000.
