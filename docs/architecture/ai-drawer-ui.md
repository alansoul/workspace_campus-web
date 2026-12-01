# Campus AI Drawer & Multimodal Copilot UI (`campus-web`)

Northstar Campus Web provides two complementary AI experiences backed by zero-knowledge privacy scrubbing and multi-provider routing.

---

## 1. Contextual Academics Drawer (`CampusAiDrawer.tsx`)

Implemented in `src/features/academics/ui/components/CampusAiDrawer.tsx` inside the Academics workspace:

- **Workspace Grounding:** Accepts live client state (`profile`, `timetable`, `assignments`, `notices`, `practicals`, `exams`, `attendance`, `events`, `tasks`, `driveFiles`, `activeTab`) to answer schedule, assignment, and attendance queries directly against current records.
- **Model & Thinking Controls:** Exposes `GeminiModelConfig` presets (`3.5 Flash-Lite`, `3.8 Flash`, `3.1 Pro`, `4 Argon`) and reasoning depth selection (`low`, `medium`, `high`).
- **Client-Side Email PII Firewall:** Before sending compiled workspace context over HTTPS, `scrubEmails()` replaces any matched email addresses with `[PROTECTED_EMAIL]`.
- **Safe Markdown Rendering:** Renders assistant answers through `MarkdownRenderer.tsx` (`react-markdown` + `remark-gfm`) without raw HTML injection.

---

## 2. Full-Screen Copilot & 3D Mochi Studio (`CopilotApp.tsx`)

Implemented in `src/features/copilot/`:

- **3D Interactive Mascot (`MochiCanvas.tsx` & `engine/*`):** Renders interactive Mochi mesh and fur shaders using Three.js (`blobCreature.js`, `environments.js`, `furShaders.js`, `furSystem.js`, `gpuPhysics.js`), customizable via `MochiCustomizationPanel.tsx` and `useMochiConfig.ts`.
- **Multi-Provider BYOK Orchestration (`copilot.service.ts`):** Reads preferred provider from `localStorage` (`northstar_ai_provider`, defaulting to `huggingface`) and optional user key from ephemeral `sessionStorage` (`northstar_ai_key`), posting to `POST /api/copilot/chat`.
- **Execution Trace & Quota Handling:** Displays agent reasoning steps (`AgentReasoningView.tsx`) alongside suggested follow-up prompts and clear handling when the shared `20/day` campus quota resets (`quotaExceeded`).
