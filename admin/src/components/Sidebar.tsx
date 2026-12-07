import { Logo } from './Logo';
import { opsNav, type NavGroup } from './nav';

/**
 * Mtaani Ops sidebar (`.side` / `.sl` in docs/design/mtaani.css). Counts are not shown until their APIs exist:
 * the numbers on the frames are sample data.
 */
export function Sidebar({
  activeHref,
  groups = opsNav,
  LinkComponent = 'a',
}: {
  activeHref: string;
  groups?: NavGroup[];
  LinkComponent?: React.ElementType;
}) {
  return (
    <nav
      aria-label="Main"
      className="flex w-60 shrink-0 flex-col gap-1 bg-green-900 px-3.5 py-5 text-[#D7E6DE]"
    >
      <div className="flex items-center gap-2.5 px-2.5 pb-2.5 pt-1">
        <Logo />
        <b className="text-lg text-white">
          mtaani <span className="font-medium text-[#8FB3A2]">ops</span>
        </b>
      </div>
      {groups.map((g) => (
        <div key={g.group} className="flex flex-col gap-1">
          <div className="px-2.5 pb-1.5 pt-3.5 text-[11px] font-bold uppercase tracking-[.1em] text-[#8FB3A2]">
            {g.group}
          </div>
          {g.items.map((it) => {
            const on = it.href === '/' ? activeHref === '/' : activeHref === it.href || activeHref.startsWith(`${it.href}/`);
            return (
              <LinkComponent
                key={it.label}
                href={it.href}
                aria-current={on ? 'page' : undefined}
                className={`flex h-[38px] items-center gap-2.5 rounded-[10px] px-2.5 text-sm font-semibold no-underline ${on ? 'bg-white/[.12] text-white' : 'text-[#D7E6DE] hover:bg-white/[.06]'}`}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: it.iconPaths }}
                />
                {it.label}
              </LinkComponent>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
