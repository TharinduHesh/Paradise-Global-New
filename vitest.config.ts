import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    reporters: ['default', ['html', { outputDir: 'test-artifacts/vitest', singleFile: true }], 'json'],
    outputFile: { json: 'test-artifacts/vitest/results.json' },
  },
});
