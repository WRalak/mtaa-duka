import { NotBuilt } from '@/components/NotBuilt';
import { opsNav } from '@mtaani/ui-web';

export default function DashboardPage() {
  return <NotBuilt item={opsNav[0]!.items[0]!} />;
}
