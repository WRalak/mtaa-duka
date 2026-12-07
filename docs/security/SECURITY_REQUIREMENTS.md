# Security requirements

What every change must keep true. Data protection and hosting: [hosting-data-protection.md](hosting-data-protection.md).
Identity and roles: [AUTHENTICATION_AND_PERMISSIONS.md](AUTHENTICATION_AND_PERMISSIONS.md).

## Non-negotiables

1. **The backend decides.** Amounts, payment status, roles and payout instructions from a client are never trusted.
   Every business and financial write goes through the API.
2. **No client writes money.** Mobile and browser clients never write to ledger, payment, hold, float or payout
   tables (RLS denies it; there are no client write policies).
3. **No server secrets in clients.** The service-role key, database URLs, SMS, M-Pesa and maps server keys exist only
   in the API's (and, for database/Redis, the worker's) server environment. Mobile apps receive only `EXPO_PUBLIC_*`
   values; the admin reads its configuration on the server and has no `NEXT_PUBLIC_*` variables.
   Enforced by: ESLint boundary rules, `scripts/ci/src/scan-client-bundles.mjs` on every admin and mobile build.
4. **No secrets in git.** Templates (`.env.example`) only; real values live in Render, EAS, Supabase and GitHub
   Environment secret stores, per environment.
5. **Real money stays off** until legal and Safaricom sign-off (D-17): `payments.mode` is sandbox, and production
   mode is refused unless both sign-off references are recorded.
6. **History is immutable.** Audit log and consents are append-only and the audit log is hash-chained. Published
   configuration is never changed in place. Financial records (Slice D) are double-entry and append-only.
7. **Maker-checker** for every sensitive action; nobody approves their own request.
8. **Idempotency** on every money, claim, payout and decision request.

## Controls in place

| Area | Control |
|---|---|
| Authentication | Supabase JWT verified by the API; staff need an active staff record and AAL2 (TOTP) on every request |
| Authorisation | RBAC middleware + shared permission map; RLS deny-by-default; API reads user data under the user's RLS scope as a second line of defence |
| Transport | HTTPS only (HSTS on admin and API); TLS to Supabase and Redis |
| Browser | Admin: per-request nonce Content Security Policy, `frame-ancestors 'none'`, secure same-site session cookies; helmet on the API |
| Input | Zod validation on every request body, query and parameter; size limits on JSON bodies |
| Abuse | Per-IP and per-user rate limits (Redis); SMS code send and verify limits in Supabase; device lock after 3 wrong codes |
| Logging | Request ids everywhere; phone numbers masked; tokens, cookies and secrets redacted; no request bodies in error tracking |
| Error tracking | Sentry (EU), user data collection off, phones masked and query strings stripped before sending |
| Containers | Non-root user, production dependencies only, health-checked, built from the pruned workspace |
| Releases | Production deploys need a second person's approval in GitHub (self-review prevented); the same image that ran on staging is promoted |
| Database changes | Migration rules checked in CI; production migrations only by approved dispatch after a backup/PITR check |
| Dependencies | Lockfile with frozen installs in CI; image SBOM and provenance attestations; `security.yml` fails on any production advisory and on high/critical anywhere (`pnpm audit`); Dependabot weekly for npm, Actions and Docker |
| Static analysis | CodeQL `security-extended` on every pull request, push and weekly |
| Secret scanning | gitleaks over the full git history in CI; GitHub secret scanning with push protection; GitGuardian |
| Container scanning | Trivy on every built image: a fixable HIGH or CRITICAL vulnerability or a secret in the image stops the release before staging. Run stages apply OS security updates and carry no npm, corepack or yarn |
| Outbound calls | `backend/src/integrations/http`: timeout on every attempt, retries only where repeating is safe, circuit breaker per provider |
| Mobile permissions | Allowlisted per app and blocked otherwise (no background location, camera, storage or overlay); asserted by tests |

## Still to do (tracked in the decision register)

- Daraja callback protection (IP allow-list + server-side status query) and reconciliation — Slice D.
- Penetration test before production money movement (D-17 gate).
- Backup restore drill on staging before launch.
- Mobile error tracking (`@sentry/react-native`) before the first store release.
- Data protection impact assessment and processor agreements (KDPA review, [hosting-data-protection.md](hosting-data-protection.md)).
