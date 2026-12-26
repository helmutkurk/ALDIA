import { defineConfig } from 'vitest/config';
import { t } from './src/i18n.js';
import { securityHeaders } from './security-headers.js';

// 127.0.0.1, not localhost: Node may resolve localhost to ::1, where another
// local service (e.g. a WSL relay) can answer instead of the API.
const proxy = { '/api': 'http://127.0.0.1:8000' };

export default defineConfig(({ mode }) => ({
  // The one-command local stack receives configuration from its parent only.
  envDir: mode === 'local-stack' ? false : undefined,
  plugins: [
    {
      name: 'preview-security-headers',
      configurePreviewServer(server) {
        // Run before static serving so errors and SPA fallbacks are covered too.
        server.middlewares.use((_request, response, next) => {
          for (const [name, value] of Object.entries(securityHeaders))
            response.setHeader(name, value);
          next();
        });
      },
    },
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
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    proxy,
  },
  test: {
    environment: 'jsdom',
    // The older suites use Guatemala City data; tests/region.test.js covers Bogotá.
    env: { VITE_REGION: 'gt' },
    setupFiles: ['tests/setup-locale.js'],
    include: ['tests/**/*.test.js'],
    clearMocks: true,
    restoreMocks: true,
  },
}));
