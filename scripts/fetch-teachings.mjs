// Updates src/data/teachings.json from the church's public YouTube feed.
// Run with `npm run teachings`. A GitHub Action also runs it every few hours,
// so new sermons appear on the site without anyone touching the code.
// The feed lists the most recent 15 uploads; older ones stay in the saved file.
import { readFile, writeFile } from 'node:fs/promises';
import { site } from '../src/site.config.mjs';

const file = new URL('../src/data/teachings.json', import.meta.url);
const feed = `https://www.youtube.com/feeds/videos.xml?channel_id=${site.youtubeChannelId}`;

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const pick = (xml, tag) => { const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return m ? decode(m[1].trim()) : ''; };

// "The Scapegoat (Leviticus 16) | Grace for Grace Series | House of Living Bread"
function parseTitle(raw) {
  const parts = raw.split('|').map((p) => p.trim()).filter((p) => p && p.toLowerCase() !== site.name.toLowerCase());
  const first = parts.shift() || raw;
  const ref = first.match(/\(([^)]+)\)\s*$/);
  return {
    title: ref ? first.slice(0, ref.index).trim() : first,
    scripture: ref ? ref[1].trim() : '',
    series: parts[0] || '',
  };
}

// YouTube's feed sometimes fails for a moment, so try a few times before giving up.
async function getFeed(tries = 5) {
  for (let n = 1; ; n++) {
    try {
      const res = await fetch(feed, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`YouTube feed returned ${res.status}`);
      return await res.text();
    } catch (err) {
      if (n >= tries) throw err;
      console.log(`${err.message}. Trying again (${n} of ${tries - 1}).`);
      await new Promise((done) => setTimeout(done, n * 10000));
    }
  }
}
const xml = await getFeed();
const fresh = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
  const raw = pick(e, 'title');
  return { id: pick(e, 'yt:videoId'), ...parseTitle(raw), rawTitle: raw, published: pick(e, 'published').slice(0, 10), publishedAt: pick(e, 'published') };
}).filter((v) => v.id);

let saved = [];
try { saved = JSON.parse(await readFile(file, 'utf8')); } catch {}
const byId = new Map(saved.map((v) => [v.id, v]));
for (const v of fresh) byId.set(v.id, v);
// Sort by the full time, so two videos put up on the same day stay in the right order.
const when = (v) => v.publishedAt || v.published;
const all = [...byId.values()].sort((a, b) => when(b).localeCompare(when(a)));

const next = JSON.stringify(all, null, 2) + '\n';
const prev = saved.length ? JSON.stringify(saved, null, 2) + '\n' : '';
if (next !== prev) { await writeFile(file, next); console.log(`Saved ${all.length} teachings.`); }
else console.log('No new teachings.');
