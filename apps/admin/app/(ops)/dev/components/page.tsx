import { Badge, KpiCard, Money, Panel, RiskBadge } from '@mtaani/ui-web';

/** Component gallery for design review. Values are illustrative and never shown on a real page. */
export default function ComponentsPage() {
  return (
    <>
      <h1 className="m-0 text-[26px] font-extrabold">Component gallery</h1>
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="KPI card" value={<Money ksh={223000} />} note="Tabular money" />
      </div>
      <Panel title="Badges">
        <div className="flex flex-wrap gap-2 px-[18px] py-4">
          <Badge tone="ok">Approved</Badge>
          <Badge tone="warn">Pending</Badge>
          <Badge tone="err">Rejected</Badge>
          <Badge tone="info">Info</Badge>
          <Badge>Neutral</Badge>
          <RiskBadge level="low" />
          <RiskBadge level="medium" />
          <RiskBadge level="high" score={81} />
          <RiskBadge level="critical" score={94} />
        </div>
      </Panel>
    </>
  );
}
