import type { Solid } from "./solids";

/**
 * An open six-speed gate on four pillars, with the rods it moves left showing
 * underneath. The lever stands in third. One unit is about 90 mm.
 */
export const gate: Solid = {
  name: "gate",
  slant: 0.84,
  top: 1.85,
  drop: 0.62,
  reach: [2.3, 1.75],
  code: `
vec3 own(vec3 w){vec2 q=turn(w.xz,-.20);return vec3(q.x,w.y,q.y);}
float slots(vec2 o){float g=seg(o,vec2(-.52,0.),vec2(.52,0.));for(int i=0;i<3;i++){float x=-.52+.52*float(i);g=min(g,seg(o,vec2(x,-.36),vec2(x,.36)));}return g-.066;}
const vec3 FOOT=vec3(0.,.26,-.30),HEAD_=vec3(.02,1.44,-.52);
float map(vec3 w,out float id){vec3 p=own(w);vec2 o=p.xz;float d=9.;id=0.;
 float b=box(o,vec2(.94,.66),.12),g=slots(o);
 float pl=ex(max(b,-g),p.y-.60,.045,.012);pl=max(pl,-(g-.022+(.645-p.y)*.9)*.74);add(d,id,pl,1.); // bevelled slots
 vec2 c=abs(o)-vec2(.81,.55);float r=length(c);
 add(d,id,ex(r-.048,p.y-.32,.26,.01),2.);
 vec2 hx=abs(c);float hex=max(hx.x*.866+hx.y*.5,hx.y)-.026;add(d,id,max(ex(r-.056,p.y-.66,.026,.012),-ex(hex,p.y-.69,.024,.001)),2.);
 add(d,id,ex(box(o,vec2(.96,.68),.14),p.y-.035,.035,.012),3.);
 // selector rods, their joints, and the cross shaft
 float z=abs(p.z)-.20;
 add(d,id,max(length(vec2(p.y-.26,z))-.040,abs(p.x-.36)-1.10),4.);
 vec3 j=vec3(p.x-1.46,p.y-.26,z);add(d,id,length(j)-.082,5.);add(d,id,ex(length(j.yz)-.066,p.x-1.35,.035,.008),4.);
 add(d,id,rod(vec3(p.x,p.y,p.z),vec3(1.46,.26,-.36),vec3(1.46,.26,.36),.026),2.);
 for(int i=0;i<3;i++){float x=-.52+.52*float(i);add(d,id,ex(length(vec2(p.y-.26,z))-.075,p.x-x,.055,.012),2.);}
 add(d,id,rod(p,vec3(-.62,.16,0.),vec3(.62,.16,0.),.030),4.);
 // the lever
 vec3 ax=HEAD_-FOOT;float t=clamp(dot(p-FOOT,ax)/dot(ax,ax),0.,1.);
 add(d,id,length(p-FOOT-ax*t)-mix(.052,.034,t),6.);add(d,id,length(p-FOOT)-.115,5.);
 vec3 a=FOOT+ax*.42,e=FOOT+ax*.50;add(d,id,rod(p,a,e,.066),5.);
 vec3 k=p-HEAD_-ax*.075;add(d,id,length(k*vec3(1.,1.06,1.))-.205,7.);
 vec3 u=normalize(ax);float h=dot(p-HEAD_,u);add(d,id,ex(length(p-HEAD_-u*h)-.075,h+.09,.035,.012),6.);
 return d*.9;}
void paint(inout M m,inout vec3 n,vec3 w,float id,float R){vec3 p=own(w);vec3 X=vec3(.980,0.,.199),Z=vec3(-.199,0.,.980);
 float b=vn(vec2(p.x*R*.03,p.z*R*1.5))*.6+vn(vec2(p.x*R*.09,p.z*R*2.8))*.4;
 if(id<1.5){bool top=n.y>.9;metal(m,TI*(top?.92+.14*b:1.12),top?.27+.12*b:.20,top?.88:.4,X);if(top){n=normalize(n+Z*(b-.5)*.07);
   vec2 at=uObj.xy+p.xz*R;vec4 c=decal(at);vec2 k=vec2(1.2,0.);vec2 gr=vec2(decal(at+k.xy).a-decal(at-k.xy).a,decal(at+k.yx).a-decal(at-k.yx).a);
   m.a=mix(m.a,vec3(.03),c.a*.85);m.m=mix(m.m,.2,c.a);n=normalize(n+(X*gr.x+Z*gr.y)*.5);
   // faint wear where the lever has run
   float s=slots(p.xz);m.r+=.10*exp(-max(s,0.)/.05)*vn(p.xz*40.);}}
 else if(id<2.5)metal(m,TI*.85,.24,.5,X);
 else if(id<3.5)metal(m,TD*(.9+.2*b),.38,.85,X);
 else if(id<4.5)metal(m,TI*1.15,.16,.3,X);
 else if(id<5.5){metal(m,CU*(.92+.12*b),.22,.4,X);}
 else if(id<6.5)metal(m,TI*1.1,.17,.55,normalize(cross(HEAD_-FOOT,vec3(0.,0.,1.))));
 else{ // walnut knob under lacquer, with a copper button let into the top
  vec3 k=p-HEAD_-(HEAD_-FOOT)*.075;float v=vn(vec2(k.x*26.+fbm(k.xz*6.)*9.,k.z*5.+k.y*4.));m.a=mix(vec3(.026,.0125,.0068),vec3(.115,.058,.030),v);m.r=.30;m.c=0.;m.m=.25;
  vec3 u=normalize(HEAD_-FOOT);float r=length(k-u*dot(k,u));if(dot(k,u)>0.&&r<.088){metal(m,CU,.2,.5,X);if(r>.078)m.ao*=.35;}}
}`,
};
