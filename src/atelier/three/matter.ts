import * as THREE from "three";
import { breeze, canopy, CANOPY, DAPPLE } from "../gl/breeze";

/**
 * Finishes for the garden's objects. Wood, leather, stone and moss are solid
 * all through: their colour comes from where a point lies inside the piece,
 * not from a picture wrapped round it. So grain runs along a board and shows
 * its rings on the cut end, and nothing repeats or stretches.
 */

/** Shared by every garden object: the leaves overhead, and where on the page this one is. */
export const air = {
  uLeaves: { value: null as THREE.Texture | null },
  uTime: { value: 0 },
  /** Left, top, CSS pixels per canvas pixel, canvas height. */
  uPage: { value: new THREE.Vector4() },
  /** Canvas width. */
  uWide: { value: 1 },
};

export const breathe = (now: number) => {
  if (!air.uLeaves.value) {
    const t = new THREE.DataTexture(canopy(), CANOPY, CANOPY);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    air.uLeaves.value = t;
  }
  air.uTime.value = breeze(now);
};

/** The sun's shadow on the plate, fading out before the canvas ends so that no edge shows. */
export const softEdge = (m: THREE.Material) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uPage: air.uPage, uWide: air.uWide });
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec4 uPage;uniform float uWide;")
      .replace("#include <tonemapping_fragment>", "vec2 e=gl_FragCoord.xy/vec2(uWide,uPage.w);e=min(e,1.-e);gl_FragColor.a*=smoothstep(0.,.16,e.x)*smoothstep(0.,.12,e.y);\n#include <tonemapping_fragment>");
  };
};

const TOOLS = `
varying vec3 vBody;varying vec3 vBodyN;varying vec2 vOwn;varying vec3 vSpot;
uniform sampler2D uLeaves;uniform float uTime,uMm,uAxis;uniform vec4 uPage;uniform vec3 uTint,uTint2;
${DAPPLE}
float hh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){return n3(p)*.5+n3(p*2.03+7.1)*.27+n3(p*4.1+3.3)*.15+n3(p*8.2+1.7)*.08;}
// Nearest-point cells: distance to the closest, and which it is.
vec2 pit(vec3 p){vec3 i=floor(p),f=fract(p);float d=9.,id=0.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z);float h=hh(i+g);vec3 o=vec3(h,fract(h*57.3),fract(h*311.7));float e=length(g+o-f);if(e<d){d=e;id=h;}}return vec2(d,id);}
struct Stuff{vec3 a;float r;float h;};
`;

/** Each gives colour, roughness and height (in millimetres) at a point in millimetres. `e` is 1 on cut ends. */
const KINDS = {
  /* uTint is the pale early wood, uTint2 the late wood that rings it. */
  wood: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;
 vec3 q=uAxis<.5?p.yxz:uAxis<1.5?p.xyz:p.xzy;float e=smoothstep(.55,.85,abs(uAxis<.5?n.x:uAxis<1.5?n.y:n.z));
 float id=own.x;q+=vec3(id*211.,id*977.,id*437.);float a=id*39.;vec2 pith=vec2(cos(a),sin(a))*(150.+id*90.)+vec2(id*211.,id*437.);
 float ring=length(q.xz-pith)+(n3(q*vec3(.045,.0042,.045))-.5)*11.+(n3(q*vec3(.16,.011,.16))-.5)*1.7;
 float gap=2.7;float ph=ring/gap;float f=fract(ph);float yr=hh(vec3(floor(ph),id*9.,1.));
 float soft=fwidth(ph);float late=smoothstep(.28,.93,f)*(1.-smoothstep(.95-soft*.5,1.,f));late=mix(late,.36,smoothstep(.45,1.1,soft));
 float fine=n3(q*vec3(3.4,.040,3.4))*.6+n3(q*vec3(8.,.09,8.))*.4;
 vec3 c=mix(uTint,uTint2,late*(.26+.46*yr));c*=.89+.20*fine;c*=.93+.13*n3(q*vec3(.02,.004,.02));
 float pore=pit(q*vec3(1.6,.0,1.6)).x;c*=mix(1.,.74*(.86+.22*smoothstep(.1,.5,pore)),e);
 s.a=c;s.r=mix(.50-.06*late,.72,e);s.h=late*.030+fine*.028*(1.-e)+e*smoothstep(.0,.45,pore)*.06;return s;}`,
  leather: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;p+=own.x*331.;float body=f3(p*.045),mid=f3(p*.21+9.);
 vec2 g=pit(p*1.25+n3(p*.5)*.8),b=pit(p*2.9+4.);float crowd=smoothstep(.36,.66,n3(p*.11+30.));
 float grain=smoothstep(.62,.10,g.x);float pore=smoothstep(.20,.05,b.x)*step(.55,b.y)*crowd;
 vec3 c=mix(uTint2,uTint,smoothstep(.25,.75,body*.6+mid*.4));c*=.90+.14*grain;c*=1.-.30*pore;
 s.a=c;s.r=.47+.09*(1.-grain)+.05*mid;s.h=grain*.060-pore*.05+mid*.14;return s;}`,
  thread: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;
 // Two waxed plies laid round each other, each of many fine linen hairs.
 float t=own.x*3.38/.62+own.y*2.;float ply=abs(fract(t)-.5)*2.;float hair=n3(vec3(own.x*9.+own.y*4.,own.y*46.-own.x*11.,p.x*.2));
 s.a=mix(uTint2,uTint,smoothstep(1.,.55,ply))*(.90+.18*hair);s.r=.56;s.h=(1.-ply*ply)*.085+hair*.018;return s;}`,
  paper: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;p+=own.x*97.;float c=f3(p*.12),f=n3(p*vec3(.35,.9,3.))*.6+n3(p*vec3(2.6,.5,.7))*.4;
 s.a=mix(uTint,uTint2,smoothstep(.66,.86,f)*.35)*(.955+.07*c);s.r=.88;s.h=f*.03;return s;}`,
  bamboo: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;vec3 q=uAxis<.5?p.yxz:uAxis<1.5?p.xyz:p.xzy;float e=smoothstep(.5,.85,abs(uAxis<.5?n.x:uAxis<1.5?n.y:n.z));q+=own.x*300.;
 float fib=n3(q*vec3(1.7,.018,1.7))*.55+n3(q*vec3(5.,.03,5.))*.45;float age=f3(q*vec3(.035,.008,.035));float spot=smoothstep(.70,.82,n3(q*vec3(.25,.10,.25)+40.));
 vec3 c=mix(uTint,uTint2,smoothstep(.28,.74,age));c*=.86+.24*fib;c=mix(c,c*vec3(.62,.52,.42),spot*.40);
 float dots=smoothstep(.30,.12,pit(q*vec3(1.9,0.,1.9)).x);c=mix(c,vec3(.60,.47,.27)*(1.-.45*dots),e);
 s.a=c;s.r=mix(.36,.70,e)+.06*fib;s.h=fib*.03*(1.-e)+e*dots*-.05;return s;}`,
  stone: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;p+=own.x*170.;float b=f3(p*.040),m=f3(p*.19+5.),g=n3(p*1.5);
 vec3 c=mix(uTint2,uTint,smoothstep(.28,.72,b*.55+m*.45));c*=.80+.34*g;c=mix(c,vec3(.52,.52,.47),smoothstep(.80,.93,n3(p*2.3+9.))*.45);
 float up=smoothstep(.2,.9,n.z>-2.?n.y:n.y);c=mix(c,vec3(.150,.180,.075),smoothstep(.52,.66,f3(p*.06+20.))*.45*up);
 s.a=c;s.r=.74;s.h=m*.9+g*.22;return s;}`,
  moss: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;vec2 a=pit(p*.62),b=pit(p*1.25+5.);float k=max(smoothstep(.72,.05,a.x),smoothstep(.62,.05,b.x)*.75);float hue=f3(p*.03),land=f3(p*.07+4.);
 vec3 c=mix(vec3(.020,.038,.012),mix(vec3(.112,.178,.068),vec3(.182,.226,.082),hue),smoothstep(.1,.6,k));c=mix(c,vec3(.35,.41,.175),smoothstep(.62,1.,k*(.7+.4*a.y))*.7);
 s.a=c*(.72+.6*land);s.r=.92;s.h=k*1.1+land*1.6;return s;}`,
  water: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;float t=uTime*1.6;float w=n3(vec3(p.xz*.16,t))*.7+n3(vec3(p.xz*.36+9.,t*1.7))*.3;
 s.a=mix(uTint2,uTint,n3(p*.05));s.r=.04;s.h=w*1.5;return s;}`,
  stream: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;float w=n3(vec3(p.x*.5,p.y*.07+uTime*9.,p.z*.5));s.a=uTint;s.r=.05;s.h=w*1.8;return s;}`,
  glass: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;s.a=uTint;s.r=.03;s.h=n3(p*.055)*1.4;return s;}`,
  plain: `Stuff matter(vec3 p,vec3 n,vec2 own){Stuff s;float g=n3(p*vec3(1.3,.6,1.3)+own.x*50.);s.a=mix(uTint2,uTint,g);s.r=0.;s.h=0.;return s;}`,
} as const;

export interface Matter {
  kind: keyof typeof KINDS;
  tint: readonly [number, number, number];
  tint2?: readonly [number, number, number];
  /** Which way the grain runs, for wood and bamboo, in the page's axes. */
  axis?: 0 | 1 | 2;
  /** Light that passes through, as a share of the sun: paper and leaves. */
  through?: number;
  params?: THREE.MeshPhysicalMaterialParameters;
}

/** Makes a finish. `mm` is how many millimetres one unit of the object stands for. */
export const matter = (name: string, { kind, tint, tint2 = tint, axis = 0, through = 0, params }: Matter, mm: number) => {
  const m = new THREE.MeshPhysicalMaterial({ name, roughness: 0.6, ...params });
  const own = {
    uMm: { value: mm },
    uAxis: { value: axis },
    uTint: { value: new THREE.Vector3(...tint) },
    uTint2: { value: new THREE.Vector3(...tint2) },
    uThrough: { value: through },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air, own);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBody;varying vec3 vBodyN;varying vec2 vOwn;varying vec3 vSpot;")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\nvBody=position;vBodyN=normal;vOwn=uv;vSpot=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform float uThrough;\n${TOOLS}`)
      .replace("void main() {", `${KINDS[kind]}\nvoid main() {`)
      .replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec3 at=vBody*uMm,atN=normalize(vBodyN);vec3 ax=dFdx(at),ay=dFdy(at);
 Stuff here;float hx=0.,hy=0.;vec2 ox=dFdx(vOwn),oy=dFdy(vOwn);
 // This point, then one pixel across and one down for the slope. In a loop, so it is compiled once.
 for(int i=0;i<${kind === "plain" ? 1 : 3};i++){Stuff q=matter(i==0?at:i==1?at+ax:at+ay,atN,i==0?vOwn:i==1?vOwn+ox:vOwn+oy);if(i==0)here=q;else if(i==1)hx=q.h-here.h;else hy=q.h-here.h;}
 diffuseColor.rgb*=here.a;`,
      )
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor=${kind === "plain" ? "roughness" : "here.r"};`)
      .replace(
        "#include <normal_fragment_maps>",
        kind === "plain"
          ? ""
          : `{
 // Finer than a pixel, relief would only sparkle: let it fade.
 float near=length(ax)+length(ay);float keep=${kind === "moss" || kind === "stone" || kind === "water" || kind === "stream" || kind === "glass" ? "1." : "smoothstep(1.6,.25,near)"};
 vec3 sx=dFdx(-vViewPosition)*uMm,sy=dFdy(-vViewPosition)*uMm;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
 vec3 g=sign(det)*(hx*r1+hy*r2)*keep;normal=normalize(abs(det)*normal-g*faceDirection);}`,
      )
      .replace(
        "#include <aomap_fragment>",
        `#include <aomap_fragment>
 vec2 onPage=uPage.xy+vec2(gl_FragCoord.x,uPage.w-gl_FragCoord.y)*uPage.z+vSpot.y*vec2(70.,86.);
 float leaf=mix(.34,1.,dapple(uLeaves,onPage,uTime));float shut=getShadowMask();
 reflectedLight.directDiffuse*=leaf;reflectedLight.directSpecular*=leaf*.62;
 reflectedLight.indirectSpecular*=mix(.45,1.,shut*(.4+.6*leaf));reflectedLight.indirectDiffuse*=mix(.82,1.,shut);
 reflectedLight.directDiffuse+=uThrough*diffuseColor.rgb*leaf*vec3(1.,.96,.84);`,
      )
      .replace(
        "#include <opaque_fragment>",
        kind === "glass" || kind === "stream" || kind === "water"
          ? `float face=abs(dot(normal,normalize(vViewPosition)));float rim=pow(1.-face,2.4);float shine=dot(totalSpecular,vec3(.3,.5,.2));
 ${kind === "glass" ? "outgoingLight+=totalSpecular*2.6;shine*=3.2;" : ""}
 diffuseColor.a=clamp(${kind === "water" ? ".78+.2*rim" : kind === "glass" ? ".07+.72*rim" : ".10+.55*rim"}+shine*${kind === "water" ? ".5" : ".9"},0.,1.);
 #include <opaque_fragment>`
          : "#include <opaque_fragment>",
      );
  };
  m.customProgramCacheKey = () => `garden-${kind}`;
  return m;
};

const HINOKI = { kind: "wood", tint: [0.745, 0.515, 0.315], tint2: [0.47, 0.25, 0.115] } as const;
const ELM = { kind: "wood", tint: [0.165, 0.088, 0.045], tint2: [0.052, 0.026, 0.0135], params: { clearcoat: 0.18, clearcoatRoughness: 0.42 } } as const;
const BAMBOO = { kind: "bamboo", tint: [0.42, 0.4, 0.13], tint2: [0.56, 0.4, 0.165], params: { clearcoat: 0.3, clearcoatRoughness: 0.34 } } as const;

/** By the names the models use. A last letter X, Y or Z is the way the grain runs in the page's axes. */
export const GARDEN_FINISH: Record<string, Matter> = {
  HinokiX: { ...HINOKI, axis: 0 },
  HinokiZ: { ...HINOKI, axis: 1 },
  HinokiY: { ...HINOKI, axis: 2 },
  ElmX: { ...ELM, axis: 0 },
  ElmZ: { ...ELM, axis: 1 },
  ElmY: { ...ELM, axis: 2 },
  LeatherGreen: { kind: "leather", tint: [0.050, 0.092, 0.062], tint2: [0.024, 0.050, 0.035], params: { sheen: 0.25, sheenRoughness: 0.5, sheenColor: 0x9db58f } },
  LeatherTan: { kind: "leather", tint: [0.545, 0.258, 0.1], tint2: [0.36, 0.152, 0.052] },
  Thread: { kind: "thread", tint: [0.82, 0.76, 0.61], tint2: [0.4, 0.33, 0.22] },
  Brass: { kind: "plain", tint: [0.78, 0.57, 0.27], tint2: [0.66, 0.45, 0.19], params: { metalness: 1, roughness: 0.34 } },
  Paper: { kind: "paper", tint: [0.87, 0.865, 0.79], tint2: [0.66, 0.62, 0.48] },
  Pane: { kind: "paper", tint: [0.87, 0.865, 0.79], tint2: [0.66, 0.62, 0.48], through: 0.2, params: { side: THREE.DoubleSide } },
  Slip: { kind: "paper", tint: [0.87, 0.865, 0.79], tint2: [0.66, 0.62, 0.48], through: 0.16, params: { side: THREE.DoubleSide } },
  BambooX: { ...BAMBOO, axis: 0 },
  BambooZ: { ...BAMBOO, axis: 1 },
  BambooY: { ...BAMBOO, axis: 2 },
  Stone: { kind: "stone", tint: [0.33, 0.335, 0.31], tint2: [0.145, 0.153, 0.147] },
  Moss: { kind: "moss", tint: [1, 1, 1] },
  Leaf: { kind: "plain", tint: [0.2, 0.33, 0.062], tint2: [0.12, 0.23, 0.05], through: 0.34, params: { roughness: 0.45, side: THREE.DoubleSide } },
  Cord: { kind: "plain", tint: [0.075, 0.115, 0.075], tint2: [0.04, 0.07, 0.045], params: { roughness: 0.8 } },
  Bell: { kind: "glass", tint: [0.62, 0.78, 0.7], params: { transparent: true, depthWrite: false, side: THREE.DoubleSide, ior: 1.5, envMapIntensity: 1.25 } },
  Stream: { kind: "stream", tint: [0.72, 0.8, 0.78], params: { transparent: true, depthWrite: false, envMapIntensity: 1.3 } },
  Water: { kind: "water", tint: [0.055, 0.075, 0.055], tint2: [0.03, 0.045, 0.035], params: { transparent: true, ior: 1.33, envMapIntensity: 1.1 } },
  Dark: { kind: "plain", tint: [0.012, 0.012, 0.01], params: { roughness: 0.8 } },
};
