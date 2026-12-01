# Frontend Testing & Quality Guide (`campus-web`)

Verification workflow powered by **Vitest 5**, **React Testing Library**, **ESLint 9**, and **TypeScript**.

---

## 1. Running Checks Locally

Run the complete CI validation sequence inside `campus-web/`:

```powershell
# 1. Lint Next.js & Tailwind sources
pnpm lint

# 2. Run strict TypeScript type checks
npx tsc --noEmit

# 3. Execute Vitest unit & security test suites
pnpm test

# 4. Verify production standalone Next.js build
pnpm build
```

Watch mode during active UI work:

```powershell
pnpm test:watch
```

---

## 2. Current Test Suite Inventory (`test/`)

| Suite | Coverage Focus |
| :--- | :--- |
| `test/security/next-config.security.spec.ts` | Validates HSTS, strict CSP directives, `X-Frame-Options: DENY`, and security headers in `next.config.ts` |
| `test/components/MarkdownRenderer.spec.tsx` | Verifies GFM markdown rendering and safe sanitization boundaries |
| `test/components/NorthstarLogo.spec.tsx` | Verifies vector branding mark rendering |
| `test/hooks/useDomainResolver.spec.ts` | Tests debounced institutional email domain resolution logic |
| `test/utils/activity-tracker.spec.ts` | Verifies question categorization and workspace pulse metrics |
| `test/utils/chat-features.spec.ts` | Verifies real-time chat formatting & helper behaviors |
| `test/utils/freelance-metrics.spec.ts` | Tests gig budget, escrow, and completion metric calculations |
| `test/utils/mochi-settings.spec.ts` | Verifies Mochi companion coat/shader persistence bounds |
| `test/utils/theme-config.spec.ts` | Tests Light/Dark theme preset validation and token resolution |

---

## 3. GitHub Actions Enforcement

`.github/workflows/ci.yml` executes `pnpm lint`, `pnpm tsc --noEmit`, `pnpm test`, and `pnpm build` on every push and pull request targeting `main` or `develop`.
