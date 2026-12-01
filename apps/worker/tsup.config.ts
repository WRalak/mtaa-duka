import { defineConfig } from 'tsup';
// Workspace packages ship TypeScript source, so bundle them into the server build.
export default defineConfig({
  entry: ['src/main.ts'],
  format: ['esm'],
  target: 'node22',
  outDir: 'dist',
  clean: true,
  noExternal: [/^@mtaani\//],
});
