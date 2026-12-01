import { tailwindPreset } from '@mtaani/tokens/preset';
import type { Config } from 'tailwindcss';

export default {
  presets: [tailwindPreset as unknown as Partial<Config>],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
} satisfies Config;
