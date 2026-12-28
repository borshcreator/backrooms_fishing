// Необычные места между бассейнами. Каждое — свой кусочек шейдера, он собирается в фоне, пока до места ещё далеко.
// q: x от оси русла, y от берега, z вдоль зала (-17..17). dim: полуширина воды, высота, полуширина зала
(function (root) {
  'use strict';
  const T = {
    17: { name: 'Жёлтые комнаты', dim: [4.5, 3.2, 15], lc: [1.05, .95, .62], fog: [.40, .35, .19, .015], glsl: `
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.34,.30,.16);lp=vec3(1.15,1.02,.64);uw=vec3(.62,.60,.36);bd=vec3(.50,.42,.20);fg=vec4(.40,.35,.19,.015);dp=vec3(.16,.16,.06);}
float thMap(vec3 q,float sd){float ax=abs(q.x),z=q.z+(q.x<0.?2.6:0.)+sd*2.;
  float s=bx(vec3(ax-9.3,q.y-1.6,rp(z,6.6,2.)),vec3(2.5,1.75,.13));s=min(s,bx(vec3(ax-11.7,q.y-1.6,rp(z-3.3,6.6,2.)),vec3(.13,1.75,1.7)));
  s=min(s,b2(vec2(ax-6.9,rp(z-3.3,13.2,1.)),vec2(.32)));return s;}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){vec3 a=abs(n);gB=vec3(0);
  if(a.y>.7){if(n.y>0.){float k=vn(q.xz*9.)*.5+vn(q.xz*31.)*.5;al=vec3(.46,.38,.20)*(.75+.5*k)*mix(.55,1.,smoothstep(.3,.55,vn(q.xz*.7+3.)));gl=.12;}
    else{vec2 f=abs(fract(vec2(q.x,wz)/vec2(.625,1.2))-.5)*vec2(.625,1.2);al=vec3(.80,.77,.62)*(.85+.2*vn(vec2(q.x,wz)*14.));al*=mix(.45,1.,smoothstep(.0,.016,min(.3125-f.x,.6-f.y)));gl=.15;}}
  else{float u=a.x>a.z?wz:q.x,st=smoothstep(.40,.46,abs(fract(u*2.6)-.5));float ch=smoothstep(.10,.03,abs(fract(q.y*2.2+abs(fract(u*2.6+.5)-.5)*1.1)-.5));
    al=mix(vec3(.72,.60,.24),vec3(.60,.49,.17),st*.8);al=mix(al,vec3(.82,.72,.36),ch*.55*(1.-st));al*=mix(.72,1.05,vn(vec2(u*.6,q.y*.8)));gl=.18;if(q.y<.13){al=vec3(.55,.46,.26);gl=.4;}}}` },
    18: { name: 'Пустой супермаркет', dim: [5, 5.5, 16], lc: [1.02, 1.05, 1.03], fog: [.60, .66, .66, .009], glsl: `
#define NOPAN
#define THL
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.36,.38,.38);lp=vec3(1.1,1.14,1.1);bd=vec3(.75,.12,.10);fg=vec4(.60,.66,.66,.009);dp=vec3(.16,.44,.48);}
float shelf(vec3 q){float ax=abs(q.x),x=ax-clamp(floor((ax-8.)/3.5+.5),0.,2.)*3.5-8.,z=abs(q.z)-8.3;float d=bx(vec3(x,q.y-1.05,z),vec3(.42,1.05,6.3));
  if(d<.4){float y=fract(q.y*1.9)-.5;d=max(d,-bx(vec3(abs(x)-.42,y/1.9,z),vec3(.24,.20,6.2)));vec2 c=floor(vec2(q.z*4.2,q.y*1.9));float h=h1(c+floor(ax));float w=.11+.05*h1(c+7.);
    d=min(d,max(bx(vec3(abs(x)-.16-.10*h,(fract(q.y*1.9)-.12-.30*w*4.)/1.9,(fract(q.z*4.2)-.5)/4.2),vec3(.13,w,.095)),max(abs(z)-6.15,q.y-2.08))*.8);}return d;}
float thMap(vec3 q,float sd){float ax=abs(q.x),s=shelf(q);s=min(s,bx(vec3(ax-8.,q.y-4.25,rp(q.z,11.,1.)),vec3(1.1,.34,.03)));s=min(s,length(vec2(ax-8.,rp(q.z,11.,1.)))>.0?max(length(vec2(abs(ax-8.)-.9,rp(q.z,11.,1.)))-.012,4.5-q.y):s);
  vec3 v=vec3(ax-6.3,q.y,rp(q.z-4.,16.,1.));s=min(s,max(bx(v-vec3(0,.62,0),vec3(.27,.26,.42)),-bx(v-vec3(0,.70,0),vec3(.245,.26,.395))));s=min(s,b2(vec2(abs(v.x)-.22,abs(v.z)-.34),vec2(.012))>.0?max(b2(vec2(abs(v.x)-.22,abs(v.z)-.34),vec2(.012)),v.y-.5):s);return s;}
vec3 thLight(vec3 q,vec3 n,vec3 p,vec3 n0,vec3 lp){vec3 L=vec3(0);for(int i=0;i<2;i++){float x=(floor(q.x/4.2)+float(i))*4.2;vec2 v=vec2(x-q.x,5.4-q.y);float d2=dot(v,v)+.4;vec3 d=vec3(v/sqrt(d2),0);float k=max(dot(n,d),0.);if(gP&&i==0&&k>.05)k*=.35+.65*shd(p+n0*.06,normalize(vec3(d.xy,.25)),4.);L+=lp*(k*1.9+.10)/(d2*.16+.8);}return L;}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){vec3 a=abs(n);float ax=abs(q.x);gB=vec3(0);
  if(n.y>.7&&q.y<.03){vec2 f=abs(fract(vec2(q.x,wz)/.6)-.5);al=vec3(.82,.82,.78)*(.9+.12*h1(floor(vec2(q.x,wz)/.6)))*mix(.7,1.,smoothstep(.0,.012,.5-max(f.x,f.y)));al*=.92+.1*step(.55,vn(vec2(q.x,wz)*40.));gl=1.25;return;}
  if(q.y>5.4){al=vec3(.20,.21,.22);gl=.1;float x=abs(rp(q.x,4.2,4.));if(x<.09)em=vec3(5.2,5.5,5.3);return;}
  if(ax<15.8&&abs(q.z)<17.){if(q.y>3.8){float r=h1(vec2(floor(q.z/11.+.5),sign(q.x)));al=r<.5?vec3(.75,.08,.07):vec3(.06,.30,.55);if(abs(fract(q.x*2.)-.5)<.32&&abs(q.y-4.25)<.09&&h1(floor(vec2(q.x*9.,3.)))>.25)al=vec3(.95);gl=.5;return;}
    vec2 c=floor(vec2(q.z*4.2,q.y*1.9));float h=h1(c+floor(ax)+3.),fy=fract(q.y*1.9);if(q.y<2.12&&ax>7.){if(fy<.10){al=vec3(.88);if(a.x>.7&&fract(q.z*4.2)<.7&&fract(q.z*4.2)>.3)al=vec3(.98,.86,.15);gl=.5;}
      else{float g=h1(floor(vec2(q.z*1.05,q.y*1.9))+floor(ax));al=g<.2?vec3(.62,.07,.05):g<.38?vec3(.85,.62,.12):g<.52?vec3(.10,.26,.52):g<.66?vec3(.14,.38,.16):g<.82?vec3(.86,.84,.78):vec3(.45,.22,.10);al=mix(al,vec3(h,h1(c+4.),h1(c+6.)),.16)*(.75+.4*h);al*=mix(1.,.35,step(.42,abs(fract(q.z*4.2)-.5)));if(abs(fy-.38)<.09)al=mix(al,vec3(.97),.7);gl=.7;}}else{al=vec3(.62,.64,.65);gl=1.1;}return;}
  al=q.y<1.?vec3(.62,.10,.09):vec3(.86,.86,.82);gl=.4;}` },
    19: { name: 'Подземная парковка', dim: [5, 3.1, 16], lc: [.78, .80, .74], fog: [.17, .18, .165, .018], glsl: `
#define NOPAN
#define THL
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.10,.105,.10);lp=vec3(1.0,1.06,.95);uw=vec3(.34,.40,.38);bd=vec3(.70,.55,.05);fg=vec4(.17,.18,.165,.018);dp=vec3(.04,.09,.09);}
float carH(vec3 q,float sd){return h1(vec2(clamp(floor(q.z/3.3+.5),-4.,4.),sign(q.x)*3.+floor(sd*20.)));}
float car(vec3 v){float d=bx(v-vec3(0,.62,0),vec3(2.0,.24,.78))-.10;float c=bx(v-vec3(.15+(v.y-1.)*.0,1.12,0),vec3(1.05-.55*max(v.y-.9,0.),.26,.66))-.07;d=smin(d,c,.08);
  vec3 w=vec3(abs(v.x)-1.25,v.y-.34,abs(v.z)-.78);d=max(d,-(max(length(w.xy)-.38,-w.z-.2)));return min(d,max(length(w.xy)-.32,abs(w.z)-.10));}
float thMap(vec3 q,float sd){float ax=abs(q.x),z=rp(q.z,3.3,4.);float s=b2(vec2(ax-7.2,rp(q.z-4.,8.,2.)),vec2(.36))-.02;
  if(carH(q,sd)<.56)s=min(s,car(vec3(ax-12.2,q.y,z)));else s=min(s,max(1.65-abs(z),.3)+max(0.,9.6-ax));
  s=min(s,bx(vec3(ax-14.7,q.y-.07,z),vec3(.12,.07,.8)));s=min(s,length(vec2(ax-9.,q.y-2.75))-.09);s=min(s,length(vec2(ax-9.4,q.y-2.82))-.05);return s;}
vec3 thLight(vec3 q,vec3 n,vec3 p,vec3 n0,vec3 lp){vec3 L=vec3(0);for(int i=0;i<2;i++){float z=(floor(q.z/8.)+float(i))*8.;float x=q.x<0.?-7.9:7.9;vec3 v=vec3(x+clamp(q.x-x,-1.,1.)*0.,2.95,z)-q;float d2=dot(v,v)+.4;v/=sqrt(d2);float k=max(dot(n,v),0.);if(gP&&k>.03)k*=shd(p+n0*.06,vec3(v.xy,-v.z),sqrt(d2));float f=flick(vec2(z,x));L+=lp*f*(k*3.4+.10)/(d2*.20+.8);}return L;}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){vec3 a=abs(n);float ax=abs(q.x),z=rp(q.z,3.3,4.);gB=vec3(0);
  float k=vn(vec2(q.x+q.y,wz)*1.3)*.6+vn(vec2(q.x+q.y*2.,wz)*7.)*.4;al=vec3(.44,.44,.42)*(.65+.55*k);gl=.2;
  if(n.y>.7&&q.y<.03){float l=abs(abs(z)-1.65);if(l<.06&&ax>9.6&&ax<14.6)al=mix(al,vec3(.85),.8*step(.25,k));al*=mix(.55,1.,smoothstep(.35,.6,vn(vec2(q.x,wz)*.8)));gl=mix(1.1,.3,smoothstep(.35,.55,vn(vec2(q.x,wz)*.8)));return;}
  if(q.y>3.02){if(abs(rp(q.z,8.,2.))<.09&&abs(ax-7.9)<.75)em=vec3(4.6,5.,4.5)*flick(vec2(floor(q.z/8.+.5)*8.,sign(q.x)*7.9));return;}
  if(abs(ax-7.2)<.45&&abs(rp(q.z-4.,8.,2.))<.45){if(q.y<1.25)al=fract((q.y+q.x+q.z)*1.4)>.5?vec3(.80,.60,.04):vec3(.05);return;}
  if(ax>9.8&&ax<14.45&&q.y<1.6&&carH(q,sd)<.56){float h=carH(q,sd)*1.78;vec3 v=vec3(ax-12.2,q.y,z);vec3 w=vec3(abs(v.x)-1.25,v.y-.34,abs(v.z)-.78);if(length(w.xy)<.345){al=length(w.xy)<.18?vec3(.5):vec3(.02);gl=.3;return;}
    al=h<.25?vec3(.55,.05,.05):h<.45?vec3(.75):h<.65?vec3(.06,.12,.28):h<.82?vec3(.03):vec3(.30,.34,.30);gl=1.5;if(v.y>.93&&v.y<1.33&&(a.x>.35||a.z>.5)){al=vec3(.02,.025,.03);gl=2.;}
    if(v.x<-2.0&&abs(abs(v.z)-.55)<.17&&abs(v.y-.68)<.07){al=vec3(.5,.02,.02);if(h>.7)em=vec3(2.2,.08,.05);}al*=.8+.25*k;return;}
  if(q.y>2.6)al*=.6;}` },
    20: { name: 'Коридор отеля', dim: [3.8, 3.3, 7.4], lc: [.92, .72, .50], fog: [.20, .125, .08, .018], glsl: `
#define NOPAN
#define THL
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.13,.095,.065);lp=vec3(1.25,.82,.45);uw=vec3(.42,.46,.36);bd=vec3(.42,.28,.12);fg=vec4(.20,.125,.08,.018);dp=vec3(.06,.08,.05);}
float thMap(vec3 q,float sd){float ax=abs(q.x),z=rp(q.z,4.2,3.);float s=max(7.34-ax,0.)+.0;s=bx(vec3(ax-7.42,q.y-1.08,z),vec3(.10,1.10,.60));s=max(s,-bx(vec3(ax-7.30,q.y-1.05,z),vec3(.08,1.05,.50)));
  s=min(s,length(vec3(ax-7.05,q.y-1.05,z-.38))-.045);float w=rp(q.z-2.1,4.2,4.);s=min(s,length(vec3(ax-7.18,(q.y-1.95)*.8,w))-.13);s=min(s,bx(vec3(ax-7.36,q.y-1.75,w),vec3(.05,.16,.05)));
  s=min(s,bx(vec3(ax-7.38,q.y-.98,q.z),vec3(.07,.035,17.)));s=min(s,bx(vec3(ax-7.36,q.y-3.18,q.z),vec3(.12,.10,17.)));
  vec3 v=vec3(ax-6.7,q.y,rp(q.z-6.3,12.6,1.));s=min(s,bx(v-vec3(0,.38,0),vec3(.28,.38,.36))-.02);s=min(s,length((v-vec3(0,1.12,0))/vec3(1.,1.25,1.))-.26);return s;}
vec3 thLight(vec3 q,vec3 n,vec3 p,vec3 n0,vec3 lp){vec3 L=vec3(0);float sx=q.x<0.?-1.:1.;for(int i=0;i<4;i++){float z=(floor((q.z-2.1)/4.2)+float(i&1))*4.2+2.1,x=(i<2?sx:-sx)*7.0;vec3 v=vec3(x,1.95,z)-q;float d2=dot(v,v)+.12;v/=sqrt(d2);float k=max(dot(n,v),0.);if(gP&&i==0&&k>.03&&d2>.9)k*=shd(p+n0*.06,vec3(v.xy,-v.z),sqrt(d2));L+=lp*(k*1.7+.09)/(d2*.34+.5);}return L;}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){vec3 a=abs(n);float ax=abs(q.x),z=rp(q.z,4.2,3.),w=rp(q.z-2.1,4.2,4.);gB=vec3(0);gl=.2;
  if(n.y>.7&&q.y<.03){vec2 g=vec2(q.x,wz)*1.15,c=fract(g)-.5,d=fract(g+.5)-.5;float r=length(c),k=vn(vec2(q.x,wz)*22.);al=vec3(.36,.045,.05);al=mix(al,vec3(.62,.42,.12),smoothstep(.03,.0,abs(r-.36))+smoothstep(.03,0.,abs(abs(d.x)+abs(d.y)-.24)));if(r<.16)al=vec3(.09,.12,.20);if(ax<4.35)al=vec3(.50,.33,.09);al*=.75+.45*k;gl=.08;return;}
  if(q.y>3.2){al=vec3(.72,.66,.54);return;}
  if(ax>6.85&&ax<7.33&&abs(q.y-1.95)<.2&&abs(w)<.16){em=vec3(5.,3.1,1.5);al=vec3(1.,.8,.5);return;}
  if(ax<7.02&&abs(q.z)<17.){if(q.y>.8){em=vec3(.9,.55,.26);al=vec3(.9,.7,.45);}else al=vec3(.20,.09,.04);gl=.8;return;}
  if(ax>7.&&abs(z)<.61&&q.y<2.2){float g=vn(vec2(z*3.,q.y*22.));al=vec3(.30,.13,.055)*(.75+.4*g);gl=.7;if(abs(z)<.5&&q.y<2.1){vec2 e=abs(vec2(z,abs(q.y-1.05)-.5))-vec2(.32,.36);if(abs(max(e.x,e.y))<.018)al*=.4;if(length(vec2(z,q.y-1.62))<.075)al=vec3(.85,.65,.22);}else al*=.65;if(length(vec2(z-.38,q.y-1.05))<.06){al=vec3(.9,.66,.2);gl=1.8;}return;}
  if(q.y<.96){float u=a.x>a.z?wz:q.x;al=vec3(.24,.105,.045)*(.75+.4*vn(vec2(u*2.,q.y*19.)));vec2 e=abs(vec2(fract(u/1.05)-.5,(q.y-.50)/1.05))-vec2(.38,.28);if(abs(max(e.x,e.y))<.016)al*=.4;gl=.7;return;}
  if(q.y<1.04||q.y>3.05){al=vec3(.34,.16,.07);gl=.9;return;}
  float u=a.x>a.z?wz:q.x;vec2 g=fract(vec2(u*1.7,q.y*1.7+.5*floor(mod(u*1.7,2.))))-.5;float r=length(g*vec2(1.3,1.)),m=smoothstep(.05,.0,abs(r-.30-.06*sin(atan(g.y,g.x)*4.)));al=mix(vec3(.10,.17,.13),vec3(.34,.33,.17),m*.7+.35*smoothstep(.12,.08,r));al*=.85+.2*vn(vec2(u,q.y)*2.);}` },
    21: { name: 'Детская площадка', dim: [6, 8, 15], lc: [1.05, 1.02, .98], fog: [.70, .74, .80, .008], glsl: `
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.42,.42,.44);lp=vec3(1.12,1.06,.98);bd=vec3(.95,.45,.10);fg=vec4(.70,.74,.80,.008);dp=vec3(.14,.48,.60);}
vec3 pc(float i){i=mod(i,5.);return i<1.?vec3(.90,.13,.10):i<2.?vec3(.98,.68,.05):i<3.?vec3(.08,.50,.20):i<4.?vec3(.06,.34,.80):vec3(.62,.20,.66);}
float thMap(vec3 q,float sd){float ax=abs(q.x),z=rp(q.z,11.,1.);vec3 v=vec3(ax-10.6,q.y,z);float r=length(v.xz);
  float s=max(abs(r-1.35)-.10,abs(v.y-1.9)-1.9);s=max(s,-max(b2(vec2(v.z,v.y-.75),vec2(.5,.75)),0.5-abs(v.x)));s=max(s,-(length(vec2(v.z,v.y-2.6))-.42));
  s=min(s,max((r-1.75*(5.5-v.y)/1.75)*.7,3.75-v.y));s=min(s,length(v-vec3(0,5.62,0))-.17);
  float w=rp(q.z-5.5,11.,1.);vec2 e=vec2(length(vec2(w,q.y)),ax-9.2);s=min(s,b2(vec2(e.x-3.,e.y),vec2(.62,.32))-.04);
  float x=ax-7.35,k=rp(q.z,3.4,4.),h=.28+.28*h1(vec2(floor(q.z/3.4+.5),sign(q.x)));s=min(s,bx(vec3(x,q.y-h,k),vec3(.42,h,.46))-.05);
  vec3 b=vec3(ax-12.8,q.y-.55,rp(q.z-3.,7.,2.));s=min(s,length(b)-.55);return s*.85;}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){float ax=abs(q.x),z=rp(q.z,11.,1.),id=floor(q.z/11.+.5)+(q.x<0.?2.:0.);gB=vec3(0);vec3 v=vec3(ax-10.6,q.y,z);gl=.55;
  if(n.y>.7&&q.y<.03){vec2 g=vec2(q.x,wz)/1.05,c=floor(g),f=fract(g)-.5;al=mix(pc(c.x+c.y*2.+20.),vec3(.8),.18);vec2 e=.5-abs(f);float t=min(e.x+.03*sin(g.y*37.7),e.y+.03*sin(g.x*37.7));al*=mix(.5,1.,smoothstep(.0,.03,t))*(.9+.15*vn(g*30.));gl=.2;return;}
  if(ax>14.8||abs(q.z)>17.1){float y=q.y/8.,u=ax>14.8?wz:q.x;al=mix(vec3(.45,.75,.95),vec3(.80,.90,.97),smoothstep(.3,.9,vn(vec2(u*.5,q.y*.9))));float h=.13+.05*sin(u*.7)+.03*sin(u*1.9);if(y<h)al=vec3(.25,.62,.22);float r=length(vec2(rp(u,9.,99.),q.y-.6));if(r<3.4&&r>2.2&&y>h)al=pc(floor((r-2.2)*4.2));gl=.3;return;}
  if(q.y>7.9){al=vec3(.9);return;}
  float r=length(v.xz);if(r<1.9&&q.y>.02){al=q.y>3.76?(q.y>5.4?vec3(.95,.8,.1):pc(id+1.)*mix(.8,1.1,step(.5,fract(atan(v.z,v.x)*1.9099)))):pc(id+3.)*mix(1.,.86,step(.88,fract(q.y*1.6)));return;}
  float w=length(vec2(rp(q.z-5.5,11.,1.),q.y));if(abs(ax-9.2)<.4&&w>2.2&&w<3.8){al=pc(floor((w-2.36)*4.));return;}
  if(ax<7.9)al=pc(floor(q.z/3.4+.5)+20.+(q.x<0.?1.:0.));else if(length(vec3(ax-12.8,q.y-.55,rp(q.z-3.,7.,2.)))<.62)al=mod(floor(atan(rp(q.z-3.,7.,2.),ax-12.8)*.9549+3.),2.)>.5?pc(id+2.):vec3(.95);}` },
    22: { name: 'Станция метро', dim: [4, 5.6, 13], lc: [.96, 1.0, .98], fog: [.42, .47, .46, .011], glsl: `
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.23,.25,.25);lp=vec3(1.0,1.06,1.0);uw=vec3(.42,.58,.56);bd=vec3(.85,.62,.05);fg=vec4(.42,.47,.46,.011);dp=vec3(.06,.20,.20);}
float thMap(vec3 q,float sd){float ax=abs(q.x),s=max(length(vec2(ax-6.6,rp(q.z-3.,6.,2.)))-.38,-1.);s=min(s,max(length(vec2(ax-6.6,rp(q.z-3.,6.,2.)))-.38-.55*max(0.,(q.y-4.6)),4.5-q.y)*.7);
  if(q.x>0.){vec3 v=vec3(q.x-10.6,q.y-1.75,q.z);float z=abs(abs(v.z)-8.6);float d=b2(vec2(length(max(abs(v.xy)-vec2(1.0,1.2),0.))+min(max(abs(v.x)-1.0,abs(v.y)-1.2),0.)-.42,z-8.3),vec2(0.));d=max(length(max(abs(v.xy)-vec2(1.0,1.2),0.))+min(max(abs(v.x)-1.0,abs(v.y)-1.2),0.)-.42,z-8.3);s=min(s,d);}
  else{vec3 v=vec3(q.x+10.8,q.y,rp(q.z,7.,2.));s=min(s,bx(v-vec3(0,.46,0),vec3(.30,.05,1.3))-.02);s=min(s,bx(vec3(v.x,v.y-.22,abs(v.z)-1.),vec3(.22,.22,.05)));s=min(s,bx(v-vec3(-.32,.85,0),vec3(.04,.28,1.3))-.02);}
  s=min(s,bx(vec3(q.x,q.y-4.1,rp(q.z-3.,12.,1.)-1.),vec3(2.,.32,.06)));return s;}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){vec3 a=abs(n);float ax=abs(q.x);
  if(n.y>.7&&q.y<.03){vec2 f=abs(fract(vec2(q.x,wz)/.9)-.5);float k=vn(vec2(q.x,wz)*3.)*.6+vn(vec2(q.x,wz)*18.)*.4;al=vec3(.44,.42,.40)*(.7+.5*k)*mix(.6,1.,smoothstep(.0,.008,.5-max(f.x,f.y)));if(ax>4.5&&ax<4.95){al=vec3(.88,.66,.06);vec2 d=fract(vec2(q.x,wz)*9.)-.5;if(length(d)<.28)al*=1.15;else al*=.85;}gl=1.05;return;}
  if(ax<2.1&&q.y>3.7&&q.y<4.5&&a.z>.5){al=vec3(.02,.05,.10);em=vec3(.01,.03,.06);vec2 g=vec2(q.x*sign(n.z),q.y-4.1);if(abs(g.y)<.12&&g.x>-.9&&g.x<1.6&&h1(floor(vec2(g.x*6.5,2.)))>.2&&h1(floor(g*vec2(26.,22.)))>.42)em=vec3(1.7,1.7,1.6);if(abs(length(g-vec2(-1.45,0))-.17)<.05)em=vec3(2.2,.15,.10);return;}
  if(abs(ax-6.6)<1.1&&length(vec2(ax-6.6,rp(q.z-3.,6.,2.)))<1.1&&q.y>.02&&q.y<5.5){al=vec3(.74,.76,.72);gB=vec3(0);if(q.y>1.3&&q.y<1.65)al=vec3(.05,.34,.30);gl=.9;return;}
  if(q.x>8.9&&q.x<12.2&&abs(q.z)<17.){gB=vec3(0);float zc=abs(q.z)-8.6;al=vec3(.70,.72,.73);gl=1.5;if(q.y<1.15)al=vec3(.06,.26,.22);if(q.y>2.85)al=vec3(.5,.52,.53);float d=rp(zc,5.4,1.);if(a.x>.6){if(abs(d)<.72&&q.y<2.75){al=vec3(.60,.10,.08);if(abs(d)<.025)al=vec3(.03);if(q.y>1.45&&q.y<2.5&&abs(abs(d)-.36)<.24){al=vec3(.02);em=vec3(1.25,1.12,.80);}}
      else if(q.y>1.45&&q.y<2.5&&abs(rp(zc-2.7,5.4,1.))<1.65&&abs(fract((zc-2.7)/1.1+.5)-.5)<.44){al=vec3(.02);em=vec3(1.25,1.12,.80)*(.7+.4*vn(vec2(zc*2.,q.y*2.)));if(h1(vec2(floor(zc/1.1),floor(sd*50.)))>.86&&length(vec2(rp(zc-.55,1.1,99.),(q.y-1.75)*.8))<.24)em=vec3(.015);}}return;}
  if(q.x<-9.8&&ax<11.6&&q.y<1.3&&q.y>.02){al=vec3(.36,.19,.08)*(.8+.4*vn(vec2(q.z*2.,q.x*20.+q.y*20.)));gl=.7;gB=vec3(0);return;}
  if(q.y>5.5){al=vec3(.62,.64,.62);return;}
  if(q.y>2.2&&q.y<2.75){al=vec3(.05,.34,.30);}}` },
    23: { name: 'Библиотека', dim: [4.5, 9.5, 13], lc: [.95, .74, .50], fog: [.155, .105, .065, .015], glsl: `
#define NOPAN
#define THL
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.11,.085,.06);lp=vec3(1.25,.85,.48);uw=vec3(.34,.42,.36);bd=vec3(.30,.17,.08);fg=vec4(.155,.105,.065,.015);dp=vec3(.04,.07,.05);}
float thMap(vec3 q,float sd){float ax=abs(q.x),z=rp(q.z,4.2,3.);float s=bx(vec3(ax-9.6,q.y-1.85,z),vec3(2.2,1.85,.34));if(s<.3){float y=abs(fract(q.y/.46)-.5)*.46;s=max(s,-bx(vec3(ax-9.6,(fract(q.y/.46)-.5)*.46,abs(z)-.34),vec3(2.12,.205,.10)));
    float c=floor(ax/.075);float h=h1(vec2(c,floor(q.y/.46))+floor(q.z/4.2+.5)*7.);s=min(s,max(bx(vec3((fract(ax/.075)-.5)*.075,(fract(q.y/.46)-.05-.36-.05*h)*.46,abs(z)-.20),vec3(.033,.14+.04*h,.10)),bx(vec3(ax-9.6,q.y-1.85,z),vec3(2.1,1.8,.33)))*.8);}
  s=min(s,bx(vec3(ax-11.3,q.y-4.35,q.z),vec3(1.8,.11,17.)));s=min(s,length(vec2(ax-9.6,q.y-5.35))-.045);s=min(s,max(length(vec2(ax-9.6,rp(q.z,.35,99.)))-.022,abs(q.y-4.9)-.46));s=min(s,length(vec2(ax-9.7,rp(q.z-2.1,8.4,2.)))-.10);
  s=min(s,bx(vec3(ax-12.75,q.y-6.9,q.z),vec3(.12,2.3,17.)));vec3 v=vec3(ax-7.15,q.y-2.55,z);s=min(s,length(v)-.13);
  vec3 t=vec3(ax-6.3,q.y,rp(q.z-2.1,8.4,1.));s=min(s,bx(t-vec3(0,.76,0),vec3(.42,.035,.9)));s=min(s,b2(vec2(abs(t.x)-.36,abs(t.z)-.82),vec2(.03))>0.?max(b2(vec2(abs(t.x)-.36,abs(t.z)-.82),vec2(.03)),t.y-.75):s);s=min(s,max(length(vec2((t.y-1.16)*1.2,t.x))-.10,abs(t.z)-.20));s=min(s,length(vec3(t.x,(t.y-.98)*.5,t.z))-.05);return s;}
vec3 thLight(vec3 q,vec3 n,vec3 p,vec3 n0,vec3 lp){vec3 L=vec3(0);float sx=q.x<0.?-1.:1.;for(int i=0;i<4;i++){float z=(floor(q.z/4.2)+float(i&1))*4.2;vec3 v=vec3((i<2?sx:-sx)*7.0,2.5,z)-q;float d2=dot(v,v)+.2;v/=sqrt(d2);float k=max(dot(n,v),0.);if(gP&&i<2&&k>.03&&d2>.9)k*=shd(p+n0*.06,vec3(v.xy,-v.z),sqrt(d2));L+=lp*(k*2.0+.08)/(d2*.26+.6);}
  vec3 v=vec3(0,9.,q.z)-q;L+=lp*.55*max(dot(n,normalize(v)),0.)*smoothstep(11.,4.,length(v));return L;}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){vec3 a=abs(n);float ax=abs(q.x),z=rp(q.z,4.2,3.);gB=vec3(0);gl=.5;vec3 wd=vec3(.23,.115,.05);
  if(n.y>.7&&q.y<.03){float b=floor(q.x/.16);al=wd*(.9+.5*h1(vec2(b,floor(wz/1.7+h1(vec2(b,3.))))))*(.75+.4*vn(vec2(q.x*30.,wz*1.6)))*mix(.5,1.,smoothstep(.0,.05,.5-abs(fract(q.x/.16)-.5)));if(ax>5.2&&ax<7.3){vec2 g=fract(vec2(q.x,wz)*1.4)-.5;al=mix(vec3(.26,.04,.04),vec3(.50,.32,.10),smoothstep(.05,0.,abs(abs(g.x)+abs(g.y)-.3)))*(.75+.4*vn(vec2(q.x,wz)*25.));gl=.08;}return;}
  if(length(vec3(ax-7.15,q.y-2.55,z))<.16){em=vec3(5.2,3.4,1.6);return;}
  vec3 t=vec3(ax-6.3,q.y,rp(q.z-2.1,8.4,1.));if(abs(t.x)<.5&&abs(t.z)<1.&&q.y<1.4){if(q.y>1.03&&q.y<1.3&&abs(t.z)<.22){al=vec3(.03,.32,.14);em=vec3(.05,.55,.22)+(n.y<-.2?vec3(2.5,2.,1.1):vec3(0));}else al=q.y>.85?vec3(.7,.5,.15):wd;gl=.9;return;}
  bool wall=ax>12.5&&q.y>4.5&&q.y<9.2,sh=ax<11.9&&ax>7.35&&q.y<3.72&&abs(z)<.4&&a.y<.9;
  if(sh||wall){float u=wall?wz:ax,fy=fract(q.y/.46);vec2 c=vec2(floor(u/.075),floor(q.y/.46)+(wall?40.:floor(q.z/4.2+.5)*7.));float h=h1(c),h2=h1(c+13.);if(fy>.06&&fy<.9&&(wall||a.x<.5)){al=h<.28?vec3(.28,.05,.04):h<.5?vec3(.06,.12,.09):h<.7?vec3(.08,.09,.20):h<.88?vec3(.30,.18,.07):vec3(.62,.56,.42);al*=mix(1.,.3,smoothstep(.30,.48,abs(fract(u/.075)-.5)));if(abs(fy-.62-.1*h2)<.022)al=vec3(.70,.52,.20);if(wall&&fy>.72+.16*h2)al*=.08;gl=.6;return;}}
  if(q.y>9.4){al=vec3(.30,.22,.15);vec2 f=abs(fract(vec2(q.x,wz)/2.4)-.5);if(max(f.x,f.y)>.44)al=wd*.7;return;}
  al=wd*(.75+.45*vn(vec2((a.x>a.z?wz:q.x)*3.,q.y*24.)));gl=.8;if(length(vec2(ax-9.6,q.y-5.35))<.07||ax<9.66&&q.y>4.45&&q.y<5.36&&ax>9.55){al=vec3(.62,.44,.15);gl=1.4;}}` },
    24: { name: 'Ночная заправка', dim: [6, 13, 16], lc: [.72, .76, .80], fog: [.012, .018, .034, .012], glsl: `
#define NOPAN
#define THL
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.020,.026,.042);lp=vec3(1.15,1.2,1.12);uw=vec3(.22,.30,.34);bd=vec3(.40,.40,.38);fg=vec4(.012,.018,.034,.012);dp=vec3(.008,.02,.035);}
float thMap(vec3 q,float sd){float s=1e3;
  if(q.x>0.){vec3 v=vec3(q.x-10.6,q.y,q.z);s=bx(v-vec3(0,4.75,0),vec3(3.2,.30,6.6))-.04;s=min(s,bx(vec3(v.x,v.y-2.3,abs(v.z)-3.8),vec3(.16,2.3,.16)));s=min(s,bx(vec3(v.x,v.y-.08,rp(v.z,3.8,1.)),vec3(.55,.08,1.2))-.02);s=min(s,bx(vec3(v.x,v.y-.95,rp(v.z,3.8,1.)-.0*v.z),vec3(.26,.80,.42))-.03);
    s=min(s,bx(v-vec3(4.7,1.7,0),vec3(.9,1.7,6.)));vec3 g=v-vec3(-3.3,0,-11.5);s=min(s,length(g.xz)>.0?max(length(vec2(g.x,abs(g.z)-.6))-.07,g.y-4.2):s);s=min(s,bx(g-vec3(0,5.1,0),vec3(.14,1.05,.95))-.03);}
  else{float z=rp(q.z-4.,12.,1.);vec3 v=vec3(q.x+9.8,q.y,z);s=max(length(v.xz)-.13+.004*v.y,v.y-8.2);s=min(s,bx(v-vec3(0,7.5,0),vec3(1.2,.06,.06)));float w=q.y-7.5+.55-.0137*z*z*1.;s=min(s,max(length(vec2(abs(abs(q.x+9.8)-.6)-.5,q.y-7.62+.45*(1.-pow(abs(rp(q.z-10.,12.,2.))/6.,2.))))-.014,-1.)*.8);
    float h=.18*vn(vec2(q.x,q.z)*1.1)+.10*vn(vec2(q.x,q.z)*5.);s=min(s,max(q.y-h*smoothstep(6.1,8.,-q.x),q.x+6.)*.7);}
  return s;}
vec3 thLight(vec3 q,vec3 n,vec3 p,vec3 n0,vec3 lp){vec3 c=vec3(10.6+clamp(q.x-10.6,-2.8,2.8),4.4,clamp(q.z,-6.,6.));vec3 v=c-q;float d2=dot(v,v)+.5;v/=sqrt(d2);float k=max(dot(n,v),0.)*(q.y<4.4?smoothstep(-.15,.35,v.y):0.);if(gP&&k>.02)k*=shd(p+n0*.06,vec3(v.xy,-v.z),sqrt(d2));vec3 L=lp*(k*3.6+.04)/(d2*.085+.7);
  v=vec3(14.2,1.6,clamp(q.z,-5.,5.))-q;d2=dot(v,v)+.5;L+=vec3(1.2,1.0,.62)*max(dot(n,v/sqrt(d2)),0.)*1.3/(d2*.16+1.);v=vec3(7.,5.1,-11.5)-q;d2=dot(v,v)+.5;L+=vec3(1.4,.16,.08)*(max(dot(n,v/sqrt(d2)),0.)*1.6+.05)/(d2*.10+1.);
  return L+vec3(.05,.07,.12)*max(dot(n,normalize(vec3(-.5,.7,.35))),0.);}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){vec3 a=abs(n);float ax=abs(q.x);gB=vec3(0);gl=.3;
  if(ax>15.9||abs(q.z)>17.1||q.y>12.9){al=vec3(0);gl=0.;vec2 u=q.y>12.9?vec2(q.x,wz):vec2(ax>15.9?wz:q.x*1.7,q.y+40.);vec2 c=floor(u*1.5);float h=h1(c);em=vec3(.010,.015,.032)+vec3(.02,.016,.012)*smoothstep(6.,0.,q.y);if(h>.90&&(q.y>3.2)){float d=length(fract(u*1.5)-.5-(vec2(h1(c+3.),h1(c+5.))-.5)*.6);em+=vec3(1.5,1.5,1.7)*smoothstep(.05,.0,d)*(.4+3.*fract(h*37.));}
    if(q.y>12.9){float m=length(vec2(q.x+7.5,q.z-3.));em+=vec3(3.4,3.2,2.7)*smoothstep(1.25,1.2,m)*(.75+.3*vn(vec2(q.x,q.z)*2.3));em+=vec3(.12,.12,.11)*exp(-max(m-1.2,0.)*.9);}else if(q.y<2.4+1.3*vn(vec2(u.x*.25,2.))+.5*vn(vec2(u.x*1.3,5.)))em=vec3(.002,.003,.005);return;}
  if(q.x<0.){if(q.y>.45&&ax>8.4){al=vec3(.14,.09,.055);return;}if(q.y<.4){float k=vn(vec2(q.x,wz)*12.)*.5+vn(vec2(q.x*3.,wz)*30.)*.5;al=mix(vec3(.05,.10,.03),vec3(.16,.21,.07),k);gl=.05;}return;}
  if(n.y>.7&&q.y<.03){float k=vn(vec2(q.x,wz)*1.1),g=h1(floor(vec2(q.x,wz)*60.));al=vec3(.075)*(.7+.6*g);if(abs(q.x-7.0)<.05)al=vec3(.5);gl=mix(.4,1.9,smoothstep(.42,.6,k));if(k>.55)al*=.6;return;}
  vec3 v=vec3(q.x-10.6,q.y,q.z);vec3 g=v-vec3(-3.3,0,-11.5);
  if(abs(g.x)<.3&&abs(g.z)<1.1&&g.y>3.9){al=vec3(.8);em=vec3(1.5,.10,.06);if(a.x>.5){vec2 e=vec2(g.z,g.y-5.35);if(length(e-vec2(0,-.12))<.30||abs(e.x)<.30-(e.y-.05)*.62&&e.y>0.&&e.y<.52)em=vec3(2.6,2.5,2.3);if(g.y<4.55&&g.y>4.2&&h1(floor(vec2(g.z*6.,1.)))>.3)em=vec3(2.6,2.,.4);}return;}
  if(v.x>3.7){al=vec3(.55,.55,.52);if(a.x>.6&&q.y>.55&&q.y<2.9&&abs(q.z)<5.7&&abs(fract(q.z/1.9)-.5)<.46){al=vec3(.03);em=vec3(1.7,1.42,.92)*(.5+.6*vn(vec2(q.z*1.7,q.y*2.4)));if(q.y<1.5&&fract(q.y*2.6)<.7)em*=.35+.9*vec3(h1(floor(vec2(q.z*5.,q.y*2.6))),h1(floor(vec2(q.z*5.,q.y*2.6))+3.),h1(floor(vec2(q.z*5.,q.y*2.6))+6.));}else if(q.y>3.)al=vec3(.60,.07,.05);return;}
  if(q.y>4.4){al=vec3(.75);if(n.y<-.6){em=abs(abs(v.x)-1.5)<.55&&abs(rp(v.z,3.2,1.))<.55?vec3(6.5,6.8,6.3):vec3(.35);}else if(a.y<.5){al=vec3(.65,.06,.05);em=vec3(.55,.04,.03);if(abs(q.y-4.75)<.07)em=vec3(2.,2.,1.9);}return;}
  if(q.y<1.85&&abs(v.x)<.35){float z=rp(v.z,3.8,1.);al=q.y>1.25?vec3(.70,.08,.06):vec3(.72);if(a.x>.6&&q.y>1.32&&q.y<1.62&&abs(z)<.26){al=vec3(.02);em=vec3(.25,1.0,.45)*step(.45,h1(floor(vec2(z*24.,q.y*14.))));}gl=1.;return;}
  al=vec3(.55);}` },
    25: { name: 'Школьный коридор', dim: [4.2, 3.8, 11], lc: [1.0, 1.02, .98], fog: [.50, .55, .52, .011], glsl: `
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.28,.30,.28);lp=vec3(1.05,1.08,1.0);bd=vec3(.10,.28,.50);fg=vec4(.50,.55,.52,.011);dp=vec3(.10,.32,.36);}
float thMap(vec3 q,float sd){float ax=abs(q.x),dz=rp(q.z,11.,1.);float s=bx(vec3(ax-10.7,q.y-1.0,q.z),vec3(.34,1.0,17.));s=max(s,-bx(vec3(ax-10.4,q.y-1.,dz),vec3(.8,1.2,.95)));if(s<.2)s+=.012*smoothstep(.03,.0,abs(fract(q.z/.46)-.5)*.46-.0);
  s=min(s,bx(vec3(ax-10.95,q.y-1.05,dz),vec3(.06,1.05,.55)));
  vec3 v=vec3(ax-7.4,q.y,rp(q.z-2.75,2.75,5.));float h=h1(vec2(floor((q.z-2.75)/2.75+.5),sign(q.x)*2.+sd));if(h<.62){float c=cos((h-.3)*1.6),e=sin((h-.3)*1.6);v.xz=vec2(c*v.x-e*v.z,e*v.x+c*v.z);
    float d=bx(v-vec3(0,.74,0),vec3(.32,.025,.46));d=min(d,max(b2(vec2(abs(v.x)-.27,abs(v.z)-.40),vec2(.018)),v.y-.73));vec3 u=v-vec3(-.62,0,0);d=min(d,bx(u-vec3(0,.44,0),vec3(.20,.02,.20)));d=min(d,bx(u-vec3(-.20,.74,0),vec3(.018,.14,.20)));d=min(d,max(b2(vec2(abs(u.x)-.18,abs(u.z)-.18),vec2(.014)),u.y-(u.x<-.1?.85:.43)));s=min(s,d);}
  else s=min(s,max(1.375-abs(v.z),.25)+.1);
  s=min(s,bx(vec3(ax-10.85,q.y-2.6,rp(q.z-5.5,11.,1.)),vec3(.05,.42,1.5)));return s;}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){vec3 a=abs(n);float ax=abs(q.x),dz=rp(q.z,11.,1.);gB=vec3(0);
  if(n.y>.7&&q.y<.03){vec2 c=floor(vec2(q.x,wz)/.6),f=abs(fract(vec2(q.x,wz)/.6)-.5);al=mod(c.x+c.y,2.)>.5?vec3(.78,.77,.70):vec3(.13,.20,.19);al*=(.85+.2*vn(vec2(q.x,wz)*2.3))*mix(.7,1.,smoothstep(.0,.008,.5-max(f.x,f.y)));gl=1.35;return;}
  if(q.y>3.7){vec2 f=abs(fract(vec2(q.x,wz)/.6)-.5);al=vec3(.78)*(.85+.2*vn(vec2(q.x,wz)*16.))*mix(.5,1.,smoothstep(.0,.02,.5-max(f.x,f.y)));gl=.1;return;}
  if(ax<8.6&&q.y>.02){al=q.y>.71&&q.y<.78?vec3(.62,.42,.20):q.y>.41&&a.y+a.x>.3&&q.y<.95?vec3(.10,.26,.46):vec3(.38,.40,.42);gl=.7;return;}
  if(ax>10.2&&abs(dz)<.62&&q.y<2.12){al=vec3(.44,.24,.10)*(.8+.3*vn(vec2(q.z*3.,q.y*20.)));if(abs(dz)<.16&&abs(q.y-1.6)<.30){al=vec3(.03);em=vec3(.75,.80,.70);}if(length(vec2(dz-.44,q.y-1.))<.05)al=vec3(.8);gl=.7;return;}
  if(ax>10.2&&q.y<2.02&&a.y<.7){float i=floor(q.z/.46),u=fract(q.z/.46)-.5;al=(q.x<0.?vec3(.78,.32,.06):vec3(.07,.30,.52))*(.9+.14*h1(vec2(i,3.)))*mix(.9,1.,vn(vec2(q.z*3.,q.y*2.)));if(abs(u)>.47||q.y<.08||abs(q.y-1.98)<.02)al*=.35;if(abs(u)<.28&&(abs(q.y-1.72)<.13||abs(q.y-.32)<.10)&&fract(q.y*26.)<.4)al*=.25;if(abs(u-.30)<.05&&abs(q.y-1.05)<.09)al=vec3(.65);if(h1(vec2(i,9.))>.88&&length(vec2(u*.46,q.y-1.42))<.07)al=vec3(.95,.85,.2);gl=.95;return;}
  if(ax>10.75&&abs(rp(q.z-5.5,11.,1.))<1.52&&abs(q.y-2.6)<.44){vec2 u=vec2(rp(q.z-5.5,11.,1.),q.y-2.6);al=vec3(.46,.30,.14)*(.8+.3*vn(u*30.));if(max(abs(u.x)-1.42,abs(u.y)-.34)<0.){vec2 c=floor(u*vec2(3.2,3.6)),f=abs(fract(u*vec2(3.2,3.6))-.5);float h=h1(c+floor(q.z));if(h>.3&&max(f.x,f.y)<.38)al=h<.5?vec3(.92):h<.68?vec3(.95,.75,.3):h<.84?vec3(.5,.75,.9):vec3(.9,.5,.5);}else al=vec3(.35,.20,.08);return;}
  al=q.y<1.35?vec3(.42,.56,.50):vec3(.80,.80,.72);if(abs(q.y-1.35)<.03)al=vec3(.2,.3,.28);al*=.85+.2*vn(vec2(wz+q.x,q.y)*1.2);gl=.4;}` },
    26: { name: 'Зал автоматов', dim: [4.5, 4, 13], lc: [.62, .42, .82], fog: [.045, .022, .075, .015], glsl: `
#define NOPAN
#define THL
void thPal(inout vec3 am,inout vec3 lp,inout vec3 al,inout vec3 uw,inout vec3 bd,inout vec4 fg,inout vec3 dp){am=vec3(.13,.085,.20);lp=vec3(1.);uw=vec3(.24,.20,.42);bd=vec3(.55,.08,.50);fg=vec4(.045,.022,.075,.015);dp=vec3(.03,.02,.08);}
vec3 nc(float h){return .5+.5*cos(6.283*(h+vec3(0,.35,.62)));}
float cab(vec3 v){float d=bx(v-vec3(.12,.95,0),vec3(.32,.95,.36));d=max(d,dot(v-vec3(-.20,1.38,0),vec3(-.94,.34,0)));d=min(d,bx(v-vec3(-.16,.90,0),vec3(.24,.05,.36)));d=min(d,bx(v-vec3(-.06,1.80,0),vec3(.22,.12,.37)));return min(d,length(v-vec3(-.28,1.02,-.14))-.035);}
float thMap(vec3 q,float sd){float ax=abs(q.x),z=rp(q.z,1.35,12.);float r=clamp(floor((ax-7.4)/4.4+.5),0.,1.);vec3 v=vec3(ax-7.4-r*4.4,q.y,z);float id=h1(vec2(floor(q.z/1.35+.5),sign(q.x)*(r+1.)));
  float s=id<.86?cab(v)*.9:max(.675-abs(z),.16)+max(0.,abs(v.x)-.6)*.5;s=min(s,length(vec2(ax-12.92,q.y-3.1))-.05);s=min(s,length(vec2(ax-12.92,q.y-3.35))-.05);return s;}
vec3 thLight(vec3 q,vec3 n,vec3 p,vec3 n0,vec3 lp){vec3 L=vec3(0);float sx=q.x<0.?-1.:1.;for(int i=0;i<4;i++){float z=(floor(q.z/1.35)+float(i)-1.)*1.35,ax=abs(q.x),r=ax>9.6?1.:0.;float id=h1(vec2(floor(z/1.35+.5),sx*(r+1.)));if(id>.86)continue;vec3 v=vec3(sx*(7.05+r*4.4),1.4,z)-q;float d2=dot(v,v)+.15;v/=sqrt(d2);L+=nc(id*3.7+floor(T*.7+id*9.)*.13)*(max(dot(n,v),0.)*2.4+.16)*smoothstep(-.6,.5,sx*v.x)/(d2*.7+.35);}
  L+=vec3(1.1,.10,.75)*1.1*max(dot(n,normalize(vec3(sx,.35,0))),0.)/(1.+pow(max(12.9-abs(q.x),0.),2.)*.10);L+=vec3(.10,.55,1.1)*.45*max(n.y*.5+.5,0.)*smoothstep(8.,2.,abs(q.x));return L;}
void thMat(vec3 q,vec3 n,float wz,float sd,inout vec3 al,inout float gl,inout vec3 em){vec3 a=abs(n);float ax=abs(q.x);gB=vec3(0);gl=.3;
  if(n.y>.7&&q.y<.03){vec2 u=vec2(q.x,wz);al=vec3(.05,.03,.10)*(.7+.6*vn(u*24.));vec2 c=floor(u*1.3),f=fract(u*1.3)-.5;float h=h1(c),r=length(f);vec3 k=nc(h*2.);float m=h<.35?smoothstep(.03,.0,abs(r-.26)):h<.65?smoothstep(.035,.0,abs(f.y-.14*sin(f.x*16.+h*20.)))*step(abs(f.x),.36):h<.8?smoothstep(.03,0.,abs(abs(f.x)+abs(f.y)-.24)):0.;m+=smoothstep(.03,.01,length(fract(u*4.)-.5-(h1(floor(u*4.))-.5)*.5))*.7;em=k*m*.55;gl=.1;return;}
  if(ax>12.8&&q.y>3.&&q.y<3.45){em=q.y<3.22?vec3(4.5,.35,3.):vec3(.35,2.6,4.6);return;}
  float r=clamp(floor((ax-7.4)/4.4+.5),0.,1.);vec3 v=vec3(ax-7.4-r*4.4,q.y,rp(q.z,1.35,12.));float id=h1(vec2(floor(q.z/1.35+.5),sign(q.x)*(r+1.)));
  if(abs(v.x)<.6&&abs(v.z)<.42&&q.y<2.&&q.y>.02&&ax<12.7){al=nc(id*5.)*.42+.05;gl=.9;vec2 u=vec2(v.z,v.y);if(a.z>.6){float t=abs(fract(v.x*1.2+v.y*.7)-.5);al=mix(al,nc(id*5.+.4)*.85,step(.32,t));}
    em=al*(.16+.42*smoothstep(.2,1.5,v.y));
    if(n.x*sign(q.x)<-.4){if(v.y>1.68){em=nc(id*7.)*1.7*(.35+.8*step(.4,h1(floor(vec2(v.z*15.,v.y*13.)+id*50.))));}
      else if(v.y>1.08&&abs(v.z)<.30){vec2 g=floor(vec2(v.z*34.,v.y*34.));float t=floor(T*5.+id*20.);vec3 c=nc(id*3.7+floor(T*.7+id*9.)*.13);float px=step(.80,h1(g+vec2(id*40.,floor(t*.25))));float bar=step(abs(v.y-1.16),.015)*step(abs(v.z-.18*sin(T*1.6+id*9.)),.06),bl=step(length(vec2(v.z-.24*sin(T*2.3+id*5.),v.y-1.36-.14*sin(T*3.1+id*7.))),.022);em=c*(.35+.9*px)+vec3(2.6)*(bar+bl);em*=.8+.2*sin(v.y*420.);gl=1.6;}}
    if(v.y>.84&&v.y<1.06&&n.y>.5){vec2 g=fract(vec2(v.z*7.,v.x*8.))-.5;if(length(g)<.24)em=nc(h1(floor(vec2(v.z*7.,v.x*8.))+id*9.))*1.3;}return;}
  if(q.y>3.9){al=vec3(.03);vec2 c=floor(vec2(q.x,wz)*.9);if(h1(c)>.7&&length(fract(vec2(q.x,wz)*.9)-.5)<.05)em=nc(h1(c+2.))*3.;return;}
  float u=a.x>a.z?wz:q.x;al=vec3(.17,.09,.30)*(.8+.3*vn(vec2(u,q.y)*2.));if(q.y<.6)al*=.4;em=al*vec3(1.2,.7,1.5)*(.25+.9*exp(-abs(q.y-3.2)*.9));if(abs(q.y-.62)<.02)em=vec3(.25,1.6,2.6);}` },
  };
  const api = { T, ids: Object.keys(T).map(Number) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Themes = api;
})(typeof window !== 'undefined' ? window : globalThis);
