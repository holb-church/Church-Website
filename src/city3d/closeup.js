// What the low pass along Fraser needs up close: leafy trees and shop windows with rooms behind the glass.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// one leafy tree in unit size (crown about 1 wide, 1 tall), scaled per tree like the simple crowns
export function leafyGeo(cards) {
  const P = [], N = [], Q = [], lobes = [[.33, 0, .74, .02], [.27, .2, .54, .08], [.26, -.17, .56, .14], [.25, -.05, .55, -.2], [.20, .13, .80, -.13], [.19, -.18, .72, -.08], [.17, .05, .93, .05]]; let k = 1; const r = () => { k = (k * 16807) % 2147483647; return k / 2147483647; }; for (let i = 0; i < 9; i++) r();
  const tot = lobes.reduce((s, l) => s + l[0] * l[0], 0);
  for (const [R, x, y, z] of lobes) {
    const g = new THREE.IcosahedronGeometry(R * .84, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), n = v.clone().normalize(); P.push(v.x + x, v.y * .95 + y, v.z + z); N.push(n.x, n.y, n.z); Q.push(0, 0, 0, 1); }
    for (let i = 0, n = Math.round(cards * R * R / tot); i < n; i++) {
      const a = r() * 6.2832, c = r() * 1.86 - .86, s = Math.sqrt(1 - c * c), d = V(s * Math.cos(a), c, s * Math.sin(a)), q = d.clone().multiplyScalar(R * (.84 + r() * .24)).add(V(x, y, z)); let inside = false; for (const [R2, X, Y, Z] of lobes) if (R2 !== R && q.distanceTo(V(X, Y, Z)) < R2 * .8) inside = true; if (inside) continue;
      const nn = d.clone().add(V(r() - .5, r() - .2, r() - .5).multiplyScalar(1.3)).normalize(), t = nn.clone().cross(V(r() - .5, r() - .5, r() - .5)).normalize(), b = nn.clone().cross(t), w = .027 + r() * .019, h = r();
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(q.x + (t.x * u + b.x * v) * w, q.y + (t.y * u + b.y * v) * w, q.z + (t.z * u + b.z * v) * w); N.push(d.x, d.y + .15, d.z); Q.push(u, v, h, 0); }
    }
  }
  const limb = (a, b, r0, r1) => { const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), 7, 1, true).toNonIndexed(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); Q.push(0, 0, 0, 2); } };
  limb(V(0, -.12, 0), V(.005, .30, 0), .026, .019); limb(V(.005, .28, 0), V(.15, .52, .06), .015, .008); limb(V(.005, .28, 0), V(-.14, .52, .09), .015, .008); limb(V(0, .28, 0), V(-.03, .60, -.10), .016, .008);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('q4', new THREE.BufferAttribute(new Float32Array(Q), 4)); return g;
}
export const LEAF_VS = `in vec4 q4; in vec4 iA; in vec2 iB; out vec3 vP; out vec3 vN; out vec4 vQ; flat out float vS; uniform float uTime; void main(){ vec3 q=position; float c=cos(iB.y*40.),s=sin(iB.y*40.); q.xz=mat2(c,s,-s,c)*q.xz; vN=normal; vN.xz=mat2(c,s,-s,c)*vN.xz; vP=iA.xyz+vec3(q.x*iB.x,q.y*iA.w,q.z*iB.x); float w=smoothstep(.2,1.,position.y); vP.x+=w*(.07*sin(uTime*1.1+vP.z*.4+q.y*5.)+(q4.w<.5?.035*sin(uTime*3.1+q4.z*40.):0.)); vP.z+=w*.05*sin(uTime*.9+vP.x*.5+q.y*4.); vQ=q4; vS=iB.y; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const LEAF_FS = (PASS, END) => `in vec3 vP; in vec3 vN; in vec4 vQ; flat in float vS; void main(){ ${PASS} vec3 N=normalize(vN),v=normalize(vP-uEye); float h=vQ.z; vec3 a;
  if(vQ.w<.5){ float an=atan(vQ.y,vQ.x)+h*20.,r=length(vQ.xy); float lf=.30+.70*pow(abs(cos(an*1.5+.6*sin(an*2.+h*9.))),.55)*(.75+.25*sin(an*3.+h*31.)); if(r>lf) discard; }
  float t=fract(vS*7.3); vec3 g0=mix(vec3(.085,.150,.045),vec3(.150,.205,.060),t),g1=mix(vec3(.170,.235,.070),vec3(.29,.29,.085),t); if(t>.70){ g0=vec3(.26,.105,.030); g1=vec3(.50,.22,.055); } else if(t>.55){ g0=vec3(.27,.19,.035); g1=vec3(.50,.36,.075); } a=mix(g0,g1,fract(h*3.7)); if(vQ.w>.5&&vQ.w<1.5) a=g0*.62; if(vQ.w>1.5) a=vec3(.115,.085,.062)*(.75+.5*vnoise(vec2(vP.x*9.+vP.z*9.,vP.y*2.5)));
  float dp=vQ.w<.5?mix(.55,1.05,smoothstep(-.6,.7,vN.y)):1.; vec3 c=lit(vP,N,a,dp); float tr=pow(max(dot(v,uSun),0.),3.); c+=a*sunColor()*tr*.30; vec3 l=lampLight(vP,N)+.55*lampLight(vP,-N); l=l/(1.+l.r*.42); c+=a*l*dp*1.1; ${END} }`;

export const SHOP_VS = 'in vec3 col; in vec2 mat; in vec2 fuv; out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vU; flat out vec2 vM; void main(){ vP=position; vN=normal; vC=col; vU=fuv; vM=mat; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }';
// mat.x: bay width, mat.y: shop number + bay number / 100. A room is worked out behind the glass for every pixel, so it shifts as you pass.
export const SHOP_FS = (PASS, END) => `in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vU; flat in vec2 vM; void main(){ ${PASS} vec3 N=normalize(vN),v=normalize(vP-uEye),T=cross(vec3(0,1,0),N); float w=vM.x,sh=floor(vM.y),bay=fract(vM.y)*100.; float h=hash1(vec2(sh,3.)),h2=hash1(vec2(sh,7.)),h3=hash1(vec2(sh+bay,11.)); float fw=length(fwidth(vU))*.7+.001;
  bool open=h<.80; float ev=smoothstep(.35,.75,uDusk); vec3 L=mix(vec3(1.,.70,.38),vec3(1.,.86,.66),h2)*(open?1.:.045);
  vec3 o=vec3(vU,0.),d=vec3(dot(v,T),v.y,max(-dot(v,N),.02)); float D=4.6,Hh=2.95; float tb=D/d.z,ty=d.y>0.?(Hh-o.y)/d.y:-o.y/min(d.y,-1e-4); vec3 c; vec3 q;
  if(tb<ty){ q=o+d*tb; vec2 g=vec2(q.x/.52+bay*9.,q.y/.46),id=floor(g),f=fract(g); float r=hash1(id+sh*5.),r2=hash1(id.yx+sh*9.); vec3 good=mix(vec3(.34,.11,.07),mix(vec3(.46,.33,.15),vec3(.10,.19,.22),step(.6,r2)),step(.35,r)); float it=step(f.y,.30+.5*r)*step(.10,f.x)*step(f.x,.90)*step(.25,r2); vec3 wall=mix(vec3(.40,.27,.17),vec3(.50,.42,.32),h2); c=mix(wall*(.8-.25*step(.93,f.y)),good,it*step(.45,q.y)*step(q.y,2.3)*step(h3,.6)); c*=.55+.35*q.y/Hh; }
  else { q=o+d*ty; if(d.y>0.){ vec2 f=fract(q.xz/vec2(1.5,1.5)); float p=step(.3,f.x)*step(f.x,.7)*step(.15,f.y)*step(f.y,.85); c=mix(vec3(.50,.46,.40),vec3(3.0,2.7,2.2),p); } else { float pl=step(.5,fract(q.x*2.2)); c=mix(vec3(.30,.19,.11),vec3(.36,.235,.14),pl)*(.8+.3*hash1(floor(vec2(q.x*2.2,q.z*.6)))); } c*=1.-.35*smoothstep(1.5,D,q.z); }
  if(open){ float tp=2.1/d.z; vec3 s=o+d*tp; float cl=floor(s.x/1.9+bay*5.),r=hash1(vec2(cl,sh*3.)); vec2 e=vec2((fract(s.x/1.9+bay*5.)-.5)*1.9-(r-.5)*.8,s.y-(1.+.0*r)); float who=step(.60,r)*max(smoothstep(.125,.115,length((e-vec2(0.,.60))*vec2(1.,.85))),max(smoothstep(.02,.0,max(abs(e.x)-.20+max(e.y-.3,0.)*.5,abs(e.y-.0)-.42)),smoothstep(.02,.0,max(abs(e.x)-.14,abs(e.y+.6)-.45)))); if(tp<ty) c=mix(c,mix(vec3(.20,.10,.08),vec3(.10,.16,.24),fract(r*17.))*(1.2),who);
    float tt=.75/d.z; vec3 u=o+d*tt; if(u.y<.82+.0*h&&tt<ty){ float tr=step(.80,u.y); c=mix(vC*.55+.06,vec3(.85,.72,.52),tr); float kk=floor(u.x/.42),rr=hash1(vec2(kk,sh)); } else { vec2 g=vec2(u.x/.42,(u.y-.82)/.36); float rr=hash1(vec2(floor(g.x),sh+bay)); if(tt<ty&&g.y>0.&&g.y<.35+.6*rr&&abs(fract(g.x)-.5)<.20+.18*fract(rr*9.)&&rr>.3) c=mix(vec3(.80,.36,.18),mix(vec3(.92,.80,.55),vec3(.28,.42,.34),step(.6,fract(rr*5.))),step(.4,fract(rr*3.)))*(.85-.3*abs(fract(g.x)-.5)); } }
  c*=L*mix(.5,1.45,ev);
  // glass in front: the sky and the lamps across the street
  vec3 r=reflect(v,N); float F=.04+.85*pow(1.-max(dot(-v,N),0.),5.); c=c*(1.-F)+skyColor(normalize(vec3(r.x,abs(r.y)+.03,r.z)))*F*.8+vec3(.004,.006,.009);
  // frame, glazing bars, a door now and then
  float x=vU.x,y=vU.y,m=min(x,w-x)-.07; m=min(m,abs(y-2.28)-.035); m=min(m,2.80-y); m=min(m,y-.36); bool door=h3<.36&&w>2.2; if(door){ float e=abs(x-w*.5); m=min(m,abs(e-.52)-.05); if(e<.5) m=max(min(min(.52-e-.05,y-.10),2.28-y-.035),min(m,0.)*0.+(-1.)*0.+min(min(.47-e,y-.12),2.24-y)); } else m=min(m,abs(x-w*.5)-.025);
  float fr=1.-smoothstep(-fw,fw,m); vec3 fc=mix(vec3(.045,.048,.052),vC*.55,step(.45,h2)); vec3 cf=lit(vP,N,fc,1.)+fc*lampLight(vP,N); c=mix(c,cf,fr); if(door&&abs(x-w*.5-.40)<.018&&abs(y-1.05)<.16) c=vec3(.55,.45,.30)*(.3+lampLight(vP,N)); if(door&&abs(x-w*.5)<.16&&abs(y-1.62)<.085&&open) c=vec3(.95,.42,.12)*1.2;
  ${END} }`;
