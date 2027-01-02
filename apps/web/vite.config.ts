import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    // Lets tests read stylesheets as text (`?raw`), e.g. the design token checks (#167).
    css: true,
  },
});
