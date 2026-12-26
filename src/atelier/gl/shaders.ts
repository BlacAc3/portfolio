import { HEAD, STITCH, TAIL } from "./common";
import { DAYLIGHT, GARDEN, type GardenKind } from "./garden";
import { SLIDE } from "./slide";

const SCENES: Record<string, string> = {
  /* 2x2 twill, 3.2 mm tows: over two, under two, one step per row. */
  carbon: `
M scene(vec2 p){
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
 float bi=min(26.,uRes.x*.05);if(uEngrave<.5)for(int i=0;i<2;i++)bolt(m,p,vec2(i==0?bi:uRes.x-bi,uRes.y-bi),7.);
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

  ...GARDEN,
};

export type Kind = "carbon" | "walnut" | "leather" | "aluminium" | "asphalt" | "dark" | GardenKind;

export const bakeSource = (kind: Kind) => HEAD + SCENES[kind] + TAIL;

/** One room for every surface: a tilted softbox, a thin strip, a hand lamp. */
const STUDIO = `#version 300 es
precision highp float;out vec4 o;
uniform sampler2D t0,t1,t2;uniform vec2 uRes,uEye,uLamp;uniform float uPx,uAng,uLampK,uD;
#define PI 3.14159265
float sb(vec2 r,vec2 c,vec2 b,float a,float w){float s=sin(a),k=cos(a);vec2 q=r-c;q=vec2(q.x*k+q.y*s,-q.x*s+q.y*k);
 vec2 d=smoothstep(b+w,max(b-w,vec2(0.)),abs(q));return d.x*d.y;}
vec3 env(vec3 r,float g){vec2 d=r.xy/(.35+max(r.z,.0));float w=.04+g*.75;float nz=1./(1.+g*1.6);
 vec3 sky=vec3(.034,.033,.032);sky*=.75-.55*d.y;
 vec3 key=vec3(1.,.965,.91)*sb(d,vec2(.10,-.02),vec2(1.3,.085),-.34,w)*.95;
 vec3 rim=vec3(.93,.92,.90)*sb(d,vec2(.30,.30),vec2(.70,.03),-.34,w)*.7;
 float out_=smoothstep(.55,1.5,length(d));vec3 far=vec3(.66,.645,.62)*out_*(.25+.75*smoothstep(.6,-1.2,d.y));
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
 vec3 lc=vec3(1.,.90,.77);
 vec3 sun=normalize(vec3(-.52,-.66,.62));float sd=max(dot(N,sun),0.)/.62;
 vec3 df=al*(1.-me)*(vec3(.255,.25,.243)+.50*sd*vec3(1.,.965,.91)+lc*nl*at*uLampK*.75);
 vec3 c=df*ao+(sp*F+lamp*F*lc)*mix(ao,1.,.25*me)*(1.-.9*co*(1.-me));
 // clear lacquer: its own flat, sharp reflection on top
 if(co>.01){vec3 cn=vec3(0,0,1);vec3 cr=reflect(-V,cn);float cf=(.04+.96*pow(1.-V.z,5.))*co;
  vec3 ch=normalize(L+V);float cs=pow(max(ch.z,0.),1400.)*.10*at*uLampK+pow(max(ch.z,0.),160.)*.007*at*uLampK;
  c=c*(1.-cf)+env(cr,.03)*cf*.95+lc*cs*co;}
 c*=1.25;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 float nz=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;
 o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+nz/255.,1.);}`;

/** The light a surface is seen in: a dark studio, or a garden in the morning. */
export type Light = "studio" | "garden";
export const LIGHTS: Record<Light, string> = { studio: STUDIO, garden: DAYLIGHT };
