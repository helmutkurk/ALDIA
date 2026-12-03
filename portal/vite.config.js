import { defineConfig } from 'vitest/config';
import { t } from './src/i18n.js';

// 127.0.0.1, not localhost: Node may resolve localhost to ::1, where another
// local service (e.g. a WSL relay) can answer instead of the API.
const proxy = { '/api': 'http://127.0.0.1:8000' };

export default defineConfig(({ mode }) => ({
  // The one-command local stack receives configuration from its parent only.
  envDir: mode === 'local-stack' ? false : undefined,
  plugins: [
    {
      name: 'spanish-document-copy',
      transformIndexHtml(html) {
        // Trusted dictionary strings, never API-provided HTML.
        return html
          .replace('%PORTAL_TITLE%', `${t.appName} · ${t.portalTitle}`)
          .replace('%NO_SCRIPT%', t.noScript);
      },
    },
  ],
  server: { port: 5173, strictPort: true, proxy },
  preview: { port: 5173, strictPort: true, proxy },
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup-locale.js'],
    include: ['tests/**/*.test.js'],
    clearMocks: true,
    restoreMocks: true,
  },
}));
