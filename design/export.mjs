// Turns the renders into the WebP files the website serves.
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

mkdirSync('web/public/hero', { recursive: true });
for (const file of readdirSync('design/renders')) {
  const name = file.match(/^((?:open|closed)(?:-tall)?(?:-(?:data|sky|off))?)\.png$/)?.[1];
  if (!name) continue;
  const out = `web/public/hero/${name}.webp`;
  // The data layer holds numbers, not a picture, so it must not lose anything.
  const options = name.endsWith('data') ? { lossless: true, effort: 6 } : { quality: 88, effort: 6 };
  const { data, info } = await sharp(`design/renders/${file}`)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (name.endsWith('data')) {
    // Coarser steps than the eye can follow, for a quarter of the size.
    for (let i = 0; i < data.length; i += 3) {
      data[i] = Math.round(data[i] / 4) * 4;
      data[i + 1] = Math.ceil(data[i + 1] / 8) * 8 - (data[i + 1] > 248 ? 1 : 0);
      data[i + 2] = data[i + 2] > 191 ? 255 : data[i + 2] > 64 ? 128 : 0;
    }
  }
  await sharp(data, { raw: info }).webp(options).toFile(out);
  console.log(out, `${Math.round(statSync(out).size / 1024)} kB`);
}
