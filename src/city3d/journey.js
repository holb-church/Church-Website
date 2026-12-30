// The scroll: one unbroken camera move from English Bay, past the landmarks, down Fraser Street to the church,
// then back up to see the light go out over the whole city.
// p scroll position, e camera [east, north, height], a look-at point, f lens angle, d dusk, n church light, w reach of the light (m)
export const KEYS = [
  { p: 0,    e: [-7000, 900, 330],  a: [-1900, 3500, 345], f: 17.5, d: 0, n: 0, w: 0, b: 0, s: 0, fo: 6000, ap: 0 },
  { p: .13,  e: [-4150, 7150, 210], a: [-2420, 5500, 70], f: 36, d: .04, n: 0, w: 0, b: 0, s: 0, fo: 2000, ap: .02 },
  { p: .25,  e: [-1260, 3830, 165], a: [-800, 3040, 45],  f: 38, d: .14, n: 0, w: 0, b: 0, s: 0, fo: 1000, ap: .04 },
  { p: .36,  e: [-690, 2790, 250], a: [-660, 1700, 25],  f: 42, d: .23, n: 0, w: 0, b: 0, s: 0, fo: 1300, ap: .05 },
  { p: .46,  e: [-560, 2130, 205],  a: [40, 700, 12],      f: 45, d: .36, n: 0, w: 0, b: 0, s: .12, fo: 900, ap: .05 },
  { p: .56,  e: [610, 760, 330],    a: [690, -1500, 45],   f: 42, d: .58, n: .4, w: 0, b: .5, s: .85, fo: 1800, ap: .04 },
  { p: .67,  e: [745, -2350, 300],  a: [655, -3900, 85],   f: 38, d: .74, n: 1, w: 0, b: .5, s: 1, fo: 1500, ap: .06 },
  { p: .76,  e: [772, -3885, 138],  a: [646, -3969, 89],   f: 34, d: .90, n: 1, w: 40, b: .03, s: .45, fo: 180, ap: .2 },
  { p: .82,  e: [704, -4016, 145],  a: [638, -3966, 89],   f: 33, d: .97, n: 1, w: 70, b: 0, s: .1, fo: 100, ap: .15 },
  { p: .875, e: [694, -4044, 146],  a: [637, -3960, 88],   f: 34, d: .98, n: 1, w: 90, b: 0, s: .1, fo: 110, ap: .13 },
  { p: .93,  e: [716, -4190, 172],  a: [628, -3620, 74],   f: 38, d: 1,   n: 1, w: 1400, b: 0, s: .1, fo: 400, ap: .04 },
  { p: 1,    e: [738, -4300, 205],  a: [600, -2900, 84],   f: 38, d: 1,   n: 1, w: 16000, b: 0, s: .1, fo: 3000, ap: 0 },
];
const N = KEYS.length;
// monotone cubic through the keys, so the move never overshoots or stops between them
function tangents(get) { const d = [], m = []; for (let i = 0; i < N - 1; i++) d.push((get(KEYS[i + 1]) - get(KEYS[i])) / (KEYS[i + 1].p - KEYS[i].p)); for (let i = 0; i < N; i++) { if (i === 0 || i === N - 1) { m.push(i ? 0 : d[0] * .6); continue; } const a = d[i - 1], b = d[i], h0 = KEYS[i].p - KEYS[i - 1].p, h1 = KEYS[i + 1].p - KEYS[i].p; m.push(a * b <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b)); } return m; }
const track = (get) => { const m = tangents(get); return (i, t, h) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * get(KEYS[i]) + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * get(KEYS[i + 1]) + (t3 - t2) * h * m[i + 1]; }; };
const T = {}; for (const k of ['f', 'd', 'n', 'b', 's', 'ap']) T[k] = track((q) => q[k]); T.w = track((q) => Math.log(q.w + 1)); T.fo = track((q) => Math.log(q.fo)); T.e = [0, 1, 2].map((c) => track((q) => q.e[c])); T.a = [0, 1, 2].map((c) => track((q) => q.a[c]));
export function at(p, tall = 1) {
  p = Math.min(1, Math.max(0, p)); let i = 0; while (i < N - 2 && p > KEYS[i + 1].p) i++; const h = KEYS[i + 1].p - KEYS[i].p, t = (p - KEYS[i].p) / h, g = (f) => f(i, t, h);
  const d = g(T.d), n = Math.max(0, g(T.n)); let f = g(T.f); if (tall > 1) f = Math.min(62, 2 * Math.atan(Math.tan(f * Math.PI / 360) * tall) * 180 / Math.PI);
  const u = Math.min(1, Math.max(0, (p - .62) / .16)), sh = (tall > 1.35 ? .20 : .13) * (1 - u * u * (3 - 2 * u)); // sky above the city, room for the words
  // at our door, wide screens keep the church clear of the words on the left
  const z = tall > 1 ? 0 : Math.min(1, Math.max(0, (p - .69) / .08)) * (1 - Math.min(1, Math.max(0, (p - .87) / .07)));
  return { shift: [-.24 * z * z * (3 - 2 * z), sh + .12 * z * z * (3 - 2 * z)], eye: T.e.map(g), at: T.a.map(g), fov: f, dusk: Math.min(1, Math.max(0, d)), night: n, wave: Math.exp(g(T.w)) - 1, beam: Math.max(0, g(T.b)), fraser: Math.min(1, Math.max(0, g(T.s))), focus: Math.exp(g(T.fo)), ap: g(T.ap), bloom: .035 + .10 * Math.min(1, Math.max(0, (d - .4) / .5)), exp: 1.06 + .12 * Math.sin(Math.min(1, d) * Math.PI), water: p < .60 };
}
