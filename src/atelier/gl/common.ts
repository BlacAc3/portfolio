/**
 * Materials in two steps. BAKE describes a surface once (colour, normal,
 * brushing direction, roughness) into three textures. LIGHT then lights those
 * textures, cheaply, every time the light or the sheet moves.
 * Units are CSS pixels with y pointing down; uS is pixels per millimetre.
 */
export const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;

export const NOISE = `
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

export const HEAD = `#version 300 es
precision highp float;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
uniform vec2 uRes;uniform float uPx,uS,uBand,uEngrave,uAcross;uniform vec3 uObj;uniform sampler2D uDecal;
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

export const TAIL = `
void main(){vec2 p=vec2(gl_FragCoord.x,gl_FragCoord.y)*uPx;const float e=.6;
 // Here, two steps aside for the slope, then three more samples a pixel for colour and finish, so
 // cut edges come out smooth. One call in a loop: written out six times, it compiles six times.
 M m;float hx=0.,hy=0.;vec2 n=vec2(0.);
 for(int i=0;i<6;i++){vec2 k=i==0?vec2(0.):i==1?vec2(e,0.):i==2?vec2(0.,e):(i==3?vec2(.38,-.12):i==4?vec2(-.12,-.38):vec2(-.38,.25))*uPx;
  M x=scene(p+k);if(i==0){m=x;n=x.n;}else if(i==1)hx=x.h;else if(i==2)hy=x.h;else{m.a+=x.a;m.r+=x.r;m.m+=x.m;m.ao+=x.ao;m.c+=x.c;}}
 n-=vec2(hx-m.h,hy-m.h)/e;float l=length(n);n*=min(1.,1.4/max(l,1e-4));
 m.a*=.25;m.r*=.25;m.m*=.25;m.ao*=.25;m.c*=.25;
 vec3 N=normalize(vec3(n,1.));
 float di=(h1(gl_FragCoord.xy)-.5)/255.;
 o0=vec4(sqrt(clamp(m.a,0.,1.))+di,m.r);o1=vec4(N.xy*.5+.5+di,m.t/PI,m.an);o2=vec4(m.ao,m.m,m.c,1.);}
`;

/** Stitches of thread along a seam. d: distance across it, s: distance along it. */
export const STITCH = `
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
