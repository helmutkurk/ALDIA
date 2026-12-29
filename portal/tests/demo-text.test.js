import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { demoText } from '../src/demo-text.js';

const seed = readFileSync('../backend/api/scripts/seed_demo.py', 'utf8');

it('translates every note of the demo data, with its neighborhood', () => {
  const block = seed.slice(
    seed.indexOf('\nNOTES = {'),
    seed.indexOf('\nPUBLIC_NOTES = {'),
  );
  const notes = [
    ...[...block.matchAll(/^ {8}"(.+)",$/gm)].map((match) => match[1]),
    ...[...seed.matchAll(/^ {8}2[4-6]: "(.+)",$/gm)].map((match) => match[1]),
    /internal = "\[demo\] (.+)"/.exec(seed)[1],
  ];
  expect(notes).toHaveLength(22);
  for (const note of notes) {
    const shown = demoText(
      `[demo] ${note} (Barrio de demostración, Suba)`,
      'en',
    );
    expect(shown).not.toContain(note);
    expect(shown).toMatch(/^\[demo\] .+ \(Demo neighborhood, Suba\)$/);
  }
  const hidden = /internal_note="(.+)"/.exec(seed)[1];
  expect(demoText(hidden, 'en')).toBe(
    'Inappropriate content in the photo (demo).',
  );
});

it('keeps Spanish mode and real notes exactly as written', () => {
  const demo = '[demo] Hueco grande cerca de la esquina.';
  expect(demoText(demo, 'es')).toBe(demo);
  expect(demoText('Hueco grande cerca de la esquina.', 'en')).toBe(
    'Hueco grande cerca de la esquina.',
  );
  expect(demoText('[demo] Otro texto', 'en')).toBe('[demo] Otro texto');
});
