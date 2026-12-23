/**
 * Rules for the cards made of CSS (Dec 2026): readable on every part of the
 * surface, cheap to scroll past, small to download. A broken rule fails the build.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FRAME } from '../src/scene/launch/measure';
import { STAGE, TETHERS } from '../src/components/launchTethers';
import { BINDING_HOLES, SHEET_OUTLINE, sheetOpenTop } from '../src/components/manifestSheet';

const SRC = join(__dirname, '..', 'src');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');
const bare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const CARDS = readdirSync(join(SRC, 'components', 'cards')).map((f) => `components/cards/${f}`);
const css = bare(['components/materials.css', ...CARDS].map(read).join('\n'));
const sheets = css + bare(read('styles.css') + read('viewport.css') + read('auth/participant.css'));
const TILES = join(SRC, 'assets', 'materials');

type Rgba = [number, number, number, number];
const hex = (h: string): Rgba => {
  const full = h.length < 6 ? [...h].map((c) => c + c).join('') : h;
  const n = [0, 2, 4, 6].map((i) => parseInt(full.slice(i, i + 2) || 'ff', 16));
  return [n[0] / 255, n[1] / 255, n[2] / 255, n[3] / 255];
};
const luminance = (c: Rgba) => {
  const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const over = (top: Rgba, under: Rgba): Rgba =>
  [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** The last rule written for exactly this selector that sets a background. */
function background(selector: string) {
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(
    ([, s, body]) => s.split(/,(?![^(]*\))/).some((x) => x.trim() === selector) && /background:/.test(body),
  );
  const body = rules.at(-1)?.[2];
  if (!body) throw new Error(`no background for ${selector}`);
  return /background:([^;]+);/.exec(body)![1];
}

/** Lightest and darkest a surface can get anywhere, grain included. */
function range(selector: string) {
  const layers = background(selector).split(/,(?![^(]*\))/).map((l) => l.trim());
  // Fittings (rivets, holes) are placed images, not the ground under the words.
  const ground = layers.filter((l) => /gradient\(/.test(l) && !/no-repeat/.test(l)).reverse();
  const stops = ground.map((l) => {
    const c = [...l.matchAll(/#([0-9a-f]{3,8})\b/gi)].map((m) => hex(m[1]));
    return /transparent/.test(l) ? [...c, [0, 0, 0, 0] as Rgba] : c;
  });
  const extreme = (sign: number) => {
    const pick = (list: Rgba[]) => list.reduce((a, b) => (sign * luminance(b) > sign * luminance(a) ? b : a));
    let c = pick(stops[0]);
    expect(stops[0].every((s) => s[3] === 1), `${selector} has an opaque ground`).toBe(true);
    for (const layer of stops.slice(1)) c = pick(layer.map((s) => over(s, c)));
    // Grain: 50 % grey +/- 0.08 (one and a half standard deviations when baked), soft-light.
    if (layers.some((l) => l.startsWith('var(--tile'))) {
      const g = 0.5 + sign * 0.08;
      c = c.map((v, i) => {
        if (i === 3) return 1;
        const d = v <= 0.25 ? ((16 * v - 12) * v + 4) * v : Math.sqrt(v);
        return g <= 0.5 ? v - (1 - 2 * g) * v * (1 - v) : v + (2 * g - 1) * (d - v);
      }) as Rgba;
    }
    return luminance(c);
  };
  return { light: extreme(1), dark: extreme(-1) };
}

const WORDS: Record<string, { on: string; text: Record<string, string> }> = {
  'About sheet': {
    on: '.manifest-paper',
    text: {
      heading: '#fff8ff', body: '#f7f5ff', 'accent, online title': '#bdf5e5', 'online facts': '#c4f0e4',
      'finale title, date, edition': '#ecd6fc', facts: '#f0dffd', footer: '#e9def0', link: '#c6f5e8', seal: '#ecdff5',
    },
  },
  'Brochure cover': { on: '.page-main .folio-cover', text: { words: '#fcdbe9' } },
  'Brochure page': { on: '.page-main .folio-page', text: { title: '#2c0b1b', 'eyebrow, link': '#9d174d' } },
  'Tracks glass': { on: '.page-main .track-card', text: { title: '#f2fdff', words: '#c3d6dc' } },
  'Timeline clock': {
    on: '.page-main .alarm-clock',
    text: { label: '#ffe4eb', date: '#f3cad6', 'local time': '#f0c4d1' },
  },
  'Timeline clock wells': { on: '.page-main .alarm-clock .countdown-strip', text: { digits: '#ff9caa', units: '#e2a9ba' } },
  'Timeline event plate': {
    on: '.page-main .milestone-detail',
    text: { title: '#fff4f5', words: '#f7f5ff', number: '#f8c0c5', event: '#ecc4cf', controls: '#f3dce2' },
  },
  'Timeline stops': { on: '.page-main .timeline-grid .milestone-dot', text: { number: '#ffe8ef' } },
  'Timeline chosen stop': {
    on: '.page-main .timeline-grid .milestone-btn.is-active .milestone-dot',
    text: { number: '#2c0713' },
  },
  'Register enamel': { on: '.page-main .form-card-mint::before', text: { title: '#f1fff9', status: '#eafff6' } },
  'Register tray': {
    on: '.page-main .registration-sheet-fields::after',
    text: { label: '#c9e8e0', words: '#e6f6ee', details: '#c4d7d2', note: '#becdc9' },
  },
  'Submit keys': { on: '.page-main .submit-step-btn', text: { words: '#c6d4ea', lit: '#f3f7ff' } },
  'Submit lamp': { on: '.page-main .submit-step-btn.is-lit .submit-step-badge', text: { number: '#fff' } },
  'Submit pass and form': {
    on: '.page-main .submit-grid .participant-gate',
    text: { title: '#f4f1ea', words: '#dbe5f3', eyebrow: '#e5c48b', note: '#b9c7d8', label: '#c5d3e8', 'form eyebrow': '#a5c8ff' },
  },
  'FAQ slate': { on: '.page-main .faq-card', text: { question: '#f4f7fb' } },
  'FAQ open slate': { on: '.page-main .faq-card.is-open', text: { question: '#f4f7fb', answer: '#f7f5ff' } },
  'Contact card': {
    on: '.page-main .contact-list::before',
    text: { ink: '#1a2050', names: '#3c4478', icons: '#4048ad', stamp: '#8f1f42' },
  },
  'About plates': {
    on: '.page-main .about-section .orbit-pillar-plate::before',
    text: { name: '#ffffff', number: '#b7eaff' },
  },
};

describe('card materials', () => {
  for (const [name, { on, text }] of Object.entries(WORDS)) {
    it(`${name}: every word passes WCAG AA on the lightest and darkest part`, () => {
      const { light, dark } = range(on);
      for (const [what, colour] of Object.entries(text)) {
        expect(sheets, `${what} is still ${colour}`).toContain(colour);
        const ink = luminance(hex(colour.slice(1)));
        const worst = Math.min(contrast(ink, light), contrast(ink, dark));
        expect(Math.floor(worst * 100) / 100, `${what} ${colour}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  it('no backdrop-filter anywhere, and no live filter on a material', () => {
    for (const f of ['styles.css', 'viewport.css', 'auth/participant.css', 'components/PrizeMap.css', 'components/materials.css', ...CARDS]) {
      expect(bare(read(f)), f).not.toMatch(/backdrop-filter\s*:/);
    }
    expect(css).not.toMatch(/[\s;{]filter\s*:(?!\s*none)/);
    expect(css).not.toMatch(/mix-blend-mode/);
  });

  it('only opacity, transform and small colour changes move', () => {
    for (const [, body] of css.matchAll(/@keyframes [\w-]+\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
      for (const [, prop] of body.matchAll(/[{;]\s*([\w-]+)\s*:/g)) expect(['transform', 'opacity']).toContain(prop);
    }
    for (const [, what] of css.matchAll(/transition\s*:([^;}]+)/g)) {
      for (const part of what.split(/,(?![^(]*\))/)) {
        expect(part.trim()).toMatch(/^(none|opacity|transform|stroke|color|border-color)\b/);
      }
    }
  });

  it('every section keeps its own material and is loaded', () => {
    expect(CARDS.length).toBe(8);
    for (const f of CARDS) expect(read('App.tsx'), f).toContain(`import './${f}';`);
  });

  it('all tiles together stay under 150 KB, one tile per material', () => {
    const tiles = readdirSync(TILES).filter((f) => !f.endsWith('.md'));
    expect(tiles.reduce((sum, f) => sum + statSync(join(TILES, f)).size, 0)).toBeLessThan(150 * 1024);
    const sources = readFileSync(join(TILES, 'SOURCES.md'), 'utf8');
    for (const f of tiles) {
      expect(sources, `${f} has a source and licence`).toContain(f);
      expect(css, `${f} is used`).toContain(f);
      expect(css.split(f).length - 1, `${f} is named once`).toBe(1);
    }
  });
});

describe('About sheet', () => {
  it('is fully open, link included, while it is comfortably in view', () => {
    // [window height, sheet height] measured at 2330, 1440, 768, 390 and 360 px wide
    for (const [view, sheet] of [[1410, 670], [900, 670], [1024, 610], [844, 490], [800, 530]]) {
      const top = sheetOpenTop(view, sheet);
      expect(top + sheet, `${view}: foot above the fold`).toBeLessThanOrEqual(view - 20);
      expect(top).toBeGreaterThanOrEqual(76);
      expect(top + sheet / 2, `${view}: open before it is centred`).toBeGreaterThanOrEqual(Math.min(view * 0.5, view - 20 - sheet / 2));
    }
    // A sheet taller than the window opens when its head reaches the menu.
    expect(sheetOpenTop(560, 640)).toBe(76);
  });

  it('the roll and its shadow never reach the brochure link', () => {
    const rolls = [...css.matchAll(/\.paper-roll \{([^}]*)\}/g)].map(([, b]) => {
      const n = (p: string) => Number(new RegExp(`(?:^|;)${p}:(-?\\d+)px`).exec(b)![1]);
      return n('height') + n('bottom') + 9;
    });
    expect(rolls).toHaveLength(2);
    const all = bare(read('styles.css') + read('viewport.css'));
    const feet = [...all.matchAll(/\.launch-manifest \{([^}]*)\}/g)].flatMap(([, b]) => {
      const short = /padding:\S+ \S+ ([\d.]+)rem/.exec(b) ?? /padding-bottom:([\d.]+)rem/.exec(b);
      return short ? [Number(short[1]) * 16] : [];
    });
    expect(feet.length).toBeGreaterThanOrEqual(4);
    const [desktop, phone] = rolls;
    expect(phone).toBeLessThan(Math.min(...feet));
    expect(desktop).toBeLessThan(3 * 16); // tablet padding, the smallest above 680 px
  });

  it('paper and holes share one outline', () => {
    expect(SHEET_OUTLINE).toMatch(/^polygon\((-?[\d.]+% -?[\d.]+%,?)+\)$/);
    for (const { x, y } of BINDING_HOLES) {
      expect(x).toBeGreaterThan(2);
      expect(x).toBeLessThan(5);
      expect(y).toBeLessThan(93); // clear of the roll
    }
  });

  it('every cable ends on the rocket or its pad', () => {
    const scale = Math.min((STAGE.width * STAGE.rigWidth) / FRAME.width, (STAGE.height * STAGE.rigHeight) / FRAME.height);
    const unit = FRAME.unit * scale;
    const deck = STAGE.height / 2 + (FRAME.deck - FRAME.height / 2) * scale;
    expect(TETHERS.map((t) => t.id).sort()).toEqual(['build', 'collaborate', 'compete']);
    for (const { id, vehicle, plug, d } of TETHERS) {
      const across = Math.abs(plug.x - STAGE.width / 2) / unit;
      const up = (deck - plug.y) / unit;
      if (vehicle) {
        expect(across, `${id} on the hull`).toBeLessThan(0.5);
        expect(across, `${id} on the hull's side`).toBeGreaterThan(0.38);
        expect(up).toBeGreaterThan(1.5);
        expect(up).toBeLessThan(2.6);
      } else {
        expect(across, `${id} on the pad's rim`).toBeLessThan(1.3);
        expect(Math.abs(up)).toBeLessThan(0.4);
      }
      expect(d.endsWith(`${plug.x} ${plug.y}`)).toBe(true);
    }
  });

  it('has no stray dot layer behind the sections', () => {
    expect(read('App.tsx')).not.toMatch(/<LightStream/);
  });
});
