import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ACCENTS } from './accents';

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
const token = (block: string, name: string) =>
  block.match(new RegExp(String.raw`--${name}:\s*(#[0-9A-Fa-f]{6})`))?.[1];
const blockAfter = (selector: string) => {
  const at = css.indexOf(selector);
  expect(at, selector).toBeGreaterThan(-1);
  return css.slice(at, css.indexOf('}', at));
};

const base = { light: blockAfter('.napp {'), dark: blockAfter('[data-app-theme="dark"] .napp {') };
const accent = (theme: 'light' | 'dark', name: string) => ({
  active: token(base[theme], `pick-${name}`)!,
  fg: token(base[theme], `pick-${name}-fg`)!,
});

it('every accent has a rule that switches the app to it', () => {
  for (const name of APP_ACCENTS.filter((n) => n !== 'ink')) {
    expect(css).toContain(
      `[data-accent="${name}"] .napp { --active: var(--pick-${name}); --active-fg: var(--pick-${name}-fg); }`
    );
  }
});

describe('app theme contrast', () => {
  for (const theme of ['light', 'dark'] as const) {
    const canvas = token(base[theme], 'canvas')!;
    const panel = token(base[theme], 'panel')!;
    const ink = token(base[theme], 'ink')!;

    it(`${theme}: body ink reads on the canvas and panels (AA, 4.5:1)`, () => {
      expect(ratio(ink, canvas)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(ink, panel)).toBeGreaterThanOrEqual(4.5);
    });

    for (const name of APP_ACCENTS) {
      it(`${theme}: ${name} accent has readable labels and stands off the page`, () => {
        const { active, fg } = accent(theme, name);
        // Button labels sit on the accent: text contrast, AA.
        expect(ratio(fg, active)).toBeGreaterThanOrEqual(4.5);
        // The accent as a control against the page and panels: non-text contrast, 3:1.
        expect(ratio(active, canvas)).toBeGreaterThanOrEqual(3);
        expect(ratio(active, panel)).toBeGreaterThanOrEqual(3);
      });
    }
  }
});
