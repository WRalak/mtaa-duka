/** Sign-in, invite and password pages sit outside the dashboard shell (A01, A23–A25 layout). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-screen flex-col items-start justify-center gap-5 bg-bg p-6">{children}</main>;
}
