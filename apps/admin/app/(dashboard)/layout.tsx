import { OpsShell } from '@/components/OpsShell';

// Sidebar + top bar. Staff authentication (email + password + TOTP, AAL2) and the session that feeds the
// role-filtered navigation arrive in slice A; until then this shell holds no data.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <OpsShell>{children}</OpsShell>;
}
