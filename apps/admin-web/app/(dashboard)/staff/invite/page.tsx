import { Badge } from '@/components/Badge';
import { PageHeader, Td, Th } from '@/components/PageHeader';
import { roleLabel } from '@mtaani/permissions';
import { apiFor, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import { formatWhenEat } from '@mtaani/shared-utils';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';
import { revokeInvite } from '../actions';
import { InviteForm } from '../forms';

/** A22 Invite staff. */
export default async function InviteStaffPage() {
  const s = await requireStaffSession();
  if (s.staffRole !== 'super_admin') redirect('/');
  const { items } = unwrap(await apiFor(s.accessToken).GET('/v1/admin/staff/invites'));
  return (
    <>
      <Link href="/staff" className="text-xs font-bold text-green-700">← Staff</Link>
      <PageHeader title="Invite staff" sub="Only Super admins invite staff and assign roles. Invites, role changes and access are recorded in the audit log" />
      <InviteForm idemKey={randomUUID()} />
      <section className="overflow-x-auto rounded-[14px] border border-line bg-white">
        <header className="border-b border-line-2 px-[18px] py-3.5"><h3 className="m-0 text-[15px] font-bold">Invites not yet accepted</h3></header>
        <table className="w-full min-w-[760px] border-collapse">
          <thead><tr><Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>Sent</Th><Th>Status</Th><Th /></tr></thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.userId}>
                <Td><b>{m.fullName}</b></Td><Td>{m.email}</Td><Td>{roleLabel(m.role)}</Td>
                <Td>{m.invitedAt ? formatWhenEat(new Date(m.invitedAt)) : '—'}</Td>
                <Td><Badge tone="warn">Waiting</Badge></Td>
                <Td><form action={revokeInvite}><input type="hidden" name="userId" value={m.userId} /><button className="text-xs font-bold text-err">Revoke</button></form></Td>
              </tr>
            ))}
            {items.length === 0 ? <tr><Td className="text-ink-3">No pending invites.</Td></tr> : null}
          </tbody>
        </table>
      </section>
    </>
  );
}
