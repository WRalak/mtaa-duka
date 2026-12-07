/** Route → design screen IDs (docs/product/screen-register.md). */
export const routeScreens = {
  "index": "S04",
  "orders": "S14",
  "money": "S16",
  "shop": "S21",
  "request/[id]/index": "S07–S10",
  "order/[id]/index": "S11–S13",
  "payout/index": "S23–S24",
  "(auth)": "S01–S03",
  "shop/privacy": "S27–S29 (shop equivalent of CP-13)",
  "legal": "C47 (CP-14, shared)"
} as const;
