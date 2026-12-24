// Makes the profile pictures for social media from the hero render and the logo.
//   node design/social.mjs
// Writes design/social/x-banner.png (1500x500) and design/social/x-avatar.png (800x800).
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const file = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const shapes = readFileSync(file('web/components/logo-shapes.ts'), 'utf8');
const [ink, sun] = ['ink', 'sun'].map((name) => shapes.match(new RegExp(`${name}: '([^']+)'`))[1]);
mkdirSync(file('design/social'), { recursive: true });

// The logo and the line sit in the sky: X covers the lower left corner with the profile picture.
const LOGO = 430, scale = LOGO / 681;
const line = (y, text) => `<text x="750" y="${y}" text-anchor="middle" font-family="Franklin Gothic Medium, Arial" font-size="30" fill="#fff">${text}</text>`;
const street = await sharp(file('design/renders/closed.png')).extract({ left: 0, top: 470, width: 2240, height: 746 }).resize(1500, 500).toBuffer();
await sharp(street).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="500">
<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#0b2a22" stop-opacity=".78"/><stop offset=".5" stop-color="#0b2a22" stop-opacity="0"/></linearGradient></defs>
<rect width="1500" height="500" fill="url(#g)"/>
<g transform="translate(${750 - LOGO / 2 - 3 * scale} 42) scale(${scale})"><path fill="#fff" d="${ink}"/><path fill="#d9a441" d="${sun}"/></g>
${line(152, 'Borrow against your stocks.')}${line(190, 'Sleep when the market does.')}</svg>`) }]).png().toFile(file('design/social/x-banner.png'));

// Square and without round corners, because X cuts the circle itself.
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 160 160"><rect width="160" height="160" fill="#12372a"/><g transform="translate(25.4 28) scale(1.04)"><path fill="#fff" d="${ink.slice(0, ink.indexOf('Z', ink.indexOf('Z') + 1) + 1)}"/><path fill="#d9a441" d="${sun}"/></g></svg>`)).png().toFile(file('design/social/x-avatar.png'));
