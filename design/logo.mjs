// Draws the Afterbell logo. Every shape is defined here; no font is used.
//   node design/logo.mjs
// Writes web/components/logo-shapes.ts, web/app/icon.svg, docs/images/logo-*.svg and a picture in design/renders.
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const n = (v) => +v.toFixed(2);
// Letters are 100 units tall. Strokes swell towards their ends, like cut stone.
const THICK = 13, THIN = 7.5, FLARE = 2.6;

/** Upright stroke centred on x. */
const stem = (x, w = THICK, y0 = 0, y1 = 100, f = FLARE) => {
  const a = w / 2, b = a + f, m = (y1 - y0) * 0.32;
  return `M${n(x - b)} ${y0}H${n(x + b)}C${n(x + a)} ${n(y0 + m * 0.5)} ${n(x + a)} ${n(y0 + m)} ${n(x + a)} ${n((y0 + y1) / 2)}S${n(x + a)} ${n(y1 - m * 0.5)} ${n(x + b)} ${y1}H${n(x - b)}C${n(x - a)} ${n(y1 - m * 0.5)} ${n(x - a)} ${n(y1 - m)} ${n(x - a)} ${n((y0 + y1) / 2)}S${n(x - a)} ${n(y0 + m * 0.5)} ${n(x - b)} ${y0}Z`;
};
/** Arm from x0 to its free end x1, cut like a chisel mark. `edge` is the side that stays flat. */
const arm = (x0, x1, y, edge, w = THIN, f = 6) => {
  const top = edge === 'top' ? y : edge === 'bottom' ? y - w : y - w / 2;
  const bot = top + w;
  const up = edge === 'top' ? 0 : edge === 'bottom' ? f : f / 2;
  const down = edge === 'bottom' ? 0 : edge === 'top' ? f : f / 2;
  const d = Math.sign(x1 - x0), k = n(x1 - d * 11), q = n(x1 - d * 3);
  // Both directions run clockwise, so overlapping strokes never cut holes in each other.
  return d > 0
    ? `M${n(x0)} ${n(top)}H${k}Q${q} ${n(top)} ${n(x1)} ${n(top - up)}V${n(bot + down)}Q${q} ${n(bot)} ${k} ${n(bot)}H${n(x0)}Z`
    : `M${n(x0)} ${n(bot)}H${k}Q${q} ${n(bot)} ${n(x1)} ${n(bot + down)}V${n(top - up)}Q${q} ${n(top)} ${k} ${n(top)}H${n(x0)}Z`;
};
/** Bowl of B and R: from the stem at x, between y0 and y1, reaching r. */
const bowl = (x, r, y0, y1) => {
  const m = (y0 + y1) / 2, h = (y1 - y0) / 2, i = h - THIN, cx = x + (r - x) * 0.42, ri = r - THICK;
  const k = 0.56;
  return `M${x} ${y0}H${n(cx)}C${n(cx + (r - cx) * k)} ${y0} ${r} ${n(m - h * k)} ${r} ${n(m)}S${n(cx + (r - cx) * k)} ${y1} ${n(cx)} ${y1}H${x}V${n(y1 - THIN)}H${n(cx - 1)}C${n(cx + (ri - cx) * k)} ${n(y1 - THIN)} ${ri} ${n(m + i * k)} ${ri} ${n(m)}S${n(cx + (ri - cx) * k)} ${n(y0 + THIN)} ${n(cx - 1)} ${n(y0 + THIN)}H${x}Z`;
};

const s = THICK / 2 + 3;
/** Width of each letter, and its strokes when it starts at x. */
const LETTERS = {
  F: [50, (x) => [stem(x + s), arm(x + s, x + 50, 0, 'top'), arm(x + s, x + 43, 49, 'mid', THIN, 5)]],
  T: [66, (x) => [stem(x + 33), arm(x + 33, x, 0, 'top'), arm(x + 33, x + 66, 0, 'top')]],
  E: [53, (x) => [stem(x + s), arm(x + s, x + 51, 0, 'top'), arm(x + s, x + 45, 49, 'mid', THIN, 5), arm(x + s, x + 53, 100, 'bottom')]],
  R: [70, (x) => [stem(x + s), bowl(x + s, x + 57, 0, 55), `M${x + 30} 50H${x + 43}C${x + 49} 68 ${x + 57} 86 ${x + 71} 100H${x + 53}C${x + 43} 88 ${x + 36} 70 ${x + 30} 50Z`]],
  B: [61, (x) => [stem(x + s), bowl(x + s, x + 55, 0, 51), bowl(x + s, x + 61, 43.5, 100)]],
  L: [51, (x) => [stem(x + s), arm(x + s, x + 51, 100, 'bottom')]],
};
/** Space before each letter of FTERBELL, set by eye. */
const SPACE = [11, 13, 17, 18, 15, 17, 18, 18];

// The mark: a capital A in the shape of a bell. Its crossbar is the horizon. The clapper
// under it is the sun, already half gone.
const MARK = {
  width: 101,
  ink: 'M4 100C20 85 25 64 26 40C27 15 36 0 51 0C67 0 77 15 78 40C79 64 84 85 101 100H77C67 86 63 66 62.500 42C62 21 58 9 50 9C41 9 35 21 34.500 42C34 66 28 86 15 100ZM31.500 59H67V66H30.500Z',
  sun: 'M35 72.500H61.500A13.250 13.250 0 0 1 35 72.500Z',
};

let width = MARK.width;
let ink = MARK.ink;
[...'FTERBELL'].forEach((letter, i) => {
  const [w, strokes] = LETTERS[letter];
  ink += strokes(width + SPACE[i]).join('');
  width += SPACE[i] + w;
});

const file = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
writeFileSync(
  file('web/components/logo-shapes.ts'),
  `// Made by design/logo.mjs. Edit that file, not this one.
export const LOGO = {
  viewBox: '3 -1 ${n(width - 2)} 102',
  ink: '${ink}',
  sun: '${MARK.sun}',
};
`,
);
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" rx="34" fill="#12372a"/><g transform="translate(14.400 17.500) scale(1.250)"><path fill="#fff" d="${MARK.ink}"/><path fill="#d9a441" d="${MARK.sun}"/></g></svg>`;
writeFileSync(file('web/app/icon.svg'), `${icon}\n`);

// For the README, on GitHub's light and dark pages.
mkdirSync(file('docs/images'), { recursive: true });
for (const [name, color, sun] of [['light', '#12372a', '#b07a1e'], ['dark', '#ffffff', '#d9a441']]) {
  writeFileSync(
    file(`docs/images/logo-${name}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 -1 ${n(width - 2)} 102" role="img" aria-label="Afterbell"><path fill="${color}" d="${ink}"/><path fill="${sun}" d="${MARK.sun}"/></svg>\n`,
  );
}

// A picture to judge the result by.
const draw = (x, y, k, color, sun) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="${color}" d="${ink}"/><path fill="${sun}" d="${MARK.sun}"/></g>`;
const row = (y, bg, color, sun) => `<rect y="${y}" width="1200" height="330" fill="${bg}"/>${draw(60, y + 50, 1.5, color, sun)}${draw(60, y + 260, 0.18, color, sun)}${draw(300, y + 255, 0.26, color, sun)}`;
const icons = [128, 48, 32, 16].map((size, i) => `<g transform="translate(${[620, 780, 860, 920][i]} ${225}) scale(${size / 160})">${icon.replace(/<\/?svg[^>]*>/g, '')}</g>`).join('');
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="660">${row(0, '#12372a', '#fff', '#d9a441')}${row(330, '#eef2ed', '#12372a', '#b07a1e')}${icons}</svg>`)).png().toFile(file('design/renders/logo.png'));
