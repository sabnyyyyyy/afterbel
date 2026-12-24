// Speaks the lines of narration.json into public/voice/<id>.wav, and writes their lengths to
// public/voice/lengths.json. Uses Kokoro, an open voice model (Apache 2.0) that runs on this
// computer. The first run downloads the model, 326 MB, from Hugging Face.
//   node video/voice.mjs [voice] [speed]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { KokoroTTS } from 'kokoro-js';

const [who = 'af_heart', speed = '1'] = process.argv.slice(2);
const lines = JSON.parse(readFileSync(new URL('narration.json', import.meta.url), 'utf8'));
const folder = new URL('public/voice/', import.meta.url);
mkdirSync(folder, { recursive: true });

const model = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
for (const [id, text] of Object.entries(lines)) {
  const audio = await model.generate(text, { voice: who, speed: Number(speed) });
  save(new URL(`${id}.wav`, folder), Int16Array.from(audio.audio, (v) => Math.max(-1, Math.min(1, v)) * 32_767), audio.sampling_rate);
}

const lengths = {};
for (const id of Object.keys(lines)) lengths[id] = finish(new URL(`${id}.wav`, folder));
writeFileSync(new URL('lengths.json', folder), JSON.stringify({ voice: who, lengths }));
console.log(who, Object.entries(lengths).map(([id, s]) => `${id} ${s.toFixed(1)}`).join(', '));

/** Cuts silence at both ends and gives every line the same loudness. Returns its length. */
function finish(url) {
  const file = readFileSync(url);
  let at = 12;
  while (file.toString('ascii', at, at + 4) !== 'data') at += 8 + file.readUInt32LE(at + 4);
  const rate = file.readUInt32LE(24), all = new Int16Array(file.buffer.slice(file.byteOffset + at + 8, file.byteOffset + at + 8 + file.readUInt32LE(at + 4)));
  const loud = (v) => Math.abs(v) > 300;
  const from = Math.max(0, all.findIndex(loud) - Math.round(rate * 0.03)), to = Math.min(all.length, all.findLastIndex(loud) + Math.round(rate * 0.12));
  const cut = all.slice(from, to);
  const level = Math.sqrt(cut.reduce((s, v) => s + v * v, 0) / cut.length) / 32_768;
  const peak = cut.reduce((m, v) => Math.max(m, Math.abs(v)), 0) / 32_768;
  const gain = Math.min(0.085 / level, 0.68 / peak);
  save(url, cut.map((v) => Math.round(v * gain)), rate);
  return cut.length / rate;
}

function save(url, samples, rate) {
  const head = Buffer.alloc(44), size = samples.length * 2;
  head.write('RIFF', 0); head.writeUInt32LE(36 + size, 4); head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(size, 40);
  writeFileSync(url, Buffer.concat([head, Buffer.from(samples.buffer, samples.byteOffset, size)]));
}
