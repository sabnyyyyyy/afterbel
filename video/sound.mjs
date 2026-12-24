// Makes every sound in the demo video: two bells and a quiet pad. No recordings or samples.
//   node video/sound.mjs [seconds of pad]
import { mkdirSync, writeFileSync } from 'node:fs';

const RATE = 48_000;
const folder = new URL('public/sound/', import.meta.url);
mkdirSync(folder, { recursive: true });

function save(name, seconds, peak, sample) {
  const n = Math.round(seconds * RATE), data = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) [data[0][i], data[1][i]] = sample(i / RATE);
  room(data);
  const loudest = data.reduce((m, c) => c.reduce((a, v) => Math.max(a, Math.abs(v)), m), 0);
  const out = Buffer.alloc(44 + n * 4);
  out.write('RIFF', 0); out.writeUInt32LE(36 + n * 4, 4); out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22); out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34);
  out.write('data', 36); out.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) for (const c of [0, 1]) out.writeInt16LE(Math.round((data[c][i] / loudest) * peak * 32_767), 44 + i * 4 + c * 2);
  writeFileSync(new URL(`${name}.wav`, folder), out);
  console.log(name, seconds, 's');
}

/** A simple reverb: echoes of different lengths that feed back, a little different on each side. */
function room(channels) {
  channels.forEach((c, side) => {
    const wet = new Float32Array(c.length);
    for (const [k, delay] of [0.0297, 0.0371, 0.0411, 0.0437, 0.0533, 0.0617].entries()) {
      const d = Math.round((delay + side * 0.0011) * RATE), line = new Float32Array(d);
      let low = 0;
      for (let i = 0; i < c.length; i++) {
        const old = line[i % d];
        low += (old - low) * 0.35;
        line[i % d] = c[i] + low * (0.9 - k * 0.006);
        wet[i] += old / 6;
      }
    }
    for (let i = 0; i < c.length; i++) c[i] = c[i] * 0.72 + wet[i] * 0.55;
  });
}

/** Partials of a church-like bell: hum, prime, tierce, quint, nominal and above. */
const PARTIALS = [[0.5, 0.55, 5.2], [1, 0.8, 3.6], [1.183, 0.6, 2.8], [1.506, 0.35, 2.2], [2, 0.9, 1.9], [2.514, 0.35, 1.2], [3.011, 0.3, 0.9], [4.166, 0.22, 0.55], [5.433, 0.14, 0.35], [6.796, 0.08, 0.22]];
const strike = (t, f) =>
  t < 0 ? 0 : Math.min(1, t / 0.002) * PARTIALS.reduce((sum, [r, a, decay]) => sum + a * Math.exp(-t / decay) * (Math.sin(2 * Math.PI * f * r * t) + 0.5 * Math.sin(2 * Math.PI * f * r * 1.0016 * t)), 0);
const both = (v, w = v) => [v, w];

// It strikes when the clapper meets the bell in the Blender shot.
save('closing-bell', 8, 0.52, (t) => both(strike(t - 0.3, 392) + 0.6 * strike(t - 1.05, 392) + 0.36 * strike(t - 1.8, 392)));
save('opening-bell', 7, 0.42, (t) => both([0, 0.42, 0.84, 1.26].reduce((s, d, i) => s + (1 - i * 0.12) * strike(t - d, 523.25), 0)));

// Four slow chords in D minor, each fading into the next.
const CHORDS = [[73.42, 146.83, 220, 261.63, 329.63], [58.27, 116.54, 174.61, 220, 293.66], [87.31, 174.61, 220, 261.63, 392], [65.41, 130.81, 196, 293.66, 329.63]];
const HOLD = 8, total = Number(process.argv[2] ?? 146);
const swell = (t) => (t <= -2 || t >= HOLD + 2 ? 0 : Math.sin((Math.PI / 2) * Math.min(1, (t + 2) / 4, (HOLD + 2 - t) / 4)));
const voice = (f, t) => Math.sin(2 * Math.PI * f * t) + 0.28 * Math.sin(4 * Math.PI * f * t) + 0.1 * Math.sin(6 * Math.PI * f * t);
save('pad', total, 0.3, (t) => {
  let left = 0, right = 0;
  const now = Math.floor(t / HOLD);
  for (const k of [now - 1, now, now + 1]) {
    const loud = k < 0 ? 0 : swell(t - k * HOLD);
    if (!loud) continue;
    CHORDS[k % 4].forEach((f, i) => {
      const a = (loud * (0.8 + 0.2 * Math.sin(t * (0.21 + i * 0.07) + i))) / (1 + i * 0.45);
      left += a * voice(f * 0.9988, t);
      right += a * voice(f * 1.0012, t);
    });
  }
  const edge = Math.min(1, Math.max(0, (t - 2.5) / 5), (total - t) / 5);
  return [left * edge, right * edge];
});
