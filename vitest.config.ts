import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const artifacts = process.env.PGL_TEST_ARTIFACTS_DIR || 'test-artifacts';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    reporters: ['default', ['html', { outputDir: artifacts + '/vitest', singleFile: true }], 'json'],
    outputFile: { json: artifacts + '/vitest/results.json' },
  },
});
