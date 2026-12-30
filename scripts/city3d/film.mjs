// Films the flight for phones and tablets, picture by picture, from the live city.
// node scripts/city3d/film.mjs tall|wide FOLDER [from to]   (needs Playwright; 1200 pictures take about 40 minutes, less with three parts side by side)
// Then: python3 scripts/city3d/film.py FOLDER public/city/flight-tall.film 720x1280
import { build } from 'rolldown'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [shape, dir, from = 0, to = 1200] = process.argv.slice(2), N = 1200, SECONDS = 30, [w, h] = shape === 'tall' ? [1080, 1920] : [1600, 1000], repo = path.resolve(import.meta.dirname, '../..');
const src = `import { createCity } from ${JSON.stringify(repo + '/src/city3d/city.js')}; import { at } from ${JSON.stringify(repo + '/src/city3d/journey.js')}; window.at = at;
window.boot = async () => { const m = new Image(); m.src = '/logo-mark.svg'; await m.decode(); const c = document.createElement('canvas'); c.width = 1024; c.height = 512; c.getContext('2d').drawImage(m, 0, 0, 1024, 512); window.C = await createCity(document.querySelector('canvas'), { data: '/city/vancouver.dat', keep: true, mark: c, tier: 'high', samples: 4 }); };`;
const js = (await build({ input: 'film', write: false, output: { format: 'iife' }, plugins: [{ name: 'film', resolveId: (i) => (i === 'film' ? repo + '/film-entry.js' : null), load: (i) => (i.endsWith('film-entry.js') ? src : null) }] })).output[0].code;
// film_when.json: scroll position at evenly spaced moments of the film. More pictures go where the view changes fast, so slow scrolling stays smooth.
const WHEN = JSON.parse(fs.readFileSync(repo + '/scripts/city3d/film_when.json')), P = Array.from({ length: N }, (_, i) => { const x = i / (N - 1) * (WHEN.length - 1), k = Math.min(WHEN.length - 2, Math.floor(x)); return WHEN[k] + (WHEN[k + 1] - WHEN[k]) * (x - k); });
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset=utf8><style>body{margin:0}canvas{display:block}</style><canvas></canvas><script src="/film.js"></script>'); } if (u === '/film.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js); } fs.readFile(path.join(repo, 'public', path.normalize(u)), (e, d) => { r.statusCode = e ? 404 : 200; r.setHeader('content-type', u.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream'); r.end(d); }); }).listen(0, '127.0.0.1');
await new Promise((ok) => srv.on('listening', ok));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', (e) => { throw e; }); fs.mkdirSync(dir, { recursive: true });
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.evaluate(() => boot());
const LABELS = eval(fs.readFileSync(repo + '/src/city3d/flight.js', 'utf8').match(/const LABELS = (\[[\s\S]*?\]\]);/)[1]), pos = {}; let prev = -1;
for (let i = +from; i < +to; i++) {
  // cars and people take small steps up to this moment, so parts filmed side by side join up
  pos[i] = await p.evaluate(([i, prev, P, w, h, S, L]) => { const T = (k) => P[k] * S, q = P[i]; for (let k = prev + 1; k < i; k++) C.tickOnly(T(k), at(P[k], 1)); C.size(w, h); C.render(at(q, w / h < 1.25 ? Math.min(1.9, 1.25 / (w / h)) : 1), T(i)); C.R.getContext().finish(); return L.map((l) => { if (q < l[4] - .02 || q > l[5] + .02) return 0; const s = C.project(l[1], l[2], l[3]); return s[2] < 1 ? [+s[0].toFixed(4), +s[1].toFixed(4)] : 0; }); }, [i, prev, P, w, h, SECONDS, LABELS]);
  prev = i; await p.screenshot({ path: path.join(dir, String(i).padStart(4, 0) + '.jpg'), type: 'jpeg', quality: 96 }); if (i % 20 === 0) console.log(i); }
fs.writeFileSync(path.join(dir, `names_${from}.json`), JSON.stringify(pos)); await b.close(); srv.close();
