export function PageHeader({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[26px] font-extrabold">{title}</h1>
        {sub ? <span className="text-[13px] text-ink-3">{sub}</span> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

export function Th({ children, right }: { children?: React.ReactNode; right?: boolean }) {
  return <th className={`border-b border-line bg-[#FBFAF6] px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-[.06em] text-ink-3 ${right ? 'text-right' : 'text-left'}`}>{children}</th>;
}
export function Td({ children, right, className = '' }: { children?: React.ReactNode; right?: boolean; className?: string }) {
  return <td className={`border-b border-line-2 px-3.5 py-3 align-middle text-sm ${right ? 'text-right' : ''} ${className}`}>{children}</td>;
}
