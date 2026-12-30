// Cars, the trolley bus and people: soft, rounded models built in code, posed and painted in their shaders.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), sg = Math.sign, ab = Math.abs;
// smooth skin over a row of rounded-square sections. st: [z, y0, y1, half width, squareness, top half width]
function loft(st, seg, out, tag) {
  const P = [], I = [], n = st.length; for (const [z, y0, y1, w, e = 3.4, wt = w] of st) for (let i = 0; i < seg; i++) { const a = (i + .5) / seg * 6.28318, c = Math.cos(a), s = Math.sin(a), Y = sg(s) * Math.pow(ab(s), 2 / e), X = sg(c) * Math.pow(ab(c), 2 / e), t = Y * .5 + .5; P.push(X * (w + (wt - w) * t), y0 + (y1 - y0) * t, z); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; I.push(a, b, d, a, d, c); }
  for (const [j, f] of [[0, 1], [n - 1, 0]]) { const c = P.length / 3; let y = 0; for (let i = 0; i < seg; i++) y += P[(j * seg + i) * 3 + 1] / seg; P.push(0, y, st[j][0]); for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; f ? I.push(c, b, a) : I.push(c, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); push(out, g, tag);
}
function push(out, g0, tag, f) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { let a = V(p.getX(i), p.getY(i), p.getZ(i)), b = V(n.getX(i), n.getY(i), n.getZ(i)); if (f) [a, b] = f(a, b); out.p.push(a.x, a.y, a.z); out.n.push(b.x, b.y, b.z); out.t.push(...tag); } }
const fin = (o) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(o.n), 3)); g.setAttribute('tag', new THREE.BufferAttribute(new Float32Array(o.t), 4)); return g; };
const O = () => ({ p: [], n: [], t: [] });
function wheels(o, zs, x, r, w) { for (const z of zs) for (const s of [-1, 1]) { const pts = [[.02, -w * .30], [r * .62, -w * .34], [r * .66, -w * .5], [r * .93, -w * .5], [r, -w * .32], [r, w * .32], [r * .93, w * .5], [.02, w * .5]].map((q) => new THREE.Vector2(q[0], q[1])); const g = new THREE.LatheGeometry(pts, 20); push(o, g, [2, z, r, 0], (a, b) => { const q = (v) => V(-s * v.y, v.x, v.z * 1); return [q(a).add(V(s * x, 0, 0)), q(b)]; }); } }
// tag: 0 body, 1 cabin, 2 wheel (y: axle, z: radius)
export function carGeo(type) {
  const o = O(), B = [0, 0, 0, 0], C = [1, [1.44, 1.54, 1.72, 2.1][type], 0, 0];
  if (type === 0) { // sedan
    loft([[-2.24, .44, .70, .62], [-2.19, .32, .84, .78], [-2.0, .24, .93, .87], [-1.5, .20, .96, .915], [-.6, .18, .95, .925], [.6, .18, .93, .925], [1.3, .19, .88, .915], [1.85, .22, .79, .88], [2.14, .28, .70, .80], [2.24, .38, .60, .64]], 28, o, B);
    loft([[-1.72, .84, .93, .60, 4], [-1.45, .84, 1.08, .76, 4, .62], [-.95, .84, 1.34, .82, 4, .60], [-.4, .84, 1.44, .83, 4, .60], [.15, .84, 1.44, .83, 4, .60], [.55, .84, 1.33, .82, 4, .60], [1.05, .84, 1.05, .79, 4, .66], [1.32, .84, .90, .66, 4]], 24, o, C);
  } else if (type === 1) { // small hatchback
    loft([[-1.92, .42, .78, .62], [-1.87, .30, .94, .78], [-1.6, .22, 1.0, .86], [-.8, .18, .98, .90], [.6, .18, .95, .90], [1.2, .20, .90, .88], [1.7, .24, .80, .82], [1.92, .30, .70, .74], [2.0, .40, .60, .58]], 28, o, B);
    loft([[-1.80, .86, .98, .62, 4], [-1.62, .86, 1.25, .76, 4, .60], [-1.25, .86, 1.47, .80, 4, .60], [-.4, .86, 1.54, .81, 4, .61], [.25, .86, 1.50, .81, 4, .60], [.72, .86, 1.34, .80, 4, .61], [1.2, .86, 1.06, .77, 4, .66], [1.45, .86, .92, .62, 4]], 24, o, C);
  } else if (type === 2) { // family SUV
    loft([[-2.24, .48, .86, .70], [-2.18, .36, 1.04, .84], [-1.9, .30, 1.10, .92], [-.8, .27, 1.09, .95], [.8, .27, 1.08, .95], [1.4, .28, 1.04, .94], [1.95, .31, .96, .90], [2.18, .36, .86, .82], [2.28, .46, .74, .68]], 28, o, B);
    loft([[-2.08, 1.0, 1.12, .70, 4.4], [-1.95, 1.0, 1.42, .82, 4.4, .68], [-1.6, 1.0, 1.66, .85, 4.4, .69], [-.6, 1.0, 1.72, .86, 4.4, .70], [.2, 1.0, 1.70, .86, 4.4, .70], [.65, 1.0, 1.54, .85, 4.4, .70], [1.15, 1.0, 1.24, .82, 4.4, .72], [1.42, 1.0, 1.08, .68, 4.4]], 24, o, C);
  } else { // van
    loft([[-2.62, .46, 1.0, .82], [-2.56, .34, 1.18, .94], [-2.2, .28, 1.22, .98], [1.2, .28, 1.20, .98], [1.9, .30, 1.10, .95], [2.4, .34, .98, .88], [2.58, .44, .84, .74]], 28, o, B);
    loft([[-2.56, 1.05, 1.9, .80, 6], [-2.46, 1.05, 2.05, .90, 6, .80], [-1.5, 1.05, 2.10, .93, 6, .82], [.4, 1.05, 2.10, .93, 6, .82], [1.0, 1.05, 1.98, .92, 5, .80], [1.55, 1.05, 1.55, .89, 5, .80], [2.02, 1.05, 1.16, .80, 5]], 24, o, C);
  }
  // door mirrors
  for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(1, 8, 6); push(o, g, B, (a, b) => [V(s * [.86, .84, .90, .96][type] + a.x * .13, (type > 1 ? 1.12 : .98) + a.y * .07, (type === 3 ? 1.3 : .78) + a.z * .07), b]); }
  const wz = [[1.36, -1.36], [1.22, -1.24], [1.38, -1.36], [1.62, -1.62]][type], r = [.325, .31, .37, .34][type]; wheels(o, wz, [.83, .80, .85, .88][type], r, .22);
  return { g: fin(o), wz, r, L: [2.24, 1.96, 2.26, 2.6][type] };
}
export function busGeo() {
  const o = O(); loft([[-6.12, .50, 2.9, 1.12, 9], [-6.05, .38, 3.04, 1.22, 9], [-5.7, .34, 3.1, 1.275, 10], [5.6, .34, 3.1, 1.275, 10], [5.98, .36, 3.04, 1.22, 9], [6.1, .46, 2.9, 1.10, 8]], 40, o, [3, 0, 0, 0]);
  const bx = (w, h, d, x, y, z) => push(o, new THREE.BoxGeometry(w, h, d), [4, 0, 0, 0], (a, b) => [a.add(V(x, y, z)), b]); bx(1.7, .32, 3, 0, 3.2, .6); bx(1.5, .26, 2, 0, 3.18, -3.6);
  for (const s of [-1, 1]) { const A = V(s * .3, 3.35, -2.2), B = V(s * .3, 5.72, -7.9), d = B.clone().sub(A), L = d.length(); const g = new THREE.CylinderGeometry(.025, .035, L, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); push(o, g, [4, 0, 0, 0]); }
  wheels(o, [3.35, -2.75], 1.12, .48, .3); return { g: fin(o), wz: [3.35, -2.75], r: .48, L: 6.1 };
}
// iA: x, y, z, heading. iB: seed, distance rolled, lights (0 off, 1 on, 2 braking), pitch. iC: paint
export const CAR_VS = `in vec4 tag; in vec4 iA; in vec4 iB; in vec3 iC; out vec3 vP; out vec3 vN; out vec3 vL; out vec3 vLn; flat out vec4 vT; flat out vec4 vB; flat out vec3 vC;
  void main(){ vec3 q=position,n=normal; vL=q; vT=tag; if(tag.x>1.5&&tag.x<2.5){ float a=iB.y/tag.z,c=cos(a),s=sin(a); vL=q; q.yz=mat2(c,-s,s,c)*q.yz; n.yz=mat2(c,-s,s,c)*n.yz; q+=vec3(0.,tag.z,tag.y); } vLn=n; if(tag.x>1.5&&tag.x<2.5) vLn=normal; vB=iB; vC=iC;
    float cp=cos(iB.w),sp=sin(iB.w); q.yz=mat2(cp,sp,-sp,cp)*q.yz; n.yz=mat2(cp,sp,-sp,cp)*n.yz; float c=cos(iA.w),s=sin(iA.w); vP=iA.xyz+vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z); vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const CAR_FS = (PASS, END) => `in vec3 vP; in vec3 vN; in vec3 vL; in vec3 vLn; flat in vec4 vT; flat in vec4 vB; flat in vec3 vC; uniform vec4 uCar; uniform float uTall; uniform sampler2D uAtlas;
  void main(){ ${PASS} vec3 N=normalize(vN),v=normalize(vP-uEye),n=normalize(vLn),p=vL,em=vec3(0.); vec3 a=vC; float gloss=.75,x=abs(p.x),lt=vB.z,fw=length(fwidth(p.yz))+.002; float on=step(.5,lt),br=step(1.5,lt); vec3 warm=vec3(1.,.90,.74),red=vec3(1.,.05,.02);
    float k=vT.x; bool side=abs(n.x)>.55;
    if(k<.5){ // body
      a=mix(vec3(.018),a,smoothstep(.24*uTall,.30*uTall,p.y)); 
      for(int i=0;i<2;i++){ float wz=i==0?uCar.x:uCar.y,r=length(vec2(p.z-wz,p.y-uCar.z)); if(abs(n.x)>.3){ a=mix(a,vec3(.008),1.-smoothstep(uCar.z*1.17,uCar.z*1.17+fw,r)); } }
      if(side){ float ln=min(min(abs(p.z-.92),abs(p.z+.12)),abs(p.z+1.02)); float s=1.-smoothstep(.006,.006+fw,ln); a*=1.-.75*s*step(.36*uTall,p.y); float hd=step(abs(p.y-.80*uTall),.018)*step(min(abs(p.z+.0),abs(p.z+.90)),.09); a=mix(a,vC*.5+.25,hd*.8); }
      if(p.z>uCar.w-.42){ float hy=smoothstep(.055,.045,abs(p.y-(.655*uTall+(x-.5)*.10))); float hl=hy*smoothstep(.36,.40,x)*smoothstep(.86,.82,x); a=mix(a,vec3(.26,.27,.29),hl); em+=warm*hl*(.05+on*9.); float gr=smoothstep(.09,.08,abs(p.y-.47*uTall))*smoothstep(.56,.54,x)*step(.6,n.z); a=mix(a,vec3(.012)+.03*step(.5,fract(p.y*28.)),gr); float pl=smoothstep(.055,.05,abs(p.y-.44*uTall))*smoothstep(.16,.15,x); a=mix(a,vec3(.75,.77,.80),pl); }
      if(p.z<-uCar.w+.40){ float tl=smoothstep(.07,.06,abs(p.y-.80*uTall))*smoothstep(.42,.46,x); a=mix(a,vec3(.30,.01,.01),tl); em+=red*tl*(.04+on*1.6+br*5.); float pl=smoothstep(.06,.055,abs(p.y-.60*uTall))*smoothstep(.16,.15,x); a=mix(a,vec3(.75,.77,.80),pl); }
    } else if(k<1.5){ // cabin: glass between painted pillars, a painted roof
      float top=smoothstep(vT.y-.12,vT.y-.08,p.y); float gl=1.-top; if(side){ gl*=smoothstep(.045,.045+fw,abs(p.z+.12))*smoothstep(.05,.05+fw,abs(p.z+1.05)); if(uTall>1.3) gl*=step(-.12,p.z); } else gl*=smoothstep(.70,.68,x+ (p.y-.9)*.22);
      a=mix(a,vec3(.012,.016,.02),gl); gloss=mix(.75,.55,gl); if(gl>.5) em+=vec3(1.,.72,.45)*.02*on; if(!side&&n.z>.2&&gl>.5) em+=vec3(.2,.5,.9)*.10*on*smoothstep(.05,.0,abs(p.y-.93*uTall))*step(.0,p.x)*step(x,.35);
    } else if(k<2.5){ float r=length(p.yz)/vT.z; a=vec3(.016); gloss=.05; if(r<.66){ float an=atan(p.y,p.z); float sp=smoothstep(.25,.32,abs(fract(an/6.2832*5.)-.5)*(1.+r*.35)); a=mix(vec3(.42,.43,.45),vec3(.02),sp*step(.2,r)); gloss=.5; } }
    else if(k<3.5){ // the trolley bus: cream over blue, tall lit windows with people inside
      a=mix(vec3(.030,.085,.20),vec3(.78,.77,.73),smoothstep(1.02,1.02+fw,p.y)); a=mix(a,vec3(.72,.47,.10),smoothstep(.06,.06-fw,abs(p.y-1.05))); if(p.y>2.85) a=vec3(.70,.70,.67); a=mix(vec3(.02),a,smoothstep(.42,.46,p.y));
      for(int i=0;i<2;i++){ float r=length(vec2(p.z-(i==0?uCar.x:uCar.y),p.y-uCar.z)); if(side) a=mix(a,vec3(.008),1.-smoothstep(.60,.60+fw,r)); }
      vec3 in1=vec3(1.,.80,.55); if(side&&p.y>1.32&&p.y<2.68&&abs(p.z)<5.7){ float c=p.z/1.42+.5,f=abs(fract(c)-.5)*1.42; bool door=p.x<0.&&(abs(p.z-4.75)<.7||abs(p.z+.35)<.75); float g=smoothstep(.655,.655-fw,f)*smoothstep(1.36,1.36+fw,p.y)*smoothstep(2.64,2.64-fw,p.y); 
        float h=hash1(vec2(floor(c),sign(p.x)*3.+floor(vB.x*9.))); vec2 q=vec2((fract(c)-.5)*1.42-(h-.5)*.5,p.y-1.78); float who=step(.38,h)*max(smoothstep(.15,.13,length(q*vec2(1.,.86))),smoothstep(.27,.25,length((q+vec2(0.,.42))*vec2(1.,.8)))); vec3 inn=in1*(.55+.45*smoothstep(1.3,2.6,p.y))*(1.-.12*step(.95,fract(p.y*3.))); inn=mix(inn,in1*vec3(.13,.09,.10)*(1.+h),who); a=mix(a,vec3(.02),g); em+=inn*g*1.15*smoothstep(.4,.8,uDusk); gloss=mix(.6,1.3,g); if(!door&&g<.5) a=vec3(.02); }
      if(side&&p.x<0.&&p.y<2.7&&p.y>.42&&(abs(p.z-4.75)<.62||abs(p.z+.35)<.68)){ float e=min(abs(p.z-4.75),abs(p.z+.35)); a=mix(vec3(.03),vec3(.02),step(.05,e)); em+=in1*.55*step(.06,e)*smoothstep(.4,.8,uDusk)*step(.6,p.y)*(.4+.6*smoothstep(.5,2.5,p.y)); }
      if(n.z>.55){ float g=step(x,1.05)*step(1.25,p.y)*step(p.y,2.42); a=mix(a,vec3(.015),g); em+=in1*.16*g*smoothstep(.4,.8,uDusk); float sg=step(x,.95)*step(2.5,p.y)*step(p.y,2.86); if(sg>.5){ a=vec3(.01); vec2 q=vec2(.25-p.x/1.9*.5,1.-(4.+(2.86-p.y)/.36)*.125); em=texture(uAtlas,q).rgb*1.6; } float hl=smoothstep(.12,.10,length((vec2(x,p.y)-vec2(.86,.80))*vec2(1.,1.3))); em+=warm*hl*9.*on; a=mix(a,vec3(.8),hl); }
      if(n.z<-.55){ float tl=step(abs(x-.98),.07)*step(abs(p.y-1.15),.22); em+=red*tl*(1.4*on+5.*br); a=mix(a,vec3(.2,.01,.01),tl); float g=step(x,.9)*step(1.7,p.y)*step(p.y,2.5); a=mix(a,vec3(.015),g); em+=in1*.3*g*smoothstep(.4,.8,uDusk); }
    } else { a=vec3(.05,.052,.055); gloss=.2; }
    vec3 c=lit(vP,N,a,1.)+a*lampLight(vP,N); float ao=mix(.45,1.,smoothstep(.1,.75,p.y)); if(k<.5||k>2.5) c*=ao;
    vec3 r=reflect(v,N); float F=.045+.75*pow(1.-max(dot(-v,N),0.),4.5); vec3 sk=skyColor(normalize(vec3(r.x,abs(r.y)+.02,r.z)))*smoothstep(-.25,.25,r.y); 
    { float ty=8.3-(vP.y-86.); float t=r.y>.05?7.4/r.y:1e4; vec2 q=vP.xz+r.xz*t; int j=int(floor((q.y-3490.)/33.+.5)); float on2=lampsOn(vP.xz),s=0.; if(t<90.) for(int i=-1;i<=1;i++)for(int u=0;u<2;u++){ int d=2*(j+i)+u; if(d<0||d>=70) continue; vec2 e=q-uLp[d].xz; s+=exp(-dot(e,e)/(1.2+t*.05)); } sk+=LAMPC*s*7.*on2; }
    c+=sk*F*gloss+em; ${END} }`;

// ───────── people. Local frame: feet at 0, facing +z, 1.72 m tall. tag: bone, colour, variant, side
const cap = (o, a, b, r0, r1, tag, seg = 10) => { const d = b.clone().sub(a), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), pts = []; for (let i = 0; i <= 4; i++) { const t = -Math.PI / 2 + i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(.0005, Math.cos(t) * r0), Math.sin(t) * r0)); } pts.push(new THREE.Vector2((r0 + r1) / 2, L / 2)); for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(.0005, Math.cos(t) * r1), L + Math.sin(t) * r1)); } const g = new THREE.LatheGeometry(pts, seg); push(o, g, tag, (p, n) => [p.applyQuaternion(q).add(a), n.applyQuaternion(q)]); };
const ell = (o, c, r, tag, s = 14, f) => { const g = new THREE.SphereGeometry(1, s, Math.max(6, s * .7 | 0)); push(o, g, tag, (p, n) => { let q = V(p.x * r[0], p.y * r[1], p.z * r[2]); if (f) q = f(q, p); return [q.add(c), V(n.x / r[0], n.y / r[1], n.z / r[2]).normalize()]; }); };
// colours: 0 skin, 1 hair, 2 coat, 3 trousers, 4 shoes, 5 scarf/bag, 6 face (skin with eyes painted on)
export function personGeo(hi) {
  const o = O(), sg2 = hi ? 12 : 8;
  // body: a soft coat, a little wider at the hem
  loft([[.70, -.115, .115, .165, 2.3], [.74, -.135, .135, .185, 2.4], [.92, -.125, .125, .170, 2.4], [1.10, -.125, .13, .180, 2.4], [1.26, -.115, .12, .195, 2.4], [1.33, -.09, .095, .165, 2.3], [1.375, -.06, .065, .085, 2.2]], hi ? 18 : 12, { p: { push: (x, y, z) => o.p.push(x, z, y) }, n: { push: (x, y, z) => o.n.push(x, z, y) }, t: { push: (...t) => o.t.push(...t) } }, [0, 2, 0, 0]);
  loft([[.44, -.20, .20, .235, 2.3], [.47, -.21, .21, .245, 2.3], [.74, -.150, .150, .200, 2.3], [.80, -.12, .12, .17, 2.3]], hi ? 16 : 10, { p: { push: (x, y, z) => o.p.push(x, z, y) }, n: { push: (x, y, z) => o.n.push(x, z, y) }, t: { push: (...t) => o.t.push(...t) } }, [0, 2, 1, 0]); // long coat or skirt
  cap(o, V(0, 1.34, 0), V(0, 1.44, .005), .052, .05, [0, 0, 0, 0], 10);
  ell(o, V(0, 1.565, .01), [.118, .148, .128], [1, 6, 0, 0], hi ? 22 : 12, (q, p) => { if (p.y < 0) { q.x *= 1 - .16 * p.y * p.y; q.z *= 1 - .06 * p.y * p.y; } return q; }); // head
  ell(o, V(0, 1.548, .142), [.019, .022, .022], [1, 0, 0, 0], 8); for (const s of [-1, 1]) ell(o, V(s * .118, 1.555, .0), [.016, .032, .024], [1, 0, 0, s], 8); // nose, ears
  // hair: 2 short, 3 long, 4 full and round, 5 bun, 6 knitted hat
  const hs = hi ? 16 : 10, back = (k) => (q, p) => { if (p.z > .30 && p.y < .42) { q.z *= .35; q.y += .03; q.x *= .92; } return q; };
  ell(o, V(0, 1.605, -.012), [.130, .130, .138], [1, 1, 2, 0], hs, back()); ell(o, V(0, 1.60, -.015), [.134, .135, .142], [1, 1, 3, 0], hs, back()); ell(o, V(0, 1.45, -.075), [.125, .20, .072], [1, 1, 3, 0], hs);
  ell(o, V(0, 1.645, -.035), [.178, .165, .168], [1, 1, 4, 0], hs, (q, p) => { if (p.z > .45 && p.y < .2) q.z *= .4; return q; }); ell(o, V(0, 1.605, -.012), [.129, .130, .137], [1, 1, 5, 0], hs, back()); ell(o, V(0, 1.735, -.075), [.062, .058, .062], [1, 1, 5, 0], 10);
  ell(o, V(0, 1.625, -.008), [.136, .128, .143], [1, 5, 6, 0], hs, (q, p) => { if (p.y < .05) q.y = Math.max(q.y, -.012); return q; }); ell(o, V(0, 1.765, -.01), [.036, .034, .036], [1, 5, 6, 0], 8); ell(o, V(0, 1.55, -.06), [.118, .10, .085], [1, 1, 6, 0], 10);
  // scarf, shoulder bag
  { const g = new THREE.TorusGeometry(.082, .036, 8, 16); g.rotateX(Math.PI / 2); g.translate(0, 1.385, .008); push(o, g, [0, 5, 7, 0]); } { const g = new THREE.BoxGeometry(.09, .22, .26); push(o, g, [0, 5, 8, 0], (p, n) => [p.add(V(.235, .84, 0)), n]); cap(o, V(.225, .94, .06), V(-.10, 1.36, .02), .011, .011, [0, 5, 8, 0], 5); }
  for (const s of [-1, 1]) {
    cap(o, V(s * .088, .80, 0), V(s * .085, .44, 0), .092, .066, [2, 3, 0, s], sg2); cap(o, V(s * .085, .44, 0), V(s * .085, .10, -.005), .064, .046, [3, 3, 0, s], sg2);
    ell(o, V(s * .087, .052, .045), [.052, .052, .128], [3, 4, 0, s], 12, (q, p) => { q.y = Math.max(q.y, -.045); return q; });
    cap(o, V(s * .205, 1.285, 0), V(s * .245, 1.05, 0), .062, .050, [4, 2, 0, s], sg2); cap(o, V(s * .245, 1.05, 0), V(s * .245, .835, .0), .049, .040, [5, 2, 0, s], sg2); ell(o, V(s * .245, .775, .005), [.034, .052, .044], [5, 0, 0, s], 9);
  }
  return fin(o);
}
// iA: x, y, z, heading. iB: stride phase, how much they are walking, size, seed. iC: hair style, extras (1 scarf, 2 bag, 4 long coat), pose (1 hand held out, 2 waving)
export const MAN_VS = `in vec4 tag; in vec4 iA; in vec4 iB; in vec4 iC; out vec3 vP; out vec3 vN; out vec3 vL; flat out vec4 vT; flat out vec4 vB; uniform float uTime;
  vec3 rx(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); } vec3 rz(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z); } vec3 ry(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); }
  void main(){ vec3 q=position,n=normal; vL=q-vec3(0.,1.565,.01); vT=tag; vB=iB; float s=tag.w,ph=iB.x+(s>0.?0.:3.14159),A=iB.y,b=tag.x; float var=tag.z,ex=iC.y; bool show=true; if(var>1.5&&var<6.5) show=abs(var-iC.x)<.5; if(var>6.5&&var<7.5) show=mod(ex,2.)>.5; if(var>7.5) show=mod(floor(ex/2.),2.)>.5; if(var>.5&&var<1.5) show=ex>3.5;
    float idle=sin(uTime*1.3+iB.w*40.)*(1.-A);
    if(b>1.5&&b<3.5){ float th=.50*sin(ph)*A,kn=(.10+.95*pow(max(cos(ph-.35),0.),1.4))*A; if(b>2.5){ vec3 K=vec3(s*.085,.44,0.); q=rx(q-K,kn)+K; n=rx(n,kn); if(position.y<.12){ } } vec3 H=vec3(s*.088,.80,0.); q=rx(q-H,-th)+H; n=rx(n,-th); }
    if(b>3.5){ float sw=-.42*sin(ph)*A+idle*.03,el=(.28+.22*max(-sin(ph),0.))*A+.12; float ou=.05; if(iC.z>1.5&&s<0.){ sw=2.45; el=.55+.35*sin(uTime*7.+iB.w*9.); ou=-.25; } else if(iC.z>.5&&iC.z<1.5&&s>0.){ sw=.85+.10*sin(uTime*2.1+iB.w*30.); el=.95+.2*sin(uTime*2.7+iB.w*20.); } if(b>4.5){ vec3 E=vec3(s*.245,1.05,0.); q=rx(q-E,-el)+E; n=rx(n,-el); } vec3 S=vec3(s*.205,1.285,0.); q=rz(rx(q-S,-sw),s*ou)+S; n=rz(rx(n,-sw),s*ou); }
    if(b>.5&&b<1.5){ vec3 K=vec3(0.,1.44,0.); float yw=.35*sin(uTime*.37+iB.w*50.)*(1.-A*.7),pt=.05*sin(uTime*.9+iB.w*31.); q=ry(rx(q-K,pt),yw)+K; n=ry(rx(n,pt),yw); }
    if(b<1.5||b>3.5){ float tw=.09*sin(iB.x)*A; if(q.y>.6){ q=ry(q,-tw*smoothstep(.7,1.2,q.y)); n=ry(n,-tw); } q.z+=.045*A*smoothstep(.8,1.6,q.y); } if(var>.5&&var<1.5){ float fl=smoothstep(.8,.44,q.y); q.z+=(.09*sin(iB.x+3.14159*step(q.x,0.)))*A*fl; }
    q.y+=.022*cos(iB.x*2.)*A+idle*.003; q.x+=.018*sin(iB.x)*A*smoothstep(.0,.8,q.y);
    if(!show) q=vec3(0.,.8,0.); float big=iB.z; vec3 z=q*big; if(big<.8&&q.y>1.38) z.xz*=1.22; n=normalize(n); float c=cos(iA.w),d=sin(iA.w); vP=iA.xyz+vec3(c*z.x+d*z.z,z.y,-d*z.x+c*z.z); vN=vec3(c*n.x+d*n.z,n.y,-d*n.x+c*n.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const MAN_FS = (PASS, END) => `in vec3 vP; in vec3 vN; in vec3 vL; flat in vec4 vT; flat in vec4 vB;
  vec3 pick(float h,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e,vec3 f){ h*=5.999; return h<1.?a:h<2.?b:h<3.?c:h<4.?d:h<5.?e:f; }
  void main(){ ${PASS} vec3 N=normalize(vN),v=normalize(vP-uEye); float s=vB.w,k=vT.y; float h1=fract(s*17.31),h2=fract(s*53.7),h3=fract(s*91.13),h4=fract(s*29.9);
    vec3 skin=pick(h1,vec3(.70,.46,.34),vec3(.52,.31,.20),vec3(.34,.185,.11),vec3(.20,.105,.065),vec3(.62,.41,.27),vec3(.27,.15,.095)); vec3 a=skin; float sss=1.;
    if(k>.5&&k<1.5){ a=pick(h2,vec3(.020,.015,.013),vec3(.05,.028,.018),vec3(.16,.085,.04),vec3(.018,.014,.014),vec3(.30,.29,.28),vec3(.035,.02,.015)); sss=.2; }
    if(k>1.5&&k<2.5){ a=pick(h3,vec3(.55,.10,.07),vec3(.05,.13,.30),vec3(.72,.46,.10),vec3(.10,.28,.24),vec3(.68,.60,.50),vec3(.30,.10,.24)); sss=.15; if(vT.x<.5&&abs(vL.x)<.008&&vL.z>0.) a*=.55; }
    if(k>2.5&&k<3.5){ a=pick(h4,vec3(.035,.05,.10),vec3(.045,.043,.045),vec3(.16,.13,.10),vec3(.07,.10,.17),vec3(.10,.085,.075),vec3(.03,.035,.05)); sss=.1; }
    if(k>3.5&&k<4.5){ a=mix(vec3(.05,.03,.02),vec3(.72,.70,.66),step(.62,h2)); sss=0.; }
    if(k>4.5&&k<5.5){ a=pick(fract(s*7.7),vec3(.78,.56,.18),vec3(.60,.14,.12),vec3(.14,.24,.40),vec3(.74,.70,.62),vec3(.18,.34,.26),vec3(.45,.22,.12)); sss=.15; }
    float spec=0.; if(k>5.5&&vL.z>.03){ vec2 f=vec2(abs(vL.x),vL.y); float w=fwidth(f.y)+.0008; // face: big calm eyes, brows, a small smile, warm cheeks
      vec2 e=f-vec2(.045,.004); float bl=step(.04,fract(uTime*.23+s*7.)); float sy=mix(.12,1.,bl); float wh=1.-smoothstep(1.-w*40.,1.+w*40.,length(e/vec2(.0205,.0235*sy))); a=mix(a,vec3(.86,.85,.82),wh); float ir=1.-smoothstep(1.-w*60.,1.+w*60.,length((e+vec2(.003,.0))/vec2(.0158,.0188*sy))); a=mix(a,vec3(.03,.018,.012),ir*wh); spec=wh*(1.-smoothstep(.004,.006,length(e-vec2(-.006*sign(vL.x)*sign(vL.x),.008))));
      float brw=smoothstep(.006+w,.006,abs(f.y-.044+(f.x-.045)*(f.x-.045)*5.))*smoothstep(.030,.026,abs(f.x-.046)); a=mix(a,skin*.16,brw*.85); float sm=smoothstep(.0042+w,.0042,abs(f.y+.064-f.x*f.x*5.5))*smoothstep(.036,.030,f.x); a=mix(a,skin*vec3(.45,.22,.20),sm*.9); a*=1.+vec3(.22,.0,-.02)*exp(-dot(f-vec2(.066,-.030),f-vec2(.066,-.030))*2600.); }
    vec3 c=lit(vP,N,a,1.)+a*lampLight(vP,N)*(1.+.25*sss)+a*vec3(1.,.5,.35)*sss*.05*lampsOn(vP.xz); float rim=pow(1.-max(dot(-v,N),0.),3.); c+=(skyColor(normalize(vec3(v.x,.25,v.z)))*.22+LAMPC*.10*lampsOn(vP.xz))*rim*(.4+a*2.); c+=spec*vec3(.9); ${END} }`;
