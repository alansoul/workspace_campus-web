# Campus Web Documentation Hub

Internal technical documentation for **Campus Web** (`campus-web`), the Next.js 16 / React 19 / Tailwind CSS 4 web client for **Northstar Campus**.

---

## Documentation Index

### 1. Architecture Blueprints (`docs/architecture/`)
- **[System Overview](architecture/system-overview.md):** High-level frontend shell, App Router groups, and infrastructure boundaries ([system-architecture.mmd](diagrams/system-architecture.mmd)).
- **[Feature Capsules Architecture](architecture/feature-capsules.md):** DDD feature isolation across `academics`, `chat`, `copilot`, `freelance`, `auth`, `admin`, `marketing`, and `setup-wizard` ([campus-web-capsules.mmd](diagrams/campus-web-capsules.mmd)).
- **[Campus AI Drawer & Multimodal Copilot](architecture/ai-drawer-ui.md):** Contextual AI drawer (`CampusAiDrawer`), client PII email scrubbing, and multi-agent `CopilotApp`.
- **[Real-Time Sync & LiveKit WebRTC](architecture/realtime-web-sync.md):** Socket.IO presence/messaging hydration and LiveKit audio/video room overlays.
- **[Edge Proxy & Authentication Flow](architecture/edge-proxy-auth.md):** Edge middleware route protection (`src/proxy.ts`), `/api` rewrite proxy, and security headers.
- **[Runtime Flows](architecture/runtime-flows.md):** Sequence flows across authentication, messaging, and copilot orchestration.

### 2. Developer & Operations Guides (`docs/dev/`)
- **[Local Development Setup](dev/local-setup.md):** Prerequisites, `.env.local` configuration, dual-port routing (`3000 -> 4000`), and Docker standalone runs.
- **[Frontend Testing Guide](dev/testing-guide.md):** Vitest + React Testing Library test suite, TypeScript checks, ESLint, and CI gates.
- **[Security & Operations](dev/security-and-ops.md):** CSP rules, XSS mitigation, and production deployment guidelines.

---

## Quick Links
- **[Authoritative Component Map (`FILE_MAP.md`)](../FILE_MAP.md)**
- **[Architecture Decision Records (`docs/adr/`)](adr/README.md)**
- **[Repository README](../README.md)**
