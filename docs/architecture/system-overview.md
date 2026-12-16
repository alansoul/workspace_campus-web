# System & Feature Capsule Overview (`campus-web`)

Visual overview of how **Campus Web** (`Next.js 16` App Router + `src/proxy.ts` + feature capsules + Three.js 3D) connects to **Campus API** and external cloud providers.

- **All Mermaid Sources (`docs/diagrams/`):**
  - Web & Platform Topology: [campus-web-capsules.mmd](../diagrams/campus-web-capsules.mmd), [polyrepo-topology.mmd](../diagrams/polyrepo-topology.mmd), [system-architecture.mmd](../diagrams/system-architecture.mmd), [deployment-and-ci.mmd](../diagrams/deployment-and-ci.mmd)
  - Auth & Google Cloud: [auth-architecture.mmd](../diagrams/auth-architecture.mmd), [auth-sequence.mmd](../diagrams/auth-sequence.mmd), [google-cloud-integrations.mmd](../diagrams/google-cloud-integrations.mmd) · Guide: [auth-and-google-cloud.md](auth-and-google-cloud.md)
  - Feature Flows: [academics-sync-pipeline.mmd](../diagrams/academics-sync-pipeline.mmd), [realtime-chat-livekit.mmd](../diagrams/realtime-chat-livekit.mmd), [northstar-workflow-architecture.mmd](../diagrams/northstar-workflow-architecture.mmd), [freelance-escrow-flow.mmd](../diagrams/freelance-escrow-flow.mmd), [finance-ledger-and-payouts.mmd](../diagrams/finance-ledger-and-payouts.mmd), [ai-copilot-flow.mmd](../diagrams/ai-copilot-flow.mmd), [storage-and-caching-pipeline.mmd](../diagrams/storage-and-caching-pipeline.mmd)

---

## 1. Web App Route Groups & Feature Capsules

```mermaid
flowchart TB
  subgraph Edge["Edge & Root Shell"]
    Root["RootLayout (layout.tsx)\nFonts + ThemeProvider + AuthProvider + Toaster + Sentry"]
    ProxyGate["src/proxy.ts (Next.js Middleware)\nChecks token/refresh_token, /academics campus gate, /admin RBAC"]
    Rewrite["next.config.ts (/api/:path* Rewrite)\nProxies same-origin to Render + HSTS/CSP/X-Frame DENY"]
  end

  subgraph RouteGroups["Next.js 16 App Router Groups (src/app/*)"]
    Mkt["(marketing): /, /about, /categories, /find-work,\n/hire-talent, /how-it-works, /pricing, /privacy, /terms"]
    AuthPages["(auth): /login, /sign-in, /register, /sign-up,\n/forgot-password, /verify-email"]
    Onboard["(onboarding): /onboarding, /onboarding/freelancer,\n/onboarding/client, /setup (5-Step SetupWizard)"]
    PublicDyn["/u/[slug] (PublicFreelancerProfileView)\n/mochi-embed (3D Iframe Embed)\n/api/auth/callback + /api/health"]
    Suite["(workspace) SuiteLayout\nSticky Header + CallProvider + AppLauncher (9-Dot)"]
  end

  subgraph WorkspaceRoutes["Authenticated Workspace Routes"]
    Dash["/dashboard (DiscoverDashboard + LinkCampusModal)"]
    Acad["/academics (14 Tabs + CampusAiDrawer + OCR Modals)"]
    ChatRt["/chat (CircleAppShell, Communities, Voice/Stage, Calls)"]
    CopilotRt["/copilot (CopilotApp + Mochi/Atlas 3D + Ollama/BYOK)"]
    FreelanceRt["/freelance (NorthstarUnifiedWorkflowHub)"]
    FrWorkspace["/workspace/* (25 Freelancer Sections)"]
    CliWorkspace["/client/* (19 Client Sections)"]
    AgencyRt["/agency (AgencyWorkspaceView)"]
    AdminRt["/admin/* (26 RBAC Admin Control Sections)"]
    SettingsRt["/settings & /settings/security (DP, Mochi, Linked Emails, Sessions)"]
  end

  subgraph ClientInfra["Browser Client Transport & State"]
    Axios["axiosInstance (60s timeout, withCredentials)\nCold-Boot Retry + Queued 401 Silent Refresh\napiFetch 20s GET Cache (120 entries)"]
    SockClient["src/lib/socket.ts\nSingleton Socket.IO + GET /api/auth/ws-token"]
    LiveKitWeb["LiveKitVideoCall + CallContext\nMulti-Call Hold & Background Offscreen Rooms"]
    ThreeJS["Three.js AtlasCanvas & MochiCanvas\n56-Act Choreography Engine"]
  end

  Root --> ProxyGate --> RouteGroups
  Suite --> WorkspaceRoutes
  WorkspaceRoutes --> Axios --> Rewrite
  ChatRt --> SockClient
  Suite --> LiveKitWeb
  CopilotRt --> ThreeJS
```

---

## 2. Client Infrastructure Highlights (`src/lib/` & `src/features/`)

- **HTTP & Silent Refresh (`src/lib/api.ts`):** `axiosInstance` sends `withCredentials: true` against `/api` (proxied via Next.js rewrite to `INTERNAL_API_URL`), performs a single `2.5s` cold-boot retry on `502/503/504`, queues concurrent `401` calls behind a single `POST /auth/refresh`, and exposes `apiFetch` with a `20s` / `120`-entry in-memory GET cache.
- **Google OAuth Bridge (`src/app/api/auth/callback/route.ts`):** Exchanges the single-use `code` from `campus-api` (`/api/auth/oauth/bridge`) server-to-server and sets first-party `HttpOnly` cookies (`token`, `refresh_token`) on the Vercel origin.
- **Real-Time & LiveKit (`src/lib/socket.ts`, `CallContext.tsx`, `LiveKitVideoCall.tsx`):** Authenticates Socket.IO via `GET /api/auth/ws-token` and maintains offscreen LiveKit rooms when multiple calls are on hold.
- **3D Mochi & Atlas (`src/features/copilot/`, `/mochi-embed`):** Three.js rendering (`AtlasCanvas` + `MochiCanvas`) with `56+` choreographed animation acts (`atlasAnimations.ts`), also embedded natively inside `campus_mobile` WebViews.
