import { tailwindPreset } from '@mtaani/design-system/preset';
import type { Config } from 'tailwindcss';

// One preset for every app (packages/tokens). Shared RN components in packages/ui use these classes too.
export default {
  presets: [require('nativewind/preset'), tailwindPreset as unknown as Partial<Config>],
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', '../../packages/design-system/src/native/**/*.{ts,tsx}', '../../packages/auth/src/**/*.{ts,tsx}'],
} satisfies Config;
