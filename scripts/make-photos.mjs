// Makes the web copies of the church photos. Put an edited photo (JPG, about 2000 px) in photos-source/site/,
// run `npm run photos`, then use its file name in a page: <Photo name="file-name" alt="..." />.
// Each photo gets small, medium and large AVIF copies and one JPG for older browsers. Location data is never kept.
import sharp from 'sharp';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';

const from = 'photos-source/site', to = 'public/photos', widths = [560, 960, 1500, 2200];
// Name one or more photos (`npm run photos -- warm-welcome`) to redo only those; with no names, everything is remade.
const only = process.argv.slice(2);
if (!only.length) await rm(to, { recursive: true, force: true });
await mkdir(to, { recursive: true });
const list = {};
for (const file of (await readdir(from)).filter((f) => f.endsWith('.jpg')).sort()) {
  const name = file.replace(/\.jpg$/, '');
  const { width, height } = await sharp(`${from}/${file}`).metadata();
  const sizes = widths.filter((w) => w < width);
  if (sizes.length < widths.length && width - (sizes.at(-1) ?? 0) > 200) sizes.push(width);
  list[name] = { width, height, sizes };
  if (only.length && !only.includes(name)) continue;
  for (const w of sizes) await sharp(`${from}/${file}`).resize({ width: w }).avif({ quality: 54, effort: 4 }).toFile(`${to}/${name}-${w}.avif`);
  await sharp(`${from}/${file}`).resize({ width: Math.min(1500, width) }).jpeg({ quality: 78, mozjpeg: true }).toFile(`${to}/${name}.jpg`);
  console.log(name, sizes.join(' '));
}
await writeFile('src/data/photos.json', JSON.stringify(list, null, 2) + '\n');
