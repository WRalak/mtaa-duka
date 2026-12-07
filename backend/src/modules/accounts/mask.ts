/** Shows enough of an account id to match a support ticket, not enough to look the person up elsewhere. */
export function maskUserId(id: string): string {
  return `${id.slice(0, 8)}…`;
}
