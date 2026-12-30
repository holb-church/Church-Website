// The street outside our door, drawn from numbers instead of a picture, so lane lines and paving stay sharp at any distance.
// Used by the ground, and (for the light of the street lamps) by everything that stands on Fraser Street.
export const NX = 12, NL = 70, Z0 = 3440, LAMP0 = 3490, LAMP = 33;
export const STREET = /* glsl */`
uniform float uFx[26]; uniform vec4 uCr[${NX}]; uniform vec4 uCq[${NX}]; uniform vec4 uLp[${NL}]; uniform float uStreet;
float Fx(float z){ float t=clamp((z-${Z0}.)/48.,0.,24.999); int i=int(t); return mix(uFx[i],uFx[i+1],t-float(i)); }
const vec3 LAMPC=vec3(1.,.69,.39);
float lampsOn(vec2 xz){ return smoothstep(.42,.82,uDusk)*(.50+.50*reached(xz)); }
// warm light from the six nearest lamps
vec3 lampLight(vec3 P, vec3 N){
  if(P.z<3440.||P.z>4640.||abs(P.x-668.)>46.||uDusk<.42) return vec3(0.);
  int j=int(floor((P.z-${LAMP0}.)/${LAMP}.+.5)); float e=0.;
  for(int k=-1;k<=1;k++) for(int s=0;s<2;s++){ int i=2*(j+k)+s; if(i<0||i>=${NL}) continue; vec3 L=uLp[i].xyz-P; float d2=dot(L,L), id=inversesqrt(d2); float c=max(dot(N,L)*id*.86+.14,0.); e+=uLp[i].w*c*smoothstep(.02,.62,L.y*id)*85./(d2+9.); }
  return LAMPC*e*lampsOn(P.xz)*1.35;
}
float line(float x,float h,float w){ return clamp((h-abs(x))/w+.5,0.,1.); }
float band(float x,float a,float b,float w){ return clamp((x-a)/w+.5,0.,1.)*clamp((b-x)/w+.5,0.,1.); }
`;
export const ROAD = /* glsl */`
// p: x, z on the ground, w: size of a pixel in metres. Returns how much of the street covers this spot; wet: how much it mirrors
float street(vec2 p,float w,inout vec3 c,out float wet){
  wet=0.; float fx=p.x-Fx(p.y), ax=abs(fx); if(p.y<3465.||p.y>4615.||ax>100.) return 0.;
  float edge=smoothstep(3465.,3490.,p.y)*(1.-smoothstep(4590.,4615.,p.y))*(1.-smoothstep(84.,100.,ax));
  float d1=ax-7.3,d2=1e3,dy=0.; vec4 C=vec4(0.),Q=vec4(0.);
  for(int i=0;i<${NX};i++){ vec4 a=uCr[i],q=uCq[i]; if((fx<0.?q.x:q.y)<.5) continue; float yy=p.y-(a.x+(fx<0.?a.z:a.w)*fx), k=abs(yy)-a.y; if(k<d2){ d2=k; dy=yy; C=a; Q=q; } }
  vec2 u=max(4.5-vec2(d1,d2),0.); float d=max(4.5,min(d1,d2))-length(u); if(min(d1,d2)<0.&&max(d1,d2)>4.5) d=min(d1,d2);
  float n=fbm(p*.45), g=mix(.5,vnoise(p*17.),clamp(1.-w*7.,0.,1.)), g2=mix(.5,vnoise(p*5.3+9.),clamp(1.-w*2.5,0.,1.));
  bool fr=d1<0.; float cov=0.; vec3 a=vec3(0.);
  // the lane behind the church
  if(fx<-36.&&fx>-62.&&p.y>3840.&&p.y<4150.&&d>.2&&(d2<3.0||d2>4.8)){ float lx=p.y<3937.?625.1:p.y<3953.?mix(625.1,620.,(p.y-3937.)/16.):p.y<3997.?619.9:mix(619.7,615.4,(p.y-3997.)/102.); float e=abs(p.x-lx)-2.9+.25*(vnoise(p*.9)-.5); float k=1.-smoothstep(-.12-w,.12+w,e);
    vec3 b=vec3(.165,.165,.168)*(.70+.5*n+.22*(g-.5)); float mid=abs(p.x-lx); b*=1.-.22*exp(-mid*mid*2.); wet=k*(.30+.7*smoothstep(.45,.6,fbm(p*.21+2.))); c=mix(mix(c,vec3(.36,.345,.31)*(.8+.4*n),(1.-smoothstep(0.,1.4,e))*.7),b,k); if(d2>4.8&&d>.2&&k>.5) return k*edge; }
  if(d<.2){ cov=1.;
    // tar: aggregate, wheel tracks worn smooth, darker oil between them, patched trenches
    a=vec3(.150,.154,.165)*(.72+.42*n+.22*(g-.5)+.16*(g2-.5));
    float ln=fr?abs(abs(ax-3.65)-1.85):abs(abs(dy)-1.9); a*=1.-.16*exp(-ln*ln*5.); float tr=fr?abs(ln-.78):abs(ln-.75); a*=1.+.16*exp(-tr*tr*22.);
    vec2 pc=floor(p/vec2(9.,23.)); float ph=hash1(pc); vec2 pf=fract(p/vec2(9.,23.)); if(ph>.72){ vec2 b=step(vec2(.18,.12),pf)*step(pf,vec2(.18+.35*hash1(pc+3.),.12+.7*hash1(pc+7.))); a*=1.-.20*b.x*b.y; }
    float cr=abs(fbm(p*.62+31.)-.5); a*=1.-.45*(1.-smoothstep(.0,.012+w*.05,cr))*smoothstep(.45,.6,vnoise(p*.11+4.))*clamp(1.-w*4.,0.,1.);
    wet=.34+.66*smoothstep(.40,.62,fbm(p*vec2(.16,.10)+7.));
    // manholes
    { vec2 m=p-vec2(Fx(p.y),0.); float cz=floor(p.y/41.); vec2 q=vec2(m.x-(hash1(vec2(cz,2.))>.5?1.7:-2.1),(fract(p.y/41.)-.5)*41.-(hash1(vec2(cz,5.))-.5)*20.); float r=length(q); float k=1.-smoothstep(.42,.42+w,r); a=mix(a,vec3(.12,.115,.11)*(.8+.5*step(.5,fract(q.x*7.))*step(.5,fract(q.y*7.))),k*.9); a*=1.-.35*line(r-.45,.03,w); }
    // concrete gutter
    float gu=smoothstep(-.42-w,-.42,d); a=mix(a,vec3(.33,.325,.31)*(.85+.3*n),gu); wet=mix(wet,1.,smoothstep(-1.1,-.2,d)*.7);
    float wn=.80+.20*smoothstep(.30,.55,vnoise(p*2.7)*.6+g*.4); vec3 white=vec3(.86,.86,.83),yel=vec3(.90,.62,.12); float pw=0.,py=0.;
    float x2=d2, lim=Q.z>.5?6.2:.4; bool gap=x2>lim;
    if(fr&&gap){ py=max(line(ax-.13,.055,w),0.); float st=band(fract(p.y/9.)*9.,0.,3.,w); pw=line(ax-3.65,.06,w)*st*smoothstep(lim+4.,lim+5.,x2); if(Q.z>.5) pw=max(pw,line(ax-3.65,.06,w)*(1.-smoothstep(24.,25.,x2))); }
    if(Q.z>.5){ float inx=step(d1,-.45),iny=step(d2,-.45);
      pw=max(pw,band(d2,1.3,4.1,w)*inx*band(fract(fx/1.22+.25)*1.22,.31,.91,w)); pw=max(pw,band(d1,1.3,4.1,w)*iny*band(fract(dy/1.22+.25)*1.22,.31,.91,w));
      pw=max(pw,band(d2,5.4,5.9,w)*inx*step(0.,fx*dy)*step(.3,ax)); }
    else if(!fr){ float iny=step(d2,-.45); pw=max(pw,(line(d1-1.5,.10,w)+line(d1-4.0,.10,w))*iny); }
    if(!fr&&d1>0.){ float iny=step(d2,-.35); pw=max(pw,band(d1,5.0,5.45,w)*iny*step(.2,fx<0.?dy:-dy)); if(C.y>6.) py=max(py,line(abs(dy)-.12,.055,w)*smoothstep(5.,5.3,d1)); }
    float lit=max(pw,py)*wn; a=mix(a,py>pw?yel:white,lit*.92); wet*=1.-.35*lit;
    // curb: a pale stone edge with a dark line where the road meets it
    float cb=smoothstep(-w*.5,w*.5,d); a=mix(a,vec3(.60,.585,.545)*(.9+.2*n),cb); a*=1.-.5*line(d+.03,.05,w); if(cb>.5) wet*=.25;
  } else {
    bool sf=d1<(fx<0.&&abs(p.y-3971.4)<34.&&d2>5.?19.:6.4), ss=!sf&&d2>2.9&&d2<4.9, bl=!sf&&d2<=2.9; 
    if(sf||ss){ cov=1.; vec2 t=sf?vec2(d1-.2,p.y):vec2(p.x,d2-2.9); vec2 sz=sf?vec2(1.83,1.52):vec2(1.52,2.); vec2 id=floor(t/sz),f=fract(t/sz)*sz; float h=hash1(id+3.7);
      a=vec3(.47,.455,.425)*(.86+.18*h+.20*(n-.5)+.10*(g-.5)); float j=max(line(min(f.x,sz.x-f.x),.014,w),line(min(f.y,sz.y-f.y),.014,w)); a*=1.-.55*j; float gum=smoothstep(.80,.86,vnoise(p*6.1)); a*=1.-.14*gum*clamp(1.-w*4.,0.,1.);
      a*=1.-.25*line(d-.2,.03,w); wet=.10+.30*smoothstep(.5,.68,fbm(p*.23+3.)); if(sf) { float ba=max(d1-5.4,0.); a*=1.-.25*min(ba,1.); } }
    else if(bl){ cov=1.; a=mix(vec3(.10,.145,.055),vec3(.185,.215,.085),n)*(.75+.5*g); float lf=step(.90,vnoise(p*7.7))*clamp(1.-w*4.,0.,1.); a=mix(a,vec3(.42,.20,.06),lf*.8); }
  }
  c=mix(c,a,cov*edge); wet*=edge; return cov*edge;
}
// what a damp street mirrors: the sky, the lamps, and the lit shop windows
vec3 shine(vec3 P,float wet,float w){
  vec3 v=normalize(P-uEye); float rp=clamp(1.-w*3.,0.,1.); vec2 b=(vec2(vnoise(P.xz*9.),vnoise(P.zx*9.+4.))-.5)*.05*rp+(vec2(vnoise(P.xz*1.3),vnoise(P.zx*1.3+4.))-.5)*.035; vec3 N=normalize(vec3(b.x,1.,b.y)), r=reflect(v,N); r.y=max(r.y,.02);
  float F=.035+.80*pow(1.-max(-v.y,0.),4.); vec3 c=skyColor(normalize(vec3(r.x,r.y+.12,r.z)))*.55; float on=lampsOn(P.xz); vec3 l=vec3(0.);
  float t=8.2/r.y; vec2 q=P.xz+r.xz*t, h=normalize(r.xz+1e-4); int j=int(floor((q.y-${LAMP0}.)/${LAMP}.+.5)); float sp=.40+t*.022, sa=1.6+t*.20;
  if(on>.01) for(int k=-1;k<=1;k++) for(int s=0;s<2;s++){ int i=2*(j+k)+s; if(i<0||i>=${NL}) continue; vec2 e=q-uLp[i].xz; float da=dot(e,h),dp=e.x*h.y-e.y*h.x; l+=LAMPC*uLp[i].w*exp(-dp*dp/(sp*sp)-da*da/(sa*sa)); }
  c+=l*7.*on;
  // shop fronts stand about 13 m from the centre line
  float fx=P.x-Fx(P.z), wx=(r.x>0.?13.:-13.)-fx, tw=wx/(abs(r.x)>1e-3?r.x:1e-3); float hy=r.y*tw, hz=P.z+r.z*tw; if(tw>0.&&tw<60.) c+=vec3(1.,.62,.30)*.8*on*(1.-smoothstep(2.4,3.6,hy))*(.25+.75*hash1(vec2(floor(hz/5.),r.x>0.?1.:2.)))*(1.-smoothstep(25.,60.,tw));
  return c*F*wet;
}
`;
