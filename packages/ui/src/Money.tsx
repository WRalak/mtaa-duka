import { formatKsh } from '@mtaani/domain';
import type { TypeVariant } from '@mtaani/tokens';
import { Text } from './Text';

/** "KSh 1,250", tabular and bold, everywhere. */
export function MoneyText({ ksh, variant = 'subhead' }: { ksh: number; variant?: TypeVariant }) {
  return (
    <Text variant={variant} tabular style={{ fontWeight: '800' }}>
      {formatKsh(ksh)}
    </Text>
  );
}
