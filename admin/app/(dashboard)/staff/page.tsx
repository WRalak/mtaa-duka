import { Badge } from '@/components/Badge';
import { PageHeader, Td, Th } from '@/components/PageHeader';
import { roleLabel } from '@mtaani/permissions';
import { apiFor, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';
import { MfaResetForm } from './forms';

const status = { invited: <Badge tone="warn">Invited</Badge>, active: <Badge tone="ok">Active</Badge>, suspended: <Badge tone="err">Suspended</Badge>, deactivated: <Badge>Deactivated</Badge> } as const;

/** Staff list (A15 staff panel). Super admins only (A15 matrix: manage staff & roles). */
export default async function StaffPage() {
  const s = await requireStaffSession();
  if (s.staffRole !== 'super_admin') redirect('/');
  const { items } = unwrap(await apiFor(s.accessToken).GET('/v1/admin/staff'));
  return (
    <>
      <PageHeader title="Staff" sub="Invites, role changes and access are recorded in the audit log">
        <Link href="/staff/invite" className="inline-flex h-10 items-center rounded-[10px] bg-green-700 px-3.5 text-sm font-bold text-white no-underline">Invite staff</Link>
      </PageHeader>
      <section className="overflow-x-auto rounded-[14px] border border-line bg-white">
        <table className="w-full min-w-[900px] border-collapse">
          <thead><tr><Th>Name</Th><Th>Role</Th><Th>Region</Th><Th>2FA</Th><Th>Status</Th><Th>Authenticator reset</Th></tr></thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.userId}>
                <Td><b>{m.fullName ?? '—'}</b><div className="text-xs text-ink-3">{m.email}</div></Td>
                <Td>{roleLabel(m.role)}</Td>
                <Td>{m.region ?? '—'}</Td>
                <Td>{m.mfaEnrolledAt ? <Badge tone="ok">On</Badge> : <Badge tone="warn">Must set up</Badge>}</Td>
                <Td>{status[m.status]}</Td>
                <Td>{m.status === 'active' && m.userId !== s.userId ? <MfaResetForm userId={m.userId} idemKey={randomUUID()} /> : <span className="text-xs text-ink-3">—</span>}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
