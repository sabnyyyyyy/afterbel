// Records the running website for the demo video. Every transaction is real, on Stellar testnet.
//
//   node ops/test-wallet.mjs                      a throwaway wallet that signs for the page
//   node video/record.mjs product  [clip]         the live copy, port 3100: real stock prices
//   node video/record.mjs rehearse [clip]         the same steps on the simulated copy, port 3101
//   node video/record.mjs margin   [clip]         a margin call on the simulated copy
//   node video/record.mjs landing  [clip]         the landing page's margin call example
//   node video/record.mjs explorer clip HASH      a transaction on stellar.expert
//
// Writes the pictures and clip.json (when each was shown, the pointer, and named moments) to
// video/public/clips/<clip>. The pointer is drawn in the video, because a headless browser has none.

import { resolve4 } from 'node:dns/promises';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, pause } from '../ops/browser.mjs';
import { connect, key, load, now, read, send, usd } from '../ops/lib.mjs';

const [scene, clip = scene, hash] = process.argv.slice(2);
const LIVE = 'http://localhost:3100', SIMULATED = 'http://localhost:3101';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const folder = `video/public/clips/${clip}`;
rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });

// Sharp enough to zoom in. The recording ignores the page's own `scale`, so the browser gets it.
const flags = ['--force-device-scale-factor=1.6667'];
if (scene === 'explorer') {
  // Some routers hand out local IPv6 addresses for public sites, and the browser then blocks them.
  const [address] = await resolve4('api.stellar.expert');
  flags.push(`--host-resolver-rules=MAP api.stellar.expert ${address}`);
}
const browser = await launch(flags);
const page = await browser.page({ width: 1440, height: 810, scale: 0 });
const frames = [], pointer = [], marks = [];
const clock = () => Date.now() / 1000;
const mark = (name, extra = {}) => {
  marks.push({ t: clock(), name, ...extra });
  console.log(name, extra.text ?? '', extra.hash ?? '');
};

// ------------------------------------------------------------------ recording

page.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  page.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  const file = `${String(frames.length).padStart(5, '0')}.jpg`;
  writeFileSync(`${folder}/${file}`, Buffer.from(data, 'base64'));
  frames.push({ t: metadata.timestamp, file });
});
const roll = () =>
  page.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 2400, maxHeight: 1350 });

// ------------------------------------------------------------------ what a person does

let at = { x: 1180, y: 560 };
async function moveTo(x, y) {
  const from = at, steps = Math.max(10, Math.round(Math.hypot(x - from.x, y - from.y) / 22));
  for (let i = 1; i <= steps; i++) {
    const u = i / steps, e = u * u * (3 - 2 * u);
    at = { x: from.x + (x - from.x) * e, y: from.y + (y - from.y) * e };
    pointer.push({ t: clock(), ...at });
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at });
    await pause(15);
  }
}
/** The last visible element with this text (or CSS selector), also inside a wallet window. */
const where = (what) => page.run(`(() => {
  const all = (root) => [...root.querySelectorAll('*')].flatMap((e) => [e, ...(e.shadowRoot ? all(e.shadowRoot) : [])]);
  const what = ${JSON.stringify(what)};
  const hits = /^[.#[]/.test(what)
    ? [...document.querySelectorAll(what)]
    : all(document).filter((e) => /^(BUTTON|A|LABEL|LI)$/.test(e.tagName) && e.innerText?.trim().split('\\n')[0] === what && !e.disabled);
  const e = hits.filter((e) => e.getClientRects().length).at(-1);
  if (!e) return null;
  let r = e.getBoundingClientRect();
  if (e.closest('header, dialog, .notice') || e.getRootNode() !== document) {} else if (r.top < 90 || r.bottom > innerHeight - 30) return { scroll: r.top + r.height / 2 - innerHeight * 0.55 };
  return { x: r.x + Math.min(r.width / 2, 160), y: r.y + r.height / 2 };
})()`);
async function find(what, seconds = 45) {
  for (const end = clock() + seconds; clock() < end; await pause(150)) {
    const spot = await where(what);
    if (spot?.scroll) await glide(spot.scroll);
    else if (spot) return spot;
  }
  throw new Error(`Not on the page: ${what}`);
}
async function glide(distance, ms = 900) {
  await page.run(`new Promise((done) => {
    const from = scrollY, began = performance.now();
    const step = (now) => {
      const u = Math.min(1, (now - began) / ${ms}), e = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;
      scrollTo({ top: from + ${distance} * e, behavior: 'instant' });
      u < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  })`);
  await pause(120);
}
async function click(what, seconds) {
  const { x, y } = await find(what, seconds);
  await moveTo(x, y);
  await pause(160);
  pointer.push({ t: clock(), x, y, click: true });
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    await pause(70);
  }
}
async function type(field, text) {
  await click(field);
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65, commands: ['selectAll'] });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA' });
  for (const letter of text) {
    await page.send('Input.insertText', { text: letter });
    await pause(140);
  }
}
const notice = () => page.run(`(() => { const n = document.querySelector('.notice'); return n && { text: n.innerText.replace(/\\s+/g, ' ').trim(), href: n.querySelector('a')?.href }; })()`);
/** Presses a button that signs a transaction, and waits for the website's answer. */
async function sign(button, name, expected) {
  await page.run(`document.querySelector('.notice button')?.click()`);
  await click(button);
  mark(`${name}: pressed`);
  let answer;
  for (const end = clock() + 60; clock() < end && !answer; await pause(100)) answer = await notice();
  if (!answer || !expected.test(answer.text)) throw new Error(`${name}: ${answer?.text ?? 'no answer'}`);
  mark(`${name}: done`, { text: answer.text, hash: answer.href?.split('/').pop() });
  await pause(2_200);
}
async function open(url, wallet = true) {
  await page.send('Page.navigate', { url });
  await pause(1_500);
  await page.run(`document.head.insertAdjacentHTML('beforeend', '<style>nextjs-portal{display:none}</style>')`);
  if (wallet) await page.run(`import('http://127.0.0.1:3199/wallet.js').then(() => 1)`);
}
const select = async (text) => {
  await moveTo(...Object.values(await find('.funds select')));
  await page.run(`(() => {
    const s = document.querySelector('.funds select');
    s.value = [...s.options].find((o) => o.text === ${JSON.stringify(text)}).value;
    s.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await pause(500);
};

// ------------------------------------------------------------------ scenes

const wallet = async () => {
  await open(`${site}/app`);
  await find('Connect wallet');
  await pause(1_000);
};

async function product(ticker, shares, dollars) {
  await wallet();
  await roll();
  mark('start');
  await pause(900);
  await click('.app-side button');
  await pause(1_300);
  await click('MetaMask');
  await find('[aria-label="Disconnect wallet"]');
  mark('connected');
  await pause(1_200);
  if (await where('Get testnet XLM')) {
    await sign('Get testnet XLM', 'xlm', /ready/);
    await sign('Get test dollars', 'dollars', /received/);
  }
  mark('shares');
  await select(`${ticker} shares`);
  await sign(`Get ${ticker} shares`, 'faucet', /received|already/);
  await glide(-2_000, 500);
  await pause(600);

  mark('borrow');
  await click('Borrow');
  await find('.form .field input');
  await pause(900);
  await fields(0, shares);
  await pause(700);
  await fields(1, dollars);
  await pause(2_600);
  mark('terms shown');
  await sign(`Borrow $${Number(dollars).toFixed(2)}`, 'loan', /You borrowed/);
  await find('Repay');
  await pause(2_600);

  mark('repay');
  await click('Max');
  await pause(1_300);
  await sign('Repay', 'repaid', /Your shares are back/);

  mark('trade');
  await click('Trade');
  await find('.form .field input');
  await pause(700);
  await fields(0, '100');
  await pause(1_800);
  await sign(`Buy ${ticker}`, 'bought', /bought|received|shares/i);
  mark('lend');
  await click('Lend');
  await find('.form .field input');
  await pause(700);
  await fields(0, '1000');
  await pause(900);
  await sign('Deposit', 'deposited', /deposit|lent|pool/i);
}
/** Types in the nth amount field of the form. */
async function fields(n, text) {
  await page.run(`document.querySelectorAll('.form .field input').forEach((e, i) => e.dataset.field = i)`);
  await type(`[data-field="${n}"]`, text);
}

/** Publishes prices for the simulated stock, starting with a fresh copy of its last one. */
async function simulatedPrice() {
  const { contracts, stocks: [stock] } = load('stress');
  const publisher = await connect(contracts.priceGuard, key('stockloan-stress-publisher'));
  const price = async (value) => (await send(publisher, 'publish', { asset: stock.token, price: usd(value), time: BigInt(now() - 8) })).hash;
  const start = Number((await read(publisher, 'feed', { asset: stock.token })).price) / 1e7;
  await price(start);
  return { start, price };
}

async function margin() {
  const { start, price } = await simulatedPrice();
  const keeper = await connect(load('stress').contracts.loanBook, key('stockloan-stress-keeper'));
  await wallet();
  await click('.app-side button');
  await pause(900);
  await click('MetaMask');
  await find('[aria-label="Disconnect wallet"]');
  await click('Loans'); // finish what an earlier run left open
  await pause(3_000);
  while (await page.run(`!!document.querySelector('.loan')`)) {
    await click('Max');
    await sign('Repay', 'tidied', /Your shares are back/);
  }
  await click('Borrow');
  await pause(1_000);
  await fields(0, '40');
  await fields(1, String(Math.floor(40 * start * 0.485)));
  await sign(`Borrow $${Math.floor(40 * start * 0.485).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 'loan', /You borrowed/);
  await find('Repay');
  await pause(2_000);
  await roll();
  mark('healthy');
  await pause(1_500);
  const id = await page.run(`document.querySelector('.loan h2').innerText.match(/Loan (\\d+)/)[1]`);
  for (const step of [0.915, 0.84, 0.77, 0.725]) mark('price', { text: `${Math.round((1 - step) * 1000) / 10}% lower`, hash: await price(Math.round(start * step * 100) / 100) });
  mark('called', { hash: (await send(keeper, 'margin_call', { loan_id: BigInt(id) })).hash });
  for (let i = 0; i < 150; i++) {
    if (await page.run(`document.querySelector('.loan')?.dataset.state === 'called'`)) break;
    await pause(200);
  }
  mark('call shown');
  await pause(2_800);
  await click('Add shares');
  await pause(300);
  await type('.loan .field input', '20');
  await pause(500);
  await sign('Add shares', 'fixed', /Shares added/);
  await pause(1_500);
  mark('end');
}

async function landing() {
  await open(LIVE, false);
  await pause(3_500);
  await roll();
  mark('hero');
  await pause(2_500);
  const top = await page.run(`[...document.querySelectorAll('h2')].find((h) => h.textContent.startsWith('If the price')).getBoundingClientRect().top - 90`);
  await glide(top, 1_600);
  mark('example');
  await pause(1_800);
  for (const day of ['Wednesday morning', 'Friday afternoon', 'Christmas Eve']) {
    await click(day);
    mark(day);
    await pause(3_000);
  }
}

async function explorer() {
  // The explorer can learn about a transaction a little later than the network does.
  for (let tries = 0; ; tries++) {
    await page.send('Page.navigate', { url: `https://stellar.expert/explorer/testnet/tx/${hash}` });
    await pause(6_000);
    const text = await page.run('document.body.innerText');
    if (text.includes(hash.slice(0, 8)) && !/not found/i.test(text)) break;
    if (tries === 2) throw new Error('The explorer does not show this transaction yet.');
  }
  await roll();
  mark('page', { hash });
  await pause(1_200);
  await glide(320, 1_800);
  await pause(2_500);
}

const site = scene === 'product' ? LIVE : SIMULATED;
const scenes = {
  product: () => product('TSLA', '2', '250'),
  rehearse: () => simulatedPrice().then(() => product('SIM', '20', '250')),
  margin, landing, explorer,
};
try {
  await scenes[scene]();
  await pause(600);
} catch (error) {
  const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg' });
  writeFileSync(`${folder}/stopped.jpg`, Buffer.from(data, 'base64'));
  console.error(String(error.stack ?? error).slice(0, 600));
  process.exitCode = 1;
} finally {
  await page.send('Page.stopScreencast').catch(() => {});
  const zero = frames[0]?.t ?? 0;
  const from0 = (list) => list.map((e) => ({ ...e, t: Math.round((e.t - zero) * 1000) / 1000 }));
  writeFileSync(`${folder}/clip.json`, JSON.stringify({ scene, recorded: new Date().toISOString(), frames: from0(frames), pointer: from0(pointer), marks: from0(marks) }));
  console.log(frames.length, 'pictures,', Math.round((frames.at(-1)?.t ?? 0) - zero), 's');
  await browser.close();
}
