import { Badge } from '@/components/Badge';
import { PageHeader, Td, Th } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { roleLabel } from '@mtaani/permissions';
import { apiFor, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import { formatWhenEat } from '@mtaani/shared-utils';
import Link from 'next/link';
import { endSession, signOutOthers } from './actions';

const device = (ua: string | null) => {
  if (!ua) return 'Unknown device';
  const b = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /Windows/.test(ua) ? 'Windows' : /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${b} · ${os}` : b;
};

/** A26 My security. */
export default async function MySecurityPage() {
  const s = await requireStaffSession();
  const v = unwrap(await apiFor(s.accessToken).GET('/v1/staff/me/security'));
  return (
    <>
      <PageHeader title="My security" sub={`${s.fullName ?? ''} · ${s.email ?? ''}`} />
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-4">
          <Panel title="Signed-in sessions">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse">
                <thead><tr><Th>Device</Th><Th>Where</Th><Th>Signed in</Th><Th>Last active</Th><Th /></tr></thead>
                <tbody>
                  {v.sessions.map((x) => (
                    <tr key={x.id} className={x.current ? 'bg-[#FFFBEB]' : ''}>
                      <Td><b>{device(x.userAgent)}</b> {x.current ? <Badge tone="ok">This session</Badge> : null}</Td>
                      <Td>{x.ip ?? '—'}</Td>
                      <Td>{formatWhenEat(new Date(x.createdAt))}</Td>
                      <Td>{x.lastActiveAt ? formatWhenEat(new Date(x.lastActiveAt)) : '—'}</Td>
                      <Td>{x.current ? '—' : <form action={endSession}><input type="hidden" name="id" value={x.id} /><button className="h-8 rounded-[10px] border-[1.5px] border-green-700 px-3 text-xs font-bold text-green-700">Sign out</button></form>}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-[18px] py-4">
              <span className="text-xs text-ink-3">Sessions end after 30 minutes without activity.</span>
              <form action={signOutOthers}><button className="h-10 rounded-[10px] border-[1.5px] border-green-700 px-3.5 text-sm font-bold text-green-700">Sign out all other sessions</button></form>
            </div>
          </Panel>
          <Panel title="Recent sign-ins">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse">
                <thead><tr><Th>When</Th><Th>Event</Th><Th>Where</Th></tr></thead>
                <tbody>
                  {v.signIns.map((e, i) => (
                    <tr key={i}><Td>{formatWhenEat(new Date(e.at))}</Td><Td>{e.action === 'login' ? <Badge tone="ok">Signed in</Badge> : <Badge>{e.action.replaceAll('_', ' ')}</Badge>}</Td><Td>{e.ip ?? '—'}</Td></tr>
                  ))}
                  {v.signIns.length === 0 ? <tr><Td className="text-ink-3">No sign-ins recorded yet.</Td></tr> : null}
                </tbody>
              </table>
            </div>
            <p className="m-0 px-[18px] py-4 text-xs text-ink-3">Don’t recognise one? Sign out everywhere, change your password and tell a Super admin.</p>
          </Panel>
        </div>
        <div className="flex min-w-0 max-w-[420px] flex-[1_1_340px] flex-col gap-4">
          <Panel title="Password">
            <div className="flex flex-col gap-3 px-[18px] py-4 text-sm">
              <Link href="/reset-password" className="inline-flex h-10 w-fit items-center rounded-[10px] border-[1.5px] border-green-700 px-3.5 text-sm font-bold text-green-700 no-underline">Change password</Link>
            </div>
          </Panel>
          <Panel title="Authenticator">
            <div className="flex flex-col gap-3 px-[18px] py-4 text-sm">
              <div className="flex justify-between"><span className="text-xs text-ink-3">Status</span>{v.authenticator.enrolled ? <Badge tone="ok">On</Badge> : <Badge tone="warn">Not set up</Badge>}</div>
              <div className="flex justify-between"><span className="text-xs text-ink-3">Set up</span><span>{v.authenticator.since ? formatWhenEat(new Date(v.authenticator.since)) : '—'}</span></div>
              <span className="text-xs text-ink-3">Lost your phone? Ask a Super admin: they request a reset and another Super admin approves it.</span>
            </div>
          </Panel>
          <Panel title="Your access">
            <div className="flex flex-col gap-3 px-[18px] py-4 text-sm">
              <div className="flex justify-between"><span className="text-xs text-ink-3">Role</span><span>{roleLabel(v.access.role)}</span></div>
              <div className="flex justify-between"><span className="text-xs text-ink-3">Region</span><span>{v.access.region ?? '—'}</span></div>
              <span className="text-xs text-ink-3">Role changes are made by a Super admin and recorded in the audit log.</span>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
