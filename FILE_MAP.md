# Authoritative File Map (`campus-web`)

Verified index of App Router routes, edge infrastructure, feature capsules, and test specs in `campus-web`.

---

## 1. Root & Edge Infrastructure

| File | Responsibility |
| :--- | :--- |
| `next.config.ts` | Standalone production build config, strict HSTS/CSP security headers, `/api/:path*` rewrite proxy |
| `src/proxy.ts` | Edge route gate inspecting `token`, `account_type`, `user_role` cookies across workspace routes |
| `src/instrumentation.ts` / `src/instrumentation-client.ts` | Server & client Sentry runtime instrumentation |
| `src/lib/api.ts` | Configured Axios HTTP client targeting `NEXT_PUBLIC_API_URL` |
| `src/lib/socket.ts` | Shared Socket.IO client connection manager |
| `src/lib/permissions.ts` | Institutional / role permission helper guards |

---

## 2. Next.js 16 App Router Routes (`src/app/`)

| Route File | Public / Protected | Description |
| :--- | :--- | :--- |
| `(marketing)/page.tsx`, `layout.tsx` | Public | Landing page showcase, pricing matrix, FAQ |
| `(auth)/login/page.tsx`, `(auth)/register/page.tsx` | Public | Email/OTP/Password sign-in, Google OAuth, Turnstile |
| `(onboarding)/setup/page.tsx` | Public / Claim | 5-step global university claiming wizard |
| `(workspace)/dashboard/page.tsx` | Protected | Discover Bento dashboard & activity pulse |
| `(workspace)/academics/page.tsx` | Institutional Only | Academics operating hub & contextual AI drawer |
| `(workspace)/chat/page.tsx` | Authenticated | Real-time Socket.IO chat & LiveKit video rooms |
| `(workspace)/freelance/page.tsx` | Institutional | Freelance project board & escrow tracker |
| `(workspace)/copilot/page.tsx` | Authenticated | Multi-agent Copilot workspace & 3D Mochi showcase |
| `(workspace)/admin/page.tsx` | `ADMIN` / `SUPER_ADMIN` | Tenant overview telemetry & moderation console |
| `(workspace)/settings/page.tsx` | Authenticated | Profile, appearance, and AI settings |
| `mochi-embed/page.tsx` | Embeddable | Lightweight standalone 3D Mochi viewer route |
| `api/auth/callback/route.ts`, `api/health/route.ts` | Route Handlers | Auth callback relay and frontend liveness probe |

---

## 3. Feature Capsules (`src/features/`)

- **`academics/`**: `hooks/` (`useAcademicsWorkspace.ts`, `useAcademicsCoursework.ts`, `useAcademicsProfile.ts`), `services/academics.service.ts`, `ui/views/` (`AcademicsOverviewView`, `AssignmentsView`, `AttendanceView`, `CalendarView`, `EventsView`, `ExamsView`, `LectureDriveView`, `McpPluginsView`, `NoticesView`, `PracticalsView`, `ProfileView`, `ResourcesView`, `SubjectsView`, `TasksView`, `TimetableView`), `ui/components/` (`CampusAiDrawer.tsx`, `MarkdownRenderer.tsx`), `ui/modals/` (`AdminTimetableUploadModal`, `CreateEventModal`, `UploadMaterialModal`)
- **`admin/`**: `ui/AdminConsoleView.tsx`, `ui/TelemetryGrid.tsx`
- **`auth/`**: `hooks/` (`useAuthSession.tsx`, `useDomainResolver.ts`), `services/auth.service.ts`, `ui/` (`ModernAuthCard.tsx`, `GoogleOAuthButton.tsx`, `TurnstileWidget.tsx`, `ForgotPasswordForm.tsx`, `AuthBackground.tsx`)
- **`chat/`**: `context/CallContext.tsx`, `hooks/` (`useChat.ts`, `useWebRTCCall.ts`), `services/circle.api.ts`, `ui/` (`ChatApp.tsx`, `ChatFeed.tsx`, `ChatRoster.tsx`, `ChatSidebar.tsx`, `call/ActiveCallOverlay.tsx`, `call/IncomingCallModal.tsx`, `call/LiveKitVideoCall.tsx`)
- **`copilot/`**: `engine/` (Three.js fur shader/physics engine: `blobCreature.js`, `environments.js`, `furShaders.js`, `furSystem.js`, `gpuPhysics.js`), `hooks/` (`useCopilotOrchestrator.ts`, `useMochiConfig.ts`), `services/copilot.service.ts`, `ui/` (`CopilotApp.tsx`, `components/MochiCanvas.tsx`, `CopilotPromptBox.tsx`, `AgentReasoningView.tsx`, `AiConfigModal.tsx`, `MochiCustomizationPanel.tsx`)
- **`dashboard/`**: `ui/DiscoverDashboard.tsx`, `ui/LinkCampusModal.tsx`, `utils/activityTracker.ts`
- **`freelance/`**: `hooks/useFreelanceGigs.ts`, `ui/` (`FreelanceApp.tsx`, `CreateContractModal.tsx`, `ContractDetailModal.tsx`)
- **`marketing/`**: `HeroSection.tsx`, `InteractivePreview.tsx`, `InteractiveVideoShowcase.tsx`, `AppShowcaseDock.tsx`, `PricingMatrix.tsx`, `FaqSection.tsx`, `MegaFooter.tsx`
- **`setup-wizard/`**: `SetupWizard.tsx`, `StepIntent.tsx`, `StepDomain.tsx`, `StepOrgDetails.tsx`, `StepContact.tsx`, `StepVerify.tsx`
- **`theme/`**: `theme-config.ts`, `ThemeProvider.tsx`
- **Shared UI (`src/components/`)**: `AppLauncher.tsx`, `UserProfileMenu.tsx`, `NorthstarLogo.tsx`, `ObsidianMoonToggle.tsx`

---

## 4. Test Suite (`test/`)

- `test/components/MarkdownRenderer.spec.tsx`, `test/components/NorthstarLogo.spec.tsx`
- `test/hooks/useDomainResolver.spec.ts`
- `test/security/next-config.security.spec.ts`
- `test/utils/`: `activity-tracker.spec.ts`, `chat-features.spec.ts`, `freelance-metrics.spec.ts`, `mochi-settings.spec.ts`, `theme-config.spec.ts`
