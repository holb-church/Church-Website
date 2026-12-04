// Regenerates the raster logo files, icons and social share image from the vector logo.
// Sources: public/logo-mark.svg (gold letters), public/logo-full.svg (gold letters with the
// white name line, for navy backgrounds) and scripts/logo-master.svg (the full square logo:
// navy background, gold letters, white name line and a soft shadow).
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const navy = { r: 1, g: 26, b: 64 };
const master = await readFile('scripts/logo-master.svg', 'utf8');
// The master drawn through a different window: viewBox in the master's own units, output size in px.
const view = (vb, w, h) => Buffer.from(master.replace(/viewBox="[^"]*" width="\d+" height="\d+"/, `viewBox="${vb}" width="${w}" height="${h}"`));

// Transparent PNGs at twice the SVG size, for anywhere that cannot use SVG.
await sharp('public/logo-mark.svg', { density: 144 }).png().toFile('public/logo-mark.png');
await sharp('public/logo-full.svg', { density: 144 }).png().toFile('public/logo-full.png');

// App and browser icons: the letters on navy, about 80% of the width.
const letters = await sharp('public/logo-mark.svg', { density: 72 * 2 }).resize({ width: 410 }).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 3, background: navy } })
  .composite([{ input: letters, gravity: 'center' }]).png().toFile('public/icon-512.png');
await sharp('public/icon-512.png').resize(180).png().toFile('public/apple-touch-icon.png');
await sharp('public/icon-512.png').resize(48).png().toFile('public/favicon.png');

// Social share image, 1200 x 630: the master logo with its shadow, centred.
await sharp(view('58 324 1200 630', 1200, 630)).flatten({ background: navy }).jpeg({ quality: 90 }).toFile('public/og.jpg');

for (const f of ['logo-mark.png', 'logo-full.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon.png', 'og.jpg']) {
  const m = await sharp(`public/${f}`).metadata(); console.log(f, m.width, m.height);
}
