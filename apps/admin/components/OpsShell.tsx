'use client';
import { Sidebar } from '@mtaani/ui-web';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function OpsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-wrap items-stretch bg-bg">
      <Sidebar activeHref={pathname} LinkComponent={Link} />
      <main className="flex min-w-0 flex-[999_1_560px] flex-col">
        <div className="flex flex-wrap items-center gap-4 border-b border-line bg-white px-7 py-3.5">
          <span className="flex-1" />
          {/* Real state, not sample data: payments run behind a flag until legal and Safaricom sign-off (D-17). */}
          <span className="inline-flex h-7 items-center rounded-full bg-warn-bg px-3 text-xs font-bold text-warn">
            Payments: sandbox only
          </span>
        </div>
        <div className="flex flex-col gap-5 px-7 pb-10 pt-6">{children}</div>
      </main>
    </div>
  );
}
