# Campus Web (`workspace_campus-web`)

**Next.js 16 + React 19 + Tailwind CSS 4 client workspace for Northstar Campus — serving global universities, educators, and students across academic tracking, real-time messaging, LiveKit calls, freelance escrow, and AI orchestration.**

---

## Architecture & Routing Overview

```mermaid
flowchart TD
  Req["Browser Request"] --> Proxy["src/proxy.ts<br/>JWT Cookie Gate + /academics Tenant Check + /admin Role Check"]
  Proxy --> Marketing["(marketing)/<br/>Public Landing, Pricing, FAQ"]
  Proxy --> Auth["(auth)/login & /register<br/>Turnstile + Google OAuth + OTP"]
  Proxy --> Setup["(onboarding)/setup<br/>5-Step University Claim Wizard"]
  Proxy --> Workspace["(workspace)/<br/>Dashboard, Academics, Chat, Freelance, Copilot, Admin, Settings"]
  Workspace --> ApiProxy["next.config.ts Rewrites (/api/* -> Backend :4000 / Render)"]
  Workspace <--> Realtime["Socket.IO Client + LiveKit WebRTC Cloud"]
```

---

## Core Feature Capsules (`src/features/`)

| Capsule | Responsibilities | Key Entry Points |
| :--- | :--- | :--- |
| **`auth`** | Institutional domain resolution, OTP onboarding, password strength validation, Turnstile bot protection, Google OAuth2 | `ModernAuthCard.tsx`, `useDomainResolver.ts`, `auth.service.ts` |
| **`academics`** | Master timetable matrix, 75% attendance calculator, assignments, exams, practicals, lecture drive, tasks, notices, events, and contextual `CampusAiDrawer` | `AcademicsApp.tsx`, `useAcademicsWorkspace.ts`, `CampusAiDrawer.tsx` |
| **`chat`** | Real-time Socket.IO channels, direct conversations, member presence sync, file attachments, and LiveKit audio/video calls | `ChatApp.tsx`, `useChat.ts`, `CallContext.tsx`, `LiveKitVideoCall.tsx` |
| **`copilot`** | Multi-agent `CopilotApp`, interactive Three.js 3D Mochi mascot canvas, custom coat shaders, and BYOK AI configuration (`Gemini` / `Groq` / `Hugging Face` / `OpenAI`) | `CopilotApp.tsx`, `MochiCanvas.tsx`, `copilot.service.ts` |
| **`freelance`** | University-scoped project board, competitive bids, contract creation, and escrow tracking modals | `FreelanceApp.tsx`, `useFreelanceGigs.ts` |
| **`admin`** | Institution administrator dashboard (`ADMIN`, `CAMPUS_ADMIN`, `SUPER_ADMIN`) with telemetry grid | `AdminConsoleView.tsx`, `TelemetryGrid.tsx` |
| **`setup-wizard`** | 5-step university onboarding flow (`StepIntent`, `StepDomain`, `StepOrgDetails`, `StepContact`, `StepVerify`) | `SetupWizard.tsx`, `setup.service.ts` |
| **`theme` & `dashboard`** | Dark/Light adaptive theme switcher (`ObsidianMoonToggle`), Bento discovery dashboard, campus email linking modal, and live workspace activity tracker | `DiscoverDashboard.tsx`, `ThemeProvider.tsx`, `activityTracker.ts` |

---

## Local Development Setup

### Prerequisites
- Node.js `>= 20.0.0` (LTS)
- `pnpm` `12.4.1` (`corepack enable`)
- Running `campus-api` instance (default local port `4000`)

### Quick Start (`http://localhost:3000`)

```powershell
cd campus-web
Copy-Item .env.example .env.local

corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

In development, [next.config.ts](next.config.ts) automatically rewrites `/api/:path*` to `http://localhost:4000/api/:path*`.

### Docker Standalone Production Build

Because [next.config.ts](next.config.ts) enables `output: 'standalone'`, container deployments execute `node server.js` inside the built standalone bundle (`Dockerfile` & `docker-compose.yml`) rather than `next start`:

```powershell
cd campus-web
Copy-Item .env.example .env
docker compose up --build
```

---

## Verification & Testing

```powershell
pnpm lint            # ESLint (Next.js + Tailwind rules)
npx tsc --noEmit     # Strict TypeScript compiler check
pnpm test            # Vitest + React Testing Library suite
pnpm build           # Production standalone Next.js build
```

---

## Documentation Hub

- **[Documentation Index](docs/README.md)**
- **[Authoritative Component & Hook Map](FILE_MAP.md)**
- **[Local Setup Guide](docs/dev/local-setup.md)**
- **[Frontend Testing Guide](docs/dev/testing-guide.md)**
- **[Edge Proxy & Auth Flow](docs/architecture/edge-proxy-auth.md)**
- **[Real-Time Sync & LiveKit WebRTC](docs/architecture/realtime-web-sync.md)**
- **[Campus AI Drawer & Privacy Shield](docs/architecture/ai-drawer-ui.md)**
- **[Contributing](CONTRIBUTING.md)** · **[Security Policy](SECURITY.md)**
