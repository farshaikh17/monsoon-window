/** Shared by every world shader. Units are metres; the eye is H above the fields. */
const COMMON = `
precision highp float;
uniform vec2 uRes,uP0; uniform float uPs,uHills,uGrey,uBreak; uniform float uCam,uT,uHor,uF,uH;
uniform vec3 uSkyTop,uSkyHor,uFog,uLight; uniform float uNight,uFlash,uFogD;
uniform vec2 uRiver,uTunnel; uniform vec4 uPlat; // platform a.from,a.to,b.from,b.to
#define FRAG (uP0+gl_FragCoord.xy*uPs)
const float WALL=4.6, PH=1.35, PD=10.;
float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+17.;a*=.5;}return s;}
float fbm3(vec2 p){float a=.55,s=0.;for(int i=0;i<3;i++){s+=a*n2(p);p=p*2.1+9.;a*=.5;}return s;}
// Height of the rock cutting beside the track; swallows everything in a tunnel.
float cutH(float x){
 if(uTunnel.y<=uTunnel.x) return -99.;
 if(x>uTunnel.x&&x<uTunnel.y) return 99.;
 float d=x<uTunnel.x?uTunnel.x-x:x-uTunnel.y;
 float k=1.-clamp(d/75.,0.,1.);
 return -uH-.4+k*k*13.+k*(n1(x*.5)*1.4+n1(x*2.3)*.4);
}
bool onPlat(float x){return (x>uPlat.x&&x<uPlat.y)||(x>uPlat.z&&x<uPlat.w);}
vec3 fogged(vec3 c,float z){return mix(c,uFog,1.-exp(-z*uFogD));}
`;

export const FULL_VS = `#version 300 es
in vec2 a; void main(){gl_Position=vec4(a*2.-1.,0,1);}`;

export const WORLD_FS = `#version 300 es
${COMMON}
uniform float uBlur; out vec4 o;
vec3 sky(vec2 p){
 float y=max(p.y,0.);
 vec3 c=mix(uSkyHor,uSkyTop,pow(smoothstep(0.,1.,y),.65));
 float d=1./(y+.2);
 vec2 q=vec2(p.x*d*.55+uCam*.0004+uT*.006,d*1.15);
 vec2 k=q+fbm3(q*1.7+uT*.01)*.75;
 float a=fbm(k), up=fbm3(k+vec2(-.10,-.16));
 float body=smoothstep(.30,.72,a), lit=clamp((a-up)*3.2+.35,0.,1.);
 c*=mix(1.16,mix(.52,.40,uGrey),body);
 c+=(uSkyHor*.62+uLight*.10)*lit*lit*body*(1.-.55*uGrey)*(.45+.55*smoothstep(.0,.6,y));
 c+=uSkyHor*.18*smoothstep(.62,.8,a)*lit;
 // a break in the cloud: a bright hole, slanting light, a rainbow
 if(uBreak>.01){
  vec2 g=vec2((p.x+.72)*1.1,(p.y-.62)*2.1); float hole=exp(-dot(g,g)*2.6)*(1.-.75*body);
  c+=(uSkyHor*1.1+vec3(.30,.22,.08)*(1.-uNight))*hole*uBreak*(.62-.28*uLight.g);
  float an=atan(p.x+.72,.95-p.y); float ray=n1(an*13.+uT*.05)*n1(an*29.-uT*.04);
  c+=uSkyHor*ray*uBreak*.24*smoothstep(1.,.1,y)*exp(-abs(an)*.8);
 }
 // distant shafts of rain
 float s=fbm3(vec2(p.x*2.6-p.y*.5+uCam*.0002,p.y*.35+uT*.02));
 c=mix(c,uSkyHor*.8,.4*smoothstep(.5,.72,s)*(1.-smoothstep(.1,.6,y)));
 c+=uFlash*vec3(.55,.6,.75)*(.35+a)*exp(-pow((p.x-.5)*1.1,2.));
 return c;
}
float ridge(float x,float s){return n1(x/s)*.55+n1(x/s*2.7+7.)*.27+n1(x/s*6.1+3.)*.12+n1(x/s*17.)*.06;}
// Western Ghats, three ranges deep, with mist lying in the valleys.
vec3 hills(vec2 p,vec3 c){
 for(int i=0;i<3;i++){
  float z=i==0?3400.:i==1?1500.:640.;
  float amp=(i==0?980.:i==1?330.:95.)*uHills;
  float x=p.x*z/uF+uCam;
  float h=ridge(x+float(i)*913.,i==0?1900.:i==1?820.:330.);
  h=(i==0?smoothstep(.2,.8,h):h)*amp;
  float y=p.y*z/uF, t=h-y;
  float aa=z/uF*1.25*uPs;
  float m=smoothstep(-aa,aa,t);
  if(m>0.){
   float slope=ridge(x+12.,i==0?1900.:i==1?820.:330.);
   float tex=fbm(vec2(x,y*1.6)/(i==0?170.:i==1?60.:19.)+float(i)*5.);
   vec3 g=i==0?vec3(.20,.30,.28):i==1?vec3(.17,.31,.20):vec3(.16,.32,.13);
   g*=(.55+tex*.95)*(.85+slope*.35);
   // white threads of monsoon waterfalls
   if(i<2){float w=i==0?610.:430.;float id=floor(x/w);float wx=(id+.25+.5*h1(id+3.))*w;
    float dx=x-wx-sin(y*.035+id)*(i==0?9.:4.);
    float ww=i==0?7.:2.6;
    float f=smoothstep(ww,ww*.25,abs(dx))*smoothstep(h*.9,h*.7,y)*step(.35,h1(id+9.));
    f*=.55+.45*n2(vec2(dx*.3,y*.05+uT*1.8));
    g=mix(g,vec3(.85,.92,.95),f*.8);}
   g*=uLight;
   float haze=(i==0?.74:i==1?.50:.26);
   float low=1.-smoothstep(0.,amp*.55,y+amp*.28*(fbm3(vec2(x/amp*.6+uT*.012,y/amp*2.))-.5)*2.);
   g=mix(g,uFog,clamp(haze+low*.55,0.,1.));
   c=mix(c,g,m);
  }
 }
 return c;
}
float bank(float x,float z){float m=x-z*.22+ (n1(z*.06+uRiver.x)-.5)*z*.35;
 return uRiver.y>uRiver.x?min(m-uRiver.x,uRiver.y-m):-1.;}
float drip(vec2 w,float z){ // rings where rain meets water
 vec2 g=w*2.8;vec2 i=floor(g),f=fract(g)-.5;
 float n=h2(i);float t=fract(uT*.9+n*7.);
 vec2 off=(vec2(h1(n*31.),h1(n*57.))-.5)*.5;
 float r=length(f-off)-t*.34;
 return smoothstep(.05,.0,abs(r))*(1.-t)*exp(-z*.05);
}
vec3 bow(vec2 p){ float r=length(p-vec2(.82,-.52)); float t=(r-.98)/.085; if(t<0.||t>1.) return vec3(0);
 vec3 c=clamp(vec3(1.5-abs(t-.95)*3.4,1.25-abs(t-.52)*3.6,1.35-abs(t-.12)*3.6),0.,1.); return c*smoothstep(0.,.25,t)*smoothstep(1.,.8,t);}
vec3 water(vec2 p,vec2 w,float z,vec3 tint,float still){
 float wob=(n2(vec2(w.x*.7,w.y*2.2+uT*.6))-.5)*(.05+.10*(1.-still))+(n2(vec2(w.x*3.,w.y*7.-uT))-.5)*.03;
 vec2 r=vec2(p.x+wob*.3,-p.y*.85+.015+wob);
 vec3 s=hills(r,sky(r));
 float fr=mix(.5,.95,exp(-1.2/max(z*.05,.05)*.35));
 vec3 c=mix(tint*uLight,s,fr);
 c+=drip(w,z)*uSkyHor*.4*(1.-step(.5,uBlur*.4));
 return c;
}
vec3 fields(vec2 p,float z){
 float x=p.x*z/uF+uCam; vec2 w=vec2(x,z);
 float lod=clamp(z*z*uPs*.01+uBlur*.12,0.,1.);
 float coarse=fbm3(w*vec2(.09,.22));
 vec3 c; float wet=0.;
 vec3 laterite=mix(vec3(.42,.20,.12),vec3(.30,.15,.10),coarse);
 float edge=7.2+n1(x*.25)*1.5+n1(x*1.3)*.4;
 if(z<edge){ // grass and red laterite beside the line
  float g=fbm3(vec2(x*2.2,z*5.));
  c=mix(vec3(.17,.30,.07),vec3(.36,.47,.12),mix(g,.5,lod));
  float bare=smoothstep(.56,.70,fbm3(vec2(x*.22,z*.6))+.05);
  c=mix(c,laterite*(.8+.4*g),bare);
  if(bare>.5) wet=smoothstep(.52,.62,n2(vec2(x*.35,z*1.1)))*.8;
 } else {
  float lane=floor(log(z/edge)/log(1.62));
  float z0=edge*pow(1.62,lane),z1=z0*1.62;
  float cw=26.+lane*16.+18.*h1(lane+2.);
  float sx=x+z*.25*(h1(lane)-.5)*2.+lane*37.;
  float id=floor(sx/cw);float n=h1(id*3.1+lane*17.);
  float dx=min(fract(sx/cw),1.-fract(sx/cw))*cw;
  float dz=min(z-z0,z1-z);
  vec3 g=mix(vec3(.19,.33,.11),vec3(.42,.51,.17),n)*mix(vec3(1.),vec3(1.12,1.0,.72),step(.86,fract(n*13.)));
  float row=sin((z+n1(x*.6)*.25)*(9.-n*3.))*.5+.5;
  float blade=n2(vec2(x*7.,z*5.));
  g*=.72+.34*mix(row,.5,clamp(.35+z*.03,0.,1.))+.22*(mix(blade,.5,lod)-.5);
  g*=.85+.4*n2(vec2(x*.05+uT*.25,z*.09)); // wind crossing the paddy
  c=g;
  if(n>.52){ // flooded, just transplanted
   vec3 s=water(p,w,z,vec3(.20,.22,.14),1.);
   vec2 q=vec2(x*2.2,z*2.);float sd=h2(floor(q));
   float tuft=smoothstep(.42,.1,length((fract(q)-.5)*vec2(1.,.7)))*step(.25,sd)*(1.-lod);
   float cover=mix(tuft,.32,clamp(z*.03,0.,.85))*(.55+.6*fract(n*9.));
   c=mix(s,g*1.05*uLight,cover); wet=-1.;
  }
  float bw=.35+z*.012;
  float b=1.-smoothstep(bw*.5,bw,min(dx,dz*1.2));
  vec3 bc=mix(vec3(.22,.33,.08),laterite,.35)*(.7+.6*mix(n2(w*3.),.5,lod));
  if(wet<0.) c=mix(c,bc*uLight,b); else c=mix(c,bc,b);
 }
 if(wet>=0.){c*=uLight; if(wet>0.) c=mix(c,water(p,w,z,vec3(.26,.14,.09),1.),wet);}
 if(uRiver.y>uRiver.x){
  float d=bank(x,z);
  if(d>-2.){
   vec3 m=laterite*.8*uLight; c=mix(c,m,smoothstep(-2.,-.6,d));
   if(d>0.) c=mix(m,water(p,w,z,vec3(.24,.20,.13),.3),smoothstep(0.,.8,d));
  }
 }
 return c;
}
vec3 rock(float x,float y){
 float t=fbm(vec2(x*.8,y*1.1)),u=fbm3(vec2(x*3.,y*1.3));
 vec3 c=mix(vec3(.20,.10,.07),vec3(.46,.22,.13),t)*(.6+.7*mix(u,.5,min(1.,uBlur)));
 float fern=smoothstep(.45,.62,fbm3(vec2(x*.7+3.,y*.9)));
 c=mix(c,vec3(.13,.27,.07)*(.6+u),fern*.85);
 float seep=smoothstep(.70,.80,n2(vec2(x*1.1,y*.06)))*(.6+.4*n2(vec2(x*6.,y*2.+uT*5.)));
 return mix(c,vec3(.55,.6,.6),seep*.3);
}
void main(){
 vec2 p=FRAG; p.y-=uHor;
 vec3 c;
 if(p.y>-.0035) c=fogged(hills(p,sky(p)),0.);
 else {float z=uH*uF/-p.y; c=z<2200.?fogged(fields(p,z),z*.75):uFog;}
 c+=bow(p)*uBreak*(1.-uNight)*uLight*.3*smoothstep(-.02,.16,p.y);
 // platform
 if(p.y<0.){
  float zp=PH*uF/-p.y, xp=p.x*zp/uF+uCam;
  float back=-p.y*PD/uF-PH;
  if(onPlat(xp)&&zp<PD){
   vec2 t=vec2(xp,zp);
   float sl=smoothstep(.04,.0,min(abs(fract(t.x/1.2)-.5),abs(fract(t.y/1.2)-.5)));
   vec3 g=vec3(.34,.33,.30)*(.8+.35*fbm3(t*1.4))*(1.-.0*sl);
   g*=1.-.22*(smoothstep(.485,.5,abs(fract(t.x/1.2)-.5))+smoothstep(.47,.5,abs(fract(t.y/1.2)-.5)));
   float ye=smoothstep(.02,.0,abs(zp-3.15)-.13);
   g=mix(g,vec3(.85,.62,.08),ye*.85);
   g*=uLight;
   float pud=smoothstep(.40,.62,fbm3(t*vec2(.35,.7)+2.));
   g=mix(g,water(p,t,zp,vec3(.16),1.),.18+.5*pud);
   c=g;
  }
 }
 // cutting and tunnel
 float xw=p.x*WALL/uF+uCam,yw=p.y*WALL/uF;
 float ch=cutH(xw);
 if(yw<ch){
  bool in_=ch>50.;
  vec3 r=in_?vec3(.17,.16,.15)*(.5+.9*fbm(vec2(xw*1.4,yw*2.))):rock(xw,yw)*uLight*.95;
  if(in_){
   float d=min(xw-uTunnel.x,uTunnel.y-xw);
   float inC=smoothstep(0.,14.,min(uCam-uTunnel.x,uTunnel.y-uCam));
   vec3 L=uLight*exp(-d*.32);
   // light from our own windows sliding along the wall
   vec2 q=vec2(p.x,p.y+.25);
   L+=vec3(1.,.72,.42)*1.0*inC*exp(-dot(q,q)*.9);
   float lx=fract((xw)/26.)-.5;
   L+=vec3(1.,.62,.25)*exp(-(lx*lx*200.+pow(yw-.75,2.)*1.6))*2.6;
   r*=L*1.3; r+=vec3(1.,.75,.4)*smoothstep(.16,.05,length(vec2(lx*26.,(yw-1.)*1.4)))*1.6;
   float sleeve=smoothstep(1.1,.9,d); r=mix(r,vec3(.42,.40,.36)*uLight*(.7+.3*n2(vec2(xw*4.,yw*4.))),sleeve);
  } else {
   float lip=smoothstep(.35,.0,ch-yw); r=mix(r,vec3(.24,.38,.09)*uLight*(.6+.8*n2(vec2(xw*9.,yw*5.))),lip);
  }
  c=r;
 }
 o=vec4(c,1);
}`;

export const SPRITE_VS = `#version 300 es
${COMMON}
in vec2 a; in vec4 iPos; in vec4 iUv; in vec4 iMisc; // x,base,z,seed | u,v,w,h | width,height,sway,glow
out vec2 vUv; out vec2 vLocal; flat out vec4 vM; out vec2 vP; flat out float vZ;
void main(){
 float z=iPos.z; vec2 l=vec2((a.x-.5)*iMisc.x,a.y*iMisc.y);
 float s=iMisc.z*a.y*a.y*(sin(uT*1.5+iPos.w*6.3+iPos.x*.08)*.6+sin(uT*3.7+iPos.w*11.)*.25-.6);
 vec2 w=vec2(iPos.x+l.x+s-uCam,iPos.y+l.y);
 vP=w*uF/z; vec2 q=vP; q.y+=uHor;
 gl_Position=vec4((q-uP0)/uPs/uRes*2.-1.,0,1);
 vUv=iUv.xy+vec2(a.x,1.-a.y)*iUv.zw; vLocal=a; vM=vec4(iMisc.w,iPos.w,0,0); vZ=z;
}`;

export const SPRITE_FS = `#version 300 es
${COMMON}
uniform sampler2D uAtlas;
in vec2 vUv; in vec2 vLocal; flat in vec4 vM; in vec2 vP; flat in float vZ; out vec4 o;
void main(){
 if(vZ>WALL){
  float x=vP.x*WALL/uF+uCam; if(vP.y*WALL/uF<cutH(x)) discard;
  if(vZ>PD&&vP.y<0.){float zp=PH*uF/-vP.y; if(zp<PD&&onPlat(vP.x*zp/uF+uCam)) discard;}
 }
 if(vM.x<0.){ // mist lying between the trees
  vec2 e=vLocal*2.-1.; float s=exp(-e.x*e.x*3.2)*smoothstep(1.,.1,abs(e.y));
  float m=fbm3(vec2(vLocal.x*4.+vM.y*40.+uT*.03,vLocal.y*1.6-uT*.012)); s*=smoothstep(.22,.78,m)*-vM.x;
  o=vec4(uFog*1.04*s,s); return;
 }
 if(vM.x>0.){ // a light and its halo
  float d=length(vLocal-.5)*2.;
  float g=exp(-d*d*9.)*.55+smoothstep(.13,.05,d);
  g*=smoothstep(1.,.6,d)*(.92+.08*sin(uT*9.+vM.y*40.));
  o=vec4(vec3(1.,.66,.30)*g*vM.x*exp(-vZ*uFogD*.4),0.); return;
 }
 vec4 t=texture(uAtlas,vUv);
 if(t.a<.01) discard;
 vec3 c=t.rgb/max(t.a,.001);
 c*=uLight*(.78+.22*vLocal.y)*(1.+uFlash*.5);
 c=fogged(c,vZ);
 o=vec4(c*t.a,t.a);
}`;

/** Falling rain and the iron window bars, drawn over the world before the glass sees it. */
export const RAIN_FS = `#version 300 es
${COMMON}
uniform float uSlant; uniform vec4 uBars; // y0,y1 (of the opening, 0..1 up), count, on
out vec4 o;
uniform float uRain;
float layer(vec2 p,float s,float sp,float seed){
 p.x+=p.y*uSlant; p*=vec2(s*7.,s*.55); float col=floor(p.x);
 p.y+=uT*sp+h1(col+seed)*9.; float r=floor(p.y); vec2 f=fract(p);
 float n=h1(col*1.7+r*13.1+seed);
 float x=abs(f.x-.2-.6*h1(n*91.));
 float l=.16+.3*h1(n*17.);
 return step(1.-.58*uRain,n)*smoothstep(.055,.0,x)*smoothstep(0.,l,f.y)*smoothstep(l+.05,l,f.y);
}
void main(){
 vec2 p=FRAG; vec2 uv=vec2(p.x,p.y*.5+.5); float VH=2./uPs;
 float inside=cutH(uCam)>50.?0.:1.;
 float r=layer(p,1.6,3.6,1.)*.55+layer(p,2.8,3.1,5.)*.4+layer(p,4.6,2.6,9.)*.3+layer(p,7.5,2.2,14.)*.22;
 vec3 rc=mix(uSkyHor,vec3(.95),.25)*(.9+uFlash);
 float a=r*(.40+.26*uRain)*inside; vec3 c=rc*a;
 float n=uBars.z,h=uBars.y-uBars.x;
 float k=(uv.y-uBars.x)/h*(n+1.); float i=floor(k+.5);
 if(i>=1.&&i<=n){float d=(k-i)*h/(n+1.)*VH; float w=max(2.,VH*.0052); float q=d/w;
  float m=smoothstep(1.1,.9,abs(q));
  vec3 bc=mix(vec3(.10,.12,.13),vec3(.42,.47,.48),smoothstep(-.4,.75,q)*smoothstep(1.2,.6,q))*(uLight*.8+.05);
  float bead=smoothstep(.75,.95,n2(vec2(uv.x*23.,i*7.+floor(uT*.7))))*step(q,-.4); bc+=bead*uSkyHor*.5;
  c=mix(c,bc,m); a=mix(a,1.,m);}
 o=vec4(c,a);
}`;

/** The compartment: wall, frame, lamp light, and the wet, fogged pane you can draw on. */
export const ROOM_FS = `#version 300 es
precision highp float;
uniform sampler2D uWorld,uRoom,uFinger;
uniform vec2 uCss; uniform float uDpr,uT,uSash,uFogAmt,uLamp,uNight,uFlash,uV,uDark;
uniform vec3 uView; uniform float uRain; uniform vec2 uPad; uniform vec4 uWin; uniform vec3 uLight,uSkyHor; uniform vec2 uLampPos; uniform float uStreet;
out vec4 o;
float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h3(i).x,h3(i+vec2(1,0)).x,f.x),mix(h3(i+vec2(0,1)).x,h3(i+vec2(1,1)).x,f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.;a*=.5;}return s;}
// Water on the pane. x: thickness of a drop, y: how clean its path has wiped the glass.
vec2 runs(vec2 u,float s){
 vec2 g=vec2(4.6,1.25); u*=s; u.x+=u.y*uV*.35; vec2 q=u*g; float col=floor(q.x);
 q.y+=h1(col*3.7+s)*11.+uT*.035*(1.+h1(col)); vec2 id=floor(q),f=fract(q); vec3 n=h3(id+s*17.);
 if(n.z>.36+.56*uRain) return vec2(0);
 float t=fract(uT*(.05+.07*n.y)+n.z*5.);
 float e=t+.07*sin(t*18.)+.03*sin(t*41.); float y=1.02-e*1.02;
 float wig=(sin(q.y*9.+n.x*30.)+sin(q.y*23.))*.022;
 float x=.24+n.x*.52+wig; vec2 d=vec2((f.x-x)/g.x,(f.y-y)/g.y);
 float r=.017+.017*n.y; float life=smoothstep(0.,.06,t)*smoothstep(1.,.93,t);
 d.y*=d.y>0.?.62:1.; float m=max(0.,1.-dot(d,d)/(r*r))*life;
 float up=step(y,f.y); float age=(f.y-y);
 float tw=r*mix(.75,.25,clamp(age*1.6,0.,1.));
 float tr=smoothstep(tw,tw*.5,abs(d.x))*up*smoothstep(.95,.3,age)*life;
 float by=fract(f.y*7.+n.x)-.5; float br=r*.42*h1(floor(f.y*7.+n.x)+n.y*50.);
 float b=max(0.,1.-(d.x*d.x+pow(by/(7.*g.y),2.))/(br*br+1e-6))*up*step(.08,age)*life*smoothstep(1.,.5,age);
 return vec2(max(m,b*.8),tr);
}
float beads(vec2 u,float s,float dens){
 u*=s; vec2 i=floor(u),f=fract(u)-.5; vec3 n=h3(i+s); if(n.z>dens) return 0.;
 float t=fract(uT*.03*(1.+n.x)+n.y); float r=(.10+.26*h1(n.x*77.+n.y))*smoothstep(0.,.15,t)*smoothstep(1.,.8,t);
 vec2 d=f-(n.xy-.5)*.5; d.y*=.86; return max(0.,1.-dot(d,d)/(r*r+1e-5));
}
vec2 wet(vec2 u){vec2 a=runs(u,1.),b=runs(u+vec2(3.1,1.7),1.9);
 float s=max(beads(u,15.,.36+.28*uRain)*.9,beads(u+4.,31.,.5)*.6);
 return vec2(max(max(sqrt(a.x),sqrt(b.x)*.8),sqrt(s)*.75*(1.-max(a.y,b.y))),max(a.y,b.y));}
vec2 W(vec2 px){return (px-uWin.xy+uPad)/(uWin.zw-uWin.xy+2.*uPad);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
 vec2 scr=gl_FragCoord.xy/uDpr; vec2 px=(scr-.5*uCss)/uView.z+uView.xy; vec2 uv=px/uCss;
 vec4 room=texture(uRoom,vec2(uv.x,1.-uv.y));
 vec2 wc=.5*(uWin.xy+uWin.zw),wh=.5*(uWin.zw-uWin.xy);
 vec3 c=vec3(0);
 float H=uWin.w-uWin.y; float edge=uWin.y+uSash*H*.94;
 if(room.a<.999){
  vec2 g=(px-uWin.xy)/H;
  vec2 sg=vec2(g.x,g.y-uSash*.94);
  if(px.y>edge){
   vec2 e=vec2(.0016,0);
   vec2 w=wet(sg); float wx=wet(sg+e.xy).x,wy=wet(sg+e.yx).x;
   vec2 n=vec2(w.x-wx,w.x-wy);
   float fing=texture(uFinger,vec2(g.x*H/(uWin.z-uWin.x),1.-sg.y)).r;
   float cloud=fbm(sg*3.2+5.); float ed=box(px-wc,wh,10.)/H;
   float fog=uFogAmt*clamp(.70+.5*cloud+.35*smoothstep(-.22,0.,ed),0.,1.);
   float grit=n2(sg*420.)*.5+n2(sg*900.)*.5;
   float clear=max(max(smoothstep(.1,.5,w.x),w.y*.92),fing*.96); fog*=1.-clear;
   vec2 bend=clamp(n*11.,-1.,1.); float drop=smoothstep(.12,.45,w.x);
   vec2 r=W(px-bend*vec2(.27,.26)*H*drop); r=clamp(r,vec2(.012),vec2(.988)); float lod=mix(clamp(fog*4.4,0.,3.6),2.2,drop);
   vec2 j=exp2(lod)*.75/vec2(textureSize(uWorld,0));
   c=.2*(textureLod(uWorld,r,lod).rgb+textureLod(uWorld,r+j,lod).rgb+textureLod(uWorld,r-j,lod).rgb+textureLod(uWorld,r+vec2(j.x,-j.y),lod).rgb+textureLod(uWorld,r+vec2(-j.x,j.y),lod).rgb);
   vec3 mist=mix(uSkyHor*(.55+.45*uLight),vec3(1.,.70,.42),uLamp*.16*uNight)*(1.-uDark*.8);
   c=mix(c,mist*(.90+.16*grit),fog*.46);
   c*=1.-drop*(.30*smoothstep(.35,1.,length(bend))+.12*bend.y);
   c+=drop*uSkyHor*(.55*smoothstep(.3,.0,length(bend-vec2(-.42,.52)))+.10*smoothstep(-.2,-.9,bend.y))*(1.-uDark*.8);
   c*=1.-.16*fing*uFogAmt*(1.-drop); c+=smoothstep(.12,.0,abs(fing-.4))*uFogAmt*uSkyHor*.10;
   // the lamp and the compartment seen faintly in the pane after dark
   float dk=max(uNight,uDark)*uLamp; vec2 lp=(px-vec2(uWin.x+(uWin.z-uWin.x)*.23,uWin.w-H*.2))/H;
   c+=vec3(1.,.66,.32)*dk*(.30*exp(-dot(lp,lp)*18.)+.55*smoothstep(.034,.022,length(lp*vec2(1.,1.5))));
   c+=vec3(.05,.07,.07)*smoothstep(.02,.0,abs(fract(g.x*.7-g.y*.45+.1)-.5)-.12)*uLight;
  } else c=textureLod(uWorld,W(px),0.).rgb;
  vec3 bl=textureLod(uWorld,clamp(W(px),.02,.98),4.6).rgb; c+=max(bl-.62,0.)*.35*(1.-uDark)+bl*bl*.22*uNight;
  // wet, shaded reveal
  float d=-box(px-wc,wh,min(26.,H*.04)); c*=mix(.45,1.,smoothstep(0.,14.,d));
  // sash rail
  float rw=max(15.,H*.034); float q=(px.y-(edge-rw*.35))/rw;
  if(q>0.&&q<1.){float sh=smoothstep(0.,.18,q)*smoothstep(1.,.75,q);
   vec3 al=mix(vec3(.26,.28,.28),vec3(.70,.73,.71),sh)*(.93+.07*n2(vec2(px.x*.02,px.y*2.)));
   float gx=abs(px.x-wc.x); float grip=smoothstep(1.5,0.,max(gx-H*.075,abs(q-.5)*rw-rw*.2));
   al*=1.-.5*grip; al+=.22*smoothstep(1.2,0.,abs(max(gx-H*.075,abs(q-.5)*rw-rw*.2)))*step(q,.5);
   vec3 li=uLight*.55+.05*uSkyHor+vec3(1.,.7,.4)*uLamp*.35; c=al*li;}
  else if(q<=0.&&q>-.8) c*=.72+.28*(-q/.8);
 }
 if(room.a>.001){
  vec3 al=room.rgb/room.a;
  float dw=max(box(px-wc,wh,20.),0.)/H;
  float below=smoothstep(uWin.y+4.,uWin.y-20.,px.y);
  vec3 L=uLight*mix(.50,.62,exp(-dw*7.))+uLight*below*.75*exp(-max(uWin.y-px.y,0.)/H*4.2)*smoothstep(wh.x*1.5,wh.x*.5,abs(px.x-wc.x));
  L*=1.-.82*uDark; L+=vec3(.034,.042,.05);
  L+=uFlash*vec3(.3,.34,.42)*(.2+below*.5);
  vec2 ld=(px-uLampPos)/H; float r=length(ld*vec2(1.,ld.y<0.?.72:1.3));
  L+=vec3(1.,.66,.34)*uLamp*(1.25*exp(-r*3.2)+.30*exp(-r*1.1));
  L+=vec3(1.,.62,.3)*uStreet;
  L*=1.+.16*(fbm(px*.006+9.)-.5); vec3 rc=al*L; c=mix(c,rc,room.a);
 }
 // breath of the lamp in the damp air
 vec2 ld=(px-uLampPos)/H; c+=vec3(1.,.6,.26)*uLamp*.10*exp(-length(ld)*3.4);
 c*=1.2; c=c*(1.+c*.12)/(1.+c*.32); c=pow(max(c,0.),vec3(.94));
  // grade: cool shadows, warm lights
 float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.08); c=mix(c,c*c*(3.-2.*c),.22);
 c*=mix(vec3(.95,1.,1.05),vec3(1.04,1.,.95),smoothstep(.1,.8,l));
 vec2 v=scr/uCss-.5; c*=1.-dot(v,v)*.42;
 c+=(h1(dot(gl_FragCoord.xy,vec2(.0137,.0719))+fract(uT)*3.)-.5)*.014;
 o=vec4(c,1);
}`;

/** Loose objects in the compartment: lamp, chain, tea. */
export const PROP_VS = `#version 300 es
in vec2 a; uniform vec4 uRect,uUv; uniform vec2 uCss,uPiv; uniform vec3 uView; uniform float uRot; out vec2 vUv,vA;
void main(){vec2 p=uRect.xy+a*uRect.zw-uPiv; float c=cos(uRot),s=sin(uRot); p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+uPiv;
 p=(p-vec2(uView.x,uCss.y-uView.y))*uView.z+.5*uCss;
 vUv=uUv.xy+a*uUv.zw; vA=a; gl_Position=vec4(p.x/uCss.x*2.-1.,1.-p.y/uCss.y*2.,0,1);}`;
export const PROP_FS = `#version 300 es
precision highp float; uniform sampler2D uTex; uniform vec3 uL; uniform float uKind,uT,uGlow; in vec2 vUv,vA; out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
 if(uKind>1.5){ // curtain, stirred by the draught
  float y=vA.y,amp=uGlow*(.012+.035*smoothstep(.62,1.,y)+.012*sin(y*3.14));
  vec2 u=vUv; u.x+=(sin(y*7.-uT*1.9)+.6*sin(y*13.-uT*3.1+1.))*amp*sign(dFdx(vUv.x));
  if(u.x<0.||u.x>1.) discard;
  vec4 t=texture(uTex,u); o=vec4(t.rgb*uL*(1.+amp*4.*sin(y*7.-uT*1.9)),t.a); return;}
 if(uKind>.5){ // steam
  vec2 p=vA; float y=1.-p.y; p.x+=(n(vec2(y*2.4-uT*.5,uT*.13))-.5)*.75*y;
  float w=.10+.20*y; float s=exp(-pow((p.x-.5)/w,2.))*n(vec2(p.x*5.,y*3.6-uT*.75))*smoothstep(0.,.12,y)*smoothstep(1.,.25,y);
  o=vec4(uL*s*.75*uGlow,s*.12*uGlow); return;}
 vec4 t=texture(uTex,vUv); vec3 c=t.rgb*uL; if(uGlow>0.) c=mix(c,t.rgb*vec3(1.5,1.2,.85),uGlow*smoothstep(.35,.85,t.r/max(t.a,.01)));
 o=vec4(c,t.a);
}`;
