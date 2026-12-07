/** Route → design screen IDs (docs/product/screen-register.md). */
export const routeScreens = {
  "index": "C07 (C06 when outside every active service area)",
  "orders": "C29",
  "help": "C33",
  "me": "C38",
  "request/index": "C08–C11",
  "quotes/[requestId]/index": "C12–C16",
  "checkout/[orderId]/index": "C17–C22",
  "track/[orderId]/index": "C23–C28",
  "(auth)": "C01–C04",
  "location": "C05",
  "estate": "CP-1 (pending design)",
  "me/phone": "C42",
  "me/phone-code": "C43",
  "me/privacy": "C44–C46 (CP-13)",
  "legal": "C47 (CP-14)"
} as const;
