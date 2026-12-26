import type { Solid } from "./solids";

/**
 * A rev counter built like a watch: knurled bezel, copper ring, sunken dial
 * with applied markers, and an opening onto two small gears. The needle and
 * the glass are separate, so they can move. One unit is the dial's radius.
 */
export const dial: Solid = {
  name: "dial",
  slant: Math.PI / 2,
  top: 0.5,
  drop: 0,
  reach: [1.1, 1.1],
  fine: 0.22,
  code: `
const vec2 WIN=vec2(0.,.45);
float cog(vec2 o,float R,float n,float ph,float y){float r=length(o),a=atan(o.y,o.x)+ph,t=abs(fract(a*n/6.28318)-.5)*2.;float g=ex(r-R-.012*smoothstep(.34,.66,t),y,.016,.003);
 float k=mod(a+.6283,1.2566)-.6283;g=max(g,R*.23-length(r*vec2(cos(k),sin(k))-vec2(R*.60,0.)));return g;}
float map(vec3 p,out float id){float r=length(p.xz),a=atan(p.z,p.x),d=9.;id=0.;
 float s=abs(fract(a*120./6.28318)-.5);add(d,id,ex(abs(r-.925)-.062-.010*s*smoothstep(.95,.975,r),p.y-.24,.15,.030),1.);
 add(d,id,ex(abs(r-.852)-.012,p.y-.24,.085,.008),2.);
 float wn=length(p.xz-WIN);
 add(d,id,max(ex(r-.86,p.y-.16,.04,.004),.195-wn),3.);
 add(d,id,ex(abs(wn-.200)-.010,p.y-.20,.014,.005),2.);
 add(d,id,r-.86>0.?9.:p.y-.035,4.);
 add(d,id,cog(p.xz-WIN-vec2(-.065,.02),.105,18.,0.,p.y-.09),5.);add(d,id,cog(p.xz-WIN-vec2(.093,-.045),.062,11.,.2,p.y-.09),6.);
 add(d,id,ex(length(p.xz-WIN-vec2(-.065,.02))-.018,p.y-.11,.02,.004),1.);add(d,id,ex(length(p.xz-WIN-vec2(.093,-.045))-.014,p.y-.11,.02,.004),1.);
 // applied markers, from 135 degrees round to 405
 float q=mod(a-2.35619+6.28318,6.28318)/4.71239;
 if(q<1.02){float i=clamp(floor(q*50.+.5),0.,50.);float an=2.35619+i/50.*4.71239;vec2 e=vec2(cos(an),sin(an));vec2 l=vec2(dot(p.xz,e),dot(p.xz,vec2(-e.y,e.x)));
  bool big=mod(i,5.)<.5;add(d,id,ex(box(l-vec2(big?.735:.760,0.),big?vec2(.047,.0125):vec2(.020,.0050),.003),p.y-.21,big?.022:.016,.005),i>42.5?8.:7.);}
 add(d,id,ex(r-.075,p.y-.22,.03,.01),1.);
 return d*.86;}
void paint(inout M m,inout vec3 n,vec3 p,float id,float R){float r=length(p.xz),a=atan(p.z,p.x);vec3 rd=normalize(vec3(p.x,0.,p.z)),tg=vec3(-rd.z,0.,rd.x);
 float b=vn(vec2(r*R*1.3,a*3.))*.6+vn(vec2(r*R*2.7,a*6.))*.4;
 if(id<1.5)metal(m,TI*(.88+.18*b),.22+.09*b,.8,tg);
 else if(id<2.5)metal(m,CU*(.95+.1*b),.20,.6,tg);
 else if(id<3.5){m.a=vec3(.020,.0193,.0185);m.m=.55;m.r=.36+.10*b;m.an=.9;along(m,tg);n=normalize(n+rd*(b-.5)*.06);
  vec2 at=uObj.xy+p.xz*R;vec4 c=decal(at);vec2 k=vec2(1.,0.);vec2 g=vec2(decal(at+k.xy).a-decal(at-k.xy).a,decal(at+k.yx).a-decal(at-k.yx).a);
  float sh=decal(at-vec2(1.6,2.)).a;m.ao*=1.-.55*sh*(1.-c.a);
  m.a=mix(m.a,c.rgb,c.a);m.m*=1.-c.a;m.r=mix(m.r,.45,c.a);m.an*=1.-c.a;n=normalize(n-vec3(g.x,0.,g.y)*.55);}
 else if(id<4.5){metal(m,TD*.6*(.8+.4*vn(vec2(p.x*R*.08,p.z*R))),.4,.8,vec3(1.,0.,0.));}
 else if(id<5.5)metal(m,CU*(.9+.15*b),.24,.6,vec3(1.,0.,0.));
 else if(id<6.5)metal(m,TI*(.95+.1*b),.22,.6,vec3(0.,0.,1.));
 else if(id<7.5){m.a=CREAM;m.r=.40;}
 else{m.a=vec3(.36,.022,.014);m.r=.40;}
}`,
};
