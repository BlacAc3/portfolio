/**
 * Solid objects resting on a material, described by distance functions and
 * traced once, when the surface is baked. Afterwards only the light moves.
 *
 * An object supplies `map(p, id)`, the distance to its surface and which part
 * that is, and `paint(m, n, p, id, R)`, what the part is made of. x points
 * right, y up off the floor, z towards the viewer; the floor is y = 0.
 */
export interface Solid {
  name: string;
  /** How far the camera looks down, in radians: 0 is level, 1.57 straight down. */
  slant: number;
  /** Highest point. */
  top: number;
  /** How far below the middle of the object its spot on the floor sits. */
  drop: number;
  /** Half the space it and its shadow need, across and down. */
  reach: [number, number];
  /** Size of the detail that shadows must pick up; 1 for big objects. */
  fine?: number;
  code: string;
}

const f = (n: number) => n.toFixed(4);

export const solidCode = (o: Solid) => `
#define SOLID
const float CE=${f(Math.cos(o.slant))},SE=${f(Math.sin(o.slant))},TOP=${f(o.top)},DROP=${f(o.drop)},FINE=${f(o.fine ?? 1)};
const vec2 REACH=vec2(${f(o.reach[0])},${f(o.reach[1])});
const vec3 UP=vec3(0.,CE,-SE),EYE=vec3(0.,SE,CE);
const vec3 SUN=normalize(vec3(-.52,.66*CE+.62*SE,.62*CE-.66*SE));
// The car's metals: titanium, darker machined titanium, and copper.
const vec3 TI=vec3(.47,.450,.425),TD=vec3(.155,.148,.140),CU=vec3(.64,.285,.140),CREAM=vec3(.80,.755,.67),COAL=vec3(.0125,.0122,.0118);
float ex(float d,float h,float t,float e){vec2 q=vec2(d+e,abs(h)-t+e);return min(max(q.x,q.y),0.)+length(max(q,0.))-e;} // flat shape given thickness and soft edges
float rod(vec3 p,vec3 a,vec3 b,float r){vec3 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r;}
void add(inout float d,inout float id,float x,float i){if(x<d){d=x;id=i;}}
vec2 turn(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
void along(inout M m,vec3 t){m.t=mod(atan(-dot(t,UP),t.x)+PI,PI);}
void metal(inout M m,vec3 c,float r,float an,vec3 t){m.a=c;m.m=1.;m.r=r;m.an=an;along(m,t);}
${o.code}
float dist(vec3 p){float i;return map(p,i);}
float shadow(vec3 p,vec3 n){float s=1.,t=.03*FINE;p+=n*.012*FINE;
 for(int i=0;i<28;i++){float d=dist(p+SUN*t);s=min(s,.5+.5*d/(.075*t+.004*FINE));if(s<.01||t>TOP*1.6+.2)break;t+=clamp(d,.025*FINE,.22);}
 s=clamp(s,0.,1.);return s*s*(3.-2.*s);}
float hollow(vec3 p,vec3 n){float o=0.,k=1.;for(int i=0;i<5;i++){float h=(.02+.13*float(i))*FINE;o+=(h-dist(p+n*h))*k;k*=.72;}return clamp(1.-1.05*o/FINE,0.,1.);}
/** True where the object is; otherwise m.ao holds its shadow on the floor. */
bool trace(vec2 q,float R,inout M m){
 vec3 o=vec3(q.x,0.,0.)-UP*(q.y-DROP);
 vec3 fl=o-EYE*(o.y/EYE.y);
 float t=TOP/EYE.y,id=0.;bool hit=false;
 for(int i=0;i<110;i++){float d=map(fl+EYE*t,id);if(d<.0014){hit=true;break;}t-=d*.84;if(t<0.)break;}
 // One path for object and floor: each extra call to map() makes the shader slower to compile.
 vec3 p=hit?fl+EYE*t:fl,n=vec3(0.,1.,0.);
 if(hit){n=vec3(0.);for(int i=0;i<4;i++){vec3 e=vec3(i==0||i==3?1.:-1.,i==1||i==3?1.:-1.,i==2||i==3?1.:-1.);n+=e*dist(p+e*.0020);}n=normalize(n);}
 float sh=shadow(p,n),oc=hollow(p,n);
 if(!hit){float c=max(dist(p),0.);m.ao=(sh*.80+.20)*mix(.25,1.,oc)*(1.-.62*exp(-c/.07)-.30*exp(-c/.32));return false;}
 m.ao=mix(.30,1.,sh)*mix(.18,1.,oc);
 paint(m,n,p,id,R);n=normalize(n);
 m.n=vec2(n.x,-dot(n,UP))/max(dot(n,EYE),.16);return true;}
`;

/** Placed over the finished floor: four samples a pixel, so edges are smooth. */
export const SOLID_OVER = `
 vec2 q=(p-uObj.xy)/uObj.z;
 if(abs(q.x)<REACH.x&&abs(q.y)<REACH.y){M s;s.a=vec3(0);s.r=s.m=s.ao=s.c=s.t=s.an=0.;vec3 nn=vec3(0);float hits=0.,sh=0.;
  for(int i=0;i<4;i++){vec2 k=(i==0?vec2(.12,.38):i==1?vec2(.38,-.12):i==2?vec2(-.12,-.38):vec2(-.38,.12))*uPx;
   M x;x.a=vec3(0);x.h=x.t=x.an=x.c=x.m=0.;x.r=.5;x.ao=1.;x.n=vec2(0);
   if(trace(q+k/uObj.z,uObj.z,x)){if(hits<.5){s.t=x.t;s.an=x.an;}hits++;s.a+=x.a;s.r+=x.r;s.m+=x.m;s.ao+=x.ao;s.c+=x.c;nn+=normalize(vec3(x.n,1.));}else sh+=x.ao;}
  if(hits<3.5)m.ao*=sh/(4.-hits);
  if(hits>.5){float c=hits*.25;m.a=mix(m.a,s.a/hits,c);m.r=mix(m.r,s.r/hits,c);m.m=mix(m.m,s.m/hits,c);m.ao=mix(m.ao,s.ao/hits,c);m.c=mix(m.c,s.c/hits,c);
   N=normalize(mix(N,normalize(nn),c));if(c>.4){m.t=s.t;m.an=s.an;}}}
`;
