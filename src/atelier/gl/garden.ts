import { DAPPLE, NEUTRAL } from "./breeze";
import { STITCH } from "./common";

/**
 * The garden's materials, in the same terms as the studio's: see common.ts.
 * Colours are linear and match the palette in atelier.css, because the
 * garden's light shows a surface as it is.
 */

/** Hinoki: straight, even, blonde with a little pink. `w` is in millimetres with y along the grain. */
const PLANK = `
void plank(inout M m,vec2 w,float id,float wide){
 vec2 q=w+vec2(id*173.,id*911.);
 float drift=(fbm(vec2(q.x*.011,q.y*.0016))-.5)*34.+(vn(vec2(q.x*.05,q.y*.004))-.5)*5.;
 float lean=(id-.5)*.012;float v=q.x+q.y*lean+drift;
 float gap=mix(2.3,4.4,vn(vec2(v*.018,id*9.)));float ph=v/gap;float f=fract(ph);float yr=h1(vec2(floor(ph),id*7.));
 float late=smoothstep(.30,.93,f)*(1.-smoothstep(.955,1.,f));
 float fine=vn(vec2(q.x*7.5+drift*7.,q.y*.045))*.6+vn(vec2(q.x*17.+drift*15.,q.y*.10))*.4;
 float fleck=smoothstep(.80,.97,vn(vec2(q.x*3.1,q.y*.10+id*5.)));
 vec3 pale=mix(vec3(.735,.545,.335),vec3(.745,.515,.330),vn(vec2(id*31.,q.y*.003)));
 vec3 warm=vec3(.56,.335,.165);
 m.a=mix(pale,warm,late*(.24+.42*yr));m.a*=.90+.17*fine;m.a*=1.-.10*fleck;
 m.a*=mix(.90,1.07,h1(vec2(id*3.7,1.)))*(.95+.10*fbm(vec2(q.x*.02,q.y*.005)));
 m.h+=late*.22+fine*.16;m.r=.50-.07*late;m.m=0.;m.an=.62;m.c=0.;m.ao=1.;
 m.n=vec2((fbm(vec2(q.x*.02,q.y*.012)+id*13.)-.5)*.16,(vn(vec2(q.x*.03,q.y*.02)+id*3.)-.5)*.05);
}
// A joint between boards: rounded shoulders and a dark gap. d: distance from it in pixels.
void joint(inout M m,float d,float r){float k=clamp(1.-abs(d)/r,0.,1.);m.h-=k*k*r*.9;float g=smoothstep(1.3,.35,abs(d));m.ao*=1.-.80*g;m.a*=1.-.72*g;m.ao*=1.-.16*exp(-abs(d)/(r*1.3));}
`;

const STONE = `
float stone(vec2 p,vec3 s,float a,float sq,out vec2 q){q=rot(a)*(p-s.xy)/s.z;q.y*=sq;float an=atan(q.y,q.x);return length(q)*(1.+.055*sin(an*3.+s.x)+.035*sin(an*5.+s.y)+.02*sin(an*8.+s.z));}
void rock(inout M m,vec2 k,float d,float R,float id){
 float z=pow(max(1.-pow(d,2.8),0.),.62);float big=fbm(k*.045+id*9.),mid=fbm(k*.21+id*4.);
 m.a=mix(vec3(.150,.158,.150),vec3(.330,.335,.310),smoothstep(.25,.75,big*.6+mid*.4));
 float sp=vn(k*2.6+id);m.a*=.80+.36*sp;m.a=mix(m.a,vec3(.50,.50,.46),smoothstep(.84,.95,vn(k*3.9+7.))*.45);
 m.a=mix(m.a,vec3(.215,.235,.125),smoothstep(.54,.68,fbm(k*.07+3.+id*2.))*.42);
 m.a*=mix(.62,1.,smoothstep(1.02,.62,d)); // damp towards the foot
 m.h=z*R*.30+big*9.+mid*4.+sp*.5;m.n=vec2(0);m.r=.70;m.m=0.;m.an=0.;m.t=0.;m.c=0.;m.ao=mix(.60,1.,smoothstep(1.,.80,d));}
`;

/** Moss: cushions of many sizes, each covered in tiny upright shoots with paler tips. */
const MOSS = `
void moss(inout M m,vec2 w){
 vec2 bend=vec2(fbm(w*.05),fbm(w*.05+9.))*7.;vec2 q=w+bend;
 vec3 A=cells(q*.034),B=cells(q*.092+4.);
 float cushion=sqrt(max(1.-A.z*A.z*1.05,0.))*.62+sqrt(max(1.-B.z*B.z*1.1,0.))*.38;
 float tuft=0.,tip=0.;for(int i=0;i<3;i++){float s=.58+float(i)*.39;vec2 g=rot(float(i)*1.1)*q*s+float(i)*17.;vec3 k=cells(g);
  float d=smoothstep(.72,.05,k.z);float star=.72+.28*sin(k.y*40.+atan(g.y-floor(g.y)-.5,g.x-floor(g.x)-.5)*6.);tuft=max(tuft,d*star*(.70+.5*k.y));tip+=smoothstep(.40,.0,k.z)*k.y;}
 float land=fbm(w*.011+3.);float hue=fbm(w*.028+20.);
 vec3 deep=vec3(.020,.038,.012),leaf=mix(vec3(.112,.178,.068),vec3(.182,.226,.082),hue),tipc=mix(vec3(.300,.390,.165),vec3(.405,.430,.185),hue);
 float k=clamp(tuft*.72+cushion*.42-.12,0.,1.);
 m.a=mix(deep,leaf,smoothstep(.10,.62,k));m.a=mix(m.a,tipc,smoothstep(.55,1.05,k+tip*.10)*.72);m.a*=.74+.52*land;
 float dry=smoothstep(.62,.80,fbm(w*.04+50.));m.a=mix(m.a,m.a*vec3(1.28,1.08,.90),dry*.5);
 m.h=(cushion*13.+land*16.)*uS*.42+tuft*uS*.95;m.r=.88;m.m=0.;m.an=0.;m.t=0.;m.c=0.;m.n=vec2(0);
 m.ao=mix(.30,1.,smoothstep(.05,.60,k))*mix(.62,1.,smoothstep(.12,.62,cushion));}
`;

const PAPER = `
// Single plant fibres, each a long gently bent thread lying in the pulp. x: colour, y: height.
vec2 fibres(vec2 w,float cell,float wide,float seed){vec2 g=w/cell,i=floor(g);vec2 o=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y);vec2 r=h2(c+seed),k=h2(c+seed+41.);if(k.x<.38)continue;
  vec2 q=rot(r.x*6.2832)*(g-c-r)*cell;float L=cell*(.40+.55*k.y);float t=q.x/L;if(abs(t)>1.)continue;
  float bend=cell*(.16*sin(t*2.6+r.y*6.)+.06*sin(t*6.+r.x*9.));float d=abs(q.y-bend)/(wide*(.55+.8*k.x)*(1.-.75*t*t));
  float v=exp(-d*d)*smoothstep(1.,.55,abs(t))*(.4+.6*r.y);o=max(o,vec2(v,v*step(.6,k.y)));}
 return o;}
void paper(inout M m,vec2 w){float cl=fbm(w*.030),cloud=fbm(w*.10+7.);vec2 f=max(fibres(w,34.,.30,1.),max(fibres(w,19.,.20,5.)*.7,fibres(w,58.,.42,9.)*.8));
 float gr=vn(w*1.9)*.5+vn(w*4.1)*.5;
 m.a=vec3(.862,.872,.800)*(.965+.045*cl+.030*(cloud-.5)+.016*(gr-.5));m.a=mix(m.a,vec3(.70,.685,.54),f.x*.34);
 m.h=(cl*1.5+cloud*.55+gr*.055+f.y*.11)*uS*.40;m.r=.88;m.m=0.;m.an=0.;m.t=0.;m.c=0.;m.ao=1.;m.n=vec2(0);}
`;

export const GARDEN = {
  /* Handmade paper. With a band: the edge of a veranda, then the moss outside. */
  washi: `${PLANK}${STONE}${MOSS}${PAPER}
M scene(vec2 p){M m;vec2 w=p/uS;paper(m,w);
 if(uEngrave>0.){vec4 d=decal(p);m.h-=d.a*2.4;m.ao*=1.-.16*d.a;m.a*=1.-.10*d.a;}
 if(uBand<=0.)return m;
 float y=p.y-(uRes.y-uBand);if(y<0.){m.ao*=1.-.20*exp(y/16.);return m;}
 float deck=uBand*.60,n=3.;float bh=deck/n;
 if(y<deck){float row=floor(y/bh),c=y-row*bh;float id=h1(vec2(row,3.));m.h=0.;plank(m,vec2(c/uS+row*300.,p.x/uS+row*777.),id,bh/uS);m.t=0.;m.n=m.n.yx;
  float d=min(c,bh-c);if(row<.5&&c<bh*.5)d=c+.6;joint(m,d,5.);
  // The last board turns down over a rounded nose.
  float e=deck-y;if(e<15.){float k=1.-e/15.;m.h-=k*k*15.;m.a*=1.-.10*k;}return m;}
 moss(m,w);
 float R=uBand*.40;for(int i=0;i<3;i++){float fi=float(i);vec3 S=vec3(uRes.x*(i==0?.70:i==1?.835:.925),uRes.y-uBand*(i==0?.10:i==1?.20:.03),R*(i==0?1.25:i==1?.62:.80));vec2 q;
  float ds=stone(p-vec2(.07,.13)*S.z,S,fi*1.3,1.75,q);m.ao*=1.-.62*smoothstep(1.22,.90,ds);
  float d=stone(p,S,fi*1.3,1.75,q);if(d<1.)rock(m,w,d,S.z,fi+1.);}
 m.ao*=1.-.88*exp(-(y-deck)/(uBand*.085)); // shade under the boards
 return m;}`,

  /* Natural leather, tanned with bark: smooth, darker where it is worked. Hand sewn. */
  hide: `${STITCH}
void crease(inout M m,float d,float w){m.h-=w*.8*exp(-d*d/(w*w));m.ao*=1.-.34*exp(-d*d/(w*w*.7));m.a*=1.-.28*exp(-d*d/(w*w*1.6));}
M scene(vec2 p){M m;vec2 w=p/uS;float body=fbm(w*.013+2.),mid=fbm(w*.05+8.);
 // Pores sit in loose groups; fine wrinkles run mostly one way.
 vec3 a=cells(w*vec2(1.02,1.22)+fbm(w*.2)*.8),b=cells(w*2.3+4.);float crowd=smoothstep(.34,.66,fbm(w*.06+30.));
 float pore=smoothstep(.12+.14*h1(vec2(a.y*51.,3.)),.03,a.z)*step(.42,a.y)*(.15+.85*crowd);
 float grain=smoothstep(0.,.42,b.x);vec2 k=rot(.5+.5*mid)*w;
 float r1=abs(vn(vec2(k.x*.11,k.y*.62)+fbm(w*.07)*5.)-.5)*2.;float wr=smoothstep(.13,.0,r1)*smoothstep(.46,.72,fbm(w*.028+12.));
 vec3 tan_=mix(vec3(.400,.176,.062),vec3(.560,.272,.108),smoothstep(.22,.78,body*.65+mid*.35));
 m.a=tan_*(.95+.07*grain)*(1.-.20*pore)*(1.-.09*wr);
 m.h=grain*uS*.050-pore*uS*.15-wr*uS*.07+mid*uS*.9;m.n=vec2(0);m.r=.43+.10*(1.-body)+.08*pore;m.m=0.;m.t=0.;m.an=0.;m.c=0.;m.ao=1.-.18*pore;
 vec3 th=vec3(.80,.735,.585);float per=uS*3.38,tw=uS*.36;
 vec2 hw=uRes*.5,c=p-hw;float bx=hw.x-abs(c.x),by=hw.y-abs(c.y);float R=uS*6.;
 // Rounded corners, so the seam turns as thread does.
 vec2 qc=vec2(R-bx,R-by);float ed=qc.x>0.&&qc.y>0.?R-length(qc):min(bx,by);
 m.a*=mix(vec3(.40,.31,.27),vec3(1.),smoothstep(-uS*.3,uS*3.4,ed));m.h-=pow(max(0.,1.-ed/(uS*1.9)),2.)*uS*1.6;m.r=mix(.30,m.r,smoothstep(0.,uS*2.2,ed));
 float in_=uS*5.2;crease(m,ed-uS*3.3,uS*.34);
 float sd=ed-in_;m.h-=uS*.75*exp(-sd*sd/(uS*uS*1.1));m.ao*=1.-.22*exp(-abs(sd)/(uS*.9));
 if(!(qc.x>-in_&&qc.y>-in_)||min(bx,by)>in_*1.6){if(by<bx)stitch(m,(by-in_)*sign(c.y),floor(uRes.x/per)*per*p.x/uRes.x,per,tw,th,0.);else stitch(m,(bx-in_)*sign(c.x),floor(uRes.y/per)*per*p.y/uRes.y,per,tw,th,PI*.5);}
 // Two hides lapped and sewn, a little off the middle.
 if(uObj.z>0.){float x=p.x-uObj.x+sin(p.y/uRes.y*2.4+.4)*uObj.z*.10;float sl=cos(p.y/uRes.y*2.4+.4)*uObj.z*.24/uRes.y;float d=x/sqrt(1.+sl*sl);
  if(ed>in_*1.5){float up=smoothstep(-1.2,1.2,d);m.h+=up*uS*1.5;m.a*=1.-.44*exp(-max(d,0.)/(uS*.55))*step(0.,d);m.a*=mix(1.,.90,up*.5);
   m.ao*=1.-.72*exp(-max(-d,0.)/(uS*.75))*step(d,0.);crease(m,d-uS*1.5,uS*.28);
   for(int i=0;i<2;i++){float o=uS*(i==0?3.1:6.4);m.h-=uS*.6*exp(-(d-o)*(d-o)/(uS*uS));stitch(m,d-o,p.y+float(i)*per*.5,per,tw,th,PI*.5);}}}
 if(uEngrave>0.){vec4 d=decal(p);m.h-=d.a*uS*.9;m.a*=1.-.46*d.a;m.r=mix(m.r,.33,d.a);m.ao*=1.-.20*d.a;}
 return m;}`,

  /* Hinoki boards, planed and left bare. With a band, it is a single board. */
  hinoki: `${PLANK}
M scene(vec2 p){M m;m.h=0.;
 if(uAcross>0.){ // one long board seen from the front, its top edge catching the light
  plank(m,vec2(p.y/uS+60.,p.x/uS+90.),.37,uRes.y/uS);m.t=0.;m.n=m.n.yx;float e=min(p.y,uRes.y-p.y),x=min(p.x,uRes.x-p.x);float k=max(0.,1.-min(e,x)/5.);m.h-=k*k*5.;return m;}
 float bw=uBand>0.?uRes.x:uRes.x/max(1.,floor(uRes.x/(uS*118.)+.5));float n=floor(p.x/bw),c=p.x-n*bw;float id=h1(vec2(n,5.));
 plank(m,vec2(c/uS,p.y/uS+n*431.),id,bw/uS);m.t=PI*.5;joint(m,min(c+(n<.5?9.:0.),bw-c+(n>uRes.x/bw-1.5?9.:0.)),4.5);
 if(uEngrave>0.){vec4 d=decal(p);m.h-=d.a*3.2;m.ao*=1.-.36*d.a;m.a*=1.-.30*d.a;}
 return m;}`,

  /* A bed of moss with stones set in it. */
  moss: `${STONE}${MOSS}
M scene(vec2 p){M m;vec2 w=p/uS;moss(m,w);float R=uObj.z;
 if(uBand>0.){ // stepping stones, one to each band, left foot and right foot
  float n=floor(p.y/uBand);for(int i=-1;i<=1;i++){float k=n+float(i);if(k<0.||k*uBand>uRes.y-uBand*.5)continue;float o=h1(vec2(k,2.));
   vec3 S=vec3(uRes.x*(.5+(mod(k,2.)<.5?-.115:.115)+(o-.5)*.05),(k+.5)*uBand,uRes.x*(.27+.05*o));vec2 q;float sq=1.22+.18*o;
   float ds=stone(p-vec2(.09,.13)*S.z,S,k*1.7+.2,sq,q);m.ao*=1.-.66*smoothstep(1.24,.88,ds);
   float d=stone(p,S,k*1.7+.2,sq,q);if(d<1.)rock(m,w,d,S.z,k+1.);}
  return m;}
 if(R<=0.)return m;
 for(int i=0;i<3;i++){float fi=float(i);vec3 S=vec3(uObj.xy+(i==0?vec2(0.):i==1?vec2(-1.62,.62):vec2(1.30,-.86))*R,R*(i==0?1.:i==1?.44:.36));vec2 q;float sq=i==0?1.22:1.12;
  float ds=stone(p-vec2(.09,.13)*S.z,S,fi*1.1+.3,sq,q);m.ao*=1.-.66*smoothstep(1.24,.88,ds);
  float d=stone(p,S,fi*1.1+.3,sq,q);if(d<1.)rock(m,w,d,S.z,fi+2.);}
 return m;}`,

  /* Raked gravel around three stones. */
  sand: `${STONE}
M scene(vec2 p){M m;vec2 w=p/uS;float R=max(uObj.z,1.);vec2 o=uObj.xy;
 vec3 S[3];S[0]=vec3(o+vec2(.05,.10)*R,R*.46);S[1]=vec3(o+vec2(-.68,.44)*R,R*.23);S[2]=vec3(o+vec2(.66,-.46)*R,R*.15);
 float per=uS*5.4;float f=p.y+sin(p.x*.0042)*9.;float best=9e9;vec2 q;int id=-1;
 if(uObj.z>0.)for(int i=0;i<3;i++){float d=(stone(p,S[i],float(i)*1.1+.3,i==0?1.25:1.12,q)-1.)*S[i].z;if(d<best){best=d;id=i;}}
 float lim=per*(id==0?6.:id==1?4.:3.);bool ringz=best<lim;float ph=ringz?best/per:f/per;
 float rk=.5+.5*cos(ph*6.2832);rk=pow(rk,.75);float ed=ringz?1.-.8*smoothstep(lim-per*.45,lim,best):1.;
 // Rounded chips of pale granite, two sizes, the small ones showing between the large.
 vec3 g=cells(w*.78),g2=cells(w*1.55+9.);float big=smoothstep(.62,.18,g.z),low=smoothstep(.60,.15,g2.z)*(1.-big);float gr=max(big,low*.62);
 float id_=mix(g2.y,g.y,step(low,big));vec3 chip=mix(vec3(.60,.595,.53),vec3(.86,.85,.78),id_);chip=mix(chip,vec3(.40,.41,.385),step(.93,id_)*.7);chip=mix(chip,vec3(.76,.66,.52),step(id_,.07)*.6);
 m.a=chip*mix(.74,1.,gr)*(.94+.10*fbm(w*.02));m.a*=mix(.86,1.,rk);
 m.h=rk*per*.20*ed+(big*.42+low*.16)*uS;m.n=vec2(0);m.r=.9;m.m=0.;m.an=0.;m.t=0.;m.c=0.;m.ao=mix(.72,1.,rk)*mix(.66,1.,smoothstep(0.,.6,gr));
 if(uObj.z>0.)for(int i=0;i<3;i++){vec2 qs;float ds=stone(p-vec2(.10,.15)*S[i].z,S[i],float(i)*1.1+.3,i==0?1.25:1.12,qs);m.ao*=1.-.55*smoothstep(1.16,.86,ds);
  float d=stone(p,S[i],float(i)*1.1+.3,i==0?1.25:1.12,q);if(d<1.)rock(m,w,d,S[i].z,float(i)+4.);}
 return m;}`,
};

export type GardenKind = keyof typeof GARDEN;

/**
 * Morning in the garden: a wide soft sky, a low sun through leaves, and green
 * light coming back up from the moss. A surface in full sun shows about its own colour.
 */
export const DAYLIGHT = `#version 300 es
precision highp float;out vec4 o;
#define texture2D texture
uniform sampler2D t0,t1,t2,uLeaves;uniform vec2 uRes,uEye,uLamp,uAt;uniform float uPx,uAng,uLampK,uD,uTime;
#define PI 3.14159265
${DAPPLE}${NEUTRAL}
vec3 env(vec3 r,float g){vec2 d=r.xy/(.35+max(r.z,0.));float w=.10+g*.9;
 vec3 sky=mix(vec3(.60,.66,.66),vec3(.90,.95,.95),smoothstep(.9,-1.1,d.y));
 sky=mix(sky,vec3(.33,.42,.24),smoothstep(.15-w*.4,1.2+w*.4,d.y)*.75);
 float glow=exp(-dot(d-vec2(-.62,-.78),d-vec2(-.62,-.78))/(.10+g*1.2));
 return sky*.62+vec3(1.,.95,.84)*glow*(.9/(1.+g*2.));}
void main(){vec2 fc=vec2(gl_FragCoord.x,uRes.y/uPx-gl_FragCoord.y);vec2 p=fc*uPx;ivec2 ip=ivec2(p/uPx);
 vec4 A=texelFetch(t0,ip,0),B=texelFetch(t1,ip,0),C=texelFetch(t2,ip,0);
 vec3 al=A.rgb*A.rgb;float ro=max(A.a,.06),ao=C.r;
 vec2 xy=B.rg*2.-1.;float ca=cos(uAng),sa=sin(uAng);xy=mat2(ca,sa,-sa,ca)*xy;
 vec3 N=normalize(vec3(xy,sqrt(max(1.-dot(xy,xy),.02))));
 float ta=B.b*PI+uAng;vec3 T=vec3(cos(ta),sin(ta),0.);T=normalize(T-N*dot(N,T));vec3 Bt=cross(N,T);float an=B.a;
 vec3 V=normalize(vec3((uEye-p)/uD,1.));float nv=max(dot(N,V),.05);
 vec3 F=vec3(.04+(max(1.-ro,.04)-.04)*pow(1.-nv,5.));
 vec3 sun=normalize(vec3(-.50,-.62,.60));float nl=max(dot(N,sun),0.);
 float leaf=mix(.34,1.,dapple(uLeaves,p+uAt,uTime));
 vec3 H=normalize(sun+V);float ax=max(ro*ro*(1.-an*.80),.01),ay=max(ro*ro*(1.+an*1.6),.01);
 float hx=dot(H,T)/ay,hy=dot(H,Bt)/ax,hz=max(dot(H,N),0.);
 // Fibres lie along T: the sheen spreads across them.
 float dn=mix(hx*hx+hy*hy+hz*hz,hx*hx*(ay*ay)/(ax*ax)+hy*hy*(ax*ax)/(ay*ay)+hz*hz,step(.01,an));
 float D=min(1./(PI*ax*ay*dn*dn+1e-4),9.);
 vec3 sunc=vec3(1.,.945,.845);
 // Sky from above, and a little green from the ground onto anything facing down.
 vec3 amb=mix(vec3(.50,.525,.535),vec3(.40,.47,.36),clamp(N.y*.9+.12,0.,1.));
 vec3 L=vec3(uLamp-p,260.);float ld=dot(L,L);float hand=max(dot(N,L)/sqrt(ld),0.)/(1.+ld/160000.)*uLampK;
 // Shade in a crease takes on the colour of the material around it.
 vec3 aoc=pow(vec3(ao),1.-.42*al);
 vec3 c=al*(amb*aoc+sunc*nl/.60*.585*leaf*mix(aoc,vec3(1.),.35)+vec3(1.,.97,.90)*hand*.055*ao);
 c+=F*(env(reflect(-V,N),ro)*(.55+.45*leaf)+sunc*D*nl*.62*leaf)*ao*mix(1.,.55,smoothstep(.6,.9,ro));
 c=neutral(c*1.03);
 c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
 float nz=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;
 o=vec4(clamp(c,0.,1.)+nz/255.,1.);}`;
