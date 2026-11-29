# 08 - Deploy

## Docker image
`app/Dockerfile` builds the app in 3 steps: install, build, run.
Next.js `output: "standalone"` keeps only the files needed to run, so the image stays small.
The app runs as a normal user (not root), which is safer.

```
cd app
docker build -t knackup:dev .
docker run -p 3100:3000 knackup:dev
```

## Where it runs
| Stage | Where | Cost |
|---|---|---|
| Videos | **kind** on the laptop | Free |
| Live (first) | Oracle Cloud Always Free ARM VM + **k3s**, behind Cloudflare (free HTTPS) | Free |
| Live (Season 6) | Managed Kubernetes (DigitalOcean / Civo / Linode) | about Rs 1-2k a month |

## Kubernetes checks
The liveness and readiness probes call `GET /api/health` and expect `{"status":"ok"}`.

## Not installed on the laptop yet (29 Nov 2026)
Docker Desktop (needs WSL 2 and a restart), kind and kubectl.
