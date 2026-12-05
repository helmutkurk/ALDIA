// @vitest-environment node
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { build, preview } from 'vite';

let server;
let output;
let origin;
let html;
beforeAll(async () => {
  output = await mkdtemp(join(tmpdir(), 'aldia-preview-'));
  const config = {
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: fileURLToPath(new URL('../vite.config.js', import.meta.url)),
    envDir: false,
    logLevel: 'silent',
    build: { outDir: output, emptyOutDir: true },
  };
  await build(config);
  server = await preview({
    ...config,
    preview: { port: 0, strictPort: false },
  });
  origin = server.resolvedUrls.local[0];
  html = await readFile(join(output, 'index.html'), 'utf8');
}, 15000);

afterAll(async () => {
  await server?.close();
  if (output) await rm(output, { recursive: true, force: true });
});

it('serves the build, deep links, assets and errors with security headers', async () => {
  const asset = html.match(/src="(\/assets\/[^" ]+\.js)"/)[1];
  for (const [path, status] of [
    ['', 200],
    ['report/example', 200],
    [asset.slice(1), 200],
    ['missing.js', 404],
  ]) {
    const response = await fetch(new URL(path, origin), {
      headers: {
        Accept: path === 'missing.js' ? 'application/javascript' : '*/*',
      },
    });
    expect(response.status).toBe(status);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(response.headers.get('referrer-policy')).toBe(
      'strict-origin-when-cross-origin',
    );
    expect(response.headers.get('permissions-policy')).toBe(
      'camera=(), microphone=(), geolocation=()',
    );
    const policy = response.headers.get('content-security-policy');
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("script-src 'self' 'sha256-");
    await response.arrayBuffer();
  }
});

it('allows exactly the built theme bootstrap and keeps the nginx policy aligned', async () => {
  const response = await fetch(origin);
  const policy = response.headers.get('content-security-policy');
  const inline = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash = createHash('sha256').update(inline).digest('base64');
  expect(policy).toContain(`'sha256-${hash}'`);
  const nginx = await readFile(
    new URL('../nginx.conf', import.meta.url),
    'utf8',
  );
  expect(nginx).toContain(`Content-Security-Policy "${policy}" always`);
  await response.arrayBuffer();
});
