// Starts a headless Edge or Chrome and talks to it directly. Set BROWSER to its path if it is
// somewhere else.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const path = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch(flags = []) {
  const child = spawn(path, [
    '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--hide-scrollbars', ...flags,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), 'afterbell-'))}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const endpoint = await new Promise((resolve, reject) => {
    let text = '';
    child.stderr.on('data', (part) => {
      const found = /ws:\/\/\S+/.exec((text += part));
      if (found) resolve(found[0]);
    });
    child.once('exit', () => reject(new Error(`The browser stopped: ${text}`)));
  });
  const socket = new WebSocket(endpoint);
  await new Promise((r) => socket.addEventListener('open', r, { once: true }));
  let last = 0;
  const waiting = new Map();
  const listeners = new Map(); // one per page and event
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error, method, params, sessionId } = JSON.parse(data);
    if (id) waiting.get(id)[error ? 1 : 0](error ? new Error(error.message) : result);
    else listeners.get(`${sessionId} ${method}`)?.(params);
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((...done) => {
      waiting.set(++last, done);
      socket.send(JSON.stringify({ id: last, method, params, sessionId }));
    });
  return {
    async page({ width, height, scale, mobile = false }) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const page = (method, params) => send(method, params, sessionId);
      await page('Page.enable');
      if (width) await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
      return {
        send: page,
        on: (event, fn) => listeners.set(`${sessionId} ${event}`, fn),
        close: () => send('Target.closeTarget', { targetId }),
        async run(expression) {
          const { result, exceptionDetails } = await page('Runtime.evaluate', {
            expression, awaitPromise: true, returnByValue: true, userGesture: true,
          });
          if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
          return result.value;
        },
      };
    },
    async close() {
      const gone = new Promise((r) => child.once('exit', r));
      send('Browser.close').catch(() => {}); // it may leave without answering
      await Promise.race([gone, pause(3_000)]);
      child.kill();
      child.stderr.destroy();
      child.unref();
      socket.close();
    },
  };
}
