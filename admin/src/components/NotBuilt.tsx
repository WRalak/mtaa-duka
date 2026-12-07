import { Panel } from './Panel';

/** Placeholder for navigation scaffolding only. Each page is built in its slice from the approved frame. */
export function NotBuilt({ screen, title, slice }: { screen: string; title: string; slice: string }) {
  return (
    <>
      <h1 className="m-0 text-[26px] font-extrabold">{title}</h1>
      <Panel title={`Screen ${screen} · not built yet`}>
        <p className="m-0 px-[18px] py-4 text-sm text-ink-2">
          This page is built in slice {slice}, against the approved design <code>docs/design/screens/F-{screen}.dc.html</code>.
        </p>
      </Panel>
    </>
  );
}
