import { formatKsh } from '@mtaani/shared-utils';

export function Panel({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col rounded-[14px] border border-line bg-white">
      <header className="flex items-center gap-3 border-b border-line-2 px-[18px] py-3.5">
        <h3 className="m-0 flex-1 text-[15px] font-bold">{title}</h3>
        {aside}
      </header>
      {children}
    </section>
  );
}

export function KpiCard({
  label,
  value,
  note,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[14px] border border-line bg-white p-4">
      <span className="text-[13px] text-ink-3">{label}</span>
      <span className="text-[28px] font-extrabold tracking-[-.02em] tabular-nums">{value}</span>
      {note ? <span className="text-xs text-ink-3">{note}</span> : null}
    </div>
  );
}

/** Money is always tabular, bold and "KSh 1,250". */
export function Money({ ksh }: { ksh: number }) {
  return <b className="font-extrabold tabular-nums">{formatKsh(ksh)}</b>;
}
