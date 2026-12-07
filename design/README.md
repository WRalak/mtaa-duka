# Mtaani designs (exported)

Source of truth for **appearance and UX**. Exported on 2026-12-01 from the two claude.ai design canvases (product design canvas now at version 45, including the approved-decision updates listed in `docs/decisions/DECISION_REGISTER.md`):

| Folder | Source canvas | Contents |
|---|---|---|
| `screens/` | "Mtaani — Product Design" (`claude.ai/artifact/Wi2M2iFURrrTYbFd9Hoytb`), page *0 · Clickable flow* | **110 single-screen frames**: `F-C01…F-C41` (customer), `F-S01…F-S26` (shop), `F-R01…F-R22` (rider), `F-A01…F-A21` (admin; A16–A21 added 2026-12-01). **This numbering is canonical (D-1)**; see `docs/product/screen-register.md`. |
| `boards/` | same canvas, pages 1–7 | Brand direction, component library, states board (X1), journeys (J1), navigation (N1), PRD audit (Z1), and the multi-screen boards (C1–C7, S1–S4, R1–R3, A1–A12, F1–F3). |
| `prototypes/` | "Mtaani — App prototypes" (`claude.ai/artifact/GKtwoHihUfa9KAz2nn2jqR`) | Interactive click-through versions of the four apps. Secondary reference. |
| `mtaani.css` | shared stylesheet linked by every frame | Design tokens (colours, radii, type scale) and component classes. Feeds `packages/design-system`. |

Notes
- Board files use an **older screen numbering** (e.g. boards call "Area not served" C31; the frame is `F-C06`). Use the `F-*` numbers.
- Frames reference `./support.js` and a `/_blob/…` stylesheet from the canvas runtime; to view them locally, replace the blob link with `../mtaani.css`.
- Admin frames carry a "Sample data" badge: figures shown are illustrative and must never be hardcoded.
- Satoshi font files are **not** included in the export. The owner will supply them (D-12); the apps use no substitute font. The frames' Plus Jakarta Sans link is a canvas preview fallback only.
- The interactive prototypes in `prototypes/` were not updated for the 2026-12-01 decisions.
