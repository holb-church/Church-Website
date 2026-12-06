// Renders every template in templates.html to out/<id>.png.
// Usage: node docs/brand/templates/source/render.mjs [id,id,...] [scale]
// Needs Playwright (npm install --no-save playwright && npx playwright install chromium) and an internet connection for Google Fonts.
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null;
const scale = Number(process.argv[3] || 1);
mkdirSync(join(here, 'out'), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: scale });
await page.goto(pathToFileURL(join(here, 'templates.html')).href);
await page.addStyleTag({ content: 'html,body{background:transparent!important}' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(600);
const ids = await page.$$eval('.art', (els) => els.map((e) => e.id));
for (const id of ids) {
  if (only && !only.includes(id)) continue;
  const el = await page.$('#' + id);
  const transparent = await el.evaluate((e) => e.style.background === 'transparent');
  await el.screenshot({ path: join(here, 'out', `${id}.png`), omitBackground: transparent });
  console.log('rendered', id);
}
await browser.close();
