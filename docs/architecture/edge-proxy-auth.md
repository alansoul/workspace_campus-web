# Edge Proxy, Authentication & Header Hardening (`campus-web`)

Authentication, tenant gating, and security header policies enforced before routes render in `campus-web`.

---

## 1. Edge Route Middleware (`src/proxy.ts`)

Every matching request (`'/dashboard/:path*'`, `'/admin/:path*'`, `'/academics*'`, `'/freelance*'`, `'/chat*'`, `'/login'`, `'/register'`) passes through `proxy(request: NextRequest)`:

```mermaid
flowchart TD
  Req["Incoming Request"] --> Parse["Inspect token, account_type, user_role cookies"]
  Parse --> AuthPages{"/login or /register with token?"}
  AuthPages -->|Yes| SafeRedir["Redirect via getSafeRedirectUrl() -> /dashboard"]
  AuthPages -->|No| Private{"/dashboard or /admin without token?"}
  Private -->|Yes| LoginRedir["Redirect /login?redirect=..."]
  Private -->|No| AcadGate{"/academics route without universityId / INSTITUTIONAL?"}
  AcadGate -->|Yes| LinkModal["Redirect /dashboard?modal=link-campus&from=academics"]
  AcadGate -->|No| AdminGate{"/admin route without ADMIN/CAMPUS_ADMIN/SUPER_ADMIN?"}
  AdminGate -->|Yes| Unauth["Redirect /dashboard?error=unauthorized"]
  AdminGate -->|No| Next["NextResponse.next()"]
```

### Open-Redirect Defense (`getSafeRedirectUrl`)
Redirect query parameters must start with `/` and strictly reject protocol-relative prefixes (`//` or `/\`), falling back safely to `/dashboard`.

---

## 2. API Proxy Rewrites & HttpOnly Cookies (`next.config.ts`)

- In development (`NODE_ENV !== 'production'`), Next.js rewrites `/api/:path*` to `http://localhost:4000/api/:path*`.
- In production, `/api/:path*` rewrites to `INTERNAL_API_URL` (default: `https://workspace-campus-api-s0d3.onrender.com/api`). Set this variable to the backend API base URL, including `/api`.
- Same-origin rewriting eliminates browser preflight CORS issues and ensures HTTP-only JWT authentication cookies transmit seamlessly.

---

## 3. HTTP Response Security Headers (`next.config.ts`)

| Header | Configured Policy |
| :--- | :--- |
| **`Strict-Transport-Security`** | `max-age=63072000; includeSubDomains; preload` |
| **`Content-Security-Policy`** | Restricts `connect-src` to API, WebSocket, LiveKit, Turnstile, and Sentry origins; sets `object-src 'none'` and `frame-ancestors 'none'` |
| **`X-Frame-Options`** | `DENY` |
| **`X-Content-Type-Options`** | `nosniff` |
| **`Referrer-Policy`** | `strict-origin-when-cross-origin` |
| **`Permissions-Policy`** | `camera=(self), microphone=(self), geolocation=()` |
