import { AuthFrame } from '@/components/AuthFrame';

/** Sign-in, invite and password pages sit outside the dashboard shell (A01, A23–A25). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthFrame>{children}</AuthFrame>;
}
