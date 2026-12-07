/** Route → design screen IDs (docs/product/screen-register.md). */
export const routeScreens = {
  "index": "R03",
  "earnings": "R17",
  "me": "R19",
  "job/[id]/index": "R05–R16",
  "support/index": "R20",
  "(auth)": "R01–R02, R23–R24",
  "me/privacy": "R25–R27 (rider equivalent of CP-13)",
  "legal": "C47 (CP-14, shared)"
} as const;
