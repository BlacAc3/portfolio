import type { Solid } from "./solids";

/** An engine start button in a knurled ring, with its guard flipped up. */
export const starter: Solid = {
  name: "starter",
  slant: 0.8,
  top: 1.55,
  drop: 0.42,
  reach: [2.1, 1.9],
  code: `
vec3 own(vec3 w){vec2 q=turn(w.xz,-.26);return vec3(q.x,w.y,q.y);}
float map(vec3 w,out float id){vec3 p=own(w);float r=length(p.xz),a=atan(p.z,p.x),d=9.;id=0.;
 add(d,id,ex(r-1.02,p.y-.045,.045,.020),1.);
 float s=a*78./6.28318,z=p.y*13.;float kn=.010*(abs(fract(s+z)-.5)+abs(fract(s-z)-.5))*smoothstep(.10,.13,p.y)*smoothstep(.38,.35,p.y);
 add(d,id,max(ex(r-.86-kn,p.y-.22,.20,.030),.70-r),2.);
 add(d,id,max(ex(r-.712,p.y-.21,.225,.014),.655-r),3.);
 float dome=.365+.035*(1.-r*r/.40);add(d,id,ex(r-.640,p.y-dome+.20,.20,.040),4.);
 float k=mod(a+.5236,1.0472)-.5236;vec2 c=r*vec2(cos(k),sin(k))-vec2(.94,0.);vec2 hx=abs(c);float hex=max(hx.x*.866+hx.y*.5,hx.y)-.020;
 add(d,id,max(ex(length(c)-.042,p.y-.10,.022,.010),-ex(hex,p.y-.125,.022,.001)),1.);
 // guard: hinge, and a hoop leaning back from it
 vec2 h=vec2(p.y-.17,p.z+1.02);add(d,id,ex(length(h)-.070,p.x,.50,.012),1.);add(d,id,ex(length(h)-.040,p.x,.57,.010),3.);
 add(d,id,ex(box(vec2(p.y-.09,p.z+.99),vec2(.09,.10),.03),abs(p.x)-.36,.07,.01),1.);
 float cb=.940,sb=.342;float up=h.x*cb-h.y*sb,ou=h.x*sb+h.y*cb;
 float o=box(vec2(p.x,up-.62),vec2(.66,.60),.28);add(d,id,ex(abs(o+.055)-.055,ou,.040,.018),5.);
 return d*.86;}
void paint(inout M m,inout vec3 n,vec3 w,float id,float R){vec3 p=own(w);float r=length(p.xz);vec3 X=vec3(.966,0.,.257),Z=vec3(-.257,0.,.966);
 vec3 rd=normalize(X*p.x+Z*p.z),tg=cross(vec3(0.,1.,0.),rd);float b=vn(vec2(r*R*1.5,atan(p.z,p.x)*3.))*.6+vn(vec2(r*R*3.,atan(p.z,p.x)*6.))*.4;
 if(id<1.5)metal(m,TI*.75*(.9+.16*b),.29+.1*b,.85,tg);
 else if(id<2.5)metal(m,TI*(.92+.12*b),.24,n.y>.7?.85:.2,tg);
 else if(id<3.5)metal(m,CU*(.95+.1*b),.20,.6,tg);
 else if(id<4.5){m.a=vec3(.0135,.0130,.0125);m.r=.33+.10*vn(p.xz*R*.4);m.c=.35;
  float ring=abs(r-.545);if(ring<.007)m.a=CREAM*.55;
  if(n.y>.8){vec4 c=decal(uObj.xy+p.xz*R);m.a=mix(m.a,c.rgb,c.a);}
  m.r+=.10*smoothstep(.45,.75,fbm(p.xz*5.))*smoothstep(.45,.0,r);} // finger marks
 else metal(m,TD*1.5*(.9+.2*vn(p.xy*R*.5)),.33,.4,X);
}`,
};
