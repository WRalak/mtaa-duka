/** Route → design screen IDs (docs/spec/01-screen-register.md). */
export const routeScreens = {
  "index": "C07",
  "orders": "C29",
  "help": "C33",
  "me": "C38",
  "request/index": "C08–C11",
  "quotes/[requestId]/index": "C12–C16",
  "checkout/[orderId]/index": "C17–C22",
  "track/[orderId]/index": "C23–C28",
  "(auth)": "C01–C06"
} as const;
