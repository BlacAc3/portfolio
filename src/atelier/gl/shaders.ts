import { SLIDE } from "./slide";
import { SOLID_OVER, solidCode, type Solid } from "./solids";
/**
 * Materials in two steps. BAKE describes a surface once (colour, normal,
 * brushing direction, roughness) into three textures. LIGHT then lights those
 * textures, cheaply, every time the light or the sheet moves.
 * Units are CSS pixels with y pointing down; uS is pixels per millimetre.
 */
export const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

const NOISE = `
#define PI 3.14159265
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
// x: nearest edge distance measure, y: cell id, z: distance to centre
vec3 cells(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=h2(i+g);float d=length(g+o-f);
  if(d<a){b=a;a=d;id=h1(i+g+3.1);}else if(d<b)b=d;}return vec3(b-a,id,a);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;

const HEAD = `#version 300 es
precision highp float;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec2 uRes;uniform float uPx,uS,uBand,uEngrave;uniform vec3 uObj;uniform sampler2D uDecal;
struct M{vec3 a;float h,r,m,t,an,ao,c;vec2 n;};
${NOISE}
vec4 decal(vec2 p){vec4 d=texture(uDecal,p/uRes);d.rgb=pow(d.rgb,vec3(2.2));return d;}
void brushed(inout M m,vec2 p,float ang){vec2 q=rot(ang)*p;
 float b=vn(vec2(q.x*.010,q.y*1.9))*.6+vn(vec2(q.x*.04,q.y*3.7+9.))*.4;
 m.a=vec3(.80,.81,.83)*(.93+.12*b);m.m=1.;m.r=.24+.12*b;m.an=.92;m.t=mod(-ang+PI,PI);m.c=0.;m.ao=1.;
 m.n=vec2(sin(ang),cos(ang))*(b-.5)*.10;}
void spun(inout M m,vec2 q,float px){float r=length(q)*px,a=atan(q.y,q.x);
 float b=vn(vec2(r*1.6,a*2.))*.6+vn(vec2(r*3.4,a*5.+4.))*.4;
 m.a=vec3(.80,.81,.83)*(.92+.14*b);m.m=1.;m.r=.22+.12*b;m.an=.94;m.t=mod(a+PI*.5,PI);m.c=0.;m.ao=1.;
 m.n=normalize(q+1e-4)*(b-.5)*.10;}
void shade(inout M m,float d,float w,float k){m.ao*=1.-k*exp(-max(d,0.)/w);}
void bolt(inout M m,vec2 p,vec2 c,float r){vec2 q=(p-c)/r;float d=length(q);if(d>1.25)return;
 if(d>1.){m.ao*=.45;return;}spun(m,q,r);m.h=-r*.12*smoothstep(.75,1.,d)*2.;
 vec2 a=abs(q);float hx=max(a.x*.866+a.y*.5,a.y);if(hx<.46){m.h-=r*.35;m.ao*=.25;m.a*=.4;}}
`;

const TAIL = `
void main(){vec2 p=vec2(gl_FragCoord.x,gl_FragCoord.y)*uPx;
 M m=scene(p);float e=.6;
 float hx=scene(p+vec2(e,0)).h,hy=scene(p+vec2(0,e)).h;
 vec2 n=m.n-vec2(hx-m.h,hy-m.h)/e;float l=length(n);n*=min(1.,1.4/max(l,1e-4));
 // Four samples a pixel for colour and finish, so cut edges come out smooth.
 for(int i=0;i<3;i++){vec2 k=(i==0?vec2(.38,-.12):i==1?vec2(-.12,-.38):vec2(-.38,.25))*uPx;M x=scene(p+k);m.a+=x.a;m.r+=x.r;m.m+=x.m;m.ao+=x.ao;m.c+=x.c;}
 m.a*=.25;m.r*=.25;m.m*=.25;m.ao*=.25;m.c*=.25;
 vec3 N=normalize(vec3(n,1.));
#ifdef SOLID
${SOLID_OVER}
#endif
 float di=(h1(gl_FragCoord.xy)-.5)/255.;
 o0=vec4(sqrt(clamp(m.a,0.,1.))+di,m.r);o1=vec4(N.xy*.5+.5+di,m.t/PI,m.an);o2=vec4(m.ao,m.m,m.c,1.);}
`;

/** Stitches of thread along a seam. d: distance across it, s: distance along it. */
const STITCH = `
void stitch(inout M m,float d,float s,float per,float w,vec3 col,float dir){
 float f=(fract(s/per)-.5)*per,hl=per*.35;float k=d+f*.13;
 float e=length(vec2(max(abs(f)-hl,0.),k));
 float hole=length(vec2(abs(f)-per*.44,d));
 m.h-=w*1.1*exp(-hole*hole/(w*w*1.2));m.ao*=1.-.55*exp(-hole*hole/(w*w*.9));
 m.ao*=1.-.45*exp(-max(e-w,0.)/(w*.9))*step(w,e);
 if(e<w){float tw=.5+.5*sin((f+k*1.6)*6.2832/(w*1.25));
  m.a=col*(.72+.28*tw);m.r=.55;m.m=0.;m.c=0.;m.an=.3;m.t=dir;
  m.h+=sqrt(max(w*w-e*e,0.))*1.1+tw*w*.12;m.ao=mix(.7,1.,1.-e/w);}
}`;

const SCENES: Record<string, string> = {
  /* 2x2 twill, 3.2 mm tows: over two, under two, one step per row. */
  carbon: `
M scene(vec2 p){
#ifdef SOLID
 p.y/=.72; // a floor, seen at a slant
#endif
 M m;float t=uS*3.2;vec2 g=p/t,c=floor(g),f=fract(g);float k=mod(c.x+c.y,4.);bool w=k<2.;
 float s=w?(k+f.y)*.5:(k-2.+f.x)*.5,u=w?f.x:f.y,al=w?p.y:p.x;float id=h1(vec2(w?c.x:c.y,w?1.:2.));
 float fib=vn(vec2(u*22.+id*40.,al*.05+id*9.))-.5;
 float na=(u*2.-1.)*.30+fib*.22,nl=-cos(PI*s)*.20;m.n=w?vec2(na,nl):vec2(nl,na);
 float e=1.-pow(abs(u*2.-1.),5.);m.ao=mix(.32,1.,e)*mix(.62,1.,smoothstep(0.,.14,s)*smoothstep(1.,.86,s));
 m.a=vec3(.074,.071,.067)*(.85+.3*id+.25*fib);m.h=0.;m.r=.34;m.m=1.;m.t=w?PI*.5:0.;m.an=.86;m.c=1.;
 return m;}`,

  /* Book-matched walnut under gloss: grain mirrors at the seam, sheen flips. */
  walnut: `
M scene(vec2 p){M m;float cx=uRes.x*.42;float sd=p.x<cx?-1.:1.;vec2 q=vec2(abs(p.x-cx),p.y);float mm=1./uS;
 vec2 w=q*mm;float slow=fbm(vec2(w.x*.018,w.y*.0042)+3.);float cath=pow(max(0.,1.-w.x/150.),2.)*46.;
 float v=w.x*.46+slow*54.+cath*(.5+.5*sin(w.y*.012-.6))+ (fbm(w*vec2(.05,.012))-.5)*9.;
 float ring=fract(v*.13);float late=smoothstep(.30,.94,ring)*(1.-smoothstep(.95,1.,ring));
 float fine=vn(vec2(w.x*4.2+slow*40.,w.y*.05));float big=fbm(w*vec2(.012,.006)+11.);
 vec3 lt=vec3(.074,.040,.0225),dk=vec3(.0165,.0092,.0058);
 m.a=mix(lt,dk,late*.72);m.a*=.50+.85*big;m.a*=.86+.28*fine;m.a=mix(m.a,m.a*vec3(.74,.66,.66),smoothstep(.55,.8,slow)*.6);
 float po=h1(vec2(floor(w.x*4.),floor(w.y*.30+h1(vec2(floor(w.x*4.),7.))*9.)));
 m.a*=1.-.55*step(.955-.02*late,po)*smoothstep(.5,.2,abs(fract(w.x*4.)-.5));
 float fig=sin(w.y*.21+fbm(w*vec2(.03,.02))*9.)*.5+(fbm(w*vec2(.02,.05)+4.)-.5)*1.6;
 m.n=vec2(sd*.10*(slow-.5),(fig*.13)*sd);m.h=0.;m.r=.42;m.m=.42;m.t=PI*.5;m.an=.62;m.c=1.;m.ao=1.;
 m.ao*=1.-.35*smoothstep(1.2,0.,abs(p.x-cx));
 return m;}`,

  /* Pebbled hide, a pillowed seam and two rows of 4 mm thread. */
  leather: `${STITCH}
M scene(vec2 p){M m;vec2 w=p/uS;vec2 wr=w+vec2(vn(w*.35),vn(w*.35+9.))*1.4;
 vec3 a=cells(wr*.74),b=cells(wr*1.7+5.);float stretch=fbm(w*.02);
 float dome=1.-smoothstep(.05,.85,a.z);float ga=smoothstep(0.,.55,a.x)*.62+dome*.38,gb=smoothstep(0.,.5,b.x);float g=ga*mix(.82,1.,gb);
 m.h=(ga*.8+gb*.12)*uS*.34*(.45+.8*stretch);m.a=vec3(.030,.0215,.0165)*(.62+.62*stretch)*(.97+.05*a.y)*mix(.80,1.,g);
 m.n=vec2(0);m.r=.46;m.m=0.;m.t=0.;m.an=0.;m.c=0.;m.ao=mix(.78,1.,g);
 vec3 th=vec3(.56,.295,.155); // copper thread, the site's accent
float per=uS*4.4,tw=uS*.52;
 float yc=uRes.y*.43+sin(p.x/uRes.x*3.0-.5)*uRes.y*.055,sl=cos(p.x/uRes.x*3.0-.5)*uRes.y*.055*3./uRes.x;
 float d=(p.y-yc)/sqrt(1.+sl*sl);
 m.h-=uS*2.3*exp(-abs(d)/(uS*2.6));m.ao*=1.-.72*exp(-abs(d)/(uS*.55));
 stitch(m,d-uS*4.6,p.x,per,tw,th,0.);stitch(m,d+uS*4.6,p.x+per*.5,per,tw,th,0.);
 vec2 hw=uRes*.5,c=p-hw;float inx=uS*3.4;float bx=hw.x-inx-abs(c.x),by=hw.y-inx-abs(c.y);
 m.h-=max(0.,uS*3.-min(hw.x-abs(c.x),hw.y-abs(c.y)))*.6;
 if(by<bx)stitch(m,by,p.x,per,tw,th,0.);else stitch(m,bx,p.y,per,tw,th,PI*.5);
 return m;}`,

  /* Plate brushed along its length, chamfered at the edge. */
  aluminium: `
M scene(vec2 p){M m;m.h=0.;brushed(m,p,0.);m.a*=vec3(.190,.181,.170);m.r+=.10; // dark titanium
 vec2 hw=uRes*.5,c=p-hw;float ed=min(hw.x-abs(c.x),hw.y-abs(c.y));
 m.h=min(ed,3.)*.9;
 if(uEngrave>0.){vec4 d=decal(p);m.h-=d.a*2.2;m.ao*=1.-.55*d.a;m.a=mix(m.a,vec3(.74,.69,.60),d.a);m.m*=1.-d.a;m.r=mix(m.r,.5,d.a);} // cut, then filled with cream paint
#ifndef SOLID
 float bi=min(26.,uRes.x*.05);if(uEngrave<.5)for(int i=0;i<2;i++)bolt(m,p,vec2(i==0?bi:uRes.x-bi,uRes.y-bi),7.);
#endif
 return m;}`,

  /* Track surface at night, with a ribbed, painted kerb along the bottom. */
  asphalt: `${SLIDE}
// Rubber left by one wheel of the simulated car. X is in metres from the kiss, S is pixels per metre.
// Darkest under the loaded shoulders, streaked along the mark, scored across it by the slide.
float print(vec2 p,int n,float X,float yk,float S,float sq){vec4 t=wheel(n,X);float w=t.w*S;
 float x=(p.y-yk+t.x*S)/sqrt(1.+t.y*t.y*sq*sq)/w;if(abs(x)>1.3||t.z<.004)return 0.;float d=X*S,sd=float(n)+1.;
 float edge=smoothstep(1.,.88,abs(x)+.10*(vn(vec2(d*.045,sd*9.))-.5)+.07*(vn(vec2(d*.4,sd*5.+x*2.))-.5));
 float ribs=.55+.45*smoothstep(.28,.62,vn(vec2(x*5.5+sd*20.,d*.0035))*.6+vn(vec2(x*15.+sd*7.,d*.009))*.4);
 float shoulder=.74+.26*smoothstep(.45,.88,abs(x));
 float score=1.-.30*smoothstep(.5,.8,vn(vec2((d+x*w*1.5)*.30,sd+x*.6)));
 return edge*ribs*shoulder*score*t.z;}
M scene(vec2 p){M m;vec2 w=p/uS;vec3 a=cells(w*.62),b=cells(w*1.35+7.);float big=fbm(p*.0016+2.);
 float ra=.30+.26*h1(vec2(a.y*91.,2.)),rb=.30+.2*h1(vec2(b.y*77.,5.));
 float st=smoothstep(ra,ra-.16,a.z),fine=smoothstep(rb,rb-.18,b.z);float tone=.45+1.25*a.y*a.y;
 m.a=mix(vec3(.0072,.0068,.0064)+vec3(.0122,.0119,.0114)*fine*b.y,vec3(.0330,.0312,.0292)*tone,st)*(.65+.6*big);
 m.h=(st*(.5+.7*a.y)+fine*.35*(1.-st))*uS*.30;m.r=.74;m.m=0.;m.an=0.;m.t=0.;m.c=0.;m.ao=mix(.62,1.,max(st,fine*.6));m.n=vec2(0);
 if(uBand>0.){float S=uBand/1.5,y=p.y-(uRes.y-uBand);float wear=fbm(p*vec2(.02,.06))*.6+vn(p*.55)*.4;
  bool line=y<-.03*S&&y>-.18*S; // 15 cm of white paint, then the kerb
  if(line){float k=smoothstep(.28,.42,wear+.12);m.a=mix(m.a,vec3(.36,.352,.335)*(.8+.2*fine),k*.92);m.h*=.55;}
  float crest=0.;
  if(y>0.){float L=S*1.6;float bl=floor(p.x/L),fx=fract(p.x/L)*L;float rb=fract(p.x/(S*.2));float jt=min(fx,L-fx);
   vec3 pa=mod(bl,2.)<.5?vec3(.235,.013,.010):vec3(.30,.29,.268);float gone=smoothstep(.62,.76,wear);
   crest=smoothstep(0.,.70,rb)*smoothstep(1.,.86,rb);float back=y/uBand;
   m.a=mix(pa*(.84+.24*vn(p*.12)),vec3(.10,.098,.094),gone*.6)*mix(1.,.38,back);m.a*=1.-.7*smoothstep(1.8,.4,jt);
   m.h=S*.022*crest+vn(p*.6)*.35;m.r=mix(.50,.8,gone);m.ao=(.58+.42*smoothstep(.0,.25,rb))*(.6+.4*smoothstep(0.,S*.06,y));}
  // One car, on the same scale. Phones see fewer metres, so the path is squeezed to keep its shape.
  float sq=uRes.x>720.?1.:1.9;float X=(p.x-uRes.x*(uRes.x>720.?.54:.52))/S*sq,yk=uRes.y-uBand+.24*S;
  float k=max(print(p,0,X,yk,S,sq),max(uRes.x>720.?print(p,1,X,yk,S,sq):0.,print(p,2,X,yk,S,sq)));k=1.-exp(-k*2.7);
  if(y>0.){k*=mix(.30,1.,smoothstep(.15,.75,crest));m.a=mix(m.a,vec3(.014,.0135,.013),min(k*1.05,.95));m.r=mix(m.r,.62,k);}
  else{k*=mix(.80,1.,max(st,line?.8:0.));m.a=mix(m.a,vec3(.0035),min(k*1.1,.97));m.r=mix(m.r,.95,k);m.h*=1.-.55*k;m.ao*=1.-.82*k;}}
 return m;}`,

  /* Nothing but shade, for an object that fills its canvas. */
  dark: `
M scene(vec2 p){M m;m.a=vec3(.004);m.h=0.;m.r=.8;m.m=0.;m.t=0.;m.an=0.;m.ao=1.;m.c=0.;m.n=vec2(0);return m;}`,

  /* Handmade paper: cloudy pulp and long fibres. Woven mat along the bottom. */
  washi: `
float fibre(vec2 w,float s){vec2 q=rot(vn(w*.013+s)*5.)*w+vec2(fbm(w*.03+s),fbm(w*.03-s))*30.;
 float v=vn(vec2(q.x*.022,q.y*.34)+s*17.);return smoothstep(.030,.0,abs(v-.5))*smoothstep(.62,.80,vn(w*.045+s*5.));}
M scene(vec2 p){M m;vec2 w=p/uS;float cl=fbm(w*.035);float f=fibre(w,1.)*.8+fibre(w*1.4,2.3)*.6;float gr=vn(w*2.1)*.5+vn(w*4.3)*.5;
 m.a=vec3(.84,.775,.665)*(.93+.10*cl);m.a=mix(m.a,vec3(.60,.50,.36),min(f,1.)*.30);
 m.h=(cl*3.4+gr*.10+f*.42)*uS*.42;m.r=.86;m.m=0.;m.an=0.;m.t=0.;m.c=0.;m.ao=1.;m.n=vec2(0);
 if(uEngrave>0.){vec4 d=decal(p);m.h-=d.a*2.;m.ao*=1.-.25*d.a;}
 if(uBand>0.){float y=p.y-(uRes.y-uBand);m.ao*=1.-.30*exp(-max(-y,0.)/9.);
  if(y>0.){float hb=uBand*.30;if(y<hb){vec2 g=p/2.2;vec2 c=floor(g),q=fract(g)-.5;bool o=mod(c.x+c.y,2.)<1.;
     m.a=vec3(.028,.058,.115)*(.75+.5*h1(vec2(o?c.x:c.y,3.)));m.h=(.25-(o?q.x*q.x:q.y*q.y))*2.4;m.ao=.9;m.r=.8;}
   else{float k=(y-hb)/4.6;float row=floor(k),r=fract(k)-.5;float sh=mod(row,2.)*.5;float kn=abs(fract(p.x/19.+sh)-.5);
     m.a=vec3(.52,.47,.27)*(.72+.45*vn(vec2(p.x*.02,row*3.7)))*(.9+.2*vn(vec2(p.x*.4,row)));
     m.h=sqrt(max(.25-r*r,0.))*4.6*(.75+.5*smoothstep(.0,.20,kn));m.ao=.45+.55*smoothstep(.5,.2,abs(r));m.ao*=.6+.4*smoothstep(0.,7.,y-hb);m.r=.6;m.an=.4;}}}
 return m;}`,

  /* Vat-dyed cloth with a flowing running-stitch pattern. */
  indigo: `${STITCH}
M scene(vec2 p){M m;float t=uS*.95;vec2 sl=vec2(vn(vec2(p.y*.02,floor(p.x/t))),vn(vec2(p.x*.02,floor(p.y/t)+50.)))-.5;
 vec2 g=p/t+sl*.35,c=floor(g),f=fract(g)-.5;bool w=mod(c.x+c.y,2.)<1.;float u=w?f.x:f.y,l=w?f.y:f.x;
 float yr=w?vn(vec2(c.x*1.7,p.y*.012)):vn(vec2(c.y*1.7+30.,p.x*.012));float dye=fbm(p*.0035+1.);
 m.a=mix(vec3(.007,.017,.045),vec3(.026,.060,.128),smoothstep(.2,.8,dye*.75+yr*.45))*(.8+.35*yr);
 m.a+=vec3(.05,.07,.09)*smoothstep(.80,.95,yr)*.5;
 m.n=vec2(0);m.h=(sqrt(max(.27-u*u,0.))+cos(l*PI)*.35)*t*.55;m.r=.82;m.m=0.;m.an=.3;m.t=w?PI*.5:0.;m.c=0.;m.ao=mix(.35,1.,smoothstep(.52,.25,abs(u)));
 if(uObj.z>0.){float R=uObj.z;vec2 o=p-uObj.xy;float T=R*.40;vec2 q=o/T+vec2(.5);vec2 ci=floor(q);vec2 z=fract(q);
  float edge=-2.+floor(h1(vec2(ci.y,4.))*2.6)+step(1.5,ci.y);if(ci.x>=edge&&ci.y>=-2.&&!(ci.y<-1.&&ci.x<0.)){bool fl=h1(ci+12.)<.5;if(fl)z.x=1.-z.x;bool far=z.x+z.y>1.;vec2 e=far?1.-z:z;float r=length(e),a=atan(e.y,e.x);
   for(int i=1;i<=4;i++){float rr=float(i)*.2-.1+.0;float d=(r-rr)*T;float n=max(1.,floor(rr*T*PI*.5/(uS*4.2)+.5));
    float pr=rr*T*PI*.5/n;if(abs(d)<uS*1.6&&r<.80)stitch(m,d,(a/(PI*.5))*n*pr,pr,uS*.50,vec3(.88,.86,.78),0.);}
  }}
 return m;}`,

  /* Straight-grained cedar with a round lattice window. */
  cedar: `
M scene(vec2 p){M m;vec2 w=p/uS;float wob=fbm(vec2(w.x*.012,w.y*.003))*46.;float v=w.x+wob;float ring=fract(v*(.10+.0*wob));
 float late=smoothstep(.55,.93,ring)*(1.-smoothstep(.94,1.,ring));float fi=vn(vec2(w.x*5.+wob*4.,w.y*.045));
 m.a=mix(vec3(.60,.385,.215),vec3(.40,.215,.105),late*.55)*(.86+.24*fbm(w*vec2(.03,.006)))*(.92+.14*fi);
 float bd=uRes.x*.31;float jb=min(abs(p.x-bd),abs(p.x-bd*2.02));m.ao=1.-.75*smoothstep(2.2,.3,jb);
 m.n=vec2(0);m.h=late*.55+fi*.30+min(jb,2.)*.7;m.r=.56;m.m=.12;m.t=PI*.5;m.an=.5;m.c=0.;
 if(uObj.z>0.){float R=uObj.z;vec2 q=(p-uObj.xy)/R;float r=length(q);shade(m,(length(q-vec2(.02,.03))-1.)*R,R*.035,.6);
  if(r<1.){if(r>.90){float a=atan(q.y,q.x);float f=vn(vec2(r*R*.8,a*2.5));m.a=vec3(.105,.052,.026)*(.7+.6*f);m.h=R*.05*smoothstep(1.,.985,r);m.r=.42;m.t=mod(a+PI*.5,PI);m.ao=1.;m.c=.25;}
   else{vec2 pw=q*R/uS;float cl=fbm(pw*.06);m.a=vec3(.93,.87,.72)*(.88+.16*cl);m.h=0.;m.r=.9;m.m=0.;m.an=0.;m.ao=.62+.38*smoothstep(.90,.72,length(q+vec2(.02,.04)));
    // three lattices at sixty degrees, thinned on one side
    float s=.225,tk=.017;float best=9.;float ba=0.;for(int i=0;i<3;i++){float an=float(i)*PI/3.;vec2 k=rot(an)*q;float d=abs(fract(k.y/s+.5)-.5)*s;
      if(i==2&&k.x+q.y>.25)d=9.;if(d<best){best=d;ba=an;}
      vec2 ks=rot(an)*(q-vec2(.018,.030));float ds=abs(fract(ks.y/s+.5)-.5)*s;if(!(i==2&&k.x+q.y>.25))m.ao*=1.-.42*smoothstep(tk*2.2,tk*.6,ds);}
    if(best<tk){vec2 k=rot(ba)*p/uS;m.a=vec3(.50,.315,.165)*(.8+.3*vn(vec2(k.x*.08,k.y*4.)));m.h=min((tk-best)*R,1.6)*1.1;m.r=.5;m.t=mod(-ba+PI,PI);m.an=.4;m.ao=1.;}}}}
 return m;}`,

  /* Black lacquer with sprinkled gold: a moon that dissolves downward. */
  urushi: `
M scene(vec2 p){M m;vec2 w=p/uS;float u=fbm(w*.012);m.a=mix(vec3(.004,.003,.003),vec3(.013,.0045,.003),u);m.n=vec2(0);m.h=0.;m.r=.35;m.m=0.;m.t=0.;m.an=0.;m.c=1.;m.ao=1.;
 float den=.0025+.012*smoothstep(uRes.y*.45,uRes.y,p.y)*fbm(p*.006);float R=uObj.z;
 if(R>0.){vec2 q=(p-uObj.xy)/R;float r=length(q);float ins=smoothstep(1.,.985,r);
  den+=ins*mix(1.,.015,smoothstep(-.55,.85,q.y+.35*(fbm(q*2.6+3.)-.5)));
  float hill=q.y-(.62+.16*sin(q.x*1.7+.8)+.05*fbm(q*3.));den+=.40*exp(-max(hill,0.)*3.2)*step(0.,hill)*smoothstep(2.2,.4,abs(q.x));}
 for(int i=0;i<3;i++){float sc=1.7+float(i)*1.15;vec3 k=cells(rot(float(i)*.9)*w*sc+float(i)*31.);
  float id=k.y,sz=.20+.24*h1(vec2(id*53.,float(i)));
  if(id<den*.40&&k.z<sz){float o=h1(vec2(id*97.,3.));m.a=mix(vec3(.78,.46,.14),vec3(.92,.66,.28),o);m.m=1.;m.r=.28;m.n=(h2(vec2(id*71.,8.))-.5)*.62;m.c=.5;}}
 return m;}`,

  /* Raked gravel around three stones. */
  sand: `
float stone(vec2 p,vec3 s,float a,float sq,out vec2 q){q=rot(a)*(p-s.xy)/s.z;q.y*=sq;float an=atan(q.y,q.x);return length(q)*(1.+.07*sin(an*3.+s.x)+.04*sin(an*5.+s.y));}
M scene(vec2 p){M m;vec2 w=p/uS;float R=max(uObj.z,1.);vec2 o=uObj.xy;
 vec3 S[3];S[0]=vec3(o+vec2(.05,.10)*R,R*.46);S[1]=vec3(o+vec2(-.68,.44)*R,R*.23);S[2]=vec3(o+vec2(.66,-.46)*R,R*.15);
 float per=uS*5.4;float f=p.y+sin(p.x*.0042)*9.;float best=9e9;vec2 q;float hs=0.;int id=-1;
 if(uObj.z>0.)for(int i=0;i<3;i++){float d=(stone(p,S[i],float(i)*1.1+.3,i==0?1.25:1.12,q)-1.)*S[i].z;if(d<best){best=d;id=i;}}
 float lim=per*(id==0?6.:id==1?4.:3.);bool ringz=best<lim;float ph=ringz?best/per:f/per;
 float rk=.5+.5*cos(ph*6.2832);rk=pow(rk,.75);float ed=ringz?1.-.8*smoothstep(lim-per*.45,lim,best):1.;
 vec3 g=cells(w*1.15);float gr=smoothstep(0.,.4,g.x);
 m.a=mix(vec3(.56,.485,.385),vec3(.79,.715,.60),g.y)*mix(.70,1.,gr)*(.92+.12*fbm(w*.02));m.a*=mix(.80,1.,rk);
 m.h=rk*per*.20*ed+gr*uS*.30;m.n=vec2(0);m.r=.9;m.m=0.;m.an=0.;m.t=0.;m.c=0.;m.ao=mix(.62,1.,rk)*mix(.7,1.,gr);
 if(uObj.z>0.)for(int i=0;i<3;i++){vec2 qs;float ds=stone(p-vec2(.10,.15)*S[i].z,S[i],float(i)*1.1+.3,i==0?1.25:1.12,qs);m.ao*=1.-.62*smoothstep(1.16,.86,ds);
  float d=stone(p,S[i],float(i)*1.1+.3,i==0?1.25:1.12,q);if(d<1.){float z=pow(1.-d*d,.42);vec2 k=p/uS;
   m.a=mix(vec3(.105,.112,.115),vec3(.20,.205,.20),fbm(k*.09+float(i)*9.))*(.75+.5*vn(k*1.6));
   float lich=smoothstep(.60,.70,fbm(k*.05+4.+float(i)));m.a=mix(m.a,vec3(.20,.22,.12),lich*.45);
   m.h=z*S[i].z*.55+(fbm(k*.16+float(i)*4.)*7.+vn(k*1.5)*.5);m.r=.68;m.ao=smoothstep(0.,.25,z)*.55+.45;}}
 return m;}`,
};

export type Kind = "carbon" | "walnut" | "leather" | "aluminium" | "asphalt" | "dark" | "washi" | "indigo" | "cedar" | "urushi" | "sand";

export const bakeSource = (kind: Kind, solid?: Solid) => HEAD + (solid ? solidCode(solid) : "") + SCENES[kind] + TAIL;

/** One room for every surface: a tilted softbox, a thin strip, a hand lamp. */
export const LIGHT = `#version 300 es
precision highp float;out vec4 o;
uniform sampler2D t0,t1,t2;uniform vec2 uRes,uEye,uLamp;uniform float uPx,uAng,uDay,uLampK,uD;
#define PI 3.14159265
float sb(vec2 r,vec2 c,vec2 b,float a,float w){float s=sin(a),k=cos(a);vec2 q=r-c;q=vec2(q.x*k+q.y*s,-q.x*s+q.y*k);
 vec2 d=smoothstep(b+w,max(b-w,vec2(0.)),abs(q));return d.x*d.y;}
vec3 env(vec3 r,float g){vec2 d=r.xy/(.35+max(r.z,.0));float w=.04+g*.75;float nz=1./(1.+g*1.6);
 vec3 sky=mix(vec3(.034,.033,.032),vec3(.20,.195,.185),uDay);sky*=.75-.55*d.y;
 vec3 key=mix(vec3(1.,.965,.91),vec3(1.,.97,.92),uDay)*sb(d,vec2(.10,-.02),vec2(1.3,.085),-.34,w)*mix(.95,.60,uDay);
 vec3 rim=mix(vec3(.93,.92,.90),vec3(.86,.90,1.),uDay)*sb(d,vec2(.30,.30),vec2(.70,.03),-.34,w)*.7;
 float out_=smoothstep(.55,1.5,length(d));vec3 far=mix(vec3(.66,.645,.62),vec3(.62,.64,.68),uDay)*out_*(.25+.75*smoothstep(.6,-1.2,d.y));
 return sky+far+(key+rim)*nz;}
void main(){vec2 fc=vec2(gl_FragCoord.x,uRes.y/uPx-gl_FragCoord.y);vec2 p=fc*uPx;ivec2 ip=ivec2(p/uPx);
 vec4 A=texelFetch(t0,ip,0),B=texelFetch(t1,ip,0),C=texelFetch(t2,ip,0);
 vec3 al=A.rgb*A.rgb;float ro=max(A.a,.06),me=C.g,ao=C.r,co=C.b;
 vec2 xy=B.rg*2.-1.;float ca=cos(uAng),sa=sin(uAng);mat2 R=mat2(ca,sa,-sa,ca);xy=R*xy;
 vec3 N=normalize(vec3(xy,sqrt(max(1.-dot(xy,xy),.02))));
 float ta=B.b*PI+uAng;vec3 T=vec3(cos(ta),sin(ta),0.);T=normalize(T-N*dot(N,T));vec3 Bt=cross(N,T);float an=B.a;
 vec3 P=vec3(p,0.);vec3 V=normalize(vec3((uEye-p)/uD,1.));
 vec3 F0=mix(vec3(.04),al,me);float nv=max(dot(N,V),.05);vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);
 // stretched reflections: blur across the brushing, stay sharp along it
 vec3 sp=vec3(0.);float ws=0.;for(int i=-3;i<=3;i++){float k=float(i)/3.;float g=exp(-k*k*1.6);
  vec3 n=normalize(N+Bt*k*an*.62);sp+=g*env(reflect(-V,n),mix(ro,ro*.55,an));ws+=g;}sp/=ws;
 vec3 Lv=vec3(uLamp-p,230.);float ld=length(Lv);vec3 L=Lv/ld;float at=1./(1.+ld*ld/180000.);
 vec3 H=normalize(L+V);float ax=max(ro*ro*(1.-an*.86),.004),ay=max(ro*ro*(1.+an*1.9),.004);
 float hx=dot(H,T)/ax,hy=dot(H,Bt)/ay,hz=max(dot(H,N),0.);float dn=hx*hx+hy*hy+hz*hz;float D=1./(PI*ax*ay*dn*dn+1e-4);
 float nl=max(dot(N,L),0.);float lamp=min(D*.10,7.)*nl*at*uLampK;
 vec3 lc=mix(vec3(1.,.90,.77),vec3(1.,.95,.87),uDay);
 vec3 sun=normalize(vec3(-.52,-.66,.62));float sd=max(dot(N,sun),0.)/.62;
 vec3 df=al*(1.-me)*(mix(vec3(.255,.25,.243),vec3(.37,.365,.36),uDay)+mix(.50,.66,uDay)*sd*vec3(1.,.965,.91)+lc*nl*at*uLampK*mix(.75,.14,uDay));
 vec3 c=df*ao+(sp*F+lamp*F*lc)*mix(ao,1.,.25*me)*(1.-.9*co*(1.-me));
 // clear lacquer: its own flat, sharp reflection on top
 if(co>.01){vec3 cn=vec3(0,0,1);vec3 cr=reflect(-V,cn);float cf=(.04+.96*pow(1.-V.z,5.))*co;
  vec3 ch=normalize(L+V);float cs=pow(max(ch.z,0.),1400.)*.10*at*uLampK+pow(max(ch.z,0.),160.)*.007*at*uLampK;
  c=c*(1.-cf)+env(cr,.03)*cf*mix(.95,.34,uDay)+lc*cs*co;}
 c*=1.25;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 float nz=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;
 o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+nz/255.,1.);}`;
