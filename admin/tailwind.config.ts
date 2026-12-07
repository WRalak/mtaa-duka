import { tailwindPreset } from '@mtaani/design-system/preset';
import type { Config } from 'tailwindcss';

export default {
  presets: [tailwindPreset as unknown as Partial<Config>],
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
} satisfies Config;
