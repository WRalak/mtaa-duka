import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

const APPS = ['customer', 'shop', 'rider', 'admin', 'backend'];
/** Each of the five applications deploys on its own: it never imports another application's code. */
const otherApps = (self) => {
  const others = APPS.filter((a) => a !== self).join('|');
  return {
    regex: `^((\\.\\./)+|@mtaani/)(${others})(/|$)`,
    message: 'Applications never import another application; share code through shared/.',
  };
};
const appFiles = (app) => [`${app}/**`];

/** Shared ESLint flat config for every workspace. */
export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**', '**/dist/**', '**/.next/**', '**/.expo/**', 'docs/**',
      'shared/api-client/src/schema.d.ts', '**/nativewind-env.d.ts', '**/*.config.*', '**/babel.config.js', '**/metro.config.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Money must never be a float; flag direct parseFloat use outside the money module.
      'no-restricted-globals': ['error', { name: 'parseFloat', message: 'Use @mtaani/utils money helpers (integer KSh).' }],
    },
  },
  // CommonJS config helpers (Expo and Jest load these with require).
  { files: ['**/*.cjs'], rules: { '@typescript-eslint/no-require-imports': 'off' } },
  { files: ['**/jest*.setup.cjs', '{customer,shop,rider}/tests/**'], languageOptions: { globals: { ...globals.jest } } },
  // Deployment boundaries: client code (mobile apps, their shared packages, admin browser code) can't reach server-only
  // code or secrets. Each deployable stays independent: no app imports another app.
  ...['customer', 'shop', 'rider', 'shared'].map((app) => ({
    files: app === 'shared' ? ['shared/auth/**', 'shared/design-system/src/native/**'] : appFiles(app),
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...(app === 'shared' ? [] : [otherApps(app)]),
          { group: ['pg', 'ioredis', 'bullmq', 'node:*', 'server-only', '@mtaani/supabase-client/testing', '@sentry/node'], message: 'Server-only module in a mobile bundle.' },
        ],
      }],
      'no-restricted-syntax': ['error', {
        selector: "MemberExpression[object.object.name='process'][object.property.name='env'][property.name!=/^(EXPO_PUBLIC_|NODE_ENV$)/]",
        message: 'Mobile apps may read only EXPO_PUBLIC_* variables; anything else is either missing at runtime or a leaked secret.',
      }],
    },
  })),
  {
    files: appFiles('admin'),
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          otherApps('admin'),
          { group: ['pg', 'ioredis', 'bullmq', '@mtaani/supabase-client/testing'], message: 'The admin talks to the API, never to the database directly.' },
        ],
      }],
      'no-restricted-syntax': ['error', {
        selector: "MemberExpression[object.object.name='process'][object.property.name='env'][property.name=/^NEXT_PUBLIC_/]",
        message: 'The admin reads configuration on the server at runtime (src/utils/env.ts): NEXT_PUBLIC_* would be baked into the build.',
      }],
    },
  },
  {
    files: appFiles('backend'),
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          otherApps('backend'),
          { group: ['@mtaani/design-system/native', '@mtaani/auth'], message: 'The backend imports only server-safe packages.' },
        ],
      }],
    },
  },
  // Background jobs (src/worker.ts, src/jobs) run in the worker process: no HTTP layer, no request modules.
  {
    files: ['backend/src/jobs/**', 'backend/src/worker.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          otherApps('backend'),
          { group: ['express', 'socket.io', '**/modules/**', '**/middleware/**', '**/routes/**', '**/app', '**/server'], message: 'Worker code never loads the HTTP API.' },
        ],
      }],
    },
  },
);
