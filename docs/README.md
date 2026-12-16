# Campus Web Documentation Hub

Internal technical documentation for **Campus Web** (`campus-web`), the Next.js 16 / React 19 / Tailwind CSS 4 web client for **Northstar Campus**.

---

## Documentation Index

### 1. Architecture Blueprints (`docs/architecture/` & `docs/diagrams/`)
- **[System Overview](architecture/system-overview.md):** Full App Router groups, 9 DDD capsules, infra layers, and all 17 Mermaid diagrams ([campus-web-capsules.mmd](diagrams/campus-web-capsules.mmd), [system-architecture.mmd](diagrams/system-architecture.mmd)).
- **[Authentication & Google Cloud Architecture](architecture/auth-and-google-cloud.md):** Web cookies, OAuth first-party bridge, Turnstile OTP, Linked Emails, Gmail/Drive OAuth sync, Gemini, and GCP hosts ([auth-architecture.mmd](diagrams/auth-architecture.mmd), [google-cloud-integrations.mmd](diagrams/google-cloud-integrations.mmd)).
- **[Feature Capsules Architecture](architecture/feature-capsules.md):** DDD feature isolation across `academics`, `chat`, `copilot`, `freelance`, `admin`, `auth`, `marketing`, `dashboard`, `setup-wizard`, and `theme`.
- **[Campus AI Drawer & Multimodal Copilot](architecture/ai-drawer-ui.md):** Contextual AI drawer (`CampusAiDrawer` 14k-char PII stripping + in-memory BYOK), `CopilotApp`, and Three.js Atlas/Mochi 3D ([ai-copilot-flow.mmd](diagrams/ai-copilot-flow.mmd)).
- **[Real-Time Sync & LiveKit WebRTC](architecture/realtime-web-sync.md):** Socket.IO presence/messaging, multi-call hold (`CallContext`), and LiveKit adaptive rooms ([realtime-chat-livekit.mmd](diagrams/realtime-chat-livekit.mmd)).
- **[Edge Proxy & Authentication Flow](architecture/edge-proxy-auth.md):** Edge middleware route protection (`src/proxy.ts`), `/api` rewrite proxy, and security headers.
- **[Runtime Flows](architecture/runtime-flows.md):** Sequence flows across authentication, file uploads/downloads, and copilot orchestration ([storage-and-caching-pipeline.mmd](diagrams/storage-and-caching-pipeline.mmd)).

### 2. Developer & Operations Guides (`docs/dev/`)
- **[Local Development Setup](dev/local-setup.md):** Prerequisites, `.env.local` configuration, dual-port routing (`3000 -> 4000`), and Docker standalone runs.
- **[Frontend Testing Guide](dev/testing-guide.md):** Vitest + React Testing Library test suite, TypeScript checks, ESLint, CodeQL, and CI gates ([deployment-and-ci.mmd](diagrams/deployment-and-ci.mmd)).
- **[Security & Operations](dev/security-and-ops.md):** CSP rules, XSS mitigation, and production deployment guidelines.

---

## Quick Links
- **[Authoritative Component Map (`FILE_MAP.md`)](../FILE_MAP.md)**
- **[Architecture Decision Records (`docs/adr/`)](adr/README.md)**
- **[Repository README](../README.md)**
