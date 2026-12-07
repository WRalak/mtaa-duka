# ADR 0002 · Repository structure aligned with the owner's brief

- **Status:** accepted 2026-12-07 (Q-1…Q-8 approved by the owner). Supersedes the layout parts of ADR 0001. Folder names superseded by [ADR 0004](0004-five-top-level-applications.md) the same day.
- **Context:** the owner's architecture brief named a tree (`apps/*-mobile`, `admin-web`, `packages/validation`,
  `shared-utils`, `permissions`, `auth`, `constants`, `design-system`, `infrastructure/`, `docs/` sections and 14
  named documents). The repository had the same responsibilities under other names
  ([inspection](../reviews/2026-12-07-architecture-inspection.md)).
- **Decision:** adopt the names in one mechanical change with all tests green before and after:
  apps renamed; `schemas` → `validation`; `utils` → `shared-utils`; `tokens` + `ui` → `design-system`
  (`tokens`, `preset`, `native`); mobile sign-in → `auth`; new `permissions` (one source for API and admin) and
  `constants`; `supabase/` → `infrastructure/supabase`; `infra/` → `infrastructure/` and `scripts/`; API folders
  `common/`, `database/`, `integrations/`, `routes/`; modules renamed (`order-orchestration`, `fraud`, `audit-logs`,
  `administration`); docs re-filed into the brief's sections.
- **Kept on purpose:** `apps/worker` as its own process (Q-2); shared request/response schemas in
  `packages/validation` rather than per module; readable SQL copies drift-tested against migrations (ADR 0001).
- **Consequences:** paths in older reviews and ADR 0001 describe the tree at their date. Current layout:
  [PROJECT_STRUCTURE.md](../../architecture/PROJECT_STRUCTURE.md).
