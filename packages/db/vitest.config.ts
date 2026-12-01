import { defineConfig } from 'vitest/config';
// DB tests share one database; run files one at a time.
export default defineConfig({ test: { fileParallelism: false, testTimeout: 20000, hookTimeout: 60000 } });
