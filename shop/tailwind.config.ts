import { tailwindPreset } from '@mtaani/design-system/preset';
import type { Config } from 'tailwindcss';

// One preset for every app (shared/design-system). Shared RN components in shared/design-system/src/native use these classes too.
export default {
  presets: [require('nativewind/preset'), tailwindPreset as unknown as Partial<Config>],
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', '../shared/design-system/src/native/**/*.{ts,tsx}', '../shared/auth/src/**/*.{ts,tsx}'],
} satisfies Config;
