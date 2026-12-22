/** Shared by every world shader. Units are metres; the eye is H above the fields. */
const COMMON = `
precision highp float;
uniform vec2 uRes,uP0; uniform float uPs,uHills,uGrey,uBreak; uniform float uCam,uT,uHor,uF,uH;
uniform vec3 uSkyTop,uSkyHor,uFog,uLight; uniform float uNight,uFlash,uFogD;
uniform vec2 uRiver,uTunnel; uniform vec4 uBio; uniform vec2 uRoad; uniform vec3 uBolt; // tea, sea, dry country
uniform vec4 uAir; // cleared sky, veil over the distance, wet ground, snow lying
uniform vec3 uLand; // desert, high mountains, northern fields (1) or city (2)
uniform vec4 uPlat; // platform a.from,a.to,b.from,b.to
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

/** The sky and the hills: slow to draw and slow to change, so they are drawn small and kept. */
export const BACK_FS = `#version 300 es
${COMMON}
out vec4 o;
float billow(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*(1.-abs(2.*n2(p)-1.));p=p*2.07+11.;a*=.5;}return s;}
vec3 sky(vec2 p){
 float y=max(p.y,0.);
 vec3 c=mix(uSkyHor,uSkyTop,pow(smoothstep(0.,1.05,y),.55));
 vec3 lift=uSkyHor*.62+uLight*.16; float cl=1.-uAir.x;
 // the high deck, seen from below, running away to the horizon
 float d=1./(y+.17); vec2 q=vec2(p.x*d*.62+uCam*.00035+uT*.005,d*1.05);
 vec2 wp=vec2(fbm3(q*1.3+uT*.006),fbm3(q*1.3+31.)); vec2 k=q+wp*1.05;
 float a=fbm(k*1.15), up=fbm3(k*1.15+vec2(-.16,-.24));
 float body=smoothstep(.34+.20*uAir.x,.68+.14*uAir.x,a)*(1.-.35*uAir.x)*(1.-.7*uLand.x*uAir.x), lit=clamp((a-up)*2.6+.42,0.,1.);
 float keep=smoothstep(.0,.16,y);
 c=mix(c,c*mix(.60,.46,uGrey),body*keep*.85*cl);
 // stars, when nothing is in the way
 if(uNight*uAir.x>.05){ vec2 g=vec2(p.x*46.,p.y*46.); vec2 i=floor(g); float n=h2(i); vec2 at=fract(g)-.5-(vec2(h1(n*91.),h1(n*37.))-.5)*.7;
  c+=vec3(.85,.9,1.)*smoothstep(.09,.0,length(at))*step(.80,n)*(.35+.65*h1(n*53.))*(.8+.2*sin(uT*2.+n*90.))*uNight*uAir.x*(1.-body)*smoothstep(.04,.3,p.y); }
 c+=lift*lit*lit*(.30+.7*body)*(1.-.5*uGrey)*(.30+.55*smoothstep(0.,.5,y))*.9*mix(1.,body*.75,uAir.x);
 // towers of cloud standing behind the hills
 for(int i=0;i<2;i++){
  float fi=float(i); float sx=p.x*(1.5+fi*.9)+uCam*(.00022+fi*.00016)+uT*(.0016+fi*.0012)+fi*17.;
  float h=(.16+.42*smoothstep(.32,.78,n1(sx*1.25)))*(1.-fi*.36); vec2 b=vec2(sx*3.1,y*(6.4+fi*2.)-uT*.008);
  float e=billow(b), e2=billow(b+vec2(.16,.20)); float m=smoothstep(0.,.05,h+(e-.62)*.24-y);
  float li=clamp(.40+(e-e2)*2.4+.55*(y/h-.45),0.,1.);
  vec3 cc=mix(mix(uSkyTop,uFog,.55)*(.92-.22*uGrey),lift*1.32,li*(1.-.45*uGrey));
  c=mix(c,mix(cc,uSkyHor,.30+.5*exp(-y*13.)),m*(.86-.30*uGrey)*(1.-uAir.x*(.55+.45*uLand.x)));
 }
 // low scud, torn and dark, going fast
 vec2 sq=vec2(p.x*d*.9+uCam*.0008+uT*.022,d*1.7); float sc=fbm(sq+wp*.6); float scud=smoothstep(.54,.76,sc)*smoothstep(.10,.34,y);
 c=mix(c,mix(uSkyTop,uFog,.34)*.80,scud*(.42+.40*uGrey)*cl*cl);
 // a break in the cloud: a bright hole, slanting light
 if(uBreak>.01){
  vec2 g=vec2((p.x+.72)*1.1,(p.y-.62)*2.1); float hole=exp(-dot(g,g)*2.6)*(1.-.75*body);
  c+=(uSkyHor*1.1+vec3(.30,.22,.08)*(1.-uNight))*hole*uBreak*(.62-.28*uLight.g);
  float an=atan(p.x+.72,.95-p.y); float ray=n1(an*13.+uT*.05)*n1(an*29.-uT*.04);
  c+=uSkyHor*ray*uBreak*.24*smoothstep(1.,.1,y)*exp(-abs(an)*.8);
 }
 // distant shafts of rain
 float s=fbm3(vec2(p.x*2.6-p.y*.5+uCam*.0002,p.y*.35+uT*.02));
 c=mix(c,uSkyHor*.72,.5*smoothstep(.5,.72,s)*(1.-smoothstep(.1,.6,y))*uAir.z*cl);
 c=mix(c,uFog,uAir.y*(.55+.45*exp(-y*1.6)));
 if(uFlash>.004){
  c+=uFlash*vec3(.55,.6,.75)*(.30+a)*exp(-pow((p.x-uBolt.x)*1.1,2.));
  float path=uBolt.x+(n1(y*8.+uBolt.y)-.5)*.20+(n1(y*27.+uBolt.y)-.5)*.055+(n1(y*90.+uBolt.y)-.5)*.014;
  float dx=abs(p.x-path)+max(0.,y-.8); float dx2=abs(p.x-path-(.42-y)*.45*step(y,.42)-(n1(y*33.+uBolt.y)-.5)*.05)+step(.42,y);
  c+=vec3(.86,.90,1.)*uBolt.z*(smoothstep(.0045,.0008,dx)*2.4+smoothstep(.0028,.0006,dx2)*1.2+.22*exp(-dx*26.));
 }
 return c;
}
float ridge(float x,float s){return n1(x/s)*.55+n1(x/s*2.7+7.)*.27+n1(x/s*6.1+3.)*.12+n1(x/s*17.)*.06;}
// Tree tops packed together, lit from above.
float canopy(vec2 q){ vec2 i=floor(q),f=fract(q); float best=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float n=h2(i+g),m=h2(i+g+57.);
  vec2 r=(g+vec2(n,m)*.7+.15-f)/(.62+.3*n); float dd=dot(r,r); if(dd<1.){float z=sqrt(1.-dd); float l=(.42+.34*(-r.y)+.30*(-r.x)+.2*z)*(.72+.5*m)*(1.2-.5*(i.y+g.y-q.y)*.2); best=max(best,z*.25+l*.75);}}
 return best;}
// Dunes: long windward slopes, and a sharp crest with shade behind it.
float dune(float x,float s){ float u=x/s+n1(x/s*.6)*1.3,f=fract(u); float k=mix(.45,1.,h1(floor(u))); return k*(f<.72?smoothstep(0.,.72,f):smoothstep(1.,.72,f)); }
vec3 dunes(vec2 p,vec3 c){
 for(int i=0;i<3;i++){
  float z=i==0?2100.:i==1?900.:360.,amp=i==0?74.:i==1?40.:17.,S=i==0?520.:i==1?250.:120.;
  float x=p.x*z/uF+uCam+float(i)*731.,y=p.y*z/uF,aa=z/uF*1.25*uPs,h=dune(x,S)*amp+n1(x/S*.4)*amp*.5; float m=smoothstep(-aa,aa,h-y); if(m<=0.) continue;
  float down=(h-y)/amp,e=S*.03,sl=(dune(x+e+down*S*.22,S)-dune(x-e+down*S*.22,S));
  float li=mix(clamp(.80+sl*5.,.48,1.12),.9,smoothstep(.2,.9,down)); float rip=n2(vec2(x*.12+down*9.,y*1.7))-.5;
  vec3 g=mix(vec3(.60,.40,.23),vec3(.92,.68,.42),li*.9+rip*.10); g=mix(g,vec3(.40,.42,.24),smoothstep(.66,.8,n2(vec2(x*.16,y*.9)))*.5*smoothstep(.1,.5,down));
  g=mix(g*uLight,uFog,i==0?.46:i==1?.26:.10); c=mix(c,g,m);
 }
 return c;
}
// Hills three ranges deep, with mist lying in the valleys.
// The Himalaya: broken crests, spurs that catch the light, and snow on whatever is not too steep to hold it.
float crest(float x){ float a=1.-abs(2.*n1(x)-1.),b=1.-abs(2.*n1(x*2.3+7.)-1.),d=1.-abs(2.*n1(x*5.3+3.)-1.); return a*.58+b*.25+d*.10+n1(x*14.)*.05+n1(x*37.)*.02; }
float spur(vec2 q){ return (1.-abs(2.*n2(q)-1.))*.6+(1.-abs(2.*n2(q*2.4+5.)-1.))*.28+n2(q*6.1)*.12; }
vec3 peaks(vec2 p,vec3 c){
 for(int i=0;i<2;i++){
  float X=p.x*(i==0?1.5:2.1)+uCam*(i==0?.00028:.0006)+float(i)*31.7,top=(i==0?.17+.40*crest(X):.05+.30*crest(X))*(.72+.18*uHills),aa=uPs*1.3,m=smoothstep(-aa,aa,top-p.y); if(m<=0.) continue;
  float d=top-p.y; vec2 q=vec2(X*4.6,d*7.5+X*.9); q.x+=(n2(q*.6)-.5)*1.5+d*1.1*sin(X*7.); float e=.085,r=spur(q),l=spur(q+vec2(e,.02))-spur(q-vec2(e,.02));
  float lit=clamp(.60-l*2.3,0.,1.),line=i==0?.30:.15; line+=.16*(n2(q*1.3)-.5); float w=smoothstep(line+.05,line-.05,d)*(1.-.75*smoothstep(.62,.86,r+abs(l)*.8)); w=max(w,uAir.w*(.70+.3*smoothstep(.8,.4,r)));
  vec3 rock=mix(vec3(.17,.20,.25),vec3(.44,.42,.42),lit)*(.75+.4*n2(q*5.)); vec3 g=mix(rock,mix(vec3(.40,.52,.74),vec3(1.02,.99,.95),lit),w)*uLight;
  g=mix(g,uFog,clamp((i==0?.40:.22)*(1.-.45*uAir.x)+.62*smoothstep(.20,.0,p.y)*(1.-.45*uAir.x),0.,1.)); c=mix(c,g,m);
 }
 return c;
}
vec3 hills(vec2 p,vec3 c){
 if(uLand.y>.5) c=peaks(p,c);
 if(uLand.x>.5) c=dunes(p,c);
 if(uHills<.02||uLand.x>.5) return mix(c,uFog,uAir.y*.94*exp(-max(p.y,0.)*1.1)*step(p.y,.9));
 for(int i=uLand.y>.5?1:0;i<3;i++){
  float z=i==0?3400.:i==1?1500.:640.;
  float amp=(i==0?980.:i==1?330.:95.+70.*uBio.x)*(uLand.y>.5?.62:uHills);
  float S=i==0?1900.:i==1?820.:330.;
  float x=p.x*z/uF+uCam, y=p.y*z/uF, aa=z/uF*1.25*uPs;
  float h=ridge(x+float(i)*913.,S);
  h=(i==0?smoothstep(.2,.8,h):h)*amp;
  if(i==2) h+=(n1(x*.11)-.5)*7.*(1.-uBio.x)+(n1(x*.31)-.5)*3.; else if(i==1) h+=(n1(x*.045)-.5)*9.;
  float m=smoothstep(-aa,aa,h-y);
  if(m>0.){
   // shape of the slope: spurs and gullies running down from the crest
   float down=(h-y)/amp; float gx=x+down*S*.16*sin(x/S*5.);
   float sp=ridge(gx+S*.07,S*.30)-ridge(gx-S*.07,S*.30); float big=ridge(x+S*.1+float(i)*913.,S)-ridge(x-S*.1+float(i)*913.,S);
   float shade=clamp(.62-sp*1.5-big*.9,.14,1.35);
   float tex=fbm(vec2(gx,y*1.6)/(i==0?120.:i==1?46.:19.)+float(i)*5.);
   vec3 g=i==0?vec3(.17,.27,.27):i==1?vec3(.13,.27,.16):vec3(.15,.265,.11);
   float can=i==0?tex:canopy(vec2(x,y*1.35)/(i==1?17.:7.6));
   if(uLand.y>.5&&i<2) g=i==0?vec3(.22,.27,.32):vec3(.10,.19,.15);
   if(i==2){
    float open=smoothstep(.50,.60,fbm3(vec2(x*.010,y*.022)+3.)); // cleared, terraced slopes
    vec3 tea=mix(vec3(.16,.28,.08),vec3(.35,.45,.16),.5+.5*sin((y+sin(x*.035)*5.+tex*6.)*1.9))*(.85+.35*tex);
    vec3 grassy=mix(vec3(.30,.44,.14),vec3(.42,.52,.20),tex)*(.86+.14*step(.22,fract(y*.17+sin(x*.02)*.4)));
    vec3 wood=g*(.34+can*1.9);
    g=mix(wood,mix(grassy,tea,uBio.x),clamp(open+uBio.x*.62*smoothstep(.30,.46,tex),0.,1.)*(1.-.0*uBio.y));
   } else g*=i==0?.55+tex*.95:.36+can*1.5+tex*.35;
   g*=shade*1.25;
   // snow lies on the heights all year, and everywhere in winter
   if(uLand.y>.5){ float line=i==0?.40+.22*tex+.10*sp:i==1?1.05:9.; float w=max(smoothstep(line-.05,line+.05,y/amp),uAir.w*(i==0?1.:clamp(.30+1.1*tex-can*.25,0.,.92)));
    float rib=clamp(.80-(ridge(gx*1.7+S*.02,S*.11)-ridge(gx*1.7-S*.02,S*.11))*2.6-sp*1.2-big*.5,.42,1.12); g=mix(g,mix(vec3(.44,.56,.76),vec3(.98,.97,.95),rib),w); }
   // white threads of monsoon waterfalls
   if(i<2){float w=i==0?610.:430.;float id=floor(x/w);float wx=(id+.25+.5*h1(id+3.))*w;
    float dx=x-wx-sin(y*.035+id)*(i==0?9.:4.);
    float ww=i==0?7.:2.6;
    float f=smoothstep(ww,ww*.25,abs(dx))*smoothstep(h*.9,h*.7,y)*step(.35,h1(id+9.))*step(.5,uHills)*(1.-uLand.y)*(.25+.75*uAir.z);
    f*=.55+.45*n2(vec2(dx*.3,y*.05+uT*1.8));
    g=mix(g,vec3(.85,.92,.95),f*.8);}
   g*=uLight;
   float haze=(i==0?.66:i==1?.38:.15)*(1.-.52*uAir.x);
   float low=1.-smoothstep(0.,amp*.50,y+amp*.34*(fbm3(vec2(x/amp*.6+uT*.012,y/amp*2.4))-.5)*2.);
   g=mix(g,uFog*(1.+.08*sp),clamp(haze+low*(i==2?.42:.66)*(1.-.6*uAir.x),0.,1.));
   c=mix(c,g,m);
  }
 }
 return mix(c,uFog,uAir.y*.94*exp(-max(p.y,0.)*1.1));
}
void main(){ vec2 p=FRAG; o=vec4(hills(p,sky(p)),1); }`;

export const WORLD_FS = `#version 300 es
${COMMON}
uniform float uBlur; uniform sampler2D uRefl,uBack; uniform vec2 uB0,uB1; out vec4 o;
// The sky and hills, already drawn; p is measured from the horizon.
vec3 back(vec2 p){ return textureLod(uBack,clamp((p-uB0)/uB1,.002,.998),0.).rgb; }
float bank(float x,float z){if(uBio.y>.5&&uRiver.y-uRiver.x>1000.) z=min(z,40.); float m=x-z*.22+ (n1(z*.06+uRiver.x)-.5)*z*.35;
 return uRiver.y>uRiver.x?min(m-uRiver.x,uRiver.y-m):-1.;}
float drip(vec2 w,float z){ // rings where rain meets water
 vec2 g=w*vec2(6.2,4.4);vec2 i=floor(g),f=fract(g)-.5;
 float n=h2(i);float t=fract(uT*.9+n*7.);
 vec2 off=(vec2(h1(n*31.),h1(n*57.))-.5)*.5;
 float r=length(f-off)-t*.34;
 return smoothstep(.09,.0,abs(r))*(1.-t)*(1.-t)*exp(-z*.11)*step(.35,h1(n*13.));
}
vec3 bow(vec2 p){ float r=length(p-vec2(.82,-.52)); float t=(r-.98)/.085; if(t<0.||t>1.) return vec3(0);
 vec3 c=clamp(vec3(1.5-abs(t-.95)*3.4,1.25-abs(t-.52)*3.6,1.35-abs(t-.12)*3.6),0.,1.); return c*smoothstep(0.,.25,t)*smoothstep(1.,.8,t);}
vec3 water(vec2 p,vec2 w,float z,vec3 tint,float still){
 float wob=(n2(vec2(w.x*.7,w.y*2.2+uT*.6))-.5)*(.05+.10*(1.-still))+(n2(vec2(w.x*3.,w.y*7.-uT))-.5)*.03;
 vec2 r=vec2(p.x+wob*.3,-p.y*.85+.015+wob);
 vec3 s=back(r);
 vec2 q=(p+vec2(wob*.10,wob*.55+uHor)-uP0)/(uPs*uRes); vec4 rf=textureLod(uRefl,clamp(q,.002,.998),clamp((1.-still)*2.2+.4,0.,3.));
 s=s*(1.-rf.a)*mix(1.,.86,rf.a)+rf.rgb*.80;
 float fr=mix(.42,.94,exp(-1.2/max(z*.05,.05)*.35));
 vec3 c=mix(tint*uLight,s,fr);
 float gl=n2(vec2(w.x*.35+uT*.2,w.y*1.4-uT*.5))*n2(vec2(w.x*1.7-uT*.3,w.y*4.)); c+=uSkyHor*smoothstep(.42,.75,gl)*.16*(1.-still); // wind on the water
 c+=drip(w,z)*uAir.z*uSkyHor*.34*(1.-step(.5,uBlur*.4));
 return c;
}
vec3 sea(vec2 p,vec2 w,float z){
 float sw=sin(w.y*.55+n1(w.x*.05)*5.-uT*.9)*.5+.5; float ch=n2(vec2(w.x*.6+uT*.3,w.y*1.2-uT*.8));
 vec3 deep=mix(vec3(.05,.30,.32),vec3(.10,.42,.40),n2(w*.02+uT*.01));
 vec3 c=water(p,w,z,deep*1.35,.0); float far=smoothstep(8.,160.,z);
 c=mix(mix(deep*uLight,c,.52),c,far*.45); c*=.84+.26*mix(sw*.6+ch*.4,.5,smoothstep(40.,300.,z));
 float cap=smoothstep(.80,.93,n2(vec2(w.x*.5+uT*.12,w.y*1.3-uT*.7))*.6+ch*.45)*exp(-z*.006)*smoothstep(7.,24.,z)*(.4+.6*n2(w*vec2(2.3,5.))); return mix(c,vec3(.93,.97,.96)*uLight,cap*.75);
}
// Sand, blown into ripples, with stony flats and dry grass between.
vec3 sand(vec2 w,float z,float lod){
 float rise=fbm3(w*vec2(.028,.05)),lie=fbm3(w*vec2(.028,.05)+vec2(.10,.06))-rise;
 float r=sin((w.y*1.9+w.x*.32+n1(w.x*.23)*3.+n2(w*.5)*2.2)*3.)*.5+.5; float grain=n2(w*vec2(19.,13.));
 vec3 c=mix(vec3(.72,.50,.29),vec3(.93,.70,.44),rise*.7+.25)*(1.+lie*3.)*(.90+.16*mix(r,.5,clamp(lod+z*.014,0.,1.)))*(.95+.10*mix(grain,.5,lod));
 float flat_=smoothstep(.56,.70,fbm3(w*vec2(.045,.09)+40.)); c=mix(c,vec3(.60,.46,.32)*(.80+.40*n2(w*vec2(3.,5.))),flat_*.7);
 float tuft=smoothstep(.60,.78,fbm3(w*vec2(.30,.62)+9.))*(.5+.5*n2(w*vec2(6.,4.))); return mix(c,vec3(.48,.45,.24),tuft*.55);
}
vec3 fields(vec2 p,float z){
 float x=p.x*z/uF+uCam; vec2 w=vec2(x,z);
 float lod=clamp(z*z*uPs*.01+uBlur*.12,0.,1.);
 float coarse=fbm3(w*vec2(.09,.22));
 vec3 c; float wet=0.;
 vec3 laterite=uBio.y>.5?mix(vec3(.66,.57,.40),vec3(.52,.42,.28),coarse):mix(vec3(.42,.20,.12),vec3(.30,.15,.10),coarse);
 if(uLand.x>.5) laterite=vec3(.78,.57,.35);
 if(uLand.x>.5) c=sand(w,z,lod); else {
 float edge=7.2+n1(x*.25)*1.5+n1(x*1.3)*.4;
 if(z<edge){ // grass and red laterite beside the line
  float g=fbm(vec2(x*2.2,z*5.)); float gb=n2(vec2(x*17.,z*9.));
  c=mix(vec3(.11,.20,.06),vec3(.37,.44,.15),mix(g,.5,lod*.6))*(.78+.44*mix(gb,.5,lod));
  float bare=smoothstep(.56,.70,fbm3(vec2(x*.22,z*.6))+.05);
  c=mix(c,laterite*(.8+.4*g),bare);
  if(bare>.5) wet=smoothstep(.52,.62,n2(vec2(x*.35,z*1.1)))*.8*uAir.z;
 } else if(uBio.x>.5){ // tea: clipped bushes in rows that follow the lie of the land
  float sl=z+sin(x*.045)*3.2+n1(x*.02)*9.; float rw=1.9; float r=fract(sl/rw), id=floor(sl/rw);
  float cell=x/1.7+h1(id)*3.; float bx=fract(cell)-.5, bn=h1(floor(cell)+id*7.); // each bush clipped to a flat crown
  float top=smoothstep(.10,.26,r)*(1.-smoothstep(.72+.1*bn,.98,r)); float gap=smoothstep(.5,.40,abs(bx)+.06*n2(w*6.));
  float tx=n2(vec2(x*13.,z*15.)),ty=n2(vec2(x*5.,z*6.));
  float li=top*mix(.55+.45*gap,.9,clamp(z*.02,0.,1.))*(.70+.42*r)*(.66+.34*mix(tx*.6+ty*.4,.5,lod*.8));
  c=mix(vec3(.055,.10,.035),vec3(.34,.47,.14),li)*(.82+.30*bn);
  c=mix(c,vec3(.19,.29,.09),clamp(z*.011-.15,0.,.7)); c*=.78+.48*fbm3(vec2(x*.03,z*.05));
  float path=smoothstep(.55,.2,abs(fract((x+z*.6)/31.)-.5)*31.); c=mix(c,laterite,path*.85);
 } else {
  float lane=floor(log(z/edge)/log(1.62));
  float z0=edge*pow(1.62,lane),z1=z0*1.62;
  float cw=26.+lane*16.+18.*h1(lane+2.);
  float sx=x+z*.25*(h1(lane)-.5)*2.+lane*37.;
  float id=floor(sx/cw);float n=h1(id*3.1+lane*17.);
  float dx=min(fract(sx/cw),1.-fract(sx/cw))*cw;
  float dz=min(z-z0,z1-z);
  vec3 g=mix(vec3(.17,.29,.10),vec3(.40,.47,.17),n)*mix(vec3(1.),vec3(1.18,1.0,.62),step(.80,fract(n*13.)))*mix(vec3(1.),vec3(1.16,1.0,.74),uBio.z);
  if(uLand.z>1.5) g=mix(vec3(.34,.33,.20),vec3(.44,.40,.28),n);
  else if(uLand.z>.5){ float q=fract(n*7.3); g=q>.62?vec3(.80,.66,.10):q>.34?mix(vec3(.28,.40,.13),vec3(.36,.46,.15),n):mix(vec3(.62,.52,.26),vec3(.44,.42,.17),n); if(q>.62) g=mix(g,vec3(.30,.40,.10),.55*n2(vec2(x*9.,z*4.))*(1.-lod)); }
  float row=sin((z+n1(x*.6)*.25)*(9.-n*3.))*.5+.5;
  float blade=n2(vec2(x*7.,z*5.));
  g*=.72+.34*mix(row,.5,clamp(.35+z*.03,0.,1.))+.22*(mix(blade,.5,lod)-.5);
  g*=.85+.4*n2(vec2(x*.05+uT*.25,z*.09)); // wind crossing the paddy
  c=g;
  if(n>.52+.12*uBio.z+.36*min(uLand.z,1.)){ // flooded, just transplanted
   vec3 s=water(p,w,z,vec3(.20,.22,.14),1.);
   vec2 q=vec2(x*2.6+h1(floor(z*3.2))*.5,z*3.2);vec2 qi=floor(q);float sd=h2(qi),se=h2(qi+31.);
   vec2 tf=fract(q)-vec2(.3+.4*sd,.12); float fan=abs(tf.x-(se-.5)*.3*tf.y)/(.05+.22*max(tf.y,0.)); // a tuft of seedlings, fanning out
   float tuft=smoothstep(1.,.55,fan)*step(0.,tf.y)*smoothstep(.85,.55,tf.y)*(.55+.45*step(.5,fract(tf.x*16.)))*step(.2,sd)*(1.-lod);
   float cover=mix(tuft,.30,clamp(z*.026,0.,.85))*(.60+.6*fract(n*9.));
   c=mix(s,g*1.05*uLight,cover); wet=-1.;
  }
  float bw=.35+z*.012;
  float b=1.-smoothstep(bw*.5,bw,min(dx,dz*1.2));
  vec3 bc=mix(vec3(.22,.33,.08),laterite,.35)*(.7+.6*mix(n2(w*3.),.5,lod));
  if(wet<0.) c=mix(c,bc*uLight,b); else c=mix(c,bc,b);
 }
 }
 if(uAir.w>.01){ // a field under snow: drifts, stubble and blue hollows
  float dr=fbm3(w*vec2(.10,.24)+3.),lie=fbm3(w*vec2(.10,.24)+vec2(.16,.05)+3.)-dr; float bare=smoothstep(.62,.80,n2(w*vec2(.9,2.1))*.6+n2(w*vec2(5.,3.))*.4)*(1.-lod*.7);
  vec3 sn=mix(vec3(.62,.72,.88),vec3(.97,.98,1.),clamp(.62+lie*3.4+dr*.35,0.,1.)); if(wet<0.){sn*=uLight;} c=mix(c,sn,uAir.w*(.96-.55*bare)); wet=wet<0.?wet:wet*(1.-uAir.w); }
 if(uRoad.y>uRoad.x&&z>14.6&&z<20.8){ // the road, wet
  float in2=smoothstep(uRoad.x-12.,uRoad.x,x)*smoothstep(uRoad.y+12.,uRoad.y,x);
  if(in2>0.){ float e=min(z-14.6,20.8-z); vec3 t=mix(vec3(.17,.17,.18),vec3(.25,.25,.25),fbm3(w*2.))*uLight; t=mix(t,water(p,w,z,vec3(.12),1.),(.34+.3*smoothstep(.45,.6,fbm3(w*vec2(.2,.8))))*uAir.z); t=mix(t,vec3(.80,.85,.92)*uLight,uAir.w*.55*smoothstep(.35,.6,n2(w*vec2(.12,2.4)))); if(uLand.x>.5) t=mix(t,vec3(.86,.64,.40)*uLight,.6*smoothstep(.45,.7,fbm3(w*vec2(.16,.5))));
   t=mix(t,vec3(.82)*uLight,smoothstep(.10,.05,abs(z-17.7))*step(.4,fract(x/5.))*.7); t=mix(laterite*uLight,t,smoothstep(.2,.8,e)); if(wet>=0.){c*=uLight;wet=-1.;} c=mix(c,t,in2*smoothstep(0.,.25,e)); }
 }
 if(wet>=0.){c*=uLight; if(wet>0.) c=mix(c,water(p,w,z,vec3(.26,.14,.09),1.),wet);}
 if(uRiver.y>uRiver.x){
  float d=bank(x,z);
  if(d>-2.){
   vec3 m=mix(laterite*.8,uLand.x>.5?vec3(.80,.72,.58):vec3(.86,.90,.96),max(uLand.x,uAir.w))*uLight; c=mix(c,m,smoothstep(-2.,-.6,d));
   if(d>0.) c=mix(m,water(p,w,z,mix(vec3(.24,.20,.13),vec3(.13,.24,.24),max(uLand.x,uLand.y)),.3),smoothstep(0.,.8,d));
  }
 }
 if(uBio.y>.5){ // sand, then the sea
  float shore=40.+n1(x*.013)*26.+n1(x*.09)*3.+sin(uT*.35+x*.05)*.8; float t=z-shore; bool strait=uRiver.y-uRiver.x>1000.&&bank(x,z)>-1.;
  if(!strait&&t>-13.) c=mix(c,mix(vec3(.70,.62,.46),vec3(.44,.38,.28),smoothstep(-5.,0.,t))*uLight*(.86+.28*fbm3(w*.7)),smoothstep(-13.,-9.,t+n1(x*.3)*3.));
  if(t>0.||strait){ vec3 sc=sea(p,w,z); float fo=strait?0.:smoothstep(2.6,.0,t)+.7*smoothstep(.55,.9,sin(t*.62-uT*.7+n1(x*.08)*4.))*smoothstep(26.,2.,t)*n2(vec2(x*.5,t)); c=mix(sc,vec3(.95)*uLight,clamp(fo*.8,0.,.9)); }
 }
 return c;
}
vec3 rock(float x,float y){
 float t=fbm(vec2(x*.8,y*1.1)),u=fbm3(vec2(x*3.,y*1.3));
 vec3 c=mix(vec3(.20,.10,.07),vec3(.46,.22,.13),t)*(.6+.7*mix(u,.5,min(1.,uBlur)));
 if(uLand.y>.5) c=mix(c,vec3(.34,.35,.36)*(.55+.8*u),.8); c=mix(c,vec3(.88,.93,1.),uAir.w*.8*smoothstep(.42,.62,t*.6+u*.5));
 float fern=(1.-uAir.w)*smoothstep(.45,.62,fbm3(vec2(x*.7+3.,y*.9)));
 c=mix(c,vec3(.13,.27,.07)*(.6+u),fern*.85);
 float seep=smoothstep(.70,.80,n2(vec2(x*1.1,y*.06)))*(.6+.4*n2(vec2(x*6.,y*2.+uT*5.)));
 return mix(c,vec3(.55,.6,.6),seep*.3*uAir.z);
}
void main(){
 vec2 p=FRAG; p.y-=uHor;
 vec3 c;
 if(p.y>-.0035) c=back(p);
 else {float z=uH*uF/-p.y; c=z<2200.?fogged(fields(p,z),z*.75):uFog;}
 c+=bow(p)*uAir.z*(1.-uAir.x)*uBreak*(1.-uNight)*uLight*.3*smoothstep(-.02,.16,p.y);
 // platform
 if(p.y<0.){
  float zp=PH*uF/-p.y, xp=p.x*zp/uF+uCam;
  float back=-p.y*PD/uF-PH;
  if(onPlat(xp)&&zp<PD){
   vec2 t=vec2(xp,zp);
   float sl=smoothstep(.04,.0,min(abs(fract(t.x/1.2)-.5),abs(fract(t.y/1.2)-.5)));
   vec3 g=vec3(.36,.34,.31)*(.74+.35*fbm(t*2.4)+.12*h2(floor(t/1.2)));
   g*=1.-.22*(smoothstep(.485,.5,abs(fract(t.x/1.2)-.5))+smoothstep(.47,.5,abs(fract(t.y/1.2)-.5)));
   float ye=smoothstep(.02,.0,abs(zp-3.15)-.13);
   g=mix(g,vec3(.85,.62,.08),ye*.85);
   g*=uLight;
   float pud=smoothstep(.40,.62,fbm3(t*vec2(.35,.7)+2.));
   g=mix(g,water(p,t,zp,vec3(.16),1.),(.18+.5*pud)*uAir.z);
   if(uAir.w>.01){ float tr=smoothstep(.35,.62,fbm3(t*vec2(.7,1.6)+6.)); g=mix(g,vec3(.90,.94,1.)*uLight*(.84+.2*n2(t*3.)),uAir.w*(.35+.6*tr)*smoothstep(2.7,4.4,zp)); }
   if(uLand.x>.5) g=mix(g,vec3(.88,.67,.44)*uLight,.5*smoothstep(.4,.7,fbm3(t*vec2(.5,1.4))));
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
   float lip=smoothstep(.35,.0,ch-yw); r=mix(r,mix(vec3(.24,.38,.09),vec3(1.05),uAir.w)*uLight*(.6+.8*n2(vec2(xw*9.,yw*5.))),lip);
  }
  c=r;
 }
 o=vec4(c,1);
}`;

export const SPRITE_VS = `#version 300 es
${COMMON}
in vec2 a; in vec4 iPos; in vec4 iUv; in vec4 iMisc; // x,base,z,seed | u,v,w,h | width,height,sway,glow
uniform float uMirror; out vec2 vUv; out vec2 vLocal; flat out vec4 vM; out vec2 vP; flat out float vZ;
void main(){
 float z=iPos.z; vec2 l=vec2((a.x-.5)*iMisc.x,a.y*iMisc.y);
 float s=max(iMisc.z,0.)*a.y*a.y*(sin(uT*1.5+iPos.w*6.3+iPos.x*.08)*.6+sin(uT*3.7+iPos.w*11.)*.25-.6);
 vec2 w=vec2(iPos.x+l.x+s-uCam,iPos.y+(uMirror>.5?-l.y:l.y));
 vP=w*uF/z; vec2 q=vP; q.y+=uHor;
 gl_Position=vec4((q-uP0)/uPs/uRes*2.-1.,0,1);
 vUv=iUv.xy+vec2(a.x,1.-a.y)*iUv.zw; vLocal=a; vM=vec4(iMisc.w,iPos.w,iMisc.z<0.?0.:1.,0); vZ=z;
}`;

export const SPRITE_FS = `#version 300 es
${COMMON}
uniform sampler2D uAtlas; uniform float uMirror,uGlowK;
in vec2 vUv; in vec2 vLocal; flat in vec4 vM; in vec2 vP; flat in float vZ; out vec4 o;
void main(){
 if(vZ>WALL){
  float x=vP.x*WALL/uF+uCam; if(vP.y*WALL/uF<cutH(x)) discard;
  if(uMirror<.5&&vZ>PD&&vP.y<0.){float zp=PH*uF/-vP.y; if(zp<PD&&onPlat(vP.x*zp/uF+uCam)) discard;}
 }
 if(vM.x<-9.){ // the soft shadow under a thing
  if(uMirror>.5) discard; float d=length(vLocal*2.-1.); o=vec4(0.,.01,.02,1.)*smoothstep(1.,.15,d)*(-vM.x-10.); o.rgb*=.0; return;
 }
 if(vM.x<0.){ if(uMirror>.5) discard; // mist lying between the trees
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
 float em=smoothstep(.84,.96,c.r)*smoothstep(.25,.42,c.r-c.b)*smoothstep(.35,.5,c.g);
 if(uAir.w*vM.z>.01){ float l=dot(c,vec3(.3,.59,.11)); float k=smoothstep(.20,.50,l+.22*(vLocal.y-.5))*smoothstep(.12,.5,vLocal.y)*(1.-em); c=mix(c,vec3(.93,.96,1.)*(.78+.3*l),k*uAir.w*.88); }
 vec3 base=c; c*=uLight*(.70+.34*vLocal.y)*(1.+uFlash*.5); c+=base*base*em*uGlowK;
 c=fogged(c,vZ);
 o=vec4(c*t.a,t.a);
}`;

/** Falling rain and the iron window bars, drawn over the world before the glass sees it. */
export const RAIN_FS = `#version 300 es
${COMMON}
uniform float uSlant; uniform vec4 uBars; // y0,y1 (of the opening, 0..1 up), count, on
out vec4 o;
uniform float uRain; uniform vec2 uFall; // snow, sand
float flakes(vec2 p,float s,float sp,float seed){
 p.x+=p.y*uSlant*1.6+sin(uT*.5+seed+p.y*2.)*.05; p*=s; p.y+=uT*sp; vec2 i=floor(p),f=fract(p)-.5; float n=h2(i+seed); vec2 at=(vec2(h1(n*31.),h1(n*77.))-.5)*.62; at.x+=sin(uT*(.8+n)+n*40.)*.12;
 float r=.05+.10*h1(n*13.); return smoothstep(r,r*.35,length(f-at))*step(.36,n);
}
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
 r*=step(.02,uRain);
 vec3 rc=mix(uSkyHor,vec3(.95),.25)*(.9+uFlash);
 float a=r*(.40+.26*uRain)*inside; vec3 c=rc*a;
 if(uFall.x>.01){ float q=(flakes(p,5.,.9,1.)*.9+flakes(p,9.,1.3,5.)*.8+flakes(p,16.,1.9,9.)*.65+flakes(p,28.,2.8,14.)*.5)*uFall.x*inside; q=min(q,.95); c=mix(c,(vec3(.55)+.5*uSkyHor)*min(uLight+.12,1.1),q); a=mix(a,1.,q); }
 if(uFall.y>.01){ // sand running on the wind
  float g=fbm(vec2(p.x*1.7-uT*1.15+p.y*.4,p.y*3.4+n1(p.x*2.-uT)*.4)),st=fbm3(vec2(p.x*3.-uT*3.4,p.y*17.)); float q=clamp((.18+.75*smoothstep(.34,.74,g)+.30*smoothstep(.5,.8,st))*(.74-.30*smoothstep(-.4,.9,p.y)),0.,.8)*uFall.y*inside; c=mix(c,uFog*1.03,q); a=mix(a,1.,q); }
 // telegraph wires, sagging from pole to pole
 if(inside>.5&&uBio.w>.5){ float zw=11., xw=p.x*zw/uF+uCam, yw=(p.y-uHor)*zw/uF, u=fract((xw-9.)/44.), sag=4.*u*(1.-u); float cov=0.;
  for(int i=0;i<4;i++){ float fi=float(i); float hy=-uH+(i<2?7.52:7.0)-sag*(.55+.10*fi); cov=max(cov,smoothstep(1.3,.5,abs(yw-hy)*uF/zw/uPs)); }
  c=mix(c,uFog*.18,cov*.62); a=mix(a,1.,cov*.62); }
 float n=uBars.z,h=uBars.y-uBars.x;
 float k=(uv.y-uBars.x)/h*(n+1.); float i=floor(k+.5);
 if(i>=1.&&i<=n){float d=(k-i)*h/(n+1.)*VH; float w=max(2.,VH*.0052); float q=d/w;
  float m=smoothstep(1.1,.9,abs(q));
  vec3 bc=mix(vec3(.10,.12,.13),vec3(.42,.47,.48),smoothstep(-.4,.75,q)*smoothstep(1.2,.6,q))*(uLight*.8+.05);
  float bead=smoothstep(.75,.95,n2(vec2(uv.x*23.,i*7.+floor(uT*.7))))*step(q,-.4)*uAir.z; bc=mix(bc,vec3(.92,.96,1.)*uLight,uAir.w*smoothstep(.15,.5,q)*smoothstep(.25,.5,n2(vec2(uv.x*17.,i)))); bc+=bead*uSkyHor*.5;
  c=mix(c,bc,m); a=mix(a,1.,m);}
 o=vec4(c,a);
}`;

/** The water on the pane, drawn once a frame for the glass to look up. */
export const WET_FS = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform float uT,uV,uRain,uSash,uWide,uDamp; out vec4 o;
float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
// Water on the pane. x: thickness of a drop, y: how clean its path has wiped the glass.
vec2 runs(vec2 u,float s){
 vec2 g=vec2(4.6,1.25); u*=s; u.x+=u.y*uV*.35; vec2 q=u*g; float col=floor(q.x);
 q.y+=h1(col*3.7+s)*11.+uT*.035*(1.+h1(col)); vec2 id=floor(q),f=fract(q); vec3 n=h3(id+s*17.);
 if(n.z>(.36+.56*uRain)*uDamp) return vec2(0);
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
 float s=max(beads(u,15.,(.36+.28*uRain)*uDamp)*.9,beads(u+4.,31.,.5*uDamp)*.6);
 return vec2(max(max(sqrt(a.x),sqrt(b.x)*.8),sqrt(s)*.75*(1.-max(a.y,b.y))),max(a.y,b.y));}
void main(){ vec2 g=gl_FragCoord.xy/uSize*vec2(uWide,1.); g.y-=uSash*.94; o=vec4(wet(g),0,1); }`;

/** The compartment: wall, frame, lamp light, and the wet, fogged pane you can draw on. */
export const ROOM_FS = `#version 300 es
precision highp float;
uniform sampler2D uWorld,uRoom,uFinger,uWet;
uniform vec2 uCss; uniform float uDpr,uT,uSash,uFogAmt,uLamp,uNight,uFlash,uV,uDark;
uniform vec3 uView; uniform float uRain; uniform vec2 uPad; uniform vec4 uWin; uniform vec3 uLight,uSkyHor; uniform vec2 uLampPos; uniform float uStreet,uFrost;
out vec4 o;
float h1(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h3(i).x,h3(i+vec2(1,0)).x,f.x),mix(h3(i+vec2(0,1)).x,h3(i+vec2(1,1)).x,f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.;a*=.5;}return s;}
vec2 wet(vec2 g){return textureLod(uWet,vec2(g.x*(uWin.w-uWin.y)/(uWin.z-uWin.x),g.y),0.).rg;}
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
   vec2 w=wet(g); float wx=wet(g+e.xy).x,wy=wet(g+e.yx).x;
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
   // frost feathers in from the edges of the pane
   if(uFrost>.01){ float fe=fbm(sg*vec2(9.,9.)+fbm(sg*21.)*1.4),ice=smoothstep(.26,-.02,-ed+(.5-fe)*.42)*uFrost*(1.-fing*.9)*(.72+.28*n2(sg*190.)); c=mix(c,(uSkyHor*.6+uLight*.42)*(1.-uDark*.8),clamp(ice,0.,1.)*.74); }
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
 float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.02); c=mix(c,c*c*(3.-2.*c),.15);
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
