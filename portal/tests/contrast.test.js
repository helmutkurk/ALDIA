import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/tokens.css', 'utf8');
const blocks = [
  ...css.matchAll(/:root(?:\[data-theme='dark'\])?\s*\{([^}]+)\}/g),
];
const tokens = (block) =>
  Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.trim(),
    ]),
  );
const light = tokens(blocks[0][1]);
const dark = { ...light, ...tokens(blocks[1][1]) };
// WCAG relative luminance: linearize sRGB channels before weighting them.
const luminance = (hex) => {
  const channels = hex
    .slice(1)
    .match(/../g)
    .map((channel) => {
      const srgb = parseInt(channel, 16) / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};
const contrast = (palette, foreground, background) => {
  const values = [foreground, background].map((name) =>
    luminance(palette[name]),
  );
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
};
const pairs = [
  ...[
    'text',
    'text-muted',
    'text-faint',
    'primary-dark',
    'danger',
    'success',
    'series-received',
    'series-resolved',
  ].flatMap((foreground) =>
    ['surface', 'background', 'card'].map((background) => [
      foreground,
      background,
    ]),
  ),
  ['text', 'container'],
  ['text-muted', 'container'],
  ['on-primary', 'primary'],
  ['on-primary', 'primary-dark'],
  ['on-accent', 'accent'],
  ['on-accent', 'accent-hover'],
  ['on-primary-container', 'primary-container'],
  ['on-bar', 'bar'],
  ['on-bar-muted', 'bar'],
  ['danger', 'danger-container'],
  ['success', 'success-container'],
  ['warning', 'warning-container'],
  ['focus', 'surface'],
  ['focus', 'background'],
  ['text', 'state-pending'],
];
const dots = [
  'state-open',
  'state-work',
  'state-resolved',
  'state-closed',
  'danger',
];
for (const [mode, palette] of Object.entries({ light, dark })) {
  describe(`${mode} palette contrast`, () => {
    it.each(pairs)('%s text on %s meets 4.5:1', (foreground, background) => {
      expect(contrast(palette, foreground, background)).toBeGreaterThanOrEqual(
        4.5,
      );
    });
    it.each(dots)('%s non-text dot and pin glyph meet 3:1', (name) => {
      expect(contrast(palette, name, 'surface')).toBeGreaterThanOrEqual(3);
      expect(contrast(palette, 'on-state', name)).toBeGreaterThanOrEqual(3);
    });
    it.each(dots)('%s stays distinct from brand blue and coral', (name) => {
      expect(palette[name]).not.toBe(palette.primary);
      expect(palette[name]).not.toBe(palette.accent);
    });
  });
}

it('centralizes component colors and never uses coral as text', () => {
  for (const file of readdirSync('src/styles').filter(
    (name) => name.endsWith('.css') && name !== 'tokens.css',
  )) {
    const source = readFileSync(`src/styles/${file}`, 'utf8');
    expect(source, file).not.toMatch(/#[\da-f]{3,8}\b|rgba?\(/i);
    expect(source, file).not.toMatch(/(?:^|[;{]\s*)color:\s*var\(--accent\)/m);
  }
});
