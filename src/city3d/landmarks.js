// The buildings people know Vancouver by, modelled by hand in metres at their real positions.
// Frame: x east, y up, z south. m = material: 0 plain, 1 windows, 2 glowing fabric, 3 dome panel, 4 always-lit lamp
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.u = []; this.M = new THREE.Matrix4(); this.col = [1, 1, 1]; this.m = 0; this.k = 0; }
  at(x, north, y = 0, rot = 0) { this.M = new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, -north); return this; }
  ink(hex, m = 0, k = 0) { const c = new THREE.Color(hex); this.col = [c.r, c.g, c.b]; this.m = m; this.k = k; return this; }
  tri(a, b, c, na, nb, nc, ua, ub, uc) {
    const n = na ? null : b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const R = new THREE.Matrix3().setFromMatrix4(this.M);
    [[a, na, ua], [b, nb, ub], [c, nc, uc]].forEach(([v, nn, uv]) => {
      const w = v.clone().applyMatrix4(this.M), q = (nn || n).clone().applyMatrix3(R);
      this.p.push(w.x, w.y, w.z); this.n.push(q.x, q.y, q.z); this.c.push(...this.col); this.e.push(this.m, this.k); this.u.push(uv ? uv[0] : 0, uv ? uv[1] : 0);
    });
  }
  quad(a, b, c, d, w, h, w0 = 0, h0 = 0) { this.tri(a, b, c, 0, 0, 0, [w0, h0], [w0 + w, h0], [w0 + w, h0 + h]); this.tri(a, c, d, 0, 0, 0, [w0, h0], [w0 + w, h0 + h], [w0, h0 + h]); }
  // extruded outline: pts [[x,z]...] counter-clockwise seen from above
  prism(pts, y0, y1, top = true, scale = 1, roofInk) {
    const n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    if (area > 0) pts = pts.slice().reverse();
    let u = 0; const cx = pts.reduce((s, q) => s + q[0], 0) / n, cz = pts.reduce((s, q) => s + q[1], 0) / n;
    const T = pts.map((q) => [cx + (q[0] - cx) * scale, cz + (q[1] - cz) * scale]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = pts[i], b = pts[j], w = Math.hypot(a[0] - b[0], a[1] - b[1]); this.quad(V(a[0], y0, a[1]), V(b[0], y0, b[1]), V(T[j][0], y1, T[j][1]), V(T[i][0], y1, T[i][1]), w, y1 - y0, u); u += w; }
    if (top) { const m = this.m; if (m === 1) this.m = 0; const f = THREE.ShapeUtils.triangulateShape(T.map((q) => new THREE.Vector2(q[0], -q[1])), []); for (const t of f) this.tri(V(T[t[0]][0], y1, T[t[0]][1]), V(T[t[1]][0], y1, T[t[1]][1]), V(T[t[2]][0], y1, T[t[2]][1])); this.m = m; }
    return this;
  }
  box(x, y, z, w, h, d, top = true) { return this.prism([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y, y + h, top); }
  hip(x, y, z, w, h, d, r = .3) { const W = w / 2, D = d / 2, R = Math.max(0, W - D) + W * r * .3; const a = V(x - W, y, z + D), b = V(x + W, y, z + D), c = V(x + W, y, z - D), e = V(x - W, y, z - D), p = V(x - R, y + h, z), q = V(x + R, y + h, z); this.tri(a, b, q); this.tri(a, q, p); this.tri(c, e, p); this.tri(c, p, q); this.tri(b, c, q); this.tri(e, a, p); return this; }
  // lathe: profile [[r,y]...]
  lathe(x, z, prof, seg = 24, smooth = true) {
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, [r0, y0] = prof[j], [r1, y1] = prof[j + 1];
      const P = (r, y, a) => V(x + r * Math.cos(a), y, z - r * Math.sin(a)); const l = Math.hypot(r1 - r0, y1 - y0) || 1, nn = (a) => V((y1 - y0) / l * Math.cos(a), (r0 - r1) / l, -(y1 - y0) / l * Math.sin(a));
      const A = P(r0, y0, a0), B = P(r0, y0, a1), C = P(r1, y1, a1), D = P(r1, y1, a0), w = r0 * 6.283 / seg, U = i * w;
      const na = smooth ? nn(a0) : nn((a0 + a1) / 2), nb = smooth ? nn(a1) : na;
      if (r0 > 1e-3) this.tri(A, B, C, na, nb, nb, [U, y0], [U + w, y0], [U + w, y1]);
      if (r1 > 1e-3) this.tri(A, C, D, na, nb, na, [U, y0], [U + w, y1], [U, y1]);
    } return this;
  }
  // round bar between two points
  bar(a, b, r, seg = 4) {
    const d = b.clone().sub(a), l = d.length(); d.normalize(); const s = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), p = d.clone().cross(s).normalize(), q = d.clone().cross(p);
    for (let i = 0; i < seg; i++) { const f = (k) => { const t = k / seg * 6.28318; return p.clone().multiplyScalar(Math.cos(t)).add(q.clone().multiplyScalar(Math.sin(t))); }; const n0 = f(i), n1 = f(i + 1); const A = a.clone().addScaledVector(n0, r), B = a.clone().addScaledVector(n1, r), C = b.clone().addScaledVector(n1, r), D = b.clone().addScaledVector(n0, r); this.tri(A, C, B, n0, n1, n1); this.tri(A, D, C, n0, n0, n1); }
    return this;
  }
  // open surface from a function (s,t) -> Vector3, seen from both sides
  sheet(f, ns, nt) {
    const g = []; for (let i = 0; i <= ns; i++) { g.push([]); for (let j = 0; j <= nt; j++) g[i].push(f(i / ns, j / nt)); }
    const N = (i, j) => { const a = g[Math.min(i + 1, ns)][j].clone().sub(g[Math.max(i - 1, 0)][j]), b = g[i][Math.min(j + 1, nt)].clone().sub(g[i][Math.max(j - 1, 0)]); const n = a.cross(b).normalize(); return n.y < 0 ? n.negate() : n; };
    for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) { const A = g[i][j], B = g[i + 1][j], C = g[i + 1][j + 1], D = g[i][j + 1], a = N(i, j), b = N(i + 1, j), c = N(i + 1, j + 1), d = N(i, j + 1); this.tri(A, B, C, a, b, c); this.tri(A, C, D, a, c, d); }
    return this;
  }
  build() { const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('col', f(this.c, 3)); g.setAttribute('mat', f(this.e, 2)); g.setAttribute('fuv', f(this.u, 2)); return g; }
}
const W = '#f1eadb', STEEL = '#8f979b', STONE = '#cdbfa5', GREEN = '#6d9c86';

export function landmarks(H, bridges) {
  const b = new Builder();
  canadaPlace(b); harbourCentre(b, H); bcPlace(b, H); scienceWorld(b); lionsGate(b, H); copperRoofs(b, H); convention(b); bloedel(b, H);
  cranes(b); ships(b); otherBridges(b, bridges, H); rogers(b, H); planetarium(b, H); eastVan(b, H);
  return b;
}
function canadaPlace(b) {
  // the pier runs out along this axis; five white sails stand on it, with the hotel at the shore end
  const A = [-985, 3095], B = [-566, 3289], L = Math.hypot(B[0] - A[0], B[1] - A[1]), rot = Math.atan2(B[1] - A[1], B[0] - A[0]);
  b.at((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0, rot);
  b.ink('#d9d0bf', 1, 3).prism([[-L / 2, -38], [L / 2 - 26, -38], [L / 2, -14], [L / 2, 14], [L / 2 - 26, 38], [-L / 2, 38]], 0, 14).ink(W).prism([[-L / 2 + 6, -30], [L / 2 - 34, -30], [L / 2 - 12, 0], [L / 2 - 34, 30], [-L / 2 + 6, 30]], 14, 19);
  const n = 5, s0 = -58, step = 47;
  for (let i = 0; i < n; i++) {
    const c = s0 + i * step; b.ink('#fffdf6', 2);
    b.sheet((s, t) => { const u = s * 2 - 1, v = t * 2 - 1; const ridge = Math.pow(1 - Math.abs(u), 1.75), mast = Math.exp(-Math.pow((Math.abs(v) - .52) / .2, 2)); const y = 20 + ridge * (17 + 15 * mast - 5 * v * v) + 2.5 * (1 - v * v) * (1 - ridge); return V(c + u * step * .5, y, v * 31 * (1 - .12 * (1 - Math.abs(u)))); }, 14, 18);
    b.ink(W); for (const v of [-.52, .52]) b.bar(V(c, 18, v * 31), V(c, 56, v * 29), .55, 5);
  }
  // Pan Pacific hotel, stepped
  b.ink('#e2d9c7', 1, 5).box(-L / 2 + 44, 14, 6, 74, 52, 44).box(-L / 2 + 40, 66, 6, 52, 18, 36).box(-L / 2 + 36, 84, 6, 30, 10, 26);
}
function convention(b) {
  b.at(-1155, 3228, 0, -.42 + Math.PI / 2 * 0); const p = [[-78, -46], [20, -62], [80, -30], [92, 26], [40, 56], [-70, 52], [-96, 6]];
  b.ink('#b9cad0', 1, 6).prism(p, 0, 20, false); b.ink('#5d6b45').prism(p.map((q) => [q[0] * 1.02, q[1] * 1.02]), 20, 23.5, true, .94);
}
function harbourCentre(b, H) {
  const y = H(-882, 2750); b.at(-882, 2750, y, .79);
  b.ink('#c9beac', 1, 2).box(0, 0, 0, 70, 24, 32).ink('#d8cfbf', 1, 7).box(-4, 24, 0, 33, 86, 30);
  b.ink('#d6cbb8').box(-4, 110, 0, 11, 14, 11).lathe(-4, 0, [[7, 108], [7, 118], [19, 124], [23, 127]], 40);
  b.ink('#f6e3b0', 4).lathe(-4, 0, [[23, 127], [23.5, 131]], 40).ink('#e9e1d2').lathe(-4, 0, [[23.5, 131], [23, 134.5], [17, 138], [8, 140], [6, 147], [0, 147]], 40);
  b.ink(STEEL).bar(V(-4, 147, 0), V(-4, 177, 0), 1, 6);
}
function bcPlace(b, H) {
  const y = 4, cx = -873, cn = 1857; b.at(cx, cn, y, .6); const seg = 72, rx = 116, rz = 95;
  const E = (k, a, yy) => V(rx * k * Math.cos(a), yy, -rz * k * Math.sin(a)), ring = (k0, y0, k1, y1) => { for (let i = 0; i < seg; i++) { const a = i / seg * 6.28318, c = (i + 1) / seg * 6.28318; b.quad(E(k0, a, y0), E(k0, c, y0), E(k1, c, y1), E(k1, a, y1), 9.4, y1 - y0, i * 9.4); } };
  b.ink('#d5ccbb', 1, 2); ring(1, 0, 1.0, 15); b.ink('#b9c4c8', 1, 6); ring(1.02, 15, 1.045, 31); b.ink('#f2ead9', 2); ring(1.045, 31, 1.03, 35);
  // fabric roof: ribs between 36 masts
  b.ink('#fbf6ea', 2); b.sheet((s, t) => { const a = t * 6.283185, r = 1.03 - s * .72, rib = Math.abs(Math.sin(a * 18)); return V(rx * r * Math.cos(a), 35 + 9 * Math.sin(s * 1.57) - 2.6 * rib * Math.sin(Math.min(1, s * 1.15) * 3.14), -rz * r * Math.sin(a)); }, 7, 144);
  b.ink('#e4dccb', 2); b.sheet((s, t) => { const a = t * 6.283185, r = .31 * (1 - s); return V(rx * r * Math.cos(a), 45 + 3 * s, -rz * r * Math.sin(a)); }, 2, 36);
  for (let i = 0; i < 36; i++) { const a = (i + .5) / 36 * 6.28318, top = E(1.06, a, 62); b.ink('#f4eee1').bar(E(1.03, a, 30), top, 1.05, 5); b.ink('#dcd5c6').bar(top, E(.31, a, 46), .32, 3).bar(top, E(1.045, a, 31), .3, 3); }
}
function scienceWorld(b) {
  b.at(-262, 1498, 1.5, .3); b.ink('#e8e2d4', 1, 3).prism([[-46, -18], [-20, -40], [24, -38], [46, -12], [44, 22], [18, 42], [-24, 38], [-48, 16]], 0, 10).ink('#f3eee2').prism([[-30, -26], [10, -30], [34, -8], [28, 24], [-6, 32], [-34, 12]], 10, 15);
  // faceted silver dome: 47 m to the top, its corner lights come on at night
  const g = new THREE.IcosahedronGeometry(21, 4), p = g.attributes.position, q = V(0, 0, 0); b.ink('#c3ccd0', 3); const cy = 27.5;
  for (let i = 0; i < p.count; i += 3) { const t = [0, 1, 2].map((k) => V(p.getX(i + k), p.getY(i + k), p.getZ(i + k))); if (t.every((v) => v.y < -15)) continue; const c = t[0].clone().add(t[1]).add(t[2]).divideScalar(3); b.k = (Math.abs(Math.sin(c.x * 12.9 + c.y * 78.2 + c.z * 37.7) * 43758.5) % 1); t.forEach((v) => v.y += cy); b.tri(t[0], t[1], t[2], 0, 0, 0, [0, 0], [1, 0], [0, 1]); }
}
function lionsGate(b, H) {
  // two 111 m towers, a 473 m main span, deck about 61 m over the water
  const A = [-3054, 5760], B = [-2239, 7099], L = Math.hypot(B[0] - A[0], B[1] - A[1]), rot = Math.atan2(B[1] - A[1], B[0] - A[0]); b.at(A[0], A[1], 0, rot);
  const G = '#7e9a8c', t1 = 187, t2 = t1 + 473, e1 = t2 + 187; const deck = (x) => x < t1 ? 58 + 6 * x / t1 : x < t2 ? 64 + 5 * Math.sin((x - t1) / 473 * Math.PI) : 64 - 52 * Math.pow((x - t2) / (L - t2), 1.15);
  b.ink('#b3ab9a'); for (let x = -60; x < L; x += 20) { const a = x < 0 ? 58 : deck(x), c = x + 20 <= 0 ? 58 : deck(x + 20); b.k = 1; b.m = 5; b.quad(V(x, a, 6.5), V(x + 20, c, 6.5), V(x + 20, c, -6.5), V(x, a, -6.5), 20, 13); b.m = 0; b.k = 0; for (const s of [-1, 1]) { const p = V(x, a - 4, s * 6.5), q = V(x + 20, c - 4, s * 6.5), r = V(x + 20, c + 1, s * 6.5), t = V(x, a + 1, s * 6.5); s > 0 ? b.quad(p, q, r, t, 20, 5) : b.quad(q, p, t, r, 20, 5); } }
  b.ink(G); for (const x of [t1, t2]) {
    for (const s of [-1, 1]) { b.bar(V(x - 3, 0, s * 10.5), V(x - 1, 111, s * 7.5), 1.5, 6).bar(V(x + 3, 0, s * 10.5), V(x + 1, 111, s * 7.5), 1.5, 6); b.ink('#efe3c0', 4).bar(V(x, 111, s * 7.5), V(x, 114, s * 7.5), 1, 6).ink(G); }
    for (const y of [22, 44, 76, 94, 108]) { const w = 10.5 - y / 111 * 3; b.bar(V(x, y, -w), V(x, y, w), 1.4, 5); } const X = (y0, y1) => { const w = 10.5 - (y0 + y1) / 222 * 3; b.bar(V(x, y0, -w), V(x, y1, w), .8, 4).bar(V(x, y0, w), V(x, y1, -w), .8, 4); }; X(4, 22); X(24, 44); X(78, 94);
    b.ink('#a9a08f').box(x, -3, 0, 18, 8, 34).ink(G);
  }
  const cab = (x) => x < t1 ? 60 + 51 * Math.pow(x / t1, 1.25) : x < t2 ? 71 + 40 * Math.pow((x - (t1 + t2) / 2) / 236.5, 2) : 60 + 51 * Math.pow((e1 - x) / 187, 1.25);
  for (const s of [-7.2, 7.2]) for (let x = 0; x < e1; x += 11) { const y0 = cab(x), y1 = cab(Math.min(x + 11, e1)); b.ink(G).bar(V(x, y0, s), V(Math.min(x + 11, e1), y1, s), .62, 4); if (y0 > deck(x) + 1.5) b.bar(V(x, y0, s), V(x, deck(x), s), .16, 3); if (Math.round(x / 11) % 2 == 0) b.ink('#ffe9b8', 4).bar(V(x, y0 + .7, s), V(x, y0 + 2, s), .75, 4); }
  b.ink('#a9b0a4'); for (let x = e1; x < L - 60; x += 38) { const y = deck(x) - 4; for (const s of [-1, 1]) b.bar(V(x, 0, s * 5.5), V(x, y, s * 5), .9, 4); b.bar(V(x, y - 2, -5), V(x, y - 2, 5), .8, 4); }
  // the two lions at the park end
  b.ink('#cfc6b3').box(-40, 57, 11, 7, 5, 4).box(-40, 57, -11, 7, 5, 4);
}
function copperRoofs(b, H) {
  // Hotel Vancouver: steep green chateau roof
  let y = H(-1536, 2643); b.at(-1536, 2643, y, .78); b.ink(GREEN).hip(0, 78, 0, 46, 32, 20, .4); for (const [x, z] of [[-34, 0], [34, 0], [0, 24], [0, -24]]) b.hip(x, 60, z, 24, 14, 15, .3); b.bar(V(0, 108, 0), V(0, 117, 0), .5, 5);
  // Marine Building crown
  y = H(-1246, 3058); b.at(-1246, 3058, y, .4); b.ink('#7fa08c').hip(0, 88, 0, 11, 11, 11, 0).ink('#e8c98a', 4).bar(V(0, 98, 0), V(0, 101, 0), .4, 5);
  // Sun Tower dome
  y = H(-616, 2333); b.at(-616, 2333, y); b.ink(GREEN).lathe(0, 0, [[9.5, 73], [9, 77], [7, 81], [3.5, 84], [1.2, 86], [1, 91], [0, 92]], 20);
  // Holy Rosary spires
  y = H(-1062, 2440); b.at(-1062, 2440, y); b.ink('#8a8f94').hip(0, 40, 0, 8, 26, 8, 0);
  // City Hall
  y = H(-1015, 98); b.at(-1015, 98, y); b.ink('#efe7d6', 1, 2).box(0, 0, 0, 74, 21, 20).box(0, 21, 0, 40, 18, 18).box(0, 39, 0, 18, 13, 16).ink('#f8d98f', 4).box(0, 52, 0, 11, 5, 11).ink(W).box(0, 57, 0, 7, 4, 7);
}
function bloedel(b, H) { const y = H(-1001, -1995); b.at(-1001, -1995, y); b.ink('#dfe6e4', 3); const R = 26; const g = new THREE.IcosahedronGeometry(R, 3), p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const t = [0, 1, 2].map((k) => V(p.getX(i + k), p.getY(i + k) - 7, p.getZ(i + k))); if (t.every((v) => v.y < 0)) continue; b.k = (i * .618) % 1; b.tri(t[0], t[1], t[2], 0, 0, 0, [0, 0], [1, 0], [0, 1]); } }
function rogers(b, H) { const y = H(-650, 1990); b.at(-650, 1990, y, .5); b.ink('#eee7d8').lathe(0, 0, [[66, 22], [64, 27], [50, 32], [28, 35], [0, 36]], 40); }
function planetarium(b, H) { const y = H(-3135, 1810); b.at(-3135, 1810, y); b.ink('#efe8da', 1, 2).lathe(0, 0, [[24, 0], [24, 8]], 32).ink('#fbf6ea', 2).lathe(0, 0, [[27, 8], [18, 12], [9, 20], [3, 27], [0, 28]], 32); }
function eastVan(b, H) { // the East Van cross at Clark and 6th, 18 m
  const x = 1625, n = 660, y = H(x, n); b.at(x, n, y, .5); b.ink(STEEL).box(0, 0, 0, 1.6, 6, 1.6).ink('#fff4d8', 4).box(0, 6, 0, 2.6, 13, 1).box(0, 11.5, 0, 9, 2.8, 1); }
function cranes(b) {
  const one = (x, n, r, k) => { b.at(x, n, 3, r); b.ink(k ? '#c9632f' : '#b8482f'); for (const s of [-9, 9]) { b.bar(V(s, 0, -12), V(s, 44, -10), 1, 4).bar(V(s, 0, 12), V(s, 44, 10), 1, 4).bar(V(s, 40, -12), V(s, 40, 12), 1, 4); } b.bar(V(-9, 40, 10), V(9, 40, 10), 1, 4).bar(V(-9, 40, -10), V(9, 40, -10), 1, 4); for (const s of [-3.5, 3.5]) b.bar(V(s, 44, 30), V(s, 46, -62), 1.1, 4); b.bar(V(0, 44, -8), V(0, 72, -6), 1, 4).bar(V(0, 72, -6), V(0, 46, -58), .5, 3).bar(V(0, 72, -6), V(0, 45, 28), .5, 3); };
  [[60, 3310, 0], [150, 3275, 1], [250, 3236, 0], [345, 3198, 1], [1720, 3245, 1], [1810, 3215, 0], [1910, 3180, 1], [2010, 3150, 0], [2110, 3115, 1]].forEach(([x, n, k]) => one(x, n, -.37, k));
}
function ships(b) {
  const freighter = (x, n, r, c, s = 1) => { b.at(x, n, -1, r); const L = 110 * s, B = 15 * s; b.ink(c).prism([[-L, -B], [L * .82, -B], [L, 0], [L * .82, B], [-L, B]], 0, 9 * s).ink('#8f4d3a').prism([[-L * .98, -B * .9], [L * .8, -B * .9], [L * .95, 0], [L * .8, B * .9], [-L * .98, B * .9]], 9 * s, 10.5 * s); for (let i = 0; i < 5; i++) { b.ink('#b98a5b').box(-L * .52 + i * L * .29, 10 * s, 0, L * .2, 2.4 * s, B * 1.3); if (i < 4) b.ink('#e0d6c4').bar(V(-L * .37 + i * L * .29, 10 * s, 0), V(-L * .37 + i * L * .29, 30 * s, 0), 1.1 * s, 4).bar(V(-L * .37 + i * L * .29, 28 * s, 0), V(-L * .37 + i * L * .29 + 18 * s, 21 * s, 0), .7 * s, 4); } b.ink('#f3ecdd', 1, 3).box(-L * .85, 9 * s, 0, 18 * s, 18 * s, B * 1.6).ink('#ffe2a0', 4).box(-L * .85, 28 * s, 0, 2, 3, 2); };
  freighter(-6400, 3500, .5, '#22334f'); freighter(-7600, 4300, .42, '#7c2f28'); freighter(-5500, 4700, .55, '#2c4a44', .85); freighter(-8800, 5200, .5, '#22334f', 1.05); freighter(-7000, 5900, .38, '#5a3a30', .9);
  // cruise ship at Canada Place
  const rot = Math.atan2(194, 419); b.at(-742, 3128, -1, rot); b.ink('#fbf7ee').prism([[-135, -15], [105, -15], [142, 0], [105, 15], [-135, 15]], 0, 14).ink('#fffaf0', 1, 8).prism([[-126, -14], [92, -14], [108, 0], [92, 14], [-126, 14]], 14, 34).prism([[-112, -12], [74, -12], [88, 0], [74, 12], [-112, 12]], 34, 40).ink('#1d3c6b').box(-62, 40, 0, 16, 13, 9).ink(W).box(60, 40, 0, 10, 6, 20);
  // SeaBus and sails
  b.at(-520, 4300, 0, 1.4).ink('#f2ead9', 1, 3).box(0, 0, 0, 34, 6, 13); for (const [x, n] of [[-5000, 2500], [-4700, 2900], [-5350, 2200], [-4850, 3500], [-5900, 2700], [-4550, 2250], [-4350, 5300], [-5100, 1950]]) { b.at(x, n, 0, x * .37).ink('#fffaf0').box(0, 0, 0, 10, 1.4, 3); b.tri(V(.5, 2, 0), V(-4.5, 2, .4), V(.5, 15, 0)); b.tri(V(.5, 15, 0), V(-4.5, 2, .4), V(.5, 2, 0)); b.tri(V(1, 2, 0), V(1, 12, 0), V(5, 2, .3)); b.tri(V(1, 2, 0), V(5, 2, .3), V(1, 12, 0)); }
}
function otherBridges(b, list, H) {
  b.M.identity(); for (const r of list) {
    const w = r[0] / 2, P = []; for (let i = 1; i < r.length; i += 3) P.push(V(r[i], Math.max(H(r[i], r[i + 1]), 0) * (r[i + 2] > 6 ? 0 : 1) + r[i + 2] + .7, -r[i + 1]));
    let last = -1e9, run = 0; for (let i = 0; i < P.length - 1; i++) {
      const d = P[i + 1].clone().sub(P[i]); run += d.length(); const s = V(-d.z, 0, d.x).normalize().multiplyScalar(w), s2 = i + 2 < P.length ? P[i + 2].clone().sub(P[i + 1]) : d, q = V(-s2.z, 0, s2.x).normalize().multiplyScalar(w), pr = i ? P[i].clone().sub(P[i - 1]) : d, q0 = V(-pr.z, 0, pr.x).normalize().multiplyScalar(w); const a = s.clone().add(q0).setLength(w), c = s.clone().add(q).setLength(w), dn = V(0, 2.2, 0);
      const A = P[i].clone().add(a), B = P[i + 1].clone().add(c), C = P[i + 1].clone().sub(c), D = P[i].clone().sub(a); b.ink('#a49d90', 5, 1).quad(A, B, C, D, d.length(), w * 2); b.ink('#c9c0ae'); b.quad(A.clone().sub(dn), B.clone().sub(dn), B, A, 20, 2.2); b.quad(C.clone().sub(dn), D.clone().sub(dn), D, C, 20, 2.2);
      if (run - last > 46 && P[i].y > 6) { last = run; b.bar(V(P[i].x + a.x * .6, 0, P[i].z + a.z * .6), P[i].clone().sub(dn).add(a.clone().multiplyScalar(.6)), 1.3, 5).bar(V(P[i].x - a.x * .6, 0, P[i].z - a.z * .6), P[i].clone().sub(dn).sub(a.clone().multiplyScalar(.6)), 1.3, 5); }
    }
  }
  // Burrard Bridge gateway towers
  const mid = [-2795, 1650], r = Math.atan2(410, 780) * -1; for (const s of [-62, 62]) { b.at(mid[0] + s * .885, mid[1] - s * -.0 + s * .465, 0, .485); for (const z of [-13, 13]) b.ink('#ddd0b6', 1, 2).box(0, 0, z, 11, 44, 7); b.ink('#ddd0b6').box(0, 34, 0, 9, 9, 30).ink('#ffe2a0', 4).box(0, 44, -13, 3, 3, 3).box(0, 44, 13, 3, 3, 3); }
}

// the bridge deck in short straight pieces, for the cars
export function lionsDeck() {
  const A = [-3054, 5760], B = [-2239, 7099], L = Math.hypot(B[0] - A[0], B[1] - A[1]), rot = Math.atan2(B[1] - A[1], B[0] - A[0]), t1 = 187, t2 = t1 + 473, M = new THREE.Matrix4().makeRotationY(rot).setPosition(A[0], 0, -A[1]);
  const deck = (x) => x < 0 ? 58 : x < t1 ? 58 + 6 * x / t1 : x < t2 ? 64 + 5 * Math.sin((x - t1) / 473 * Math.PI) : 64 - 52 * Math.pow((x - t2) / (L - t2), 1.15), out = []; const P = (x) => { const v = V(x, deck(x) + .1, 0).applyMatrix4(M); return [v.x, v.y, v.z]; };
  for (let x = -60; x < L - 60; x += 80) out.push([P(x), P(Math.min(x + 80, L - 20))]); return out;
}
