import { formatKsh } from '@mtaani/shared-utils';
import type { TypeVariant } from '../tokens';
import { Text } from './Text';

/** "KSh 1,250", tabular and bold, everywhere. */
export function MoneyText({ ksh, variant = 'subhead' }: { ksh: number; variant?: TypeVariant }) {
  return (
    <Text variant={variant} tabular weight={800}>
      {formatKsh(ksh)}
    </Text>
  );
}
