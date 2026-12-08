// Regenerates the raster logo files, icons and social share image from the vector logo.
// Sources: public/logo-mark.svg (gold letters), public/logo-full.svg (gold letters with the
// white name line, for navy backgrounds) and scripts/logo-master.svg (the full square logo:
// navy background, gold letters, white name line and a soft shadow).
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';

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
// Google Search picks a site icon that is square and a multiple of 48px, so offer 96 and 192 too.
await sharp('public/icon-512.png').resize(96).png().toFile('public/favicon-96.png');
await sharp('public/icon-512.png').resize(192).png().toFile('public/icon-192.png');
// /favicon.ico is the address crawlers and old browsers ask for when a page names no icon.
// An .ico file is a small header plus PNG images, here 16, 32 and 48 px.
const icoSizes = [16, 32, 48];
const pngs = await Promise.all(icoSizes.map((s) => sharp('public/icon-512.png').resize(s).png().toBuffer()));
const header = Buffer.alloc(6 + 16 * pngs.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
let offset = header.length;
pngs.forEach((png, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(icoSizes[i], e); header.writeUInt8(icoSizes[i], e + 1);
  header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(png.length, e + 8); header.writeUInt32LE(offset, e + 12);
  offset += png.length;
});
await writeFile('public/favicon.ico', Buffer.concat([header, ...pngs]));

// Social share image, 1200 x 630: the master logo with its shadow, centred.
await sharp(view('58 324 1200 630', 1200, 630)).flatten({ background: navy }).jpeg({ quality: 90 }).toFile('public/og.jpg');

for (const f of ['logo-mark.png', 'logo-full.png', 'icon-512.png', 'apple-touch-icon.png', 'icon-192.png', 'favicon-96.png', 'favicon.png', 'og.jpg']) {
  const m = await sharp(`public/${f}`).metadata(); console.log(f, m.width, m.height);
}
