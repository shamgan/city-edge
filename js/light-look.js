// The look shared by every material and by the post chain: haze, tone curve, colour grade,
// and a baked map of the city (open sky, long building shadows, shade under trees).
import * as T from '../vendor/three.module.min.js';

// Filmic curve that can be inverted, so pictures painted for the screen (sky, smoke) survive the post chain.
export const TONE = `
vec3 lookTone(vec3 c){ c*=.86; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(c,vec3(l),smoothstep(.9,7.,l)*.45); c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  l=dot(c,vec3(.2126,.7152,.0722)); c=max(vec3(0.),mix(vec3(l),c,1.07)); return c*mix(vec3(.955,1.,1.075),vec3(1.025,1.,.965),smoothstep(.0,.42,l))*.985+.0035; }
vec3 lookUntone(vec3 y){ y=min(y,vec3(.985)); vec3 a=2.43*y-2.51,b=.59*y-.03,c=.14*y; return (-b-sqrt(max(b*b-4.*a*c,0.)))/(2.*a)/.86; }`;
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', TONE + '\nvec3 CustomToneMapping( vec3 color ) { return lookTone(color); }');

// 1 while the scene is drawn into the linear target of the post chain, 0 when it goes straight to the screen
export const hdr = { value: 0 };
export const TO_SCENE = TONE + ' uniform float hdr; vec3 toScene(vec3 c){ return hdr>.5?lookUntone(pow(clamp(c,0.,1.),vec3(2.2))):c; }';

// Haze is mixed in scene light, before the tone curve; it brightens towards the sun and is thinner high up.
export const HAZE = `vec3 hazeCol(vec3 d,float f){ float s=max(0.,dot(d,vec3(-.7204,.5003,.4803))),g=smoothstep(-.7,.95,-d.x*.83+d.z*.55); return mix(mix(vec3(.42,.47,.53),vec3(.40,.385,.31),f),vec3(.92,.74,.55),g)+vec3(.50,.36,.20)*s*s*s*s*s*s; }`;
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogV;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogV=mvPosition.xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; varying vec3 vFogV; uniform float fogDensity;\n${HAZE}\n#endif`;
T.ShaderChunk.fog_fragment = '';
T.ShaderChunk.tonemapping_fragment = `#ifdef USE_FOG
 { float fl=length(vFogV); vec3 fd=(vec4(vFogV/fl,0.)*viewMatrix).xyz; float ff=1.-exp(-fl*fogDensity*mix(1.,.55,clamp((cameraPosition.y-10.)/120.,0.,1.))); gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeCol(fd,ff*ff),ff); }
#endif
` + T.ShaderChunk.tonemapping_fragment;

// ---- baked city light ----
// r: open sky at ground (or roof) level, g: open sky 10 m up, b: height below which buildings hide the sun (/160 m), a: sun through the trees
const SIZE = 1200, PX = 1024;
const white = new T.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1); white.needsUpdate = true;
export const bake = { tK: { value: white }, bK: { value: new T.Vector2(1 / SIZE, 1) } }; // bK.y=1: shadow map near, baked shadow far
export const bakeOnly = { value: 0 }; bake.bO = bakeOnly;
export const BAKE_PARS = `uniform sampler2D tK; uniform vec2 bK; uniform float bO;
 vec4 bakeAt(vec2 p){ return texture2D(tK,vec2(p.x,-p.y)*bK.x+.5); }
 float bakeSun(vec4 k,float y,float w){ float s=smoothstep(-1.2,-.15,y-k.b*160.)*mix(k.a,1.,smoothstep(.8,3.5,y)); return mix(1.,s,max(w,bO)*bK.y); }
 float bakeSky(vec4 k,float y){ return mix(mix(k.r,k.g,clamp(y*.1,0.,1.)),1.,clamp((y-10.)*.028,0.,1.)); }`;
// multiplies the sun light of three's own loop. K = baked sample, Y = height above ground
export const BAKE_SUN = (K, Y) => ['#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace(/(directionalLightShadow\.shadowRadius, vDirectionalShadowCoord\[ i \] \) : 1\.0;\s*#endif)/, `$1
		{ float w=1.;
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
		  vec2 q=abs(vDirectionalShadowCoord[ 0 ].xy/vDirectionalShadowCoord[ 0 ].w-.5); w=smoothstep(.45,.5,max(q.x,q.y));
		#endif
		  directLight.color*=bakeSun(${K},${Y},w); }`)];
export const BAKE_AO = sky => ['#include <aomap_fragment>', `{ float ao=${sky}; reflectedLight.indirectDiffuse*=ao*mix(vec3(1.10,.98,.88),vec3(1.),ao); reflectedLight.indirectSpecular*=mix(ao,1.,.35); }`];
// for materials without their own world position
export function useBake(s, up = '.6') {
  Object.assign(s.uniforms, bake);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vBW;').replace('#include <fog_vertex>', `#include <fog_vertex>
 { vec4 bw=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 bw=instanceMatrix*bw;
 #endif
 vBW=(modelMatrix*bw).xyz; }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vBW;\n' + BAKE_PARS).replace(...BAKE_SUN('bakeAt(vBW.xz)', 'vBW.y')).replace(...BAKE_AO(`mix(bakeSky(bakeAt(vBW.xz),vBW.y),1.,${up})`));
}

export function bakeCity(r, group, trees, SUN) {
  const h = SIZE / 2, cam = new T.OrthographicCamera(-h, h, h, -h, 1, 400); cam.position.set(0, 300, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const rt = (o = {}) => new T.WebGLRenderTarget(PX, PX, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, ...o });
  const H = rt(), K = rt({ minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
  const par = group.parent, sc = new T.Scene(); sc.overrideMaterial = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 w=modelMatrix*vec4(position,1.); y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying float y; void main(){ float h=clamp(y,0.,250.); gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.); }' });
  const ac = r.autoClear, cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 1); sc.add(group); r.setRenderTarget(H); r.clear(); r.render(sc, cam); if (par) par.add(group);
  const quad = new T.Scene(), t = 1 / SIZE, flat = Math.hypot(SUN.x, SUN.z); quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tH: { value: H.texture }, d: { value: new T.Vector2(SUN.x / flat * t, -SUN.z / flat * t) }, e: { value: SUN.y / flat } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D tH; uniform vec2 d; uniform float e; float H(vec2 p){ vec2 q=texture2D(tH,p).rg; return q.r*255.+q.g; }
      void main(){ float own=H(v),sh=0.; for(int i=1;i<=84;i++){ float f=float(i),t=f*(.95+f*.0155); sh=max(sh,H(v+d*t)-t*e); }
        float y0=own<2.4?0.:own+.2,y1=max(10.,y0),a=0.,b=0.; for(int i=0;i<12;i++){ float w=float(i)*.5236+.26; vec2 u=vec2(cos(w),sin(w))*${t.toFixed(8)}; float m0=0.,m1=0.; for(int j=0;j<7;j++){ float t=1.3*pow(1.72,float(j)); float h=H(v+u*t); m0=max(m0,(h-y0)/t); m1=max(m1,(h-y1)/t); } a+=1./(1.+m0*m0); b+=1./(1.+m1*m1); }
        gl_FragColor=vec4(a/12.,b/12.,clamp(sh/160.,0.,1.),1.); }` }))); r.setRenderTarget(K); r.render(quad, cam);
  // trees: soft shade round the trunk (r) and the crown's shadow, moved away from the sun (a)
  const p = [], c = []; for (const [x, z, k, s] of trees) { const hgt = (k ? 8.2 : 4.9) * s, o = hgt / (SUN.y / flat), rad = (k ? 2.6 : 2.5) * s; p.push(x, 0, z, x - SUN.x / flat * o, 0, z - SUN.z / flat * o); c.push(rad * 1.3, k ? .85 : .62, 1, rad * 1.35, 1, k ? .62 : .32); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('c', new T.Float32BufferAttribute(c, 3)); const dots = new T.Points(g, new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.MinEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, vertexShader: `attribute vec3 c; varying vec2 q; void main(){ q=c.yz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=max(2.,c.x*${(2 * PX / SIZE).toFixed(4)}); }`, fragmentShader: 'varying vec2 q; void main(){ float f=1.-smoothstep(.25,.5,length(gl_PointCoord-.5)); gl_FragColor=vec4(mix(1.,q.x,f),1.,1.,mix(1.,q.y,f)); }' })); dots.frustumCulled = false; const ds = new T.Scene(); ds.add(dots); r.autoClear = false; r.render(ds, cam);
  r.autoClear = ac; r.setClearColor(cc, ca); r.setRenderTarget(null); H.dispose(); bake.tK.value = K.texture;
}
