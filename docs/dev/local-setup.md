# Local Development & Environment Setup (`campus-web`)

Step-by-step guide to running **Campus Web** (`workspace_campus-web`) locally against `campus-api` (`localhost:4000`) or via Docker.

---

## 1. Prerequisites

- **Node.js:** `>= 20.0.0` (matches `Dockerfile` Node 20 Alpine runtime)
- **Package Manager:** `pnpm` `12.4.1` (enable via `corepack enable`)
- **Backend Dependency:** Start `campus-api` locally on port `4000` for authentication, academics, chat, freelance, and copilot endpoints.

---

## 2. Local Setup (`http://localhost:3000`)

```powershell
git clone https://github.com/alansoul/workspace_campus-web.git campus-web
cd campus-web

# Enable declared pnpm version & install frozen dependencies
corepack enable
pnpm install --frozen-lockfile

# Create environment config (optional overrides)
Copy-Item .env.example .env.local

# Start Next.js 16 dev server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Dual-Port Routing Behavior
- In development (`pnpm dev`), [next.config.ts](../../next.config.ts) automatically rewrites `/api/:path*` -> `http://localhost:4000/api/:path*`.
- Set `NEXT_PUBLIC_API_URL=http://localhost:4000/api` and `NEXT_PUBLIC_WS_URL=http://localhost:4000` inside `.env.local` so Socket.IO WebSocket connections bind directly to your local backend.

---

## 3. Environment Variables Reference

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Optional (development only) | Local HTTP API URL (`http://localhost:4000/api`); production browser calls use the same-origin `/api` proxy |
| `NEXT_PUBLIC_WS_URL` | Recommended | Socket.IO server origin (`http://localhost:4000`) |
| `INTERNAL_API_URL` | Optional | Server-side backend API base URL including `/api`; used by the production proxy and OAuth callback |
| `NEXT_PUBLIC_LIVEKIT_URL` | Optional (WebRTC calls) | LiveKit Cloud `wss://...livekit.cloud` endpoint |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional (local dev) | Cloudflare Turnstile site key for auth widget |
| `NEXT_PUBLIC_ADMIN_EMAILS` | Optional | Comma-separated admin UI visibility override |
| `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN` | Optional | Client/server Sentry telemetry DSN |

---

## 4. Docker Standalone Container Run

Because [next.config.ts](../../next.config.ts) sets `output: 'standalone'`, `next start` is not used in containerized production builds; `Dockerfile` builds `.next/standalone` and launches `node server.js`:

```powershell
cd campus-web
Copy-Item .env.example .env
docker compose up --build
```
