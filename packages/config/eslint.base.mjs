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
      'no-restricted-globals': ['error', { name: 'parseFloat', message: 'Use @mtaani/shared-utils money helpers (integer KSh).' }],
    },
  },
  // CommonJS config helpers (Expo and Jest load these with require).
  { files: ['**/*.cjs'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
  { files: ['**/jest*.setup.cjs', 'apps/*-mobile/tests/**'], languageOptions: { globals: { ...globals.jest } } },
  // Deployment boundaries: client code (mobile apps, their shared packages, admin browser code) can't reach server-only
  // code or secrets. Each deployable stays independent: no app imports another app.
  {
    files: ['apps/customer-mobile/**', 'apps/shop-mobile/**', 'apps/rider-mobile/**', 'packages/auth/**', 'packages/design-system/src/native/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['**/apps/*', '**/apps/*/**'], message: 'Apps never import another app; share code through packages/.' },
          { group: ['pg', 'ioredis', 'bullmq', 'node:*', 'server-only', '@mtaani/supabase/testing', '@sentry/node'], message: 'Server-only module in a mobile bundle.' },
        ],
      }],
      'no-restricted-syntax': ['error', {
        selector: "MemberExpression[object.object.name='process'][object.property.name='env'][property.name!=/^(EXPO_PUBLIC_|NODE_ENV$)/]",
        message: 'Mobile apps may read only EXPO_PUBLIC_* variables; anything else is either missing at runtime or a leaked secret.',
      }],
    },
  },
  {
    files: ['apps/admin-web/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['**/apps/*', '**/apps/*/**'], message: 'Apps never import another app; share code through packages/.' },
          { group: ['pg', 'ioredis', 'bullmq', '@mtaani/supabase/testing'], message: 'The admin talks to the API, never to the database directly.' },
        ],
      }],
      'no-restricted-syntax': ['error', {
        selector: "MemberExpression[object.object.name='process'][object.property.name='env'][property.name=/^NEXT_PUBLIC_/]",
        message: 'The admin reads configuration on the server at runtime (src/utils/env.ts): NEXT_PUBLIC_* would be baked into the build.',
      }],
    },
  },
  {
    files: ['apps/api/**', 'apps/worker/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: ['**/apps/*', '**/apps/*/**', '@mtaani/design-system/native', '@mtaani/auth'], message: 'Server deployables import only server-safe packages; never another app.' }],
      }],
    },
  },
);
