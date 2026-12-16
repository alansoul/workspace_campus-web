# Edge Proxy, Authentication & Header Hardening (`campus-web`)

Authentication, tenant gating, OAuth cookie bridging, and security header policies enforced before routes render in `campus-web`. See [auth-and-google-cloud.md](auth-and-google-cloud.md) for the full cross-platform Auth and Google Cloud specification.

---

## 1. Edge Route Middleware (`src/proxy.ts`)

`proxy(request: NextRequest)` runs on `/dashboard/:path*`, `/admin/:path*`, `/academics`, `/academics/:path*`, `/freelance`, `/freelance/:path*`, `/chat`, `/chat/:path*`, `/login`, `/register`, `/sign-in`, `/sign-up`, and `/setup/:path*`:

```mermaid
flowchart TD
  Req["Incoming Request"] --> Parse["Inspect token, refresh_token, account_type, user_role cookies"]
  Parse --> AuthPages{"Auth Page (/login, /register, /sign-in, /sign-up)?"}
  AuthPages -->|Valid Token| SafeRedir["Redirect via getSafeRedirectUrl() -> /dashboard"]
  AuthPages -->|No| Private{"/dashboard or /admin without token AND refresh_token?"}
  Private -->|Yes| LoginRedir["Redirect /sign-in?redirect=..."]
  Private -->|No| AcadGate{"/academics route with valid token & !universityId?"}
  AcadGate -->|Yes| LinkModal["Redirect /dashboard?modal=link-campus&from=academics"]
  AcadGate -->|No| AdminGate{"/admin route with valid token & role not in Admin Operators?"}
  AdminGate -->|Yes| Unauth["Redirect /dashboard?error=unauthorized"]
  AdminGate -->|No| Next["NextResponse.next()"]
```

- **Silent Refresh Friendliness:** If access `token` expired while `refresh_token` exists (without `session_expired=1`), the edge middleware lets the page load so browser `axiosInstance` silently refreshes via `POST /api/auth/refresh`.
- **RBAC Admin Operator Roles:** `ADMIN`, `CAMPUS_ADMIN`, `SUPER_ADMIN`, `FINANCE_OPERATOR`, and `SUPPORT_OPERATOR`.
- **Open-Redirect Defense (`getSafeRedirectUrl`):** Accepts only single-leading-`/` relative paths, rejecting `//` or `/\`.

---

## 2. Google OAuth First-Party Cookie Bridge (`src/app/api/auth/callback/route.ts`)

Because Render (`workspace-campus-api-s0d3.onrender.com`) and Vercel (`workspace-campus-web.vercel.app`) sit on different origins, the backend issues a single-use 2-minute `code` to `/api/auth/callback`. The Next.js Route Handler exchanges it server-side via `POST ${BACKEND_API_URL}/auth/oauth/bridge` and sets first-party `HttpOnly`, `SameSite=Lax` cookies (`token`, `refresh_token`) directly on the `campus-web` origin.

---

## 3. API Proxy Rewrites & Security Headers (`next.config.ts`)

- In development, `/api/:path*` rewrites to `http://localhost:4000/api/:path*`; in production, it rewrites to `INTERNAL_API_URL` (default `https://workspace-campus-api-s0d3.onrender.com/api`).

| Header | Configured Policy |
| :--- | :--- |
| **`Strict-Transport-Security`** | `max-age=63072000; includeSubDomains; preload` |
| **`Content-Security-Policy`** | Allows Turnstile, Sentry, Razorpay, LiveKit (`*.livekit.cloud`), Cloudinary (`res.cloudinary.com`), Cloudflare R2 (`*.r2.dev`), IP geo (`ipwho.is`, `ipapi.co`), and backend origins; sets `object-src 'none'` and `frame-ancestors 'none'` |
| **`X-Frame-Options`** | `DENY` |
| **`X-Content-Type-Options`** | `nosniff` |
| **`Referrer-Policy`** | `strict-origin-when-cross-origin` |
| **`Permissions-Policy`** | `camera=(self), microphone=(self), display-capture=(self), geolocation=(self)` |
