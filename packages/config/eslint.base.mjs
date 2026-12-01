import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

/** Shared ESLint flat config for every workspace. */
export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**', '**/dist/**', '**/.next/**', '**/.expo/**', 'design/**', 'docs/**',
      'packages/api-client/src/schema.d.ts', '**/nativewind-env.d.ts', '**/*.config.*', '**/babel.config.js', '**/metro.config.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Money must never be a float; flag direct parseFloat use outside the money module.
      'no-restricted-globals': ['error', { name: 'parseFloat', message: 'Use @mtaani/domain money helpers (integer KSh).' }],
    },
  },
);
