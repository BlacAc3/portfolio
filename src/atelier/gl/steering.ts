import type { Solid } from "./solids";

/**
 * A formula steering wheel lying on its hub: our own shape, laid out as real
 * ones are. About 280 by 190 mm, one unit is 100 mm. A carbon body carries a
 * 4.3 inch screen under a row of shift lights, a column of buttons each side
 * and three rotary switches; moulded grips curve round two hand openings.
 * In the wheel's own frame x is right, y towards its top, z out of its face.
 */
export const steering: Solid = {
  name: "steering",
  slant: 1.08,
  top: 0.98,
  drop: 0.3,
  reach: [2.1, 1.7],
  fine: 0.7,
  code: `
vec3 own(vec3 w){return vec3(w.x*.985-w.z*.173,-(w.x*.173+w.z*.985),w.y-.62);}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
// Distance to a curve (exact, after Inigo Quilez); y is how far along it, 0 to 1.
vec2 curve(vec2 p,vec2 A,vec2 B,vec2 C){vec2 a=B-A,b=A-2.*B+C,c=a*2.,d=A-p;float kk=1./dot(b,b),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a);
 float P=ky-kx*kx,q=kx*(2.*kx*kx-3.*ky)+kz,h=q*q+4.*P*P*P;
 if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-q)*.5,u=sign(x)*pow(abs(x),vec2(1./3.));float t=clamp(u.x+u.y-kx,0.,1.);return vec2(length(d+(c+b*t)*t),t);}
 float z=sqrt(-P),v=acos(clamp(q/(P*z*2.),-1.,1.))/3.,m_=cos(v),n_=sin(v)*1.732050808;vec2 t=clamp(vec2(m_+m_,-n_-m_)*z-kx,0.,1.);
 vec2 e=d+(c+b*t.x)*t.x,f=d+(c+b*t.y)*t.y;float g=dot(e,e),k=dot(f,f);return g<k?vec2(sqrt(g),t.x):vec2(sqrt(k),t.y);}
/** Middle of the grip: over the shoulder, round, and in at the heel. y runs 0 to 2. */
vec2 grip(vec2 q){vec2 a=curve(q,vec2(.90,.665),vec2(1.275,.665),vec2(1.27,.10)),b=curve(q,vec2(1.27,.10),vec2(1.265,-.40),vec2(1.06,-.72));return a.x<b.x?a:vec2(b.x,b.y+1.);}
float column(int i){return i==0?.50:i==1?.30:i==2?.10:-.10;}
vec2 knob(int i){return i==0?vec2(0.,-.30):vec2(.45,-.31);}
float map(vec3 w,out float id){vec3 p=own(w);vec2 q=vec2(abs(p.x),p.y);float d=9.;id=0.;
 // body: a flat face, chamfered all round, arched at the bottom
 float b=max(box(q-vec2(0.,.11),vec2(.755,.665),.13),.62-length(q-vec2(0.,-1.12)));
 b=min(b,box(q-vec2(.92,.05),vec2(.26,.085),.05)); // spoke to the grip
 b=sm(b,box(q-vec2(.79,.645),vec2(.20,.120),.09),.10); // shoulder
 float shell=ex(b+.055*smoothstep(-.03,.10,p.z),p.z+.02,.105,.030);
 // raised frame that holds the screen and lights
 vec2 s=p.xy-vec2(0.,.33);float fr=box(s-vec2(0.,.045),vec2(.535,.365),.07);
 shell=min(shell,ex(fr,p.z-.10,.040,.016));
 add(d,id,shell,1.);
 // grips: deep, slightly flattened, waisted where the thumb rests
 vec2 g=grip(q);float fat=.118+.034*smoothstep(1.05,1.75,g.y)-.016*exp(-pow((g.y-1.)/.16,2.))-.030*smoothstep(.30,0.,g.y)-.006*smoothstep(1.24,1.36,q.x)*(.5+.5*cos(g.y*19.));
 // squarer than a tube: flat to the palm, full at the fingers
 vec2 gc=vec2(g.x,(p.z-.005)*.82);float gr=pow(pow(abs(gc.x),2.5)+pow(abs(gc.y),2.5),.4)-fat;
 gr=sm(gr,ex(box(q-vec2(1.10,.05),vec2(.12,.055),.05),p.z,.05,.03),.09);add(d,id,gr*.80,2.);
 // screen glass, sunk into the frame
 add(d,id,max(ex(box(s,vec2(.475,.270),.022),p.z-.138,.006,.003),-9.),3.);
 // shift lights: a row of fifteen, and three down each side
 vec2 l=vec2(p.x-clamp(floor(p.x/.062+.5),-7.,7.)*.062,p.y-.672);add(d,id,length(vec3(l,p.z-.134))-.0205,4.);
 l=vec2(q.x-.507,p.y-.33-clamp(floor((p.y-.33)/.075+.5),-1.,1.)*.075);add(d,id,length(vec3(l,p.z-.134))-.0165,4.);
 // buttons in guard rings
 for(int i=0;i<4;i++){float r=length(q-vec2(.645,column(i)));add(d,id,max(ex(r-.073,p.z-.095,.034,.010),.056-r),5.);add(d,id,ex(r-.050,p.z-.105,.030,.012),6.);}
 {float r=length(q-vec2(.835,.650));add(d,id,max(ex(r-.076,p.z-.10,.034,.010),.058-r),5.);add(d,id,ex(r-.052,p.z-.112,.030,.012),6.);}
 // rotary switches: printed skirt, knurled base, finger bar
 for(int i=0;i<2;i++){vec2 v=q-knob(i);float r=length(v),big=i==0?1.12:1.;
  add(d,id,ex(r-.158*big,p.z-.088,.012,.005),7.);
  add(d,id,ex(r-.088*big-.0035*cos(atan(v.y,v.x)*30.),p.z-.125,.035,.010),8.);
  vec2 t=turn(vec2(p.x-(i==0?0.:sign(p.x)*.45),v.y),i==0?.35:p.x>0.?.85:-.55);
  add(d,id,ex(box(t,vec2(.021,.082*big),.018),p.z-.19,.040,.010),8.);}
 // ridged thumb wheels at the inner edge of each opening
 {vec3 t=vec3(q.x-.905,p.y-.05,p.z-.075);float r=length(t.yz),a=atan(t.z,t.y);add(d,id,ex(r-.066-.004*cos(a*22.),t.x,.026,.006),9.);
  t.x-=.075;add(d,id,ex(r-.066-.004*cos(a*22.),t.x,.026,.006),9.);}
 // screws
 for(int i=0;i<3;i++){vec2 c=i==0?vec2(.685,.735):i==1?vec2(.70,-.42):vec2(.235,-.44);float r=length(q-c);add(d,id,max(ex(r-.024,p.z-.086,.010,.004),-ex(r-.011,p.z-.10,.012,.002)),5.);}
 // shift paddles behind, seen through the openings, and the hub it rests on
 vec2 k=turn(q-vec2(.98,.30),-.12);add(d,id,ex(box(k,vec2(.33,.13),.09),p.z+.20+.06*(q.x-.8),.012,.006),10.);
 k=turn(q-vec2(.95,-.32),.10);add(d,id,ex(box(k,vec2(.27,.11),.08),p.z+.23,.012,.006),11.);
 add(d,id,ex(length(p.xy-vec2(0.,.05))-.33,p.z+.36,.26,.02),12.);
 return d*.88;}
void weave(inout M m,inout vec3 n,vec2 at,vec3 X,vec3 Y,float R){
 vec2 g=at/.0235,c=floor(g),k=fract(g);float o=mod(c.x+c.y,4.);bool a=o<2.;float s=a?(o+k.y)*.5:(o-2.+k.x)*.5,u=a?k.x:k.y,h=h1(vec2(a?c.x:c.y,a?1.:2.));
 metal(m,vec3(.056,.054,.051)*(.85+.3*h),.36,.82,a?Y:X);float e=1.-pow(abs(u*2.-1.),5.);m.ao*=mix(.62,1.,e);
 n=normalize(n+(a?X:Y)*(u*2.-1.)*.15-(a?Y:X)*cos(PI*s)*.10);m.c=.75;}
void paint(inout M m,inout vec3 n,vec3 w,float id,float R){vec3 p=own(w);vec2 q=vec2(abs(p.x),p.y);vec3 X=vec3(.985,0.,-.173),Y=vec3(-.173,0.,-.985);
 float nz=vn(p.xy*R*.5);vec4 ink=decal(uObj.xy+vec2(p.x,-p.y)*R);
 if(id<1.5){vec2 s=p.xy-vec2(0.,.375);
  if(p.z>.105&&box(s,vec2(.535,.365),.07)<.004){m.a=vec3(.0165,.0160,.0155);m.r=.40+.08*nz;n=normalize(n+vec3(nz-.5)*.02);} // moulded frame
  else weave(m,n,p.xy,X,Y,R);
  if(n.y>.8)m.a=mix(m.a,ink.rgb,ink.a),m.m*=1.-ink.a;
  m.ao*=1.-.75*exp(-abs(grip(q).x-.115)/.007)*step(.6,q.x);} // where grip meets shell
 else if(id<2.5){vec3 c=cells(vec2(p.x+p.z*.7,p.y+p.z*.4)*120.);m.a=vec3(.0185,.0172,.0160);m.r=.60;
  n=normalize(n+vec3(vn(p.xy*150.)-.5,0.,vn(p.xy*150.+9.)-.5)*.05);m.ao*=mix(.90,1.,smoothstep(0.,.5,c.x));
  // palms polish the outside; a moulding line runs round the edge
  m.r-=.16*smoothstep(1.24,1.34,q.x)*smoothstep(.45,.75,fbm(p.xy*4.)+.18);
  if(n.y<.6)m.ao*=1.-.35*exp(-abs(p.z-.005)/.006);
  // fine ribs where the fingers wrap
  float in_=smoothstep(1.19,1.10,q.x)*step(1.1,grip(q).y);n=normalize(n+Y*cos(p.y*190.)*.10*in_);m.ao*=1.-.18*in_*(.5+.5*sin(p.y*190.));}
 else if(id<3.5){m.a=mix(vec3(.004),ink.rgb*1.25,ink.a);m.r=.18;m.ao=mix(m.ao,1.,.85);m.c=.6;n=vec3(0.,1.,0.);}
 else if(id<4.5){bool top=p.y>.62&&q.x<.47;float i=floor(p.x/.062+.5);
  bool lit=top&&i<3.5;m.a=!top?vec3(.05,.048,.045):i<-2.5?CREAM:i<3.5?CU*1.35:vec3(.05,.048,.045);m.r=.22;if(lit)m.ao=1.;m.c=.5;}
 else if(id<5.5){m.a=vec3(.020,.0195,.019);m.r=.42;if(length(q-vec2(.685,.735))<.03||p.y<-.36)metal(m,TI*.8,.3,.4,X);}
 else if(id<6.5){float i=floor((.60-p.y)/.20);bool r=p.x>0.;
  m.a=p.y>.6?(r?CREAM*.85:CU*.95):i<.5?(r?COAL*2.:CREAM*.85):i<1.5?(r?CU*.95:COAL*2.):i<2.5?(r?CREAM*.85:CU*.95):COAL*2.;
  m.r=.44;if(n.y>.75)m.a=mix(m.a,ink.rgb,ink.a);}
 else if(id<7.5){m.a=vec3(.017,.0165,.016);m.r=.46;if(n.y>.75)m.a=mix(m.a,ink.rgb,ink.a);}
 else if(id<8.5){vec2 v=q-(abs(p.x)<.25?knob(0):knob(1));m.a=abs(p.x)<.25?CU*.72:vec3(.026,.025,.024);m.m=abs(p.x)<.25?1.:0.;m.r=abs(p.x)<.25?.30:.42;
  if(p.z>.215){vec2 t=turn(vec2(p.x-(abs(p.x)<.25?0.:sign(p.x)*.45),v.y),abs(p.x)<.25?.35:p.x>0.?.85:-.55);if(abs(t.x)<.0065&&t.y>.012){m.a=CREAM;m.m=0.;}}}
 else if(id<9.5){metal(m,q.x<.94?CU*.9:TI*.55,.30,.3,X);}
 else if(id<11.5){weave(m,n,p.xy,X,Y,R);if(abs(n.y)<.7)metal(m,CU,.28,.4,X);}
 else metal(m,TI*.7*(.9+.15*nz),.28,.6,X);
}`,
};
