# SWORD — security, correctness and UX audit

**Scope:** source snapshot on `fix/audit-findings`, compared with GitHub `main` at merge commit `c8ef8613de9f1607d28e9ce4542e1ba2517018b9`. Vercel project/deployment metadata and Neon project/branch metadata were inspected. No production SQL, Telegram messages, secret values, or production writes were performed. Database-dependent effects are labeled as unverified.

## Verification performed

- `npm test`: passed, all 9 Node test files.
- `npm run lint` (TypeScript): passed.
- `npm run build`: passed without Vite warnings.
- `npm_config_registry=https://registry.npmjs.org npm exec --yes --package=bun -- bun audit`: passed; no vulnerabilities found in 293 locked packages.
- Vercel Preview deployment for the latest audit branch commit reached READY. Browser-level shop/admin flows and live upload readback were not exercised.
- PostgreSQL integration/API tests could not run: no local PostgreSQL client/server, Docker or Podman is available. The existing rules tests do not require a database.
- A direct Zod check confirmed that booking input accepts `2028-02-31`, `2027-13-01`, and a distant future date `2099-01-01`. A new regression test initially failed on impossible dates; after the fix it passes for booking and schedule exceptions, leap years and invalid months.

## Confirmed findings

| ID | Severity | Location | Reproduction / actual behavior | Expected behavior, impact and proposed fix |
|---|---|---|---|---|
| K1 | Critical (availability/data durability) — **implemented; Preview runtime verification pending** | `src/server/upload.ts` | Vercel uploads are written under `/tmp/sword-uploads`. This filesystem is ephemeral and instance-local. Source inspection only; no deployed upload was attempted. | Persist uploaded product media in an object store and keep a local development adapter. Configure and document credentials; existing files need a separate migration plan. |
| K2 | Critical (input correctness) — **fixed in this branch** | `src/shared/validation.ts` | Zod accepts impossible calendar dates such as `2028-02-31`; it only checks the string shape. The direct parse test above reproduced this. | Validate the actual calendar date, including leap years, before slot lookup/create/update. |
| Y1 | High (booking integrity) — **fixed in this branch; live DB integration pending** | `src/server/routes.ts` | Admin rescheduling now validates payload/date, schedule hours, breaks, exceptions, and slot availability inside a transaction while excluding the booking’s current slot. DB race behavior was not exercised. | Maintain the transaction and verify concurrent requests against an isolated PostgreSQL branch. |
| Y2 | High (abuse resistance) — **partially fixed** | `src/middleware/rateLimit.ts`; `src/server/app.ts` | Client IP now comes from Express `req.ip` under the existing one-proxy trust setting; a test verifies the helper does not take the leftmost raw forwarded header. The limiter remains process-local, so limits can reset across serverless instances. | Move counters to a shared store with expiry and verify against Vercel’s deployment topology. This requires choosing/provisioning a shared store and integration testing. |
| Y3 | High (booking policy) | `src/server/routes.ts` slot and booking endpoints; `src/shared/validation.ts:59` | Booking date schema has no maximum horizon; far-future dates pass schema validation. Slot results still depend on schedule data. | Add a configurable booking horizon and enforce it in slot listing and booking creation, with a documented admin control. |
| Y4 | High (duplicate writes) | `src/server/routes.ts:413-645` | Orders and bookings have no request idempotency key. Booking slot uniqueness helps prevent conflicting reservations, but it does not make a retried request return the original result; order retries can create multiple orders. | Accept/validate an idempotency key and persist it with a unique DB constraint; define replay behavior. Requires a Drizzle migration and DB integration tests. |
| Y5 | High (money bounds) | `src/db/schema.ts` order/product money columns; `src/server/routes.ts:413-508` | Order totals are calculated server-side, which is good, but bounded integer/range validation for aggregate totals was not found. Exact DB overflow behavior was not tested. | Define safe business limits and reject totals before insert; use a consistent integer/bigint range end to end. Confirm against actual PostgreSQL schema before migration. |
| Y6 | High (admin destructive actions) — **partially fixed** | `src/server/routes.ts`; `src/components/admin/CatalogTab.tsx` | Product deletion now requires confirmation; it remains a hard delete. Soft-delete/restore changes DB behavior and needs a Drizzle migration plus review of existing foreign keys. | Plan the data-preserving path after migration and foreign-key review. |
| Y7 | High (session revocation) | `src/server/routes.ts:741-749`; auth middleware | Logout clears the browser cookie but does not revoke a copied signed token. A user session version is checked, but it is not incremented on logout/password change in the inspected flow. | Increment a persisted per-user session version on security events and validate it in the request path. Schema and DB changes require integration tests. |
| Y8 | High (performance, partially improved) | `src/App.tsx`; product media paths | Non-home routes are lazy-loaded. The local production entry bundle is 349.8 KB (102.5 KB gzip), plus 49.3 KB CSS (9.7 KB gzip). Image transfer weight and LCP/CLS/INP were not measured; the homepage <1.5 MB budget is unverified and responsive image variants are not implemented. | Add verified WebP/AVIF variants and dimensions/srcset for real shop images, then measure Core Web Vitals on mobile. |
| Y9 | High (operator privacy) — **fixed in this branch** | `scripts/set-admin-password.mjs` | Admin email is now required as an argument; password input remains hidden. | Keep credentials out of source. |
| O1 | Medium (input consistency) — **fixed in this branch** | `src/shared/validation.ts` customer schemas | Both order and booking inputs normalize local Uzbek and international numbers to E.164 and reject invalid lengths/characters. Regression test passed. | Keep both flows on the shared phone schema. |
| O2 | Medium (API error shape) | `src/server/app.ts` middleware setup | No app-wide JSON error handler was found for malformed JSON or multipart upload errors. Express defaults can return HTML and incorrect status for API clients. | Map malformed JSON to 400 and payload/file size errors to 413 in a consistent JSON envelope; keep internal details out of responses. |
| O3 | Medium (API semantics) — **partially fixed in this branch** | `src/server/routes.ts` product DELETE | Product DELETE now returns 404 if the row was not found, and the admin UI asks for confirmation. Other update/delete handlers still need a systematic affected-row review. | Extend consistent 404 semantics to remaining resource handlers. |
| O4 | Medium (schedule integrity) — **fixed in this branch** | `src/shared/validation.ts` | Shared schemas validate calendar dates, start/end ordering, break containment, and closed/open exception combinations. Regression tests pass. | Retain shared validation on schedule writes. |
| O5 | Medium (state integrity) | `src/server/routes.ts:1082-1105,1390-1488` | Order/booking status is checked against the set of known values but not against allowed prior-to-next transitions. | Define and test explicit state transitions; return 409 for invalid transitions. Preserve existing business flow after documenting its valid transitions. |
| O6 | Medium (browser hardening) — **fixed in this branch** | `src/server/app.ts` | Express fingerprint is disabled. CSP, `X-Frame-Options: DENY`, and HSTS over HTTPS in production are configured; header behavior has regression tests. | Recheck CSP against all external image/font sources during browser verification. |
| O7 | Medium (transport security) — **fixed in source; live driver connection unverified** | `src/db/index.ts`; `src/db/ssl.ts` | `SQL_SSL=true` now enables certificate verification by default and can accept a configured PEM CA. Regression tests cover both behaviors. No app-side live PostgreSQL/TLS connection has been made. | Verify with the isolated Preview DB after Vercel applies its updated `DATABASE_URL`. |
| O8 | Medium (information disclosure) — **fixed in this branch** | `src/server/routes.ts:673-682` | Admin login response includes `missingEnvVar` and `configReason` details. | Return a generic user-facing error and log safe diagnostics server-side. |
| O9 | Medium (locale consistency) | locale/admin route and translation files | Public UI supports three locales; admin text includes a fixed English title and mixed translation coverage. Full screen-by-screen translation was not measured. | Define the admin locale policy and fill missing user-visible strings consistently. |
| O10 | Medium (stale cart data) | cart/checkout client flows and order route | Server order creation recalculates prices, which is a good protection. The cart can still display stale client-saved names/prices/stock before submit. | Refresh current product facts from the server before checkout and show changed/unavailable items clearly. |
| O11 | Medium (admin edit race) — **fixed in this branch** | `src/components/admin/CatalogTab.tsx:115-137` | Upload completion sets state using a captured `editingProd` object; edits made while the request is pending can be overwritten. | Use a functional state updater so the image update merges with the latest form state. |
| O12 | Medium (SEO/HTTP) | `src/context/StoreContext.tsx:119-164`; SPA route handling | Dynamic title, html lang and hreflang exist. Route-specific description/canonical/OG metadata was not found; SPA fallback does not provide a server-generated 404 status for unknown client routes. | Add localized route metadata and explicit not-found behavior/status without breaking Vercel routing. |
| O13 | Medium (accessibility) — **partially fixed** | `src/components/CartDrawer.tsx`; internal link handlers | Cart now closes with Escape, traps and restores focus; layout, product, admin, and home links preserve modifier-click. A manual screen-reader/browser pass remains. | Verify keyboard and screen-reader flow across the full storefront. |
| O14 | Medium (scale) | `src/server/routes.ts:208-259,889,1056,1336` | Public catalog and several admin lists load and filter unbounded result sets in application memory. | Add validated pagination and DB-side filtering/sorting with stable order. Preserve current default storefront behavior. |
| P1 | Low (maintenance) | `package.json`; `firebase-applet-config.json` | `@google/genai` has no source usage. Firebase config is present without active imports in this source snapshot. Existing schema comments refer to Firebase Auth. No code/config was removed because Firebase compatibility must be verified before removal. | Confirm external Firebase usage and deployed credentials, then remove only confirmed-unused package/config. |
| P2 | Low (maintainability) — **fixed in this branch** | `package.json`; `README.md` | Package is named `web-sword`; README documents setup, environment, tests, migrations, uploads and deployment. | Keep setup guidance current. |
| P3 | Low (audit trail) — **fixed in this branch** | `AUDIT.md` | This report is tracked and updated with implementation and verification status. | Keep it current. |

## Existing protections confirmed

- Order totals are calculated from database product data on the server (`src/server/routes.ts:413-508`).
- Booking creation checks current schedule/exception data and uses transactional slot-lock records; unique DB constraints are intended to prevent conflicting reservations (`src/server/routes.ts:540-645`). This was not concurrency-tested without PostgreSQL.
- Login uses Argon2id and signed HttpOnly cookie sessions; admin authorization checks user role/active state.
- Product image uploads validate image signatures and enforce a 5 MiB in-memory upload limit.

## Not verified / limits

No production credentials or real Telegram notifications were used. No database migration was applied. Vercel proxy behavior, Neon certificate chain, runtime rate-limit behavior across instances, concurrent booking races, deployed Core Web Vitals, and all browser/manual accessibility behavior require an isolated Preview or local PostgreSQL/browser environment.


## Fixes completed on `fix/audit-findings`

- **K1:** Vercel uploads now use a connected public Blob store; local development remains on disk. Missing Blob configuration fails closed. Regression test passed after demonstrating the previous `/tmp` fallback. Live upload/readback on Preview still needs a deployment.
- **K2:** shared real-calendar-date validation now applies to booking and schedule exception input. Regression test passed after demonstrating the failure first.
- **O8:** login errors expose only a generic temporary-unavailability message; safe configuration diagnostics remain in server logs.
- **O11:** product image upload now uses a functional React state update and merges with the latest form state.
- **Y1:** admin booking reschedule checks work hours, breaks, exceptions and availability transactionally.
- **Y9:** admin password utility takes its email as a command-line argument.
- **O1:** order and booking phone numbers normalize consistently to E.164.
- **O4:** schedule and exception schema checks enforce calendar and time ordering.
- **O2:** malformed JSON and multipart errors use safe JSON responses.
- **O3:** product DELETE returns 404 when missing and the admin confirms before deletion; broader missing-row handling remains open.
- **O6:** CSP, frame denial, production HTTPS HSTS, and `X-Powered-By` removal are tested.
- **O7:** SQL SSL verifies certificates by default, with an optional CA.
- **O13:** cart keyboard focus behavior and standard modified clicks are handled for primary internal navigation.
- The storefront now uses a light paper/steel palette, a three-question product finder, blade-size links, four-step booking, +998 phone mask, lazy page chunks, and a single-language admin panel.
- Rate limiting uses Express-resolved client IP, but the store remains in-memory (Y2 partial).

All 10 test files, TypeScript, production build and Bun dependency audit pass locally. Route splitting produces a 349.8 KB JS entry (102.5 KB gzip) and 49.3 KB CSS (9.7 KB gzip). The test branch `codex-audit-preview-isolated` was created from schema only and the Vercel Preview `DATABASE_URL` now points to it; no SQL was run. Live Neon integration, authenticated browser flows, actual image transfer budget, and Blob upload/readback remain unverified.


## Storage provisioned

The Vercel Blob store `web-sword-product-media` is connected to project `web-sword` in `dxb1`. Vercel reports `BLOB_READ_WRITE_TOKEN` configured for Production, Preview and Development. No secret value is recorded in this report. Live upload/readback on a Preview deployment remains unverified.
