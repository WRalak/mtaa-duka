# Satoshi font files (awaiting owner)

Decision D-12: Satoshi is the required brand typeface. The owner supplies the original files.

Place these files here, then run `pnpm --filter @mtaani/design-system fonts:sync`:

- `Satoshi-Regular.otf` (400)
- `Satoshi-Medium.otf` (500)
- `Satoshi-Bold.otf` (700)
- `Satoshi-Black.otf` (used where the designs specify weight 800 — open item A-3)
- For the admin web app, `.woff2` versions of the same weights.

Font binaries are git-ignored until the licence for committing them is confirmed (open item A-2).
Until then all apps use the platform system font as a temporary development fallback, and typography is not signed off.
