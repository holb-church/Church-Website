// Joins the 3D city to the page: scroll drives the camera, captions and landmark labels follow it.
import { at } from './journey.js'; import { canFilm, createFilm, shapeOf } from './film.js';
const LABELS = [ // name, east, north, height, from, to
  ['Grouse Mountain', 1750, 14000, 1240, -1, .047], ['Downtown Vancouver', -1450, 2850, 200, -1, .043], ['Stanley Park', -3300, 4850, 90, .06, .157], ['Lions Gate Bridge', -2690, 6358, 118, .06, .145],
  ['Canada Place', -790, 3190, 58, .17, .293], ['Harbour Centre', -885, 2747, 178, .255, .34], ['BC Place', -873, 1857, 64, .302, .383], ['Science World', -262, 1498, 50, .34, .43], ['Fraser Street', 690, -900, 62, .45, .548],
  ['East 49th Avenue', 681, -3845, 95.5, .632, .686], ['East 50th Avenue', 640, -3949, 88.5, .872, .915], ['Come in here', 629.2, -3969, 98, .868, .915]];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function mount(root, load, play = false) {
  const stage = root.querySelector('[data-stage]'), canvas = root.querySelector('canvas'), caps = [...root.querySelectorAll('[data-from]')], bar = root.querySelector('[data-load]'), tags = root.querySelector('[data-tags]');
  const q = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches && !play && !q.has('motion');
  // phones and tablets play a film of the same flight (film.js): the live city needs more memory than a phone gives a page
  const side = Math.min(screen.width, screen.height), touch = side < 600 || matchMedia('(pointer: coarse)').matches, ask = q.get('flight'), small = touch || side < 820;
  const test = touch && ask !== '3d' ? null : document.createElement('canvas').getContext('webgl2'), film = ask === 'film' || !test || !('DecompressionStream' in window), able = !film || canFilm();
  // if the page was closed by the browser while the flight ran, show the still picture for a day instead of trying again
  const mark = (v) => { try { if (v) localStorage.setItem('flight-open', Date.now()); else localStorage.removeItem('flight-open'); } catch {} }, crashed = (() => { try { return !ask && !play && Date.now() - (+localStorage.getItem('flight-open') || 0) < 864e5; } catch { return false; } })();
  if (still || crashed || !able || navigator.connection?.saveData) {
    root.classList.add('still');
    // less motion is only a default: offer the flight to anyone who wants it
    if (still && !crashed && able) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-line'; b.textContent = 'Play the 3D flight'; root.querySelector('.last .actions').append(b); b.addEventListener('click', () => { b.remove(); root.classList.remove('still'); mount(root, load, true); root.scrollIntoView(); }); }
    return; }
  test?.getExtension('WEBGL_lose_context')?.loseContext();
  const tier = small || (navigator.deviceMemory || 8) < 4 ? 'medium' : 'high';
  let C = null, p = 0, goal = 0, seen = false, raf = 0, last = 0, pr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6), maxPr = pr, mx = 0, my = 0, tx = 0, ty = 0, slow = 0, n = 0, t0 = performance.now();
  const els = LABELS.map((l) => { const e = document.createElement('span'); e.className = 'tag'; e.innerHTML = '<b></b>'; e.firstChild.textContent = l[0]; tags.append(e); return e; });
  const read = () => { const r = root.getBoundingClientRect(), h = r.height - stage.clientHeight; goal = clamp(-r.top / h); };
  const words = () => { let top = 0; for (const c of caps) { const a = +c.dataset.from, b = +c.dataset.to, v = (a <= 0 ? 1 : ss(a - .012, a + .022, p)) * (b >= 1 ? 1 : 1 - ss(b - .022, b + .012, p)); c.style.opacity = v; top = Math.max(top, v); c.style.transform = `translateY(${(1 - v) * (p < (a + b) / 2 ? 22 : -22)}px)`; c.style.visibility = v < .01 ? 'hidden' : 'visible'; } root.dataset.time = p < .427 ? 'day' : 'dusk'; root.style.setProperty('--p', p); root.style.setProperty('--shade', (.18 + .82 * top).toFixed(3)); };
  function place(w, h) {
    const box = caps.filter((c) => +c.style.opacity > .05).flatMap((c) => [...c.children].map((e) => e.getBoundingClientRect())), sr = stage.getBoundingClientRect(), used = [];
    LABELS.forEach((l, i) => { const e = els[i], v = ss(l[4] - .015, l[4] + .02, p) * (1 - ss(l[5] - .02, l[5] + .01, p)); if (v < .01) { e.style.opacity = 0; return; }
      const s = film ? C.spot(i, p, w, h) : ((q) => q[2] < 1 && [q[0] * w, q[1] * h])(C.project(l[1], l[2], l[3])), x = s ? s[0] : 0, y = s ? s[1] : 0, W = e.firstChild.offsetWidth / 2 + 10; let ok = !!s && x > W && x < w - W && y > 90 && y < h - 40; const R = [x - W, y - 74, x + W, y];
      if (ok) for (const b of box) if (R[0] < b.right - sr.left + 12 && R[2] > b.left - sr.left - 12 && R[1] < b.bottom - sr.top + 10 && R[3] > b.top - sr.top - 10) ok = false;
      if (ok) for (const u of used) if (R[0] < u[2] && R[2] > u[0] && R[1] < u[3] - 34 && R[3] > u[1]) ok = false; if (ok) used.push(R);
      const o = +e.style.opacity || 0; e.style.opacity = o + ((ok ? v : 0) - o) * .2; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; });
  }
  function frame(now) {
    raf = 0; if (!C) return; const dt = Math.min(.1, (now - last) / 1000 || .016); const raw = now - last; last = now;
    const k = 1 - Math.exp(-dt * 5.2); p += (goal - p) * k; if (Math.abs(goal - p) < 1e-5) p = goal; mx += (tx - mx) * k * .6; my += (ty - my) * k * .6;
    const w = stage.clientWidth, h = stage.clientHeight; if (film) C.draw(p); else { C.size(w, h, pr); draw(w, h, (now - t0) / 1000); }
    // keep it smooth: soften or sharpen the picture to suit the visitor's computer
    if (!film && raw < 250) { slow += raw; if (++n === 45) { const a = slow / n; if (a > 23 && pr > .7) pr = Math.max(.7, pr * .82), maxPr = Math.min(maxPr, pr * 1.12); else if (a < 13 && pr < maxPr) pr = Math.min(maxPr, pr * 1.1); slow = n = 0; } }
    words(); place(w, h); if (seen) raf = requestAnimationFrame(frame);
  }
  function draw(w, h, t) { const s = at(p, w / h < 1.25 ? Math.min(1.9, 1.25 / (w / h)) : 1), d = Math.hypot(s.at[0] - s.eye[0], s.at[1] - s.eye[1]), ux = (s.at[1] - s.eye[1]) / d, uy = -(s.at[0] - s.eye[0]) / d; s.eye[0] += ux * mx * d * .035; s.eye[1] += uy * mx * d * .035; s.eye[2] += my * d * .012; C.render(s, t); }
  const wake = () => { if (seen && C && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  read(); p = goal; words();
  addEventListener('scroll', () => { read(); if (!C) { p = goal; words(); } wake(); }, { passive: true }); addEventListener('resize', () => { read(); if (film && C && shapeOf(stage.clientWidth, stage.clientHeight) !== C.shape) roll(); wake(); });
  if (!small) stage.addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; });
  const giveUp = (e) => { if (e) console.error('City flight:', e); C = null; mark(0); root.classList.remove('ready'); root.classList.add('still'); };
  // the film comes in two shapes, for upright and sideways screens
  let take = 0; const roll = async () => { const me = ++take; C?.dispose(); C = null; root.classList.remove('ready');
    try { const f = await createFilm(canvas, root.dataset.reel, shapeOf(stage.clientWidth, stage.clientHeight), { progress: (v) => { bar.style.transform = `scaleX(${v})`; }, fail: (e) => { if (me === take) giveUp(e); } }); if (me !== take) { f.dispose(); return; }
      C = f; root.flight = { C, set: (v) => { p = goal = v; }, get p() { return p; } }; read(); p = goal; C.draw(p); root.classList.add('ready'); wake(); } catch (e) { if (me === take) giveUp(e); } };
  let started = false; const start = async () => { if (started) return; started = true; mark(1); addEventListener('pagehide', () => mark(0)); setTimeout(() => mark(0), 25000);
    if (film) return roll();
    try { const { createCity } = await load(); const m = new Image(); m.src = root.dataset.mark; await m.decode(); const c = document.createElement('canvas'); c.width = 1024; c.height = 512; c.getContext('2d').drawImage(m, 0, 0, 1024, 512);
      const city = await createCity(canvas, { tier, samples: small ? 2 : 4, data: root.dataset.city, mark: c, keep: q.has('keep'), progress: (v) => { bar.style.transform = `scaleX(${v})`; } });
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); giveUp(); });
      C = city; root.flight = { C, set: (v) => { p = goal = v; }, get p() { return p; } }; read(); p = goal; const w = stage.clientWidth, h = stage.clientHeight; C.size(w, h, pr); draw(w, h, 0); root.classList.add('ready'); wake();
    } catch (e) { giveUp(e); } };
  new IntersectionObserver((e) => { if (e[0].isIntersecting) start(); }, { rootMargin: '150% 0px' }).observe(root);
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; wake(); }).observe(root);
}
