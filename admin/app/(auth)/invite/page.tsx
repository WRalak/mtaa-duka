import { roleLabel } from '@mtaani/permissions';
import { apiFor, ApiError, unwrap } from '@/services/api';
import { requireSignedIn } from '@/services/session';
import { Notice } from '@/components/forms';
import { CreatePassword } from './CreatePassword';

export const dynamic = 'force-dynamic';

/** A23 Accept invite: step 1 of 2, create a password. */
export default async function InvitePage() {
  const { accessToken } = await requireSignedIn();
  let invite: { fullName: string | null; email: string | null; role: Parameters<typeof roleLabel>[0]; region: string | null; invitedBy: string | null } | null = null;
  let problem: string | null = null;
  try {
    invite = unwrap(await apiFor(accessToken).GET('/v1/staff/me/invitation'));
  } catch (e) {
    problem = e instanceof ApiError ? e.message : 'This invitation could not be loaded.';
  }
  return (
    <>
      <span className="self-start rounded-md bg-[#EEEBE3] px-2 py-0.5 text-[11px] font-bold text-ink-2">Step 1 of 2 · Create password</span>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-[28px] font-extrabold">Welcome to Mtaani Ops</h2>
        {invite ? (
          <span className="text-[13px] text-ink-3">
            {invite.invitedBy ?? 'A Super admin'} invited you as <b className="text-ink">{roleLabel(invite.role)}</b>
            {invite.region ? ` · ${invite.region}` : ''}.
          </span>
        ) : null}
      </div>
      {problem ? <Notice tone="err" title="This invite link has expired or was already used.">Ask a Super admin to send a new one.</Notice> : <CreatePassword email={invite?.email ?? ''} />}
      <span className="text-xs text-ink-3">Invite links work once and expire after 24 hours.</span>
    </>
  );
}
