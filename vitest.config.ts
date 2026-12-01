import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['{src,core,shared,electron}/**/*.{test,spec}.{ts,tsx}'],
  },
});
