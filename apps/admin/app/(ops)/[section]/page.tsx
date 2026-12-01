import { NotBuilt } from '@/components/NotBuilt';
import { opsNav } from '@mtaani/ui-web';
import { notFound } from 'next/navigation';

const items = opsNav.flatMap((g) => g.items).filter((i) => i.href !== '/');

export function generateStaticParams() {
  return items.map((i) => ({ section: i.href.slice(1) }));
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const item = items.find((i) => i.href === `/${section}`);
  if (!item) notFound();
  return <NotBuilt item={item} />;
}
