// Takes the README pictures from the running website (npm run dev), without a wallet.
//   node design/screenshots.mjs [address to show on the overview and loans pages]
// Needs Edge or Chrome: set BROWSER to its path if it is somewhere else.

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const browser = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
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
  ['borrow', `/app/borrow${who}`, 1440, 900, type(['2', '200'])],
  ['trade', `/app/trade${who}`, 1440, 760, type(['100'])],
  ['lend', `/app/lend${who}`, 1440, 760],
  ['landing-phone', '/', 390, 844],
  ['borrow-phone', `/app/borrow${who}`, 390, 844, type(['2', '200'])],
];
if (process.argv.includes('--loans')) PICTURES.push(['loans', `/app/loans${who}`, 1440, 760]);

const child = spawn(browser, [
  '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--hide-scrollbars',
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'shots-'))}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
const endpoint = await new Promise((resolve, reject) => {
  let text = '';
  child.stderr.on('data', (part) => {
    const found = /ws:\/\/\S+/.exec((text += part));
    if (found) resolve(found[0]);
  });
  child.on('exit', () => reject(new Error(`The browser stopped: ${text}`)));
});
const socket = new WebSocket(endpoint);
await new Promise((r) => socket.addEventListener('open', r, { once: true }));
let last = 0;
const waiting = new Map();
socket.addEventListener('message', ({ data }) => {
  const { id, result, error } = JSON.parse(data);
  if (id) waiting.get(id)[error ? 1 : 0](error ? new Error(error.message) : result);
});
const send = (method, params = {}, sessionId) =>
  new Promise((...done) => {
    waiting.set(++last, done);
    socket.send(JSON.stringify({ id: last, method, params, sessionId }));
  });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

mkdirSync('docs/images', { recursive: true });
try {
  for (const [name, path, width, height, script] of PICTURES) {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const page = (method, params) => send(method, params, sessionId);
    const phone = width < 600;
    await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone });
    await page('Page.navigate', { url: site + path });
    await pause(5_000); // testnet data and the hero textures
    await page('Runtime.evaluate', {
      expression: `document.head.insertAdjacentHTML('beforeend', '<style>nextjs-portal{display:none}html{scroll-behavior:auto!important}</style>');${script ?? ''}`,
    });
    await pause(1_500);
    const { data } = await page('Page.captureScreenshot', { format: 'png' });
    await sharp(Buffer.from(data, 'base64')).webp({ quality: 86 }).toFile(`docs/images/${name}.webp`);
    console.log(name);
    await send('Target.closeTarget', { targetId });
  }
} finally {
  await send('Browser.close').catch(() => {});
  socket.close();
}
