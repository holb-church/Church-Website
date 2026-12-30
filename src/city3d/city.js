// 3D Vancouver, built in the visitor's browser from real map data (Overture Maps / OpenStreetMap, City elevation tiles).
import * as THREE from 'three';
import { COMMON, LIGHT } from './glsl.js';
import { landmarks, lionsDeck, Builder } from './landmarks.js';

import { STREET, ROAD } from './streetglsl.js';
import { streetData, buildStreet, FX } from './street.js';
import { leafyGeo, LEAF_VS, LEAF_FS, SHOP_VS, SHOP_FS } from './closeup.js';
const V3 = THREE.Vector3, CH = [640, -3971]; // the church, metres east and north of 49.26N 123.10W
const tick = () => new Promise((r) => setTimeout(r));

function reader(buf) { let o = 0; return { u32: () => { const v = new DataView(buf).getUint32(o, true); o += 4; return v; }, arr: (T, n) => { const a = new T(buf.slice(o, o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, even: () => { if (o % 2) o++; } }; }
function field(img, x0, y0, step, q) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, w = c.width, h = c.height, a = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / q;
  const f = (x, y) => { let u = (x - x0) / step, v = (y - y0) / step; u = Math.min(Math.max(u, 0), w - 1.001); v = Math.min(Math.max(v, 0), h - 1.001); const i = u | 0, j = v | 0, s = u - i, t = v - j, k = j * w + i; return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + w] * (1 - s) + a[k + w + 1] * s) * t; };
  return Object.assign(f, { a, w, h, x0, y0, step });
}

export async function createCity(canvas, opt = {}) {
  const tier = opt.tier || 'high', hi = tier === 'high', onP = opt.progress || (() => {});
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
  R.setPixelRatio(1); R.autoClear = false; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.info.autoReset = false;
  // one packed file holds the whole city (see scripts/city3d/pack.py)
  const names = ['boxes.bin', 'polys.bin', 'roads.bin', 'areas.bin', 'trees.bin', 'bridges.json', 'dem_city.png', 'dem_wide.png'], got = {};
  {
    const r = await fetch(opt.data); if (!r.ok) throw Error('map data ' + r.status); let n = 0; const total = opt.bytes || 2575000;
    const count = new TransformStream({ transform(c, k) { n += c.byteLength; onP(Math.min(.55, n / total * .55)); k.enqueue(c); } });
    let buf = await new Response(r.body.pipeThrough(count)).arrayBuffer(); const h = new Uint8Array(buf, 0, 2); if (h[0] === 31 && h[1] === 139) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const d = new DataView(buf), c = d.getUint32(0, true); let o = 4 + c * 4;
    for (let i = 0; i < c; i++) { const L = d.getUint32(4 + i * 4, true); got[names[i]] = buf.slice(o, o + L); o += L + ((4 - L % 4) % 4); }
    got['bridges.json'] = JSON.parse(new TextDecoder().decode(got['bridges.json'])); for (const k of ['dem_city.png', 'dem_wide.png']) got[k] = await createImageBitmap(new Blob([got[k]], { type: 'image/png' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); onP(.6);
  }
  const Hc = field(got['dem_city.png'], -11500, -7200, 50, 8), Hw = field(got['dem_wide.png'], -32000, -14000, 100, 8); await tick();

  // the ground as drawn: two flat triangles in every 50 m square
  const Hm = (x, y) => { const u = (x - Hc.x0) / Hc.step, v = (y - Hc.y0) / Hc.step, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, k = j * Hc.w + i, a = Hc.a; return s + t <= 1 ? a[k] + (a[k + 1] - a[k]) * s + (a[k + Hc.w] - a[k]) * t : a[k + Hc.w + 1] + (a[k + Hc.w] - a[k + Hc.w + 1]) * (1 - s) + (a[k + 1] - a[k + Hc.w + 1]) * (1 - t); };

  // ───────── light and shared uniforms
  const az = 283 * Math.PI / 180, el = 17 * Math.PI / 180, sun = new V3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const U = { uSun: { value: sun }, uEye: { value: new V3() }, uDusk: { value: 0 }, uNight: { value: 0 }, uWave: { value: 0 }, uTime: { value: 0 }, uFraser: { value: 0 }, uChurch: { value: new THREE.Vector2(CH[0], -CH[1]) }, uFogK: { value: 1 / 26000 }, uPass: { value: 0 }, uClip: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
  for (let i = 0; i < 4; i++) { U['uS' + i] = { value: null }; U['uM' + i] = { value: new THREE.Matrix4() }; } for (let i = 0; i < 2; i++) { U['uH' + i] = { value: null }; U['uHB' + i] = { value: new THREE.Vector4() }; }
  const ST = streetData(THREE, hi); Object.assign(U, ST.uniforms);
  // uPass 1: write only height or depth. uClip: mirrored view for the water
  const HEAD = COMMON + 'uniform float uPass; uniform float uClip;\n' + LIGHT + STREET, PASS = 'if(uPass>.5){ outC=vec4(vP.y,0.,0.,1.); return; } if(uClip>.5&&vP.y<.05) discard;\n', END = 'outC=vec4(fog(c,vP),distance(vP,uEye));\n';
  const mat = (vs, fs, extra = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...extra }, vertexShader: 'precision highp float;\n' + vs, fragmentShader: HEAD + 'layout(location=0) out highp vec4 outC;\n' + fs, ...o });

  // ───────── painted map: streets, parks, water
  const Rd = (() => { const r = reader(got['roads.bin']), n = r.u32(), m = r.u32(), len = r.arr(Uint16Array, n), w = r.arr(Uint8Array, n), k = r.arr(Uint8Array, n); return { n, len, w, k, x: r.arr(Int16Array, m), y: r.arr(Int16Array, m) }; })();
  const Ar = (() => { const r = reader(got['areas.bin']), n = r.u32(), m = r.u32(), len = r.arr(Uint16Array, n), k = r.arr(Uint8Array, n); r.even(); return { n, len, k, x: r.arr(Int16Array, m), y: r.arr(Int16Array, m) }; })();
  const maxT = R.capabilities.maxTextureSize, an = Math.min(8, R.capabilities.getMaxAnisotropy());
  function paint(x0, y0, x1, y1, W, close) {
    W = Math.min(W, maxT); const s = W / (x1 - x0), Hh = Math.round((y1 - y0) * s), c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh); g.setTransform(s, 0, 0, -s, -x0 * s, y1 * s); g.globalCompositeOperation = 'lighter';
    // red: road, green: planting, blue: water (sand sits half way)
    const fill = (kind, col) => { g.fillStyle = col; g.beginPath(); let o = 0; for (let i = 0; i < Ar.n; i++) { const L = Ar.len[i]; if ((Ar.k[i] & 127) === kind) { g.moveTo(Ar.x[o], Ar.y[o]); for (let j = 1; j < L; j++) g.lineTo(Ar.x[o + j], Ar.y[o + j]); g.closePath(); } o += L; } g.fill('evenodd'); };
    fill(1, 'rgb(0,150,0)'); fill(2, 'rgb(0,105,0)'); fill(3, 'rgb(0,0,95)'); g.globalCompositeOperation = 'source-over';
    const line = (sel, extra, col, cap = 'round', mul = 1) => { let o = 0; g.lineCap = cap; g.lineJoin = 'round'; g.strokeStyle = col; const by = new Map(); for (let i = 0; i < Rd.n; i++) { const L = Rd.len[i]; if (sel(Rd.k[i], Rd.w[i] / 4)) { const w = Rd.w[i] / 4 * mul + extra; if (!by.has(w)) by.set(w, new Path2D()); const p = by.get(w); p.moveTo(Rd.x[o] / 2, Rd.y[o] / 2); for (let j = 1; j < L; j++) p.lineTo(Rd.x[o + j] / 2, Rd.y[o + j] / 2); } o += L; } for (const [w, p] of by) { g.lineWidth = Math.max(w, .9 / s); g.stroke(p); } };
    const road = (k) => k === 0 || k === 1;
    if (close) { line(road, 5.4, 'rgb(38,120,0)'); line(road, 4.2, 'rgb(70,0,0)'); line((k) => k === 3, 0, 'rgb(70,0,0)'); }
    line((k) => k === 2, 0, 'rgb(105,20,0)'); line((k) => k === 4, 0, close ? 'rgb(120,0,0)' : 'rgb(95,0,0)'); line((k) => k === 0, 0, 'rgb(170,0,0)'); line((k) => k === 1, 0, 'rgb(210,0,0)');
    if (close) { g.setLineDash([3, 6]); line((k, w) => k === 0 && w > 10, -100, 'rgb(255,0,0)', 'butt'); g.setLineDash([]); line((k) => k === 1, -14.9, 'rgb(255,0,0)', 'butt'); }
    g.globalCompositeOperation = 'source-over'; fill(0, 'rgb(0,0,255)');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = an; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.onUpdate = () => { c.width = c.height = 1; };
    return { t, b: new THREE.Vector4(x0, -y1, x1 - x0, y1 - y0) };
  }
  const T0 = paint(-11500, -7200, 10500, 9500, hi ? 4096 : 2048); await tick(); const T1 = paint(-4300, 800, 700, 5800, hi ? 3072 : 2048); await tick();
  const T2 = paint(-1300, -3400, 2700, 900, hi ? 3072 : 2048); await tick(); const T3 = paint(-240, -4780, 1420, -3180, hi ? 3072 : 2048, true); await tick(); onP(.7);

  const lampAt = (cb0) => { const cb = (x, y, k, w) => { if (k === 1 && y < -3480 && y > -4600) return; cb0(x, y, k, w); }; { let o = 0; for (let i = 0; i < Rd.n; i++) { const L = Rd.len[i], w = Rd.w[i] / 4, k = Rd.k[i]; const step = k === 1 ? 32 : w >= 11 ? 46 : 0; if ((k === 0 || k === 1) && (step || w === 8)) { let c = 0; for (let j = 0; j < L - 1; j++) { const ax = Rd.x[o + j] / 2, ay = Rd.y[o + j] / 2, bx = Rd.x[o + j + 1] / 2, by = Rd.y[o + j + 1] / 2, D = Math.hypot(bx - ax, by - ay), st = step || 60; for (; c < D; c += st) { const x = ax + (bx - ax) * c / D, y = ay + (by - ay) * c / D, s = (Math.round(x + y) & 1 ? 1 : -1) * (w / 2 + .8); cb(x - (by - ay) / D * s, y + (bx - ax) / D * s, k, w); } c -= D; } } o += L; } } };
  const TL = (() => { const N = 1024, c = document.createElement('canvas'); c.width = N; c.height = Math.round(N * 1600 / 1660); const g = c.getContext('2d'), s = N / 1660; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter'; lampAt((x, y, k, w) => { if (x < -260 || x > 1440 || y < -4800 || y > -3160) return; const X = (x + 240) * s, Y = (-3180 - y) * s, r = (k ? 27 : w > 10 ? 22 : 17) * s, q = g.createRadialGradient(X, Y, 0, X, Y, r), a = k ? 235 : w > 10 ? 170 : 105; q.addColorStop(0, `rgb(${a},0,0)`); q.addColorStop(.35, `rgb(${a * .42 | 0},0,0)`); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(X - r, Y - r, r * 2, r * 2); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; })();
  const frP = (() => { const f = []; let o = 0; for (let i = 0; i < Rd.n; i++) { const L = Rd.len[i]; if (Rd.k[i] === 1) for (let j = 0; j < L - 1; j++) { const a = [Rd.x[o + j] / 2, Rd.y[o + j] / 2], b = [Rd.x[o + j + 1] / 2, Rd.y[o + j + 1] / 2]; f.push(a[1] < b[1] ? [a, b] : [b, a]); } o += L; } return f; })();
  const frX = (y) => { let best = null, bd = 1e9; for (const [a, b] of frP) { const d = y < a[1] ? a[1] - y : y > b[1] ? y - b[1] : 0; if (d < bd) { bd = d; const t = Math.min(1, Math.max(0, (y - a[1]) / Math.max(1, b[1] - a[1]))); best = a[0] + (b[0] - a[0]) * t; } } return best; };
  U.uFrX = { value: Array.from({ length: 64 }, (_, i) => frX(-5900 + 6700 * i / 63)) };
  const scene = new THREE.Scene(), tiles = []; scene.matrixWorldAutoUpdate = false;
  // ───────── ground
  const refl = { value: null }, reflOn = { value: 0 };
  const groundFS = /* glsl */`
  ${ROAD}
  in vec3 vP; uniform sampler2D uT0,uT1,uT2,uT3,uTL; uniform vec4 uB0,uB1,uB2,uB3; uniform sampler2D uRefl; uniform float uReflOn; uniform vec2 uRes; uniform float uWide;
  bool pick(vec4 b,out vec2 q){ q=(vP.xz-b.xy)/b.zw; q.y=1.-q.y; return all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.))); }
  vec3 water(vec3 P,float shore){
    vec3 v=normalize(P-uEye); float d=distance(P,uEye); float k=1./(1.+d*.0011);
    vec2 w=P.xz; float t=uTime;
    vec2 g=vec2(vnoise(w*.055+t*.22)-vnoise(w*.055+vec2(5.3,1.7)-t*.17),vnoise(w.yx*.06-t*.2)-vnoise(w.yx*.06+vec2(2.1,9.2)+t*.18))*.55+vec2(vnoise(w*.31+t*.7)-.5,vnoise(w.yx*.33-t*.6)-.5)*.7*k+vec2(vnoise(w*.006+t*.02)-.5,vnoise(w.yx*.007)-.5)*.5;
    float calm=.35+.65*fbm(w*.0011+3.); vec3 n=normalize(vec3(g.x*.10*calm,1.,g.y*.10*calm));
    vec3 r=reflect(v,n); r.y=abs(r.y)+.015; float F=.025+.975*pow(1.-max(dot(-v,n),0.),5.); F=mix(F,min(F,.72),.6);
    vec3 sky=skyColor(normalize(r)); 
    if(uReflOn>.5){ vec2 q=gl_FragCoord.xy/uRes; vec2 rp=vec2(vnoise(w*.12+t*.5)-.5,vnoise(w.yx*.10-t*.4)-.5); q+=rp*vec2(.006,.022)*calm*clamp(900./d,.12,1.); vec4 m=texture(uRefl,clamp(q,.001,.999)); sky=mix(sky,m.rgb,clamp(m.a,0.,1.)); }
    vec3 deep=mix(vec3(.010,.045,.085),vec3(.003,.009,.028),uDusk), shal=mix(vec3(.045,.125,.145),vec3(.006,.018,.040),uDusk);
    vec3 body=mix(deep,shal,shore*.8)*(1.+sunColor()*.18);
    vec3 h=normalize(uSun-v); float gl=pow(max(dot(n,h),0.),900.)*9.+pow(max(dot(n,h),0.),120.)*.35;
    return mix(body,sky,F)+sunColor()*gl*shadowAt(P,vec3(0,1,0));
  }
  void main(){ ${PASS}
    vec2 q; vec4 m=vec4(0.); vec2 blurUV; float lev=0.; bool cl=false; vec3 dpx=dFdx(vP),dpz=dFdy(vP); vec3 N=normalize(cross(dpz,dpx)); if(N.y<0.)N=-N;
    vec2 dx=dFdx(vP.xz),dy=dFdy(vP.xz); vec3 glow=vec3(0.); float wetS=0.,cvS=0.; vec3 cA=vec3(1.);
    #define TAP(T,B) m=textureGrad(T,q,dx/B.zw*vec2(1,-1),dy/B.zw*vec2(1,-1));
    if(uWide<.5){ if(pick(uB3,q)){TAP(uT3,uB3) cl=true; glow.r=sqrt(texture(uTL,q).r)*.9; glow.g=texture(uTL,q).r;} else if(pick(uB1,q)){TAP(uT1,uB1) glow.r=textureLod(uT1,q,3.2).r;} else if(pick(uB2,q)){TAP(uT2,uB2) glow.r=textureLod(uT2,q,3.2).r;} else {pick(uB0,q);TAP(uT0,uB0) glow.r=textureLod(uT0,q,1.6).r;} }
    else { if(all(greaterThan(vP.xz,vec2(-11480.,-9480.)))&&all(lessThan(vP.xz,vec2(10480.,7180.)))) discard; m.b=vP.y<.7?1.:0.; }
    float wat=smoothstep(.45,.62,m.b), sand=smoothstep(.12,.34,m.b)*(1.-wat);
    vec3 c;
    if(wat>.995){ c=water(vec3(vP.x,0.,vP.z),0.); }
    else{
      float n1=fbm(vP.xz*.013),n2=vnoise(vP.xz*.23);
      vec3 land=mix(vec3(.42,.39,.325),vec3(.27,.31,.19),smoothstep(.3,.7,n1)); { float dn=smoothstep(1500.,2600.,distance(vP.xz,vec2(-1300.,-2700.))); land=mix(land,mix(vec3(.225,.275,.145),vec3(.34,.335,.235),n2*.7),dn*.75); } 
      vec3 lawn=mix(vec3(.245,.32,.165),vec3(.33,.37,.20),n1)*(.86+.28*n2);
      float gr=smoothstep(.18,.5,m.g); if(cl) land=mix(vec3(.25,.285,.15),vec3(.36,.335,.235),n2*.6+.2);
      c=mix(land,lawn,gr); c=mix(c,vec3(.70,.61,.45),sand);
      float rd=m.r; vec3 asphalt=cl?vec3(.235,.235,.245):vec3(.33,.32,.315); if(cl) c=mix(c,vec3(.60,.575,.52),smoothstep(.10,.25,rd));
      c=mix(c,asphalt*(.92+.16*n2),smoothstep(cl?.34:.12,cl?.56:.55,rd)); if(cl) c=mix(c,vec3(.93,.80,.48),smoothstep(.88,.97,rd));
      if(uWide>.5||vP.y>150.){ // the North Shore mountains: forest, rock, then snow
        float s=N.y, e=vP.y+(n1-.5)*260.; vec3 f=mix(vec3(.052,.092,.078),vec3(.088,.130,.092),n1); f*=.75+.5*vnoise(vP.xz*.02);
        f=mix(f,vec3(.36,.35,.34),smoothstep(.80,.62,s)*smoothstep(500.,1000.,e)); f=mix(f,vec3(.90,.92,.95),smoothstep(780.,1180.,e)*smoothstep(.50,.74,s)); float k=uWide>.5?smoothstep(2.,60.,vP.y):smoothstep(150.,330.,vP.y); c=mix(c,f,k); }
      float pxw=max(length(dx),length(dy))*.75; if(cl&&uStreet>.5) cvS=street(vP.xz,pxw,c,wetS); vec3 P=vP,c0=c; cA=c; c=lit(P,N,c,1.); if(cl&&uStreet>.5){ c+=c0*lampLight(P,N); c=c*(1.-.28*wetS)+shine(P,wetS,pxw); }
      if(wat>.0) c=mix(c,water(vec3(vP.x,0.,vP.z),1.),wat);
      // street light at dusk
      float nt=smoothstep(.35,.95,uDusk), re=reached(vP.xz); vec3 gold=vec3(1.,.60,.24);
      float dF=abs(vP.x-uChurch.x-55.-6.*sin(vP.z*.0009))/1.; 
      float pool=.55+.45*vnoise(vP.xz*.05);
      c+=gold*(cl?c0*2.2*glow.g*3.2+glow.g*.10:vec3(glow.r*glow.r*1.5+rd*.10))*nt*(cl?1.:pool)*(.10+1.*re)*(1.-wat)*(1.-(cl?0.:gr*.75))*.8;
    }
    float fd=fraserD(vP.xz), fl=fraserLit(vP.xz)*(1.-wat); fl*=mix(1.,.16,cvS*(1.-smoothstep(150.,420.,distance(vP,uEye)))); float wl=max(8.,distance(vP,uEye)*.0022); c+=vec3(1.,.56,.17)*fl*(1.9*smoothstep(wl+2.,wl-3.,fd)+.30*exp(-fd/42.));
    // the light at our door, spilling on the street
    float dc=distance(vP.xz,uChurch); c+=vec3(1.,.58,.22)*uNight*(.42*exp(-dc*dc/700.)+.07*exp(-dc/60.))*(1.-smoothstep(.3,.6,wat))*mix(vec3(1.),cA*1.6,cl?1.:0.);
    ${END} }`;
  const gVS = 'in vec3 position; out vec3 vP; uniform mat4 projectionMatrix,viewMatrix; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }'.replace(/in vec3 position;|uniform mat4 projectionMatrix,viewMatrix;/g, '');
  const gU = { uT0: { value: T0.t }, uT1: { value: T1.t }, uT2: { value: T2.t }, uT3: { value: T3.t }, uB0: { value: T0.b }, uB1: { value: T1.b }, uB2: { value: T2.b }, uB3: { value: T3.b }, uTL: { value: TL }, uRefl: refl, uReflOn: reflOn };
  function grid(f, skip, wide) {
    const { a, w, h, x0, y0, step } = f, W = Math.floor((w - 1) / skip) + 1, Hh = Math.floor((h - 1) / skip) + 1, p = new Float32Array(W * Hh * 3), idx = [];
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 3; p[k] = x0 + i * skip * step; p[k + 1] = a[j * skip * w + i * skip]; p[k + 2] = -(y0 + j * skip * step); }
    for (let j = 0; j < Hh - 1; j++) for (let i = 0; i < W - 1; i++) { const k = j * W + i; if (wide) { const X = p[k * 3], Z = p[k * 3 + 2]; if (p[k * 3 + 1] + p[k * 3 + 4] + p[(k + W) * 3 + 1] + p[(k + W) * 3 + 4] === 0 || (X > -11450 && X < 10350 && Z < 7100 && Z > -9350)) continue; } idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); const m = new THREE.Mesh(g, mat(gVS, groundFS, { ...gU, uWide: { value: wide } }, { side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); return m;
  }
  const ground = grid(Hc, 1, 0), wide = grid(Hw, 1, 1); 
  // open sea to the horizon
  const sea = (() => { const g = new THREE.BufferGeometry(), S = 90000; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-S, 0, S, S, 0, S, S, 0, -S, -S, 0, S, S, 0, -S, -S, 0, -S]), 3)); const m = new THREE.Mesh(g, wide.material); m.frustumCulled = false; m.userData.noShadow = 1; scene.add(m); return m; })();
  await tick(); onP(.76);

  // ───────── buildings: windows and light, shared by the houses, the towers and the landmarks
  const FACADE = /* glsl */`
  uniform vec2 uRes;
  // returns glass amount in x, lit window in y
  vec3 windows(vec2 uv, float seed, float kind, float dist){
    float st=fract(seed*13.7); vec2 cell=kind<.5?vec2(3.4,2.8):kind<1.5?vec2(4.2,3.4):st<.42?vec2(3.6,3.0):st<.74?vec2(1.9,3.6):vec2(3.1,3.05);
    vec2 g=uv/cell; vec2 fw=fwidth(g)+1e-4; float fade=1.-smoothstep(.35,1.1,max(fw.x,fw.y));
    vec2 lo=vec2(.07,.20),h2=vec2(.93,.90); if(kind<.5){lo=vec2(.27,.32);h2=vec2(.73,.80);} else if(kind<1.5){lo=vec2(.14,.24);h2=vec2(.86,.84);} else if(st<.42){lo=vec2(.025,.30);h2=vec2(.975,.98);} else if(st<.74){lo=vec2(.05,.05);h2=vec2(.95,.95);} else {lo=vec2(.2,.22);h2=vec2(.8,.82);}
    vec2 f=fract(g); vec2 id=floor(g); vec2 a=smoothstep(lo-fw,lo+fw,f)*(1.-smoothstep(h2-fw,h2+fw,f)); float w=a.x*a.y; float avg=(h2.x-lo.x)*(h2.y-lo.y);
    if(kind>1.5&&st>=.42&&st<.74) id.x=floor(id.x/3.); // offices light up in groups
    float r=hash1(id+seed*91.7), r2=hash1(id.yx*1.7+seed*37.1); float litp=kind<.5?.46:kind<1.5?.32:.36+.22*(fract(seed*5.3)-.5); float on=step(1.-litp,r)*(.18+1.7*r2*r2*r2);
    vec2 g2=uv/(cell*vec2(3.,3.)),f3=fwidth(g2); float fa2=1.-smoothstep(.4,1.4,max(f3.x,f3.y)); float r3=hash1(floor(g2)+seed*53.); float far=avg*litp*mix(.34,1.5*r3*r3*r3,fa2);
    return vec3(mix(avg,w,fade),mix(far,w*on,fade),r2);
  }
  vec3 glowCol(float r){ return mix(vec3(1.,.42,.11),vec3(1.,.66,.32),r); }`;
  const boxGeo = (() => { const p = [], n = [], u = []; const q = (a, b, c, d, N, uv) => { const P = [a, b, c, a, c, d], S = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]]; P.forEach((v, i) => { p.push(...v); n.push(...N); u.push(...S[i]); }); }; // z in [-.5,.5], y: 0 ground, 1 eaves, 2 ridge
    const h = .5; q([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); q([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], [0, 0, -1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    q([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], [1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); q([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], [-1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    q([-h, 1, h], [h, 1, h], [h, 2, 0], [-h, 2, 0], [0, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); q([h, 1, -h], [-h, 1, -h], [-h, 2, 0], [h, 2, 0], [0, 1, -1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (const s of [1, -1]) { p.push(s * h, 1, s * h, s * h, 1, -s * h, s * h, 2, 0); n.push(s, 0, 0, s, 0, 0, s, 0, 0); u.push(0, 1, 1, 1, .5, 1.2); }
    return { p: new Float32Array(p), n: new Float32Array(n), u: new Float32Array(u) }; })();
  const boxVS = /* glsl */`in vec2 uvw; in vec4 iA; in vec4 iB; out vec3 vP; out vec3 vN; out vec2 vU; flat out vec4 vS; 
  void main(){ float k=floor(iB.w), seed=fract(iB.w)*1.0; float rh=k<.5?min(iB.y*.34,3.4):0.; vec3 l=position; float y=l.y<1.5?l.y*iB.z:iB.z+rh; vec3 q=vec3(l.x*iB.x,y,l.z*iB.y);
    vec3 n=normal; if(n.y>.5) n=k<.5?normalize(vec3(0.,iB.y*.5,n.z*rh)):vec3(0,1,0); float c=cos(iA.w),s=sin(iA.w);
    vP=vec3(iA.x+c*q.x+s*q.z, iA.y+q.y, iA.z-s*q.x+c*q.z); vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z); float len=abs(n.x)>.5?iB.y:iB.x; vU=vec2(uvw.x*len,max(q.y-1.2,0.)); vS=vec4(k,seed,iB.z,len); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
  const bldFS = /* glsl */`in vec3 vP; in vec3 vN; in vec2 vU; flat in vec4 vS; ${FACADE}
  void main(){ ${PASS} vec3 N=normalize(vN); float k=vS.x,s=vS.y,d=distance(vP,uEye); vec3 a; float s2=fract(s*37.7),s3=fract(s*91.3); vec3 em=vec3(0.); vec3 v=normalize(vP-uEye); float gls=0.;
    if(N.y>.3){ a=k<.5?mix(mix(vec3(.17,.175,.19),vec3(.29,.245,.21),s2),vec3(.38,.20,.15),step(.9,s3)):mix(vec3(.50,.475,.43),vec3(.66,.63,.57),s2); a*=.9+.2*vnoise(vP.xz*.35); }
    else{
      a=k<.5?mix(vec3(.80,.755,.67),vec3(.62,.60,.56),s2):k<1.5?mix(vec3(.70,.64,.54),vec3(.50,.40,.32),s2*s2):mix(vec3(.66,.635,.59),vec3(.34,.39,.42),s2);
      if(k<.5&&s3>.72) a=mix(vec3(.45,.53,.57),vec3(.60,.40,.33),step(.87,s3));
      vec3 w=windows(vU,s,k,d); gls=w.x*(k>1.5?1.:.82); vec3 glass=mix(vec3(.075,.105,.135),vec3(.11,.155,.18),s3); if(k>1.5) glass=mix(vec3(.050,.105,.120),mix(vec3(.045,.080,.125),vec3(.10,.12,.115),step(.6,s2)),s3); a=mix(a,glass,gls*(k>1.5?.95:.9));
      float nt=smoothstep(.30,.9,uDusk), re=reached(vP.xz); float early=step(.86,fract(w.z*7.1+s))*.55; em=glowCol(w.z)*w.y*nt*(early*(1.-re)+re)*(k>1.5?1.25:1.7);
    }
    if(d<330.&&abs(N.y)<.3){ // close up: brick or boards, window frames, glazing bars, curtains
      float nr=1.-smoothstep(200.,330.,d); vec2 fw=fwidth(vU)+1e-4; float fm=max(fw.x,fw.y); vec2 cell=k<.5?vec2(3.4,2.8):vec2(4.2,3.4),lo=k<.5?vec2(.27,.32):vec2(.14,.24),h2=k<.5?vec2(.73,.80):vec2(.86,.84);
      if(k<1.5){ vec2 f=fract(vU/cell),e2=(abs(f-(lo+h2)*.5)-(h2-lo)*.5)*cell; float e=max(e2.x,e2.y); float wal=1.-gls;
        if(k>.5&&s2>.35){ vec2 b=vU/vec2(.42,.14); b.x+=.5*step(.5,fract(b.y*.5)); vec2 bf=fract(b); float fd=1.-smoothstep(.02,.08,fm); float mo=max(step(bf.x,.05),step(bf.y,.12)); a=mix(a,a*mix(.80+.40*hash1(floor(b)),1.22,mo),fd*wal*nr*.8); } else { float b=fract(vU.y/.26); a*=1.-.22*wal*nr*(1.-smoothstep(.0,.12+fm*3.,b))*(1.-smoothstep(.05,.2,fm)); }
        float tr=smoothstep(.13+fm,.13,e)*smoothstep(-.01,.01,e); vec3 trim=k<.5?vec3(.74,.72,.67):mix(vec3(.10,.105,.11),vec3(.70,.67,.60),step(.5,s3)); a=mix(a,trim,tr*nr); float sl=step(e2.x,.22)*smoothstep(.0,.02,-(f.y-lo.y)*cell.y-.10)*step(-(f.y-lo.y)*cell.y,.20); a=mix(a,trim*.9,sl*nr);
        float mu=min(abs(f.x-.5)*cell.x,abs(f.y-mix(lo.y,h2.y,.68))*cell.y); float mb=(1.-smoothstep(.028,.028+fm,mu))*step(e,0.); a=mix(a,trim*.8,mb*nr); gls*=1.-mb*nr; em*=1.-mb*nr*.92; float cu=smoothstep(.30,.36,abs(f.x-.5)/(h2.x-lo.x)); em*=mix(1.,mix(.55+.75*f.y,(.8+.25*sin(vU.x*46.)),cu),nr); } }
    float base=k<.5?1.:mix(.62,1.,smoothstep(0.,14.,vU.y)); if(N.y>.3) base=1.;
    vec3 c=lit(vP,N,a,base)+a*lampLight(vP,N);
    if(gls>0.){ vec3 r=reflect(v,N); r.y=abs(r.y); float F=.05+.95*pow(1.-max(dot(-v,N),0.),5.); float sh=dot(N,uSun)>0.?shadowAt(vP,N):0.; c+=skyColor(r)*gls*(F*.9+(k>1.5?.10:.04))*mix(1.,.55,uDusk); vec3 h=normalize(uSun-v); c+=sunColor()*gls*sh*pow(max(dot(N,h),0.),60.)*.9; }
    { float fd=fraserD(vP.xz); if(fd<160.) c+=a*vec3(1.,.55,.18)*fraserLit(vP.xz)*exp(-fd/34.)*exp(-max(vP.y-uEye.y*0.,0.)*0.)*(N.y>.3?.25:1.)*1.3; }
    c+=em; ${END} }`;
  const bldMat = mat(boxVS, bldFS);
  const shops = []; const seedOf = (i) => ((i * 7919) % 997) / 1000;
  {
    const r = reader(got['boxes.bin']), n = r.u32(), x = r.arr(Int16Array, n), y = r.arr(Int16Array, n), l = r.arr(Uint8Array, n), w = r.arr(Uint8Array, n), ro = r.arr(Uint8Array, n), h = r.arr(Uint8Array, n), k = r.arr(Uint8Array, n);
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4), cuts = new Map();
    for (let i = 0; i < n; i++) { const X = x[i] / 2, Y = y[i] / 2; A.set([X, Hc(X, Y) - 1.2, -Y, ro[i] / 256 * Math.PI], i * 4); B.set([l[i] / 2, w[i] / 2, h[i] / 2 + 1.2, k[i] + seedOf(i)], i * 4); if (k[i] && Math.abs(Y - CH[1]) < 520 && Math.abs(X - frX(Y)) < 60) shops.push([X, Y, l[i] / 2, w[i] / 2, ro[i] / 256 * Math.PI, h[i] / 2, seedOf(i)]); const t = Math.floor(X / 1000) + ',' + Math.floor(Y / 1000); if (!cuts.has(t)) cuts.set(t, [i, i]); cuts.get(t)[1] = i + 1; }
    const P = new THREE.BufferAttribute(boxGeo.p, 3), N = new THREE.BufferAttribute(boxGeo.n, 3), Uv = new THREE.BufferAttribute(boxGeo.u, 2);
    for (const [t, [a, b]] of cuts) { const [tx, ty] = t.split(',').map(Number), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('uvw', Uv); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A.subarray(a * 4, b * 4), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B.subarray(a * 4, b * 4), 4)); g.instanceCount = b - a; g.boundingSphere = new THREE.Sphere(new V3(tx * 1000 + 500, 60, -ty * 1000 - 500), 760); const m = new THREE.Mesh(g, bldMat); scene.add(m); tiles.push({ m, n: b - a, c: g.boundingSphere.center, kind: 0 }); }
  }
  await tick(); onP(.83);
  {
    const r = reader(got['polys.bin']), n = r.u32(), m = r.u32(), len = r.arr(Uint16Array, n), h = r.arr(Uint16Array, n), bs = r.arr(Uint16Array, n), kd = r.arr(Uint8Array, n); r.even(); const x = r.arr(Int16Array, m), y = r.arr(Int16Array, m);
    const p = [], nn = [], u = [], s = []; let o = 0; const put = (X, Yy, Z, a, b, c, U_, V_, S) => { p.push(X, Yy, Z); nn.push(a, b, c); u.push(U_, V_); s.push(...S); };
    for (let i = 0; i < n; i++) {
      const L = len[i], P = []; let g0 = 1e9; for (let j = 0; j < L; j++) { const X = x[o + j] / 2, Y = y[o + j] / 2; P.push(new THREE.Vector2(X, Y)); g0 = Math.min(g0, Hc(X, Y)); } o += L; if (!h[i]) continue;
      const b0 = bs[i] / 4, y0 = g0 + b0 - (b0 ? 0 : 1.5), y1 = g0 + h[i] / 4, S = [kd[i], seedOf(i * 3 + 1), y1 - y0, 0]; let U0 = 0;
      for (let j = 0; j < L; j++) { const a = P[j], b = P[(j + 1) % L], w = a.distanceTo(b); if (w < .3) continue; const nx = (b.y - a.y) / w, ny = -(b.x - a.x) / w, v0 = b0, v1 = h[i] / 4; const q = (e, Yy, U_, V_) => put(e.x, Yy, -e.y, nx, 0, -ny, U_, V_, S); q(a, y0, U0, v0); q(b, y0, U0 + w, v0); q(b, y1, U0 + w, v1); q(a, y0, U0, v0); q(b, y1, U0 + w, v1); q(a, y1, U0, v1); U0 += w; }
      const tr = THREE.ShapeUtils.triangulateShape(P, []); for (const t of tr) for (const j of t) put(P[j].x, y1, -P[j].y, 0, 1, 0, 0, 0, S);
      // plant room on top of the towers, so roofs are not bare lids
      if (kd[i] === 2 && h[i] > 160 && L < 24) { const cx = P.reduce((q, e) => q + e.x, 0) / L, cy = P.reduce((q, e) => q + e.y, 0) / L, Q = P.map((e) => [cx + (e.x - cx) * .5, cy + (e.y - cy) * .5]), hh = 3 + (i % 5); for (let j = 0; j < L; j++) { const a = Q[j], b = Q[(j + 1) % L], w = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, nx = (b[1] - a[1]) / w, ny = -(b[0] - a[0]) / w, K = [1, S[1], 4, 0]; for (const [e, Yy] of [[a, y1], [b, y1], [b, y1 + hh], [a, y1], [b, y1 + hh], [a, y1 + hh]]) put(e[0], Yy, -e[1], nx, 0, -ny, 0, .1, K); } for (const t of tr) for (const j of t) put(Q[j][0], y1 + hh, -Q[j][1], 0, 1, 0, 0, 0, S); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nn), 3)); g.setAttribute('uvw', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setAttribute('sd', new THREE.BufferAttribute(new Float32Array(s), 4));
    const M = new THREE.Mesh(g, mat('in vec2 uvw; in vec4 sd; out vec3 vP; out vec3 vN; out vec2 vU; flat out vec4 vS; void main(){ vP=position; vN=normal; vU=uvw; vS=sd; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', bldFS)); M.frustumCulled = false; scene.add(M);
  }
  await tick(); onP(.88);
  // ───────── landmarks and the church
  const lmVS = 'in vec3 col; in vec2 mat; in vec2 fuv; out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vU; flat out vec2 vM; void main(){ vP=position; vN=normal; vC=col; vU=fuv; vM=mat; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }';
  const lmFS = /* glsl */`in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vU; flat in vec2 vM; uniform float uWay; ${FACADE}
  void main(){ ${PASS} vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 a=vC*.86; float m=vM.x, nt=smoothstep(.30,.9,uDusk), re=reached(vP.xz); vec3 em=vec3(0.); float ex=1.; vec3 v=normalize(vP-uEye);
    if(m>.5&&m<1.5&&abs(N.y)<.3){ vec3 w=windows(vU,vM.y*.13+.2,vM.y>5.5?2.:1.,0.); a=mix(a,vec3(.09,.12,.15),w.x*.86); em=glowCol(w.z)*w.y*nt*(.22+re)*1.6; a+=0.; }
    vec3 c=lit(vP,N,a,ex)+a*lampLight(vP,N);
    if(m>1.5&&m<2.5){ float tr=max(dot(-N,uSun),0.); c+=vC*sunColor()*tr*.20; em=vC*vec3(1.,.72,.42)*nt*(.10+.62*re); }
    if(m>2.5&&m<3.5){ vec3 r=reflect(v,normalize(N+(hash1(vec2(vM.y,1.))-.5)*.12)); r.y=abs(r.y); c=mix(c,skyColor(r)*(.75+.5*vM.y),.62); vec3 b=vec3(vU,1.-vU.x-vU.y); float e=min(b.x,min(b.y,b.z)), fw=fwidth(e)+.002; c*=mix(.62,1.,smoothstep(.02,.02+fw*1.5,e)); float pt=smoothstep(.86,.93,max(b.x,max(b.y,b.z))); em=vec3(1.,.72,.40)*(pt*3.+.10)*nt*(.16+re); }
    if(m>3.5&&m<4.5){ em=vC*vec3(1.,.74,.42)*nt*(.5+2.6*re); }
    if(m>4.5&&m<5.5){ c=lit(vP,N,vec3(.33,.32,.315),1.); em=vec3(1.,.60,.24)*nt*(.05+.5*re); }
    if(m>5.5&&m<6.5){ em=vC*(uNight*2.4); if(vM.y>1.5){ float dr=smoothstep(20.,52.,uEye.y-86.)*(1.-smoothstep(0.,.6,uWay)),an=fract(atan(vP.z-3971.4,vP.x-639.6)/6.28318+.25); if(an>dr*1.02-.01) discard; em*=.8; } } // the church's own light
    if(m>6.5){ // our own building: tall front windows, warm rooms, people inside
      vec2 cs=vec2(3.42,3.15),g=vec2(vU.x,vU.y-1.95)/cs,f=(fract(g)-.5)*cs; float fw=length(fwidth(vU))*.7+.001,row=floor(g.y); vec2 hs=vec2(1.32,row<.5?1.12:.62); vec2 e2=abs(f-vec2(0.,row<.5?0.:-.35))-hs; float e=max(e2.x,e2.y),in1=(1.-smoothstep(-fw,fw,e))*step(-.5,row)*step(row,1.5)*step(.6,min(vU.x,99.)); float fr=(1.-smoothstep(.10-fw,.10+fw,e))*(1.-in1)*step(-.5,row)*step(row,1.5);
      a=vec3(.70,.655,.56)*(.92+.12*vnoise(vU*vec2(1.3,2.7))+.05*vnoise(vU*19.)); a=mix(a,vec3(.10,.085,.07),fr); a*=mix(.72,1.,smoothstep(1.4,2.2,vU.y)); 
      float mu=min(abs(abs(f.x)-.45),abs(f.y-(row<.5?.55:9.))); float mb=1.-smoothstep(.030,.030+fw,mu); float r=hash1(vec2(floor(g.x),row)+3.); vec2 q=vec2(f.x-(r-.5)*1.3,f.y+.55); float who=row<.5?max(smoothstep(.15,.13,length((q-vec2(0.,.42))*vec2(1.,.86))),smoothstep(.02,.0,max(abs(q.x)-.27+max(q.y,0.)*.35,abs(q.y+.30)-.50))):0.; q.x+=.75*(r>.5?1.:-1.); who=max(who,row<.5&&r>.3?max(smoothstep(.13,.11,length((q-vec2(0.,.25))*vec2(1.,.86))),smoothstep(.02,.0,max(abs(q.x)-.23+max(q.y,0.)*.35,abs(q.y+.40)-.48))):0.);
      a=mix(a,vec3(.06),in1); a=mix(a,vec3(.10,.085,.07),mb*in1); c=lit(vP,N,a,1.)+a*lampLight(vP,N); vec3 room=mix(vec3(1.,.50,.18),vec3(1.,.70,.38),smoothstep(-1.2,1.2,f.y))*(1.25+.5*vnoise(f*1.4+r*9.)); room=mix(room,vec3(.20,.075,.03),who*.88); em=uNight*(room*in1*(1.-mb)*1.25+a*vec3(1.,.62,.28)*.16*(1.-in1)); }
    c+=em; ${END} }`;
  const lmMat = mat(lmVS, lmFS, {}, { side: THREE.DoubleSide });
  { const M = new THREE.Mesh(landmarks((x, n) => Hc(x, n), got['bridges.json']).build(), lmMat); M.frustumCulled = false; scene.add(M); }
  const gy = Hc(CH[0], CH[1]);
  { // the shops on our stretch of Fraser: roof edges, roof units, lit shop windows and awnings
    const b = new Builder(), sb = new Builder(), aw = ['#8c3b2e', '#2f4a5e', '#5d6b4a', '#b08a4a', '#4a4550', '#7a7468'];
    for (const [X, Y, L, D, ro, H, sd] of shops) {
      b.at(X, Y, Hc(X, Y), ro); const rnd = (k) => Math.abs(Math.sin((sd + k) * 91.7 + X) * 43758.5) % 1, W = L / 2, Q = D / 2;
      b.ink(rnd(1) < .5 ? '#cfc6b4' : '#b9b2a6'); for (const [x, z, w, d] of [[0, Q - .15, L, .3], [0, -Q + .15, L, .3], [W - .15, 0, .3, D - .6], [-W + .15, 0, .3, D - .6]]) b.box(x, H, z, w, .55, d);
      if (Math.hypot(X - CH[0], Y - CH[1]) > 4) { const m = Math.min(5, 1 + Math.floor(L * D / 90)); for (let j = 0; j < m; j++) { b.ink(rnd(j + 3) < .5 ? '#a9a59c' : '#8f9296'); const x = (rnd(j * 3 + 5) - .5) * (L - 5), z = (rnd(j * 3 + 6) - .5) * (D - 4), u = 1.1 + rnd(j + 9) * 1.3; b.box(x, H, z, u * 1.5, .8 + rnd(j + 12) * .7, u); } }
      const c = Math.cos(ro), S = Math.sin(ro); let best = null, bd = 30; for (const [nx, nz, off, len] of [[1, 0, W, D], [-1, 0, W, D], [0, 1, Q, L], [0, -1, Q, L]]) { const px = nx * off, pz = nz * off, wx = X + c * px + S * pz, wy = Y - (-S * px + c * pz), q = Math.abs(wx - frX(wy)); if (q < bd) { bd = q; best = [nx, nz, off, len]; } }
      if (!best || (Math.abs(X - CH[0]) < 10 && Math.abs(Y - CH[1]) < 6)) continue; const [nx, nz, off, len] = best, k = Math.max(1, Math.round(len / 5)), sw = len / k;
      const T = [nz, -nx], pt = (o, t, y) => new V3(nx * off + nx * o + T[0] * t, y, nz * off + nz * o + T[1] * t), awn = rnd(31) < .62, tone = aw[Math.floor(rnd(30) * 5.99)];
      for (let j = 0; j < k; j++) { const t0 = -len / 2 + sw * j + .12, t1 = t0 + sw - .24, w = t1 - t0; sb.M = b.M; sb.ink(tone, w, Math.floor(sd * 900 + 1) + Math.min(.95, (j + 1) / 100)); sb.quad(pt(.10, t0, .02), pt(.10, t1, .02), pt(.10, t1, 2.92), pt(.10, t0, 2.92), w, 2.9);
        if (awn) { const n = Math.max(3, Math.round(sw / .55)); for (let i = 0; i < n; i++) { const a = -len / 2 + sw * j + .06 + (sw - .12) * i / n, c = a + (sw - .12) / n; b.ink(i % 2 ? '#e9e0cc' : tone); b.quad(pt(1.35, a, 2.72), pt(1.35, c, 2.72), pt(.08, c, 3.42), pt(.08, a, 3.42), 1, 1); b.quad(pt(1.36, a, 2.46), pt(1.36, c, 2.46), pt(1.35, c, 2.73), pt(1.35, a, 2.73), 1, 1); } } }
      { const bx = (o, y, h, d, l) => nx ? b.box(nx * (off + o), y, 0, d, h, l) : b.box(0, y, nz * (off + o), l, h, d); b.ink(tone); if (!awn) { bx(.12, 3.0, .75, .22, len - .3); b.ink('#ffdca8', 4); for (let j = 0; j < k; j++) { const p = pt(.42, -len / 2 + sw * (j + .5), 3.86); b.box(p.x, p.y, p.z, .16, .08, .16); } } else bx(.05, 3.42, .5, .1, len - .2); b.ink('#8f8778'); bx(.10, H - .35, .5, .3, len); }
    }
    { const M = new THREE.Mesh(sb.build(), mat(SHOP_VS, SHOP_FS(PASS, END), {}, { side: THREE.DoubleSide })); M.frustumCulled = false; scene.add(M); }
    const M = new THREE.Mesh(b.build(), lmMat); M.frustumCulled = false; scene.add(M);
  }
  { // 6625 Fraser Street: the real footprint and height from the map
    const b = new Builder(); const F = opt.church || [[648.2, -3966.4], [634, -3966.3], [631.1, -3966.3], [631, -3976.4], [648.1, -3976.5]]; b.at(0, 0, gy); const P = F.map(([x, y]) => [x, -y]);
    b.ink('#f3ead8', 7).prism(P, -1.5, 5.4, false).ink('#6b5f4e').prism(P, 5.4, 5.45, true); b.ink('#efe5d0'); const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n]; b.bar(new V3(a[0], 5.6, a[1]), new V3(c[0], 5.6, c[1]), .28, 4); }
    b.ink('#ffcf7a', 6).box(630.85, 0, 3969, .25, 2.3, 1.3); b.ink('#0a1a38').box(648.4, 4.25, 3971.4, .32, .86, 8.6); // door on the lane, sign on Fraser
    { const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g2 = c.getContext('2d'); g2.fillStyle = '#061430'; g2.fillRect(0, 0, 1024, 96); g2.fillStyle = '#ffe2a6'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.font = '500 60px "Playfair Display", Georgia, serif'; g2.fillText('House of Living Bread', 512, 50, 960); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; const g = new THREE.PlaneGeometry(8.5, .8); g.rotateY(Math.PI / 2); g.translate(648.58, gy + 4.68, 3971.4);
      const m = new THREE.Mesh(g, mat('out vec3 vP; out vec2 q; void main(){ vP=position; q=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', `in vec3 vP; in vec2 q; uniform sampler2D uT; void main(){ if(uPass>.5) discard; vec3 t=texture(uT,q).rgb; vec3 c=lit(vP,vec3(1,0,0),t,1.)+t*(.3+1.5*uNight); ${END} }`, { uT: { value: t } })); m.frustumCulled = false; m.userData.noShadow = 1; scene.add(m); }
    if (opt.mark) { const t = new THREE.Texture(opt.mark); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = an; t.needsUpdate = true; const g = new THREE.PlaneGeometry(15.6, 7.78); g.rotateX(-Math.PI / 2); g.translate(639.4, gy + 5.95, 3971.2); const m = new THREE.Mesh(g, mat('out vec3 vP; out vec2 q; void main(){ vP=position; q=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', `in vec3 vP; in vec2 q; uniform sampler2D uT; void main(){ if(uPass>.5||uClip>.5) discard; float a=texture(uT,q).a; vec3 c=lit(vP,vec3(0,1,0),vec3(.80,.55,.20),1.)+vec3(1.,.60,.20)*uNight*1.15; outC=vec4(fog(c,vP)*a,a*distance(vP,uEye)); }`, { uT: { value: t } }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.material.fragmentShader = m.material.fragmentShader.replace('a*distance(vP,uEye))', 'a)'); m.material.blendSrcAlpha = THREE.ZeroFactor; m.material.blendDstAlpha = THREE.OneFactor; m.frustumCulled = false; m.userData.noShadow = 1; scene.add(m); }
    // the open table from our logo: twelve seats around the church, one kept in gold
    const N2 = 12, r1 = 25, G3 = (x, z) => new V3(x, Hm(x, -z) - gy + .07, z); for (let i = 0; i < 160; i++) { const a = i / 160 * 6.28318, c = (i + 1) / 160 * 6.28318, q = (r, t) => G3(639.6 + r * Math.cos(t), 3971.4 + r * Math.sin(t)); b.ink('#d99a3e', 6, 2).quad(q(r1 - .3, c), q(r1 + .3, c), q(r1 + .3, a), q(r1 - .3, a), 1, 1); }
    for (let i = 0; i < N2; i++) { const a = i / N2 * 6.28318 - 1.5708, x = 639.6 + (r1 + 4.6) * Math.cos(a), z = 3971.4 + (r1 + 4.6) * Math.sin(a), R1 = 1.35; b.ink(i === 3 ? '#ff9d1e' : '#6e5a3c', 6, 2); for (let j = 0; j < 24; j++) { const u = j / 24 * 6.28318, w = (j + 1) / 24 * 6.28318; b.tri(G3(x, z), G3(x + R1 * Math.cos(w), z + R1 * Math.sin(w)), G3(x + R1 * Math.cos(u), z + R1 * Math.sin(u))); } }
    const M = new THREE.Mesh(b.build(), lmMat); M.frustumCulled = false; scene.add(M);
  }
  await tick(); onP(.91);
  // ───────── trees
  let leafy = null;
  {
    const r = reader(got['trees.bin']), n = r.u32(), x = r.arr(Int16Array, n), y = r.arr(Int16Array, n), k = r.arr(Uint8Array, n), pts = [];
    for (let i = 0; i < n; i++) pts.push([x[i] / 2, y[i] / 2, k[i]]);
    // street trees along the avenues near Fraser, where the map has few
    let o = 0; for (let i = 0; i < Rd.n; i++) { const L = Rd.len[i], wd = Rd.w[i] / 4; if (Rd.k[i] === 0 && wd === 8) for (let j = 0; j < L - 1; j++) { const ax = Rd.x[o + j] / 2, ay = Rd.y[o + j] / 2, bx = Rd.x[o + j + 1] / 2, by = Rd.y[o + j + 1] / 2; if (Math.abs(ax - 700) > 1500 || ay < -5400 || ay > 700) continue; const D = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / D, uy = (by - ay) / D; for (let d = 9; d < D - 6; d += hi ? 14 : 24) for (const s of [-1, 1]) { const q = Math.abs(Math.sin(d * 12.9 + ax * 7.7 + s) * 43758.5) % 1; if (q < .3) continue; pts.push([ax + ux * (d + q * 6) - uy * s * (wd / 2 + 2.6), ay + uy * (d + q * 6) + ux * s * (wd / 2 + 2.6), 0]); } } o += L; }
    const groups = new Map(); for (const p of pts) { if (Math.hypot(p[0] - 645, p[1] + 3971) < 40 || (p[1] < -3872 && p[1] > -3940 && Math.abs(p[0] - FX(p[1])) < 17)) continue; const nb = p[2] !== 1 && p[1] < -3440 && p[1] > -4360 && Math.abs(p[0] - FX(p[1])) < 62; const q = nb ? '0,-4,0,1' : Math.floor(p[0] / 1000) + ',' + Math.floor(p[1] / 1000) + ',' + (p[2] === 1 ? 1 : 0); if (!groups.has(q)) groups.set(q, []); groups.get(q).push(p); }
    const cone = new THREE.ConeGeometry(.5, 1, 6, 1, true).toNonIndexed(); cone.translate(0, .5, 0); const blob = new THREE.IcosahedronGeometry(.5, 0); blob.translate(0, .62, 0); { const n = blob.attributes.normal, p0 = blob.attributes.position; for (let i = 0; i < n.count; i++) { const v = new V3(p0.getX(i), p0.getY(i) - .62, p0.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
    const crown = (() => { const P = [], N = [], add = (r, x, y, z, d) => { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V3(p.getX(i), p.getY(i), p.getZ(i)), q = v.clone().normalize(), j = 1 + .10 * Math.sin(q.x * 11 + x * 9) * Math.sin(q.y * 9 + z * 7) * Math.sin(q.z * 10); P.push(v.x * j + x, v.y * j + y, v.z * j + z); const o = new V3(v.x + x, v.y + y - .55, v.z + z).normalize().lerp(q, .55).normalize(); N.push(o.x, o.y, o.z); } }; add(.33, 0, .74, .02, 1); add(.27, .2, .54, .08, 1); add(.26, -.17, .56, .14, 1); add(.25, -.05, .55, -.2, 1); for (let i = 0; i < 4; i++) { const a = i * 1.5708, b = a + 1.5708, p = (t, y) => [.035 * Math.cos(t), y, .035 * Math.sin(t)]; for (const v of [p(a, -.1), p(b, .4), p(b, -.1), p(a, -.1), p(a, .4), p(b, .4)]) { P.push(...v); N.push(v[0] * 28, 0, v[2] * 28); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); return g; })();
    const vs = 'in vec4 iA; in vec2 iB; out vec3 vP; out vec3 vN; flat out float vS; void main(){ vec3 q=position; float c=cos(iB.y*40.),s=sin(iB.y*40.); q.xz=mat2(c,s,-s,c)*q.xz; vN=normal; vN.xz=mat2(c,s,-s,c)*vN.xz; float w=1.+.28*sin(q.x*9.+iB.y*31.)*sin(q.y*8.+iB.y*17.)*sin(q.z*9.); vP=iA.xyz+vec3(q.x*iB.x*w,q.y*iA.w,q.z*iB.x*w); vS=iB.y; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }';
    const fs = `in vec3 vP; in vec3 vN; flat in float vS; uniform float uCon; void main(){ ${PASS} float dd=distance(vP,uEye); float leaf=uCon<.5&&dd<700.?1.-smoothstep(250.,700.,dd):0.; float ln=vnoise(vP.xz*2.6+vP.y*3.1)*.6+vnoise(vP.zy*5.3+vP.x*2.)*.4; if(leaf>0.&&abs(dot(normalize(vN),normalize(vP-uEye)))<.62*ln*leaf-.03) discard; vec3 N=normalize(vN+vec3(0.,.35,0.)+(ln-.5)*leaf*1.1); vec3 a=uCon>.5?mix(vec3(.038,.080,.058),vec3(.085,.125,.066),vS)*(.72+.5*smoothstep(-.3,.6,vN.y+vS*.4)):mix(vec3(.115,.185,.075),vec3(.215,.255,.10),vS); if(uCon<.5&&vS>.965) a=vec3(.34,.22,.11); a*=mix(1.,.55+.95*ln,leaf); vec3 c=lit(vP,N,a,.95); float tr=pow(max(dot(normalize(vP-uEye),uSun),0.),3.); c+=a*sunColor()*tr*.25; float re=reached(vP.xz); c+=a*vec3(1.,.55,.2)*smoothstep(.4,.95,uDusk)*(.10+.8*re)*max(0.,-vN.y*.7+.35)*(uCon>.5?.15:1.); ${END} }`;
    const mt = [0, 1].map((c) => mat(vs, fs, { uCon: { value: c } }));
    for (const [q, l] of groups) { const [tx, ty, con, nb] = q.split(',').map(Number), g = new THREE.InstancedBufferGeometry(), src = con ? cone : blob; g.setAttribute('position', src.attributes.position); g.setAttribute('normal', src.attributes.normal); const A = new Float32Array(l.length * 4), B = new Float32Array(l.length * 2);
      l.forEach((p, i) => { const q1 = Math.abs(Math.sin(p[0] * 3.1 + p[1] * 7.7) * 43758.5) % 1, H = con ? (ty > 6 ? 30 : 24) + q1 * 16 : 6.5 + q1 * 6; A.set([p[0], Hc(p[0], p[1]) - (con ? 1 : .2) + (con ? 0 : 1), -p[1], H], i * 4); B.set([con ? (ty > 6 || tx < -5 ? 22 : 10) + q1 * 5 : 6 + q1 * 4.5, q1], i * 2); });
      g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 2)); g.instanceCount = l.length; g.boundingSphere = new THREE.Sphere(new V3(tx * 1000 + 500, 60, -ty * 1000 - 500), 760); const M = new THREE.Mesh(g, mt[con]); scene.add(M); tiles.push({ m: M, n: l.length, c: g.boundingSphere.center, kind: nb ? 5 : con ? 2 : 1, far: !con });
      if (nb) { const g2 = leafyGeo(hi ? 1500 : 620); g2.setAttribute('iA', g.getAttribute('iA')); g2.setAttribute('iB', g.getAttribute('iB')); g2.instanceCount = l.length; leafy = new THREE.Mesh(g2, mat(LEAF_VS, LEAF_FS(PASS, END), {}, { side: THREE.DoubleSide })); leafy.frustumCulled = false; leafy.userData.noShadow = 1; scene.add(leafy); }
      else if (!con) { const g2 = g.clone(); g2.setAttribute('position', crown.attributes.position); g2.setAttribute('normal', crown.attributes.normal); g2.instanceCount = l.length; g2.boundingSphere = g.boundingSphere; const M2 = new THREE.Mesh(g2, mt[0]); M2.userData.noShadow = 1; scene.add(M2); tiles.push({ m: M2, n: l.length, c: g.boundingSphere.center, kind: 3 }); } }
  }
  await tick(); onP(.94);

  let traffic = null;
  // ───────── things that only glow: street lamps, traffic, the marker beam, ski runs
  const add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const spark = (P, S, vsX, o = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('sp', new THREE.BufferAttribute(new Float32Array(S), 4));
    const m = new THREE.Points(g, mat(`in vec4 sp; out vec3 vP; out vec3 vCol; uniform float uDusk,uNight,uWave,uTime; uniform vec2 uRes,uChurch; uniform vec3 uEye; float reach(vec2 p){ float d=distance(p,uChurch); return smoothstep(0.,1.,(uWave-d)/(180.+uWave*.16)); } void main(){ vec3 q=position; vCol=vec3(1.,.64,.30); float nt=smoothstep(.35,.9,uDusk),sz=1.,I=1.; ${vsX} vP=q; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); float px=sz*uRes.y*projectionMatrix[1][1]*.5/gl_Position.w; float k=clamp(px/1.6,.0,1.); gl_PointSize=clamp(px,1.6,26.); vCol*=I*nt*max(k*k,.05); }`, `in vec3 vP; in vec3 vCol; void main(){ if(uPass>.5) discard; float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*5.)*(1.-smoothstep(.8,1.,r)); vec3 F=fog(vec3(0.),vP); float f=exp(-distance(vP,uEye)*uFogK*.8); outC=vec4(vCol*a*f,0.); }`, {}, { ...add, ...o })); m.frustumCulled = false; m.userData.noShadow = 1; scene.add(m); return m; };
  { // lamps down the main streets
    const P = [], S = []; lampAt((x, y, k, w) => { const h = Hc(x, y); if (h > .6 && (hi || w > 8)) { P.push(x, h + (w > 10 ? 8.5 : 6.5), -y); S.push(k === 1 ? 1 : 0, w > 10 ? 1 : .55, 0, 0); } });
    spark(P, S, 'float re=reach(q.xz); sz=3.4+sp.x*1.6; I=sp.y*(.10+re*(1.6+sp.x*1.6));');
  }
  { // traffic: headlights and tail lights moving along Fraser, Main and Kingsway-like corridors
    const P = [], S = [], n = hi ? 260 : 130; for (let i = 0; i < n; i++) { P.push(0, 0, 0); S.push(i / n, i % 2, Math.abs(Math.sin(i * 91.7)), 0); }
    const pts = []; for (let i = 0; i < 64; i++) { const y = -5500 + 6300 * i / 63, x = frX(y); pts.push(new V3(x, Hc(x, y) + 1.2, -y)); }
    spark(P, S, `float dir=sp.y*2.-1.; float t=fract(sp.x+sp.z*.7+uTime*dir*.0022)*63.; int a=int(t); vec3 A=uFr[a],B=uFr[min(a+1,63)]; q=mix(A,B,fract(t)); q.x+=dir*(-2.6-1.6*step(.5,sp.z)); vCol=dir*(uEye.z-q.z)>0.?vec3(1.,.90,.72):vec3(1.,.14,.05); sz=2.6; I=2.2*(1.-smoothstep(3440.,3480.,q.z)*(1.-smoothstep(4400.,4440.,q.z)));`).material.uniforms.uFr = { value: pts };
    const m = scene.children[scene.children.length - 1]; m.material.vertexShader = m.material.vertexShader.replace('in vec4 sp;', 'in vec4 sp; uniform vec3 uFr[64];');
  }
  { // Grouse Mountain's lit ski runs, a familiar sight from Fraser Street on a clear evening
    const P = [], S = []; const run = (pts) => { for (let i = 0; i < pts.length - 1; i++) for (let t = 0; t < 1; t += .045) { const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; P.push(x, Hw(x, y) + 24, -y); S.push(1, 1, 0, 0); } }; run([[1730, 13950], [1500, 13500], [1330, 13000]]); run([[1800, 13950], [1950, 13450], [1900, 12950]]); run([[1650, 14050], [1100, 13900], [700, 13500]]);
    spark(P, S, 'sz=30.; I=.9*smoothstep(.55,1.,uDusk); vCol=vec3(1.,.86,.62);');
  }
  // ───────── cars on the main streets and the Lions Gate Bridge, moved by the graphics card
  { const S = []; let o = 0; for (let i = 0; i < Rd.n; i++) { const L = Rd.len[i], w = Rd.w[i] / 4, k = Rd.k[i]; if (k === 1 || (k === 0 && w >= 11)) for (let j = 0; j < L - 1; j++) { const a = [Rd.x[o + j] / 2, Rd.y[o + j] / 2], c = [Rd.x[o + j + 1] / 2, Rd.y[o + j + 1] / 2], D = Math.hypot(a[0] - c[0], a[1] - c[1]), mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2; if (D < 22) continue; const down = mx > -2700 && mx < 900 && my > 700 && my < 4300, fr = Math.abs(mx - FX(my) - (my > -3400 ? -8 : 0)) < 130 && my < 900; if (!down && !(fr && k === 1)) continue; if (my < -3440 && my > -4440) continue;
        const n = Math.max(1, Math.round(D / 120)); for (let q = 0; q < n; q++) { const P = (t) => { const X = a[0] + (c[0] - a[0]) * t, Y = a[1] + (c[1] - a[1]) * t; return [X, Math.max(Hm(X, Y), .6) + .05, -Y]; }; S.push([P(q / n), P((q + 1) / n), w, down ? 21 : 30]); } } o += L; }
    lionsDeck().forEach((d) => S.push([...d, 9, 24]));
    const A = [], B = [], C = []; let k = 1; const rn = () => { k = (k * 16807) % 2147483647; return k / 2147483647; }; for (const [a, c, w, gap] of S) { const D = Math.hypot(a[0] - c[0], a[2] - c[2]), n = D / gap * (hi ? 1 : .5); for (const s of [1, -1]) for (let i = 0; i < n; i++) { if (rn() > n - i) continue; const P = s > 0 ? a : c, Q = s > 0 ? c : a, lane = w > 12 ? (rn() < .5 ? 1.9 : 5.2) : w < 10 ? 1.9 : 2.1; A.push(...P, lane); B.push(...Q, (i + rn() * .5) / n); C.push(rn(), D, (.75 + rn() * .5) * (w < 10 ? 16 : 9)); } }
    const bx = (x0, x1, y0, y1, z0, z1, t) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return [g, t]; }, P = [], N = [], T = []; for (const [g, t] of [bx(-.92, .92, .25, .92, -2.25, 2.25, 0), bx(-.78, .78, .92, 1.42, -1.5, .85, 1)]) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const y = p.getY(i), sl = t && y > 1.2 ? .72 : 1; P.push(p.getX(i) * (t && y > 1.2 ? .84 : 1), y, p.getZ(i) * sl); N.push(n.getX(i), n.getY(i), n.getZ(i)); T.push(t); } }
    const g = new THREE.InstancedBufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), h = (a, n) => new THREE.InstancedBufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('tg', f(T, 1)); g.setAttribute('iA', h(A, 4)); g.setAttribute('iB', h(B, 4)); g.setAttribute('iC', h(C, 3)); g.instanceCount = A.length / 4;
    const m = new THREE.Mesh(g, mat('in float tg; in vec4 iA; in vec4 iB; in vec3 iC; out vec3 vP; out vec3 vN; out vec3 vL; flat out vec2 vS; uniform float uTime; uniform vec3 uEye; void main(){ float t=fract(iB.w+uTime*iC.z/iC.y); vec3 d=normalize(iB.xyz-iA.xyz),r=normalize(vec3(-d.z,0.,d.x)),u=cross(r,d); vec3 c=mix(iA.xyz,iB.xyz,t)+r*iA.w; float z=smoothstep(0.,.05,t)*smoothstep(1.,.95,t); if(distance(c,uEye)>2600.) z=0.; vec3 q=position*z; vP=c+r*-q.x+u*q.y+d*q.z; vN=r*-normal.x+u*normal.y+d*normal.z; vL=vec3(position.xy,position.z); vS=vec2(iC.x,tg); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }', `in vec3 vP; in vec3 vN; in vec3 vL; flat in vec2 vS; void main(){ ${PASS} float s=vS.x; vec3 a=s<.24?vec3(.78):s<.42?vec3(.05,.055,.06):s<.62?vec3(.36,.38,.40):s<.74?vec3(.48,.07,.05):s<.86?vec3(.06,.13,.26):s<.93?vec3(.80,.54,.10):vec3(.10,.24,.18); vec3 N=normalize(vN),v=normalize(vP-uEye); if(vS.y>.5&&N.y<.8) a=vec3(.03,.04,.05); vec3 c=lit(vP,N,a,1.); vec3 r=reflect(v,N); c+=skyColor(vec3(r.x,abs(r.y),r.z))*(.05+.5*pow(1.-max(dot(-v,N),0.),4.)); float nt=smoothstep(.35,.8,uDusk); if(vL.z>2.2) c+=vec3(1.,.88,.68)*4.*nt*step(.45,abs(vL.x))*step(.5,vL.y); if(vL.z<-2.2) c+=vec3(1.,.05,.02)*2.4*nt*step(.45,abs(vL.x))*step(.5,vL.y); ${END} }`, {}, { side: THREE.DoubleSide })); m.frustumCulled = false; m.userData.noShadow = 1; scene.add(m); traffic = m; }
  // ───────── the street outside our door
  const life = buildStreet({ U, ST, mat, PASS, END, scene, H: Hm, hi, add, an });
  { const P = [], S = []; for (const l of ST.lamps) { P.push(l.x, l.y - .1, l.z); S.push(1, 1, 0, 0); } spark(P, S, 'sz=2.6; I=(.55+.45*reach(q.xz))*1.5;'); }
  const beam = (() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, .5, 0); const m = new THREE.Mesh(g, mat(`out vec3 vP; out vec2 q; uniform vec3 uEye; uniform vec2 uChurch; uniform float uBH; void main(){ q=vec2(position.x*2.,position.y); vec2 d=normalize(uEye.xz-uChurch); float w=1.6+distance(uEye.xz,uChurch)*.0030; vP=vec3(uChurch.x-d.y*position.x*w*2.,${gy.toFixed(1)}+position.y*uBH,uChurch.y+d.x*position.x*w*2.); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`, `in vec3 vP; in vec2 q; uniform float uBeam; void main(){ if(uPass>.5) discard; float a=exp(-q.x*q.x*9.)*pow(1.-q.y,1.6)*smoothstep(0.,.03,q.y); outC=vec4(vec3(1.,.55,.16)*a*uBeam*2.2,0.); }`, { uBH: { value: 900 }, uBeam: { value: 0 } }, { ...add, side: THREE.DoubleSide })); m.frustumCulled = false; m.userData.noShadow = 1; scene.add(m); return m; })();
  // sky, drawn behind everything
  const skyS = new THREE.Scene(); { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat('out vec3 vD; uniform mat4 uIVP; uniform vec3 uEye; void main(){ vec4 a=uIVP*vec4(position.xy,1.,1.); vD=a.xyz/a.w-uEye; gl_Position=vec4(position.xy,1.,1.); }', `in vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=skyColor(d); if(d.y>0.){ vec2 p=d.xz/(d.y+.09); float w=smoothstep(.46,.86,fbm(p*vec2(.55,1.5)+vec2(uTime*.0025,2.)))*smoothstep(.0,.07,d.y)*(1.-smoothstep(.25,.6,d.y)); vec3 cl=mix(skyHorizon(d)*1.12+sunColor()*.06,skyZenith()*1.4+sunColor()*vec3(.30,.16,.13)*.9,.35); c=mix(c,cl,w*.55);
    vec2 s=floor(d.xz/(d.y+.35)*260.); float st=step(.9982,hash1(s)); c+=st*vec3(.7,.78,1.)*.35*smoothstep(.8,1.,uDusk)*smoothstep(.12,.4,d.y); } outC=vec4(c,60000.); }`, { uIVP: { value: new THREE.Matrix4() } }, { depthTest: false, depthWrite: false })); m.frustumCulled = false; skyS.add(m); }
  const skyU = skyS.children[0].material.uniforms;
  scene.traverse((m) => { m.matrixAutoUpdate = false; }); scene.updateMatrixWorld(true);

  // ───────── still shadows and height pictures, rendered once
  function once() {
    U.uPass.value = 1; const hidden = []; scene.traverse((m) => { if (m.userData.noShadow) { hidden.push(m); m.visible = false; } });
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2), sets = [[0, 1500, 9000, hi ? 3072 : 2048], [-1800, 2900, 2900, hi ? 4096 : 2048], [640, -3950, 620, hi ? 3072 : 1536], [650, -1300, 2300, hi ? 3072 : 1536]];
    sets.forEach(([x, n, r, s], i) => {
      s = Math.min(s, maxT); const d = new THREE.DepthTexture(s, s, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const t = new THREE.WebGLRenderTarget(s, s, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType });
      const c = new V3(x, 40, -n); cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.near = 100; cam.far = 100 + r * 4 + 3000; cam.position.copy(c).addScaledVector(sun, r * 2 + 1500); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); U['uS' + i].value = null; R.setRenderTarget(t); R.clear(); R.render(scene, cam);
      U['uM' + i].value.makeTranslation(.5, .5, .5).multiply(new THREE.Matrix4().makeScale(.5, .5, .5)).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); sets[i].t = t;
    });
    const hs = [[-4600, -5300, 2600, 7300, hi ? 2048 : 1024], [60, -4560, 1240, -3380, 1024]].map(([x0, y0, x1, y1, s], i) => {
      const t = new THREE.WebGLRenderTarget(s, Math.round(s * (y1 - y0) / (x1 - x0)), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
      cam.left = -(x1 - x0) / 2; cam.right = -cam.left; cam.top = -(y1 - y0) / 2; cam.bottom = -cam.top; cam.near = 1; cam.far = 3000; cam.position.set((x0 + x1) / 2, 2000, -(y0 + y1) / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); R.setRenderTarget(t); R.setClearColor(0, 1); R.clear();
      // flipped top and bottom so the picture's rows run the same way as world z
      R.render(scene, cam); U['uHB' + i].value.set(x0, -y1, x1 - x0, y1 - y0); return t; });
    R.setRenderTarget(null); sets.forEach((s, i) => { U['uS' + i].value = s.t.depthTexture; }); hs.forEach((t, i) => { U['uH' + i].value = t.texture; }); U.uPass.value = 0; hidden.forEach((m) => { m.visible = true; });
  }
  bldMat.side = THREE.DoubleSide; scene.traverse((m) => { if (m.material) m.material.side = THREE.DoubleSide; }); once(); scene.traverse((m) => { if (m.isMesh && m.material.uniforms && (m.material === bldMat)) m.material.side = THREE.FrontSide; }); await tick(); onP(.98);

  // ───────── picture: HDR frame, bloom, a lens with real focus, film grade
  const post = new THREE.Scene(), pc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; post.add(quad);
  const pm = (fs, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'out vec2 q; void main(){ q=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; in vec2 q; layout(location=0) out highp vec4 o;\n' + fs });
  const down = pm('uniform sampler2D t; uniform vec2 px; uniform float first; vec4 s(vec2 d){ vec4 c=texture(t,q+d*px); if(first>.5) c.rgb=clamp(any(isnan(c.rgb))?vec3(0):c.rgb,vec3(0),vec3(12)); return c; } void main(){ vec4 c=s(vec2(0))*.25; c+=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125; c+=(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625; o=c; }', { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
  const upm = pm('uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=vec3(0); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) c+=texture(t,q+vec2(i,j)*px).rgb*(i==0?2.:1.)*(j==0?2.:1.)/16.; o=vec4(texture(b,q).rgb+c*.92,1.); }', { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
  const fin = pm(`uniform sampler2D t,b,d1,d2; uniform vec2 px; uniform float uB,uFocus,uAp,uT,uExp,uDusk;
  vec3 agx(vec3 v){ mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); v=m*v; v=clamp(log2(max(v,1e-10)),-12.47393,4.026069); v=(v+12.47393)/16.5; vec3 x2=v*v,x4=x2*x2; v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
    float l=dot(v,vec3(.2126,.7152,.0722)); v=pow(max(v,0.),vec3(1.28,1.25,1.22)); l=dot(v,vec3(.2126,.7152,.0722)); v=l+1.34*(v-l); mat3 n=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return max(n*v,0.); }
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec4 s=texture(t,q); if(any(isnan(s))||any(isinf(s))) s=vec4(texture(d1,q).rgb,3e4); float d=max(s.a,1.); float coc=clamp(abs(d-uFocus)/d*uAp,0.,1.); vec3 c=s.rgb; if(coc>.02){ vec3 a=vec3(0); float w=0.; for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.),th=float(i)*2.39996; vec2 u=vec2(cos(th),sin(th))*r*coc*9.*px; vec4 k=texture(d1,q+u); a+=k.rgb;w+=1.; } a/=w; c=mix(c,mix(a,texture(d2,q).rgb,smoothstep(.75,1.,coc)*.5),smoothstep(.02,.35,coc)); }
    c+=texture(b,q).rgb*uB; vec2 e=q-.5; c*=1.-dot(e,e)*.46; c=agx(c*uExp); c=mix(c,c*c*(3.-2.*c),.32); c+=(h(q*913.+uT)-.5)*.014; o=vec4(c,1.); }`, { t: { value: null }, b: { value: null }, d1: { value: null }, d2: { value: null }, px: { value: new THREE.Vector2() }, uB: { value: .06 }, uFocus: { value: 4000 }, uAp: { value: 0 }, uT: { value: 0 }, uExp: { value: 1 }, uDusk: U.uDusk });
  const flipY = new THREE.Matrix4().makeScale(1, -1, 1); let W = 0, Hh = 0, main, mirror, chain = [], ups = [];
  function size(w, h, pr = 1) {
    w = Math.max(2, Math.round(w * pr)); h = Math.max(2, Math.round(h * pr)); if (w === W && h === Hh) return; W = w; Hh = h; R.setSize(w, h, false); [main, mirror, ...chain, ...ups].forEach((t) => t && t.dispose());
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false }; main = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: opt.samples ?? 4 }); main.depthTexture = null; mirror = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { ...o, depthBuffer: true }); chain = []; ups = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(new THREE.WebGLRenderTarget(a, b, o)); if (i < 5) ups.push(new THREE.WebGLRenderTarget(a, b, o)); }
    refl.value = mirror.texture;
  }
  const pass = (m, t) => { quad.material = m; R.setRenderTarget(t); R.render(post, pc); };
  const cam = new THREE.PerspectiveCamera(35, 1, 10, 90000), mc = new THREE.PerspectiveCamera(), fr = new THREE.Frustum(), pmx = new THREE.Matrix4();
  function lod(c, k) { pmx.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); fr.setFromProjectionMatrix(pmx); const q = (hi ? 1 : .55) * k * 35 / Math.max(c.fov, 8); for (const t of tiles) { const d = Math.max(0, t.c.distanceTo(c.position) - 700) / q; const near = k === 1 && d < 60 && (hi || c.position.y < 330); const f = t.kind === 0 ? (d < 1700 ? 1 : d < 3400 ? .62 : d < 6000 ? .36 : d < 10000 ? .17 : d < 15000 ? .07 : 0) : t.kind === 1 ? (near ? 0 : d < 1500 ? 1 : d < 3200 ? .6 : d < 5600 ? .25 : 0) : t.kind === 5 ? (leafy.visible ? 0 : 1) : t.kind === 3 ? (near ? 1 : 0) : (d < 6000 ? 1 : d < 11000 ? .5 : .25); t.m.geometry.instanceCount = Math.ceil(t.n * f); t.m.visible = f > 0; } }
  const api = { U, R, cam, scene, gy, H: Hc, sun, beam, fin, tiles, size,
    // s: { eye:[x,n,up], at:[x,n,up], fov, dusk, night, wave, beam, focus, ap, exp, bloom, water }
    render(s, time) {
      cam.fov = s.fov; cam.aspect = W / Hh; cam.position.set(s.eye[0], s.eye[2], -s.eye[1]); cam.up.set(0, 1, 0); cam.near = Math.min(120, Math.max(1.2, (s.eye[2] - Hc(s.eye[0], s.eye[1])) * .12)); cam.far = 90000; cam.updateProjectionMatrix(); cam.lookAt(s.at[0], s.at[2], -s.at[1]); if (s.shift) { cam.projectionMatrix.elements[8] += s.shift[0]; cam.projectionMatrix.elements[9] += s.shift[1]; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); } cam.updateMatrixWorld();
      U.uEye.value.copy(cam.position); U.uDusk.value = s.dusk; U.uNight.value = s.night; U.uWave.value = s.wave; U.uTime.value = time; U.uFraser.value = s.fraser || 0; U.uFogK.value = s.fog || 1 / 33000; beam.material.uniforms.uBeam.value = s.beam || 0; beam.visible = s.beam > .002; R.info.reset();
      reflOn.value = 0; refl.value = null; const wantMirror = s.water && hi; const by = Math.hypot(s.eye[0] - 668, s.eye[1] + 3960); life.G.visible = by < 2400; leafy.visible = by < 1100; if (life.G.visible) life.tick(time, s);
      if (wantMirror) { mc.copy(cam); mc.matrixAutoUpdate = false; mc.matrixWorldAutoUpdate = false; mc.position.y = -cam.position.y; mc.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, flipY); mc.matrixWorld.copy(mc.matrixWorldInverse).invert(); mc.projectionMatrix.copy(cam.projectionMatrix);
        U.uClip.value = 1; lod(mc, .3); ground.visible = false; sea.visible = false; bldMat.side = THREE.BackSide; U.uRes.value.set(mirror.width, mirror.height); R.setRenderTarget(mirror); R.setClearColor(0, 0); R.clear(); R.render(scene, mc); ground.visible = sea.visible = true; bldMat.side = THREE.FrontSide; U.uClip.value = 0; reflOn.value = 1; refl.value = mirror.texture; }
      U.uRes.value.set(W, Hh); lod(cam, 1); skyU.uIVP.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); R.setRenderTarget(main); R.setClearColor(0, 1); R.clear(); R.render(skyS, cam); R.render(scene, cam); api.tris = R.info.render.triangles;
      let src = main; chain.forEach((t, i) => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; pass(down, t); src = t; });
      let up = chain[5]; for (let i = 4; i >= 0; i--) { upm.uniforms.t.value = up.texture; upm.uniforms.b.value = chain[i].texture; upm.uniforms.px.value.set(1 / up.width, 1 / up.height); pass(upm, ups[i]); up = ups[i]; }
      const f = fin.uniforms; f.t.value = main.texture; f.b.value = ups[0].texture; f.d1.value = chain[0].texture; f.d2.value = chain[1].texture; f.px.value.set(1 / W * Hh / 900, 1 / Hh * Hh / 900); f.uB.value = (s.bloom ?? .05); f.uFocus.value = s.focus || 4000; f.uAp.value = s.ap || 0; f.uT.value = (time * 7) % 1; f.uExp.value = s.exp || 1; pass(fin, null);
    },
    project(x, n, y) { const v = new V3(x, y, -n).project(cam); return [v.x * .5 + .5, .5 - v.y * .5, v.z]; }, door: life.door,
    tickOnly: life.tick, dispose() { R.dispose(); } };
  onP(1); return api;
}
