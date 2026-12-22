# Security Summary

**Reviewed Files**: 22 (server entrypoint, AI & shopping server modules, Supabase config, React context, core pages, shared engines, and SQL migrations `001`–`009`)
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Account State Leakage on Sign-Out | `src/context/FitoraContext.tsx` | 1273 | Sign-out cleared core measurements/profile state, while wardrobe, stylist outfits/history, watchlists, price alerts, collections, and recent comparison arrays stayed in React memory. | Medium | Fixed | Updated both the `SIGNED_OUT` auth listener and `signOutUser` to reset all 16 user-scoped state collections and local notification read state. |
| Self-Service Account & Profile Deletion | `server.ts`, `supabase/migrations/009_fitora_security_hardening.sql`, `src/pages/SettingsPage.tsx` | 470 | `user_profiles` lacked a self-service `DELETE` RLS policy and backend deletion endpoint for signed-in users requesting permanent data purge. | Medium | Fixed | Added `POST /api/account/delete` (verifying Bearer token + `DELETE` confirmation across all 20 user-scoped tables and deleting the Supabase Auth record when `SUPABASE_SERVICE_ROLE_KEY` is configured), added `Users can delete own profile` RLS policy in migration `009`, and added Privacy Export + Account Deletion UI in Settings. |
| Security Response Headers & Cross-Origin Policy | `server.ts` | 387 | Express exposed `X-Powered-By` and did not emit defensive headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`) or an origin-scoped `/api` CORS guard. | Medium | Fixed | Disabled `x-powered-by`, added baseline security headers while preserving iframe and Google OAuth popup support, and enforced an explicit origin allowlist on `/api`. |
| API Abuse & Burst Protection | `server.ts` | 139, 416 | Public `/api` endpoints, Gemini AI stylist routes, and account/admin routes lacked rate limiting. | Medium | Fixed | Added bounded sliding-window rate limiters (`180/min` general `/api`, `24/min` AI stylist, `15/min` `/api/account` and `/api/admin`) emitting standard `X-RateLimit-*` headers. |
| Malformed Payload & Unknown `/api` Error Leaks | `server.ts` | 2174, 2197 | Unknown `/api/*` requests in production could fall through to the SPA HTML handler, and express errors needed guaranteed clean JSON formatting. | Low | Fixed | Added a JSON `404` catch-all on `/api` before Vite/static serving plus a global error handler returning sanitized `400`, `413`, and `500` JSON responses without stack traces. |
| Database Function `search_path` & Catalog Parity | `supabase/migrations/009_fitora_security_hardening.sql` | 6 | `handle_updated_at()` and `generate_fit_dna_code()` did not lock `search_path`, and `shopping_products` lacked explicit admin policy parity. | Low | Fixed (Needs SQL Migration) | Locked `set search_path = public` on both helper functions, added `Admins manage shopping products`, and added 4 relational lookup indexes in migration `009`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secret Isolation & Key Boundaries | `server.ts`, `server/geminiStylist.ts`, `server/retailerIntegrations.ts`, `.env.example` | Private credentials (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, Amazon/Flipkart/Affiliate keys) stay exclusively in server `process.env`. `/api/config/public` exposes only normalized root Supabase URL and public anon key. |
| Authentication & Role Enforcement | `server.ts`, `src/lib/supabase.ts` | Protected API routes verify Supabase JWTs server-side via `supabase.auth.getUser(token)` (`requireAuth`) and enforce verified admin checks (`requireAdmin`) on `/api/admin/*`. |
| Row-Level Data Isolation | `supabase/migrations/001`–`009` | Every personal table (`user_profiles`, `body_measurements`, `wardrobe_passport`, `fashion_profiles`, `saved_outfits`, `price_watchlists`, `shopping_alerts`, `shopping_collections`, etc.) enforces RLS `auth.uid()` ownership. |
| Safe Rendering & External URLs | `server.ts`, `src/pages/*` | Zero usage of raw HTML DOM sinks (`dangerouslySetInnerHTML`, `innerHTML`, `eval`). All outbound retailer URLs pass strict `https:` and non-private-network validation (`isValidPublicHttpsUrl`). |
| Dependency Hygiene | `package.json`, `bun.lock` | `bun audit` found zero advisories in runtime dependencies (`express`, `@supabase/supabase-js`, `@google/genai`, `react`, `vite`); 2 `@grpc/grpc-js` advisories sit strictly inside unused template `firebase` packages not imported or bundled by FITORA. |

### Configuration Follow-Ups
- Run `supabase/migrations/009_fitora_security_hardening.sql` (along with any prior `001`–`008` migrations not yet applied) in your Supabase SQL Editor.
- Configure `SUPABASE_SERVICE_ROLE_KEY` in production Secrets (server-only, never prefixed with `VITE_`) if you want self-service account deletion to remove the `auth.users` row automatically in addition to purging all 20 application tables.

---

## PoC Verification

### 1. Unauthenticated Access Blocked on Account Deletion & Protected Routes
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication Check / Protected Endpoint Enforcement |
| Impact | Medium |
| Affected File | `server.ts:470` (`POST /api/account/delete`) |
| Test Scenario | `POST /api/account/delete` with body `{"confirmation":"DELETE"}` and no `Authorization: Bearer` header |

#### How It Was Fixed
Protected endpoints and the new account deletion route run through `requireAuth` (`server.ts:243`), which verifies a live Supabase Bearer token before inspecting request payloads or touching any database table.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/account/delete` enters Express and passes the `account` rate limiter (`15/min`). | `X-RateLimit-Limit: 15` applied |
| 2 | `requireAuth` checks `req.headers.authorization` at `server.ts:253`. | Missing Bearer token detected |
| 3 | Middleware responds immediately without touching Supabase tables. | **HTTP 401 `{"error":"Authentication required"}`** |

#### Conclusion
**Fix Verified** - Unauthenticated callers cannot invoke self-service account deletion, `/api/me`, `/api/admin/*`, `/api/shopping/watchlist`, or `/api/stylist/profile`.

---

### 2. Untrusted Cross-Origin Requests Denied CORS Reflection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Origin Resource Sharing Policy |
| Impact | Medium |
| Affected File | `server.ts:183`, `server.ts:400` |
| Test Scenario | `GET /api/health` sent with `Origin: https://evil.example` vs. `Origin: http://localhost:3000` |

#### How It Was Fixed
`/api` middleware calls `isAllowedCorsOrigin(origin, req)`, permitting only same-host origins, `APP_URL`, `localhost`/`127.0.0.1`, and HTTPS `*.run.app` / `*.aistudio.google.com` preview origins.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /api/health` arrives with `Origin: https://evil.example`. | Enters `/api` CORS middleware |
| 2 | `isAllowedCorsOrigin` parses hostname `evil.example` against allowlist (`server.ts:199`). | Returns `false` |
| 3 | `Access-Control-Allow-Origin` header is omitted (`null` on response), whereas `Origin: http://localhost:3000` reflects `http://localhost:3000`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Untrusted third-party web origins do not receive cross-origin read permission on API responses.

---

### 3. Malformed JSON & Unmatched API Paths Never Leak Stack Traces or HTML
#### Summary
| Field | Value |
|---|---|
| Issue Type | Error Information Exposure & Route Hygiene |
| Impact | Low |
| Affected File | `server.ts:2174`, `server.ts:2197` |
| Test Scenario | `POST /api/recommend` with `{bad json` and `GET /api/nonexistent-endpoint` |

#### How It Was Fixed
An unmatched `/api` handler returns JSON `404`, and the global error middleware catches JSON parse and payload-size errors cleanly without forwarding stack traces or internal file paths.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `express.json()` parses `{bad json` and forwards `entity.parse.failed` to `server.ts:2197`. | Caught by global error middleware |
| 2 | `anyErr.type === 'entity.parse.failed'` triggers clean `400` response. | **HTTP 400 `{"error":"Invalid JSON request payload."}`** |
| 3 | `GET /api/nonexistent-endpoint` reaches `server.ts:2174`. | **HTTP 404 `{"error":"API endpoint not found"}`** |

#### Conclusion
**Fix Verified** - Invalid payloads and unknown API paths always return clean, predictable JSON errors with zero server internals exposed.

---

### 4. Security Headers Verification Across API & Static Endpoints
#### Summary
| Field | Value |
|---|---|
| Issue Type | HTTP Security Header Hardening |
| Impact | Medium |
| Affected File | `server.ts:387`–`397` |
| Test Scenario | Live inspection of `GET /api/health`, `GET /api/config/public`, `GET /favicon.svg`, and `GET /` on `http://localhost:3000` |

#### Verification Output
- `X-Powered-By`: omitted (`null`)
- `X-Content-Type-Options`: `nosniff`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `Permissions-Policy`: `camera=(), microphone=(), geolocation=()`
- `Cross-Origin-Opener-Policy`: `same-origin-allow-popups`
- `X-Frame-Options`: omitted so AI Studio preview embedding remains intact
- `GET /favicon.svg`: `200 OK` (`image/svg+xml`)
