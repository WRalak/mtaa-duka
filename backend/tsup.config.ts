import { defineConfig } from 'tsup';
// Workspace packages ship TypeScript source, so bundle them into the server and worker builds.
export default defineConfig({
  entry: ['src/server.ts', 'src/worker.ts'],
  format: ['esm'],
  target: 'node22',
  outDir: 'dist',
  clean: true,
  noExternal: [/^@mtaani\//],
});
