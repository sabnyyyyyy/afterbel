// Pictures from the video, to look at before a full render.
//   node stills.mjs out.jpg COLUMNS '{"product":"rehearse"}' frame [frame...]     or first-last/step
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import sharp from 'sharp';

const [out, columns, names, ...wanted] = process.argv.slice(2);
const inputProps = { clips: { product: 'product', wallet: 'wallet', repaid: 'wallet-repay', margin: 'margin', landing: 'landing', explorer: 'explorer', ...JSON.parse(names) } };
const serveUrl = await bundle({ entryPoint: 'src/index.ts', symlinkPublicDir: true });
const puppeteerInstance = await openBrowser('chrome');
const composition = await selectComposition({ serveUrl, id: 'Demo', inputProps, puppeteerInstance });
console.log(composition.durationInFrames, 'frames', composition.durationInFrames / 30, 's');
const frames = wanted.flatMap((w) => {
  const m = /^(\d+)-(\d+)\/(\d+)$/.exec(w);
  if (!m) return [Number(w)];
  const [a, b, step] = m.slice(1).map(Number);
  return Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
}).filter((f) => f < composition.durationInFrames);
const w = 960, h = 540, c = Number(columns), dir = mkdtempSync(join(tmpdir(), 'stills-'));
const parts = [];
for (const [i, frame] of frames.entries()) {
  const output = join(dir, `${frame}.jpeg`);
  await renderStill({ serveUrl, composition, inputProps, frame, output, imageFormat: 'jpeg', puppeteerInstance });
  parts.push({ input: await sharp(output).resize(w, h).toBuffer(), left: (i % c) * (w + 8), top: Math.floor(i / c) * (h + 8) });
}
await sharp({ create: { width: c * (w + 8), height: Math.ceil(frames.length / c) * (h + 8), channels: 3, background: '#888' } }).composite(parts).jpeg({ quality: 88 }).toFile(out);
console.log(frames.join(' '));
process.exit();
