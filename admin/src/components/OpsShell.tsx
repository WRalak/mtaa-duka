'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavGroup } from './nav';
import { Sidebar } from './Sidebar';

export interface ShellUser {
  name: string;
  roleLabel: string;
  initials: string;
}

export function OpsShell({ children, groups, user, signOut }: { children: React.ReactNode; groups: NavGroup[]; user: ShellUser; signOut: () => Promise<void> }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-wrap items-stretch bg-bg">
      <Sidebar activeHref={pathname} groups={groups} LinkComponent={Link} />
      <main className="flex min-w-0 flex-[999_1_560px] flex-col">
        <div className="flex flex-wrap items-center gap-4 border-b border-line bg-white px-7 py-3.5">
          <span className="flex-1" />
          {/* Real state: payments run behind a flag until legal and Safaricom sign-off (D-17). */}
          <span className="inline-flex h-7 items-center rounded-full bg-warn-bg px-3 text-xs font-bold text-warn">Payments: sandbox only</span>
          <Link href="/account/security" className="flex items-center gap-2 no-underline text-ink" aria-label="My security">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-xs font-extrabold text-green-800">{user.initials}</span>
            <span className="flex flex-col"><b className="text-[13px]">{user.name}</b><span className="text-xs text-ink-3">{user.roleLabel}</span></span>
          </Link>
          <form action={signOut}><button type="submit" className="text-xs font-bold text-green-700">Sign out</button></form>
        </div>
        <div className="flex flex-col gap-5 px-7 pb-10 pt-6">{children}</div>
      </main>
    </div>
  );
}
