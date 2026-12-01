import { OpsShell } from '@/components/OpsShell';

// Staff authentication (email + password + TOTP, AAL2) is added in slice A; until then this shell holds no data.
export default function OpsLayout({ children }: { children: React.ReactNode }) {
  return <OpsShell>{children}</OpsShell>;
}
