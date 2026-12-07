import { OpsShell } from '@/components/OpsShell';
import { roleLabel } from '@mtaani/permissions';
import { navFor } from '@/permissions/rbac';
import { requireStaffSession } from '@/services/session';
import { signOut } from './actions';

export const dynamic = 'force-dynamic';

/** Every dashboard page requires an active staff member with a verified authenticator (AAL2). */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const s = await requireStaffSession();
  const name = s.fullName ?? s.email ?? 'Staff';
  const initials = name.split(/[\s.@]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  return (
    <OpsShell groups={navFor(s.staffRole)} user={{ name, roleLabel: roleLabel(s.staffRole), initials }} signOut={signOut}>
      {children}
    </OpsShell>
  );
}
