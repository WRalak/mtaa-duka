# ADR 0003 · Independent deployment per app

- **Status:** accepted 2026-12-07 (H-1…H-10 approved by the owner). The worker is part of the backend deployable since [ADR 0004](0004-five-top-level-applications.md); everything else stands.
- **Context:** the monorepo organises code; it must not couple releases. A change to one app must not redeploy
  another, secrets must never reach clients, and production must follow staging
  ([proposal](../reviews/2026-12-07-deployment-architecture-proposal.md)).
- **Decision:**
  - Seven deployables (API, worker, admin, three apps, database), each with its own workflow triggered only by its
    own paths and the packages it uses, its own semantic version and tag prefix, its own configuration per environment.
  - API, worker and admin ship as container images built once per commit and promoted by digest from staging to
    production on Render, behind GitHub Environment approval by a second person.
  - Mobile apps ship with EAS: OTA updates when the native runtime fingerprint is unchanged, store builds otherwise,
    with environment-specific app ids, staged rollout in production, and an API version gate (426) for apps that must
    update.
  - Database changes ship on their own, expand → migrate → contract, production by approved dispatch after a backup check.
  - Admin configuration is read on the server at runtime (no `NEXT_PUBLIC_*`), so one image serves every environment.
  - Monitoring with Sentry (EU) and health checks that report the running commit.
- **Consequences:** more workflows to maintain; shared reusable workflows (`_container-release.yml`,
  `_mobile-release.yml`) keep them consistent. Moving off Render later changes only the deploy step.
  Guide: [DEPLOYMENT_GUIDE.md](../../operations/DEPLOYMENT_GUIDE.md).
