# Mtaani designs (exported)

Source of truth for **appearance and UX**. Exported on 2026-12-01 from the two claude.ai design canvases:

| Folder | Source canvas | Contents |
|---|---|---|
| `screens/` | "Mtaani — Product Design" (`claude.ai/artifact/Wi2M2iFURrrTYbFd9Hoytb`), page *0 · Clickable flow* | **104 single-screen frames**: `F-C01…F-C41` (customer), `F-S01…F-S26` (shop), `F-R01…F-R22` (rider), `F-A01…F-A15` (admin). **This numbering is canonical** in all plan docs. |
| `boards/` | same canvas, pages 1–7 | Brand direction, component library, states board (X1), journeys (J1), navigation (N1), PRD audit (Z1), and the multi-screen boards (C1–C7, S1–S4, R1–R3, A1–A12, F1–F3). |
| `prototypes/` | "Mtaani — App prototypes" (`claude.ai/artifact/GKtwoHihUfa9KAz2nn2jqR`) | Interactive click-through versions of the four apps. Secondary reference. |
| `mtaani.css` | shared stylesheet linked by every frame | Design tokens (colours, radii, type scale) and component classes. Feeds `packages/tokens`. |

Notes
- Board files use an **older screen numbering** (e.g. boards call "Area not served" C31; the frame is `F-C06`). Use the `F-*` numbers.
- Frames reference `./support.js` and a `/_blob/…` stylesheet from the canvas runtime; to view them locally, replace the blob link with `../mtaani.css`.
- Admin frames carry a "Sample data" badge: figures shown are illustrative and must never be hardcoded.
- Satoshi font files are **not** included in the export (only a Plus Jakarta Sans Google Fonts link). See open decision T-9.
