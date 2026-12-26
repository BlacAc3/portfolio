import type { Solid } from "./solids";

/**
 * Two loose rear wheels, one standing and one lying flat. Lengths are in tyre
 * radii (352 mm), so the 375 mm tread is 1.06 wide and the 18 inch rim ends
 * at 0.65. No brake disc: that stays on the car.
 */
export const wheels: Solid = {
  name: "wheels",
  slant: 0.56,
  top: 2.1,
  drop: 0.62,
  reach: [2.9, 2.4],
  code: `
// Each wheel: centre, and the three directions of its own frame (last one is the axle).
const vec3 C0=vec3(-.74,1.,-.62),C1=vec3(.80,.53,.50);
const mat3 F0=mat3(.8253,0.,-.5646, 0.,1.,0., .5646,0.,.8253);
const mat3 F1=mat3(.9211,0.,.3894, .3894,0.,-.9211, 0.,1.,0.);
float ring(float r,float z,float at,float hz,float w,float h,float e){return box(vec2(r-at,z-hz),vec2(w,h),e);}
/** Distance to one wheel; id: 1 rubber, 2 forged metal, 3 nut. */
float wheel(vec3 p,out float id){
 float r=length(p.xy),z=p.z,az=abs(z);id=1.;
 float hw=.505+.025*cos((r-.80)*8.);
 float d=box(vec2(r+.022*z*z*3.6-.838,z),vec2(.162,hw),.10);
 d-=.0035*smoothstep(.010,.0,abs(r-.735))+.003*smoothstep(.008,.0,abs(r-.925)); // moulded rings
 float m=min(ring(r,z,.655,0.,.016,.46,.008),ring(r,az,.668,.468,.024,.020,.014));
 float a=atan(p.y,p.x),k=PI/5.;a=mod(a+k*.5,k)-k*.5;vec2 s=r*vec2(cos(a),sin(a));
 float dish=.27+.13*smoothstep(.14,.62,r);float w=mix(.066,.036,smoothstep(.12,.55,r))+.05*smoothstep(.56,.66,r);
 float sp=box(vec2(s.y,z-dish),vec2(w,.045),.014);
 sp=max(sp,-box(vec2(s.y,z-dish-.05),vec2(w*.42,.028),.008));sp=max(sp,max(r-.65,.12-r));
 m=min(m,sp);m=min(m,box(vec2(r,z-.27),vec2(.185,.075),.022));m=max(m,.06-r);
 float lug=.012*smoothstep(-.2,.2,cos(atan(p.y,p.x)*8.));
 float n=max(box(vec2(r,z-.362),vec2(.105+lug,.044),.014),.062-r);
 if(m<d){d=m;id=2.;}if(n<d){d=n;id=3.;}return d;}
/** The lying wheel's parts are numbered from 11. */
float map(vec3 p,out float id){float a=9.,b=9.,i=0.,j=0.;
 vec3 q0=p-C0,q1=p-C1;float s0=length(q0)-1.15,s1=length(q1)-1.15;
 a=s0>.25?s0:wheel(q0*F0,i);b=s1>.25?s1:wheel(q1*F1,j);
 if(a<b){id=i;return a;}id=j+10.;return b;}
void paint(inout M m,inout vec3 n,vec3 p,float id,float R){float who=step(10.,id);id-=who*10.;
 vec3 l=who<.5?(p-C0)*F0:(p-C1)*F1,ax=who<.5?F0[2]:F1[2];
 vec3 ln=who<.5?n*F0:n*F1;float r=length(l.xy),an=atan(l.y,l.x);
 vec3 rad=normalize(p-(who<.5?C0:C1)-ax*l.z),tg=cross(ax,rad);
 if(id<1.5){
  float tread=smoothstep(.55,.9,dot(ln.xy,l.xy)/max(r,.01));
  float grit=vn(vec2(an*190.,l.z*70.)),run=vn(vec2(l.z*46.,an*3.))*.6+vn(vec2(l.z*120.,an*7.))*.4;
  // Scrubbed tread: a dull grey bloom, streaked round the tyre, rougher at the shoulders.
  float bloom=tread*(.45+.55*run)*(.7+.3*smoothstep(.5,.3,abs(l.z)));
  m.a=mix(COAL,vec3(.040,.0388,.037),bloom)*(.85+.3*grit);
  m.r=mix(.50,.66+.12*grit,tread);
  n=normalize(n+tg*(grit-.5)*.10*tread+ax*(run-.5)*.12*tread);
  if(l.z>0.&&ln.z>.35){vec4 c=decal(uObj.xy+vec2(l.x,-l.y)*R);m.a=mix(m.a,c.rgb*.92,c.a*.95);m.r=mix(m.r,.46,c.a);}
 }else if(id<2.5){
  float b=vn(vec2(r*R*1.2,an*3.));
  metal(m,mix(TD*1.5,TI*1.25,smoothstep(.645,.655,r)*step(.44,abs(l.z)))*(.92+.14*b),.27+.10*b,.72,tg);
  }else{float b=vn(vec2(r*R,an*4.));metal(m,CU*(.9+.15*b),.25+.1*b,.5,tg);}
}
`,
};
