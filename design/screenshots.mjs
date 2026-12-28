// Takes the README pictures from the running website (npm run dev), without a wallet.
//   node design/screenshots.mjs [address to show on the overview and loans pages]
// `ONLY=lend,trade` takes just those.

import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { launch, pause } from '../ops/browser.mjs';

const site = process.env.SITE ?? 'http://localhost:3100';
const address = process.argv[2];
const who = address ? `?address=${address}` : '';
const type = (values) => `(() => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  const fields = document.querySelectorAll('.form .field input');
  ${JSON.stringify(values)}.forEach((v, i) => {
    set.call(fields[i], v);
    fields[i].dispatchEvent(new Event('input', { bubbles: true }));
  });
})()`;
const at = (heading) => `[...document.querySelectorAll('h2')].find((h) => h.textContent === ${JSON.stringify(heading)}).closest('section, .panel, .wrap').scrollIntoView()`;

const PICTURES = [
  ['landing', '/', 1440, 810],
  ['margin-call', '/', 1440, 900, at('If the price falls, you get time to act')],
  ['overview', `/app${who}`, 1440, 980],
  ['try', '/app/try', 1440, 960, `[...document.querySelectorAll('button')].find((b) => b.textContent === 'Try to liquidate it').click()`],
  ['borrow', `/app/borrow${who}`, 1440, 900, type(['2', '200'])],
  ['trade', `/app/trade${who}`, 1440, 760, type(['100'])],
  ['lend', `/app/lend${who}`, 1440, 760],
  ['landing-phone', '/', 390, 844],
  ['borrow-phone', `/app/borrow${who}`, 390, 844, type(['2', '200'])],
];
if (process.argv.includes('--loans')) PICTURES.push(['loans', `/app/loans${who}`, 1440, 760]);

const only = process.env.ONLY?.split(',');
const browser = await launch();
mkdirSync('docs/images', { recursive: true });
try {
  for (const [name, path, width, height, script] of PICTURES) {
    if (only && !only.includes(name)) continue;
    const phone = width < 600;
    const page = await browser.page({ width, height, scale: phone ? 2 : 1, mobile: phone });
    await page.send('Page.navigate', { url: site + path });
    await pause(5_000); // testnet data and the hero textures
    await page.run(
      `document.head.insertAdjacentHTML('beforeend', '<style>nextjs-portal{display:none}html{scroll-behavior:auto!important}</style>');${script ?? ''}`,
    );
    await pause(name === 'try' ? 5_000 : 1_500); // the contract's answer takes a moment
    const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
    await sharp(Buffer.from(data, 'base64')).webp({ quality: 86 }).toFile(`docs/images/${name}.webp`);
    console.log(name);
    await page.close();
  }
} finally {
  await browser.close();
}
