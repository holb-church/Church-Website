// Shared lighting. Every surface in the city goes through these functions, so the whole model sits in one light.
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform vec3 uSun; uniform vec3 uEye; uniform float uDusk; uniform float uNight; uniform float uWave; uniform float uTime; uniform float uFraser;
uniform vec2 uChurch; uniform float uFogK;
vec3 sunColor(){ return mix(vec3(5.4,3.75,2.15), vec3(3.3,1.55,.62), smoothstep(0.,.55,uDusk)) * (1.-smoothstep(.45,.95,uDusk)); }
vec3 skyZenith(){ return mix(mix(vec3(.17,.32,.58), vec3(.10,.17,.36), smoothstep(0.,.55,uDusk)), vec3(.010,.026,.075), smoothstep(.4,1.,uDusk)); }
vec3 skyHorizon(vec3 d){
  vec2 s=normalize(uSun.xz), h=normalize(d.xz+1e-5); float k=clamp(dot(s,h)*.5+.5,0.,1.);
  vec3 day=mix(vec3(.60,.64,.68), vec3(1.18,.93,.62), k*k);
  vec3 set=mix(vec3(.25,.29,.40), vec3(1.45,.78,.34), k*k*k);
  vec3 nig=mix(vec3(.026,.050,.115), vec3(.40,.205,.125), pow(k,5.));
  return mix(mix(day,set,smoothstep(0.,.55,uDusk)),nig,smoothstep(.45,1.,uDusk));
}
vec3 skyColor(vec3 d){
  float y=max(d.y,0.); vec3 c=mix(skyHorizon(d),skyZenith(),1.-exp(-y*4.6));
  float m=max(dot(d,uSun),0.); c+=sunColor()*(.10*pow(m,14.)+.35*pow(m,220.));
  return c;
}
float hash1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash1(i),hash1(i+vec2(1,0)),f.x),mix(hash1(i+vec2(0,1)),hash1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=0.,w=.5; for(int i=0;i<4;i++){a+=w*vnoise(p);p=p*2.03+17.1;w*=.5;} return a; }
vec3 fog(vec3 c,vec3 P){
  vec3 v=P-uEye; float d=length(v); vec3 dir=v/d;
  // haze is thickest near the water and thins with height, like the real inlet on a clear evening
  float hh=max(P.y,0.)+max(uEye.y,0.); float dens=uFogK*mix(1.,.42,smoothstep(200.,2600.,hh));
  float f=1.-exp(-pow(d*dens,1.55));
  vec3 fc=mix(skyHorizon(dir),skyZenith(),.18*smoothstep(0.,1500.,P.y));
  return mix(c,fc,f);
}
`;
export const LIGHT = /* glsl */`
uniform sampler2DShadow uS0,uS1,uS2,uS3; uniform mat4 uM0,uM1,uM2,uM3; uniform sampler2D uH0,uH1; uniform vec4 uHB0,uHB1;
float pcf(sampler2DShadow s, vec3 c, float r){
  vec2 t=r/vec2(textureSize(s,0)); float a=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) a+=texture(s,vec3(c.xy+vec2(i,j)*t,c.z)); return a/9.;
}
bool inside(vec3 c){ return all(greaterThan(c.xy,vec2(.012)))&&all(lessThan(c.xy,vec2(.988)))&&c.z<1.; }
float shadowAt(vec3 P, vec3 N){
  if(uDusk>.9) return 1.;
  float nl=1.-max(dot(N,uSun),0.); vec4 c;
  c=uM2*vec4(P+N*(.5+.6*nl),1.); if(inside(c.xyz)) return pcf(uS2,c.xyz,1.1);
  c=uM1*vec4(P+N*(1.4+2.*nl),1.); if(inside(c.xyz)) return pcf(uS1,c.xyz,1.1);
  c=uM3*vec4(P+N*(1.4+2.*nl),1.); if(inside(c.xyz)) return pcf(uS3,c.xyz,1.1);
  c=uM0*vec4(P+N*(5.+6.*nl),1.); if(inside(c.xyz)) return pcf(uS0,c.xyz,1.);
  return 1.;
}
// Ambient occlusion from a top-down height picture: how much taller are the surroundings, at three distances
float occ(vec3 P, vec3 N){
  float o=0.; vec2 q; 
  vec2 b1=(P.xz-uHB1.xy)/uHB1.zw, b0=(P.xz-uHB0.xy)/uHB0.zw;
  if(all(greaterThan(b1,vec2(.01)))&&all(lessThan(b1,vec2(.99)))){
    q=(P.xz+N.xz*4.-uHB1.xy)/uHB1.zw; o+=.42*clamp((textureLod(uH1,q,2.).r-P.y)/5.,0.,1.);
    q=(P.xz+N.xz*10.-uHB1.xy)/uHB1.zw; o+=.38*clamp((textureLod(uH1,q,3.6).r-P.y)/9.,0.,1.);
  } else if(all(greaterThan(b0,vec2(.01)))&&all(lessThan(b0,vec2(.99)))){
    q=(P.xz+N.xz*12.-uHB0.xy)/uHB0.zw; o+=.40*clamp((textureLod(uH0,q,1.5).r-P.y)/14.,0.,1.);
    q=(P.xz+N.xz*40.-uHB0.xy)/uHB0.zw; o+=.34*clamp((textureLod(uH0,q,3.4).r-P.y)/34.,0.,1.);
  }
  return 1.-o;
}
vec3 lit(vec3 P, vec3 N, vec3 a, float extra){
  float ao=occ(P,N)*extra; float nl=max(dot(N,uSun),0.); float sh=nl>0.?shadowAt(P,N):0.;
  vec3 up=skyZenith()*1.25+.22*skyHorizon(vec3(0,0,1)), side=skyHorizon(vec3(N.x,0.,N.z)+vec3(1e-3));
  vec3 amb=mix(side*.40,up,N.y*.5+.5)*mix(.60,.85,smoothstep(.3,.9,uDusk));
  vec3 bounce=sunColor()*vec3(.50,.42,.33)*.085*(1.-abs(N.y)*.6);
  return a*(sunColor()*nl*sh+(amb+bounce)*ao);
}
// Light travels out from the church: 1 where it has already arrived
uniform float uFrX[64];
// metres from the centre line of Fraser Street
float fraserD(vec2 xz){ float t=clamp((-xz.y+5900.)/6700.,0.,1.)*63.; int i=int(t); return abs(xz.x-mix(uFrX[i],uFrX[min(i+1,63)],fract(t)))+max(0.,-xz.y-845.)*.5; }
// the line of light is drawn down Fraser from the north end to the church
float fraserLit(vec2 xz){ return uFraser*smoothstep(0.,350.,(xz.y+900.)*-1.+uFraser*6200.); }
float reached(vec2 xz){ float d=distance(xz,uChurch); return smoothstep(0.,1.,(uWave-d)/(180.+uWave*.16)); }
`;
