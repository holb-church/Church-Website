// The same flight for phones and tablets. Drawing the live 3D city needs more memory than a phone gives a web page,
// so the flight was filmed frame by frame from the live city (scripts/city3d/film.cjs) and scrolling moves through the film.
// It needs one small canvas and one decoded picture at a time.
const TRIES = 3;
export const canFilm = () => 'VideoDecoder' in window && 'EncodedVideoChunk' in window;
export const shapeOf = (w, h) => (w / h < 1.12 ? 'tall' : 'wide');

export async function createFilm(canvas, base, shape, { progress = () => {}, fail = () => {} } = {}) {
  const stop = new AbortController(), res = await fetch(`${base}-${shape}.film`, { signal: stop.signal }); if (!res.ok) throw Error('film ' + res.status);
  // file: length of the notes (4 bytes), notes (JSON), decoder settings, then the pictures one after another
  const rd = res.body.getReader(); let buf = new Uint8Array(0), have = 0, H = null, at0 = 0, off = null, avail = 0, over = false;
  const grow = (n) => { const b = new Uint8Array(n); b.set(buf.subarray(0, have)); buf = b; };
  const more = async () => {
    const { done, value } = await rd.read(); if (done) { over = true; return false; }
    if (have + value.length > buf.length) grow(have + value.length); buf.set(value, have); have += value.length;
    if (!H && have > 4) { const n = new DataView(buf.buffer).getUint32(0, true); if (have >= 4 + n) { H = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n))); at0 = 4 + n + H.setup; off = [at0]; for (const s of H.sizes) off.push(off[off.length - 1] + s); grow(Math.max(have, off[off.length - 1])); } }
    if (H) { while (avail < H.sizes.length && off[avail + 1] <= have) avail++; progress(have / off[off.length - 1]); }
    return true;
  };
  while (!avail && await more()); if (!avail) throw Error('film is empty');
  const N = H.sizes.length, setup = { codec: H.codec, codedWidth: H.w, codedHeight: H.h, optimizeForLatency: true, ...(H.setup ? { description: buf.slice(at0 - H.setup, at0) } : {}) };
  if (!(await VideoDecoder.isConfigSupported(setup)).supported) { stop.abort(); throw Error('film format not supported'); }
  canvas.width = H.w; canvas.height = H.h; const g = canvas.getContext('2d', { alpha: false });
  let D = null, want = 0, shown = -1e6, fed = -1e6, wait = 0, stamp = 0, bad = 0, off_ = false, timer = 0, flushing = false, first; const order = new Map(), ready = new Promise((ok, no) => { first = { ok, no }; });
  const lost = (e) => { if (off_) return; try { if (D && D.state !== 'closed') D.close(); } catch {} D = null; order.clear(); wait = 0; fed = -1e6; flushing = false; clearTimeout(timer); if (++bad > TRIES) { off_ = true; first.no(e); fail(e); } else setTimeout(pump, 60); };
  const make = () => { const me = new VideoDecoder({ error: (e) => { if (D === me) lost(e); }, output: (f) => {
    const i = order.get(f.timestamp); order.delete(f.timestamp);
    // only draw pictures that bring us closer to where the visitor has scrolled
    if (D === me && !off_ && i !== undefined) { wait--; bad = 0; if (Math.abs(i - want) < Math.abs(shown - want)) { g.drawImage(f, 0, 0, H.w, H.h); shown = i; first.ok(); } }
    f.close(); if (D === me && !wait) { clearTimeout(timer); pump(); } } }); me.configure(setup); D = me; };
  function pump() {
    if (off_ || wait || flushing || shown === want) return;
    try {
      if (!D || D.state === 'closed') { D = null; fed = -1e6; make(); }
      const key = want - want % H.every; let i = fed < want && fed >= key - H.every ? fed + 1 : key; const end = Math.min(want, i + H.every * 2);
      for (; i <= end; i++) { order.set(++stamp, i); wait++; D.decode(new EncodedVideoChunk({ type: i % H.every ? 'delta' : 'key', timestamp: stamp, data: buf.subarray(off[i], off[i + 1]) })); fed = i; }
      // a decoder that holds pictures back is asked to hand them over
      const me = D; clearTimeout(timer); timer = setTimeout(async () => { if (!wait || D !== me) return; flushing = true; try { await me.flush(); } catch {} if (D !== me) return; flushing = false; fed = -1e6; if (wait) { order.clear(); wait = 0; } pump(); }, 160);
    } catch (e) { lost(e); }
  }
  pump(); const slow = setTimeout(() => first.no(Error('film did not start')), 8000); try { await ready; } catch (e) { off_ = true; stop.abort(); try { D?.close(); } catch {} throw e; } finally { clearTimeout(slow); }
  (async () => { try { while (!off_ && await more()) if (aim > want) go(aim); } catch (e) { if (!off_) fail(e); } })();
  let aim = 0; // which picture belongs to a scroll position (the film has more pictures where the view changes fast)
  const at = (p) => { const W = H.when, n = W.length - 1; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (W[m] <= p) a = m; else b = m; } return Math.round((a + (p - W[a]) / (W[b] - W[a])) / n * (N - 1)); };
  const go = (i) => { aim = i; want = Math.min(i, avail - 1); pump(); };
  return { shape, count: N, get shown() { return shown; }, get loaded() { return over || avail === N; }, draw(p) { go(at(p)); },
    // where a place name stands on the page: the film fills the screen, so its edges can be cut off
    spot(k, p, w, h) { const s = H.names[k], i = at(p) - (s ? s[0] : 0); if (!s || i < 0 || i * 2 >= s[1].length || s[1][i * 2] === null) return null; const z = Math.max(w / H.w, h / H.h); return [(s[1][i * 2] / 1e4 - .5) * H.w * z + w / 2, (s[1][i * 2 + 1] / 1e4 - .5) * H.h * z + h / 2]; },
    dispose() { off_ = true; clearTimeout(timer); stop.abort(); try { if (D && D.state !== 'closed') D.close(); } catch {} D = null; buf = null; } };
}
