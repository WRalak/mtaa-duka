import type { NavItem } from '@mtaani/ui-web';
import { Panel } from '@mtaani/ui-web';

/** Placeholder for navigation scaffolding only. Each page is built in its slice from the approved frame. */
export function NotBuilt({ item }: { item: NavItem }) {
  return (
    <>
      <h1 className="m-0 text-[26px] font-extrabold">{item.label}</h1>
      <Panel title={`Screen ${item.screen} · not built yet`}>
        <p className="m-0 px-[18px] py-4 text-sm text-ink-2">
          This page is built in slice {item.slice}, against the approved design{' '}
          <code>design/screens/F-{item.screen}.dc.html</code>.
        </p>
      </Panel>
    </>
  );
}
