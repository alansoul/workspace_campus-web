# Security Policy (`campus-web`)

Report vulnerabilities privately via GitHub Security Advisories on `alansoul/workspace_campus-web`. Do not disclose issues publicly.

## Frontend Security Controls

- **Edge Middleware (`src/proxy.ts`):** Validates session token cookies before entering `/dashboard` or `/admin`, restricts `/academics` to verified institutional accounts, and rejects non-admin access to `/admin`.
- **Security Headers (`next.config.ts`):** Sends `Strict-Transport-Security`, strict `Content-Security-Policy` (`object-src 'none'`, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy`.
- **AI Context Scrubbing (`CampusAiDrawer.tsx`):** Masks email patterns (`[PROTECTED_EMAIL]`) before transmitting screen context to backend AI endpoints.
- **No Committed Secrets:** Only synthetic defaults belong in `.env.example`; real secrets remain excluded via `.gitignore`.
