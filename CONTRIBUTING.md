# Contributing to Campus Web (`workspace_campus-web`)

1. Branch from `main` using `feat/*`, `fix/*`, or `docs/*`.
2. Organize domain code inside `src/features/<domain>/` capsules (`data`, `hooks`, `services`, `types`, `ui`).
3. Maintain strict CSP compliance in `next.config.ts` and never store API tokens inside insecure global scripts.
4. Run all local verification gates before opening a PR:

```powershell
pnpm lint
npx tsc --noEmit
pnpm test
pnpm build
```
