// The look shared by every material and by the post chain: haze, tone curve, colour grade,
// and a baked map of the city (open sky, long building shadows, shade under trees).
import * as T from '../vendor/three.module.min.js?v=d85abd8';

// Filmic curve that can be inverted, so pictures painted for the screen (sky, smoke) survive the post chain.
export const TONE = `
vec3 lookTone(vec3 c){ c*=.86; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(c,vec3(l),smoothstep(.9,7.,l)*.45); c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  l=dot(c,vec3(.2126,.7152,.0722)); c=max(vec3(0.),mix(vec3(l),c,1.07)); return c*mix(vec3(.955,1.,1.075),vec3(1.025,1.,.965),smoothstep(.0,.42,l))*.985+.0035; }
vec3 lookUntone(vec3 y){ y=min(y,vec3(.985)); vec3 a=2.43*y-2.51,b=.59*y-.03,c=.14*y; return (-b-sqrt(max(b*b-4.*a*c,0.)))/(2.*a)/.86; }`;
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', TONE + '\nvec3 CustomToneMapping( vec3 color ) { return lookTone(color); }');

// 1 while the scene is drawn into the linear target of the post chain, 0 when it goes straight to the screen
export const hdr = { value: 0 };
export const TO_SCENE = TONE + ' uniform float hdr; vec3 toScene(vec3 c){ return hdr>.5?lookUntone(pow(clamp(c,0.,1.),vec3(2.2))):c; }';

// Everything that depends on the hour, shared by reference with every material (light-day.js writes it):
// 0 sun direction | 1,2 haze away from the sun, near and far, w: where the sun is, as seen on the horizon | 3 haze towards the sun, w: which sky (0 morning, 1 afternoon)
// 4 its change with distance, w: 1 in the morning | 5 glow round the sun, w: exposure | 6 smog: density, drift, night (0 day .. 1 blue hour, light-eve.js), mirrored sky | 7 sun, for the see-through model, w: rain
export const PM = [-.7204, .5003, .4803, 0, .42, .47, .53, -.83, .40, .385, .31, .55, .92, .74, .55, 1, 0, 0, 0, 0, .50, .36, .20, 1, 0, 0, 0, 0, -.72, .5, .48, 0];
export const AM = [.7204, .5003, .4803, 0, .43, .49, .56, .83, .58, .65, .70, .55, .80, .72, .61, 0, -.44, -.40, -.36, 1, .34, .28, .20, 1, 0, 0, 0, 0, .72, .5, .48, 0];
export const look = new Float32Array(PM), lk = { value: look };
T.UniformsLib.fog.lk = lk; for (const l of Object.values(T.ShaderLib)) if (l.uniforms.fogColor) l.uniforms.lk = lk;

// Smog: three soft clouds with a known integral along a ray (no marching, no texture reads): over the business district, along z = -60 and along x = 410.
const LITE = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
export const SMOG = `
float smE(float x){ float a=abs(x),t=1.+a*(.278393+a*(.230389+a*(.000972+a*.078108))); t*=t; return sign(x)*(1.-1./(t*t)); }
float smB(vec3 o,vec3 d,float L){ float u=length(d); d/=u; float b=dot(o,d); vec3 p=o-d*b; return exp(-dot(p,p))*.8862269/u*(smE(L*u+b)-smE(b)); }
vec3 smog(vec3 c,vec3 d,float L){ vec3 q=cameraPosition, o=(q-vec3(-70.,0.,-60.))*vec3(.0074,.029,.0074), e=d*vec3(.0074,.029,.0074); float a=smB(o,e,L); q+=d*clamp(-dot(o,e)/dot(e,e),0.,L);
  float n=${LITE ? '1.+.30*sin(q.x*.041+q.z*.056+lk[6].y)' : '1.+.30*sin(q.x*.041+1.4*sin(q.z*.033+lk[6].y))+.20*sin(q.z*.083-q.x*.067+lk[6].y*1.7)'}; o=cameraPosition-vec3(190.,0.,-60.); a+=1.25*smB(o*vec3(.0053,.052,.030),d*vec3(.0053,.052,.030),L); o=cameraPosition-vec3(410.,0.,-200.); a+=1.25*smB(o*vec3(.030,.052,.0072),d*vec3(.030,.052,.0072),L);
  float g=max(0.,dot(d,lk[0].xyz)); return mix(c,(vec3(.278,.228,.174)+vec3(.24,.17,.10)*g*g*g)*lk[5].w,1.-exp(-a*n*lk[6].x)); }`;

// Haze is mixed in scene light, before the tone curve; it brightens towards the sun and is thinner high up.
export const HAZE = `uniform vec4 lk[8];
vec3 hazeCol(vec3 d,float f){ float s=max(0.,dot(d,lk[0].xyz)),g=smoothstep(-.7,.95,d.x*lk[1].w+d.z*lk[2].w); return (mix(mix(lk[1].rgb,lk[2].rgb,f),lk[3].rgb+lk[4].rgb*f,g)+lk[5].rgb*s*s*s*s*s*s)*lk[5].w; }`.replace('return (mix(mix(', 'vec3 hz=(mix(mix(').replace(')*lk[5].w; }', ')*lk[5].w; return lk[7].w>0.?mix(hz,vec3(.235,.262,.285)*mix(1.,.10,lk[6].z),lk[7].w*.92):hz; }'); // rain: everything far away is grey
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogV;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogV=mvPosition.xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; varying vec3 vFogV; uniform float fogDensity;\n${HAZE}\n${SMOG}\n#endif`;
T.ShaderChunk.fog_fragment = '';
T.ShaderChunk.tonemapping_fragment = `#ifdef USE_FOG
 { float fl=length(vFogV); vec3 fd=(vec4(vFogV/fl,0.)*viewMatrix).xyz; if(lk[6].x>0.) gl_FragColor.rgb=smog(gl_FragColor.rgb,fd,fl); float ff=1.-exp(-fl*fogDensity*mix(1.,.55,clamp((cameraPosition.y-10.)/120.,0.,1.))); gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeCol(fd,ff*ff),ff); }
#endif
` + T.ShaderChunk.tonemapping_fragment;

// ---- baked city light ----
// r: open sky at ground (or roof) level, g: open sky 10 m up, b: height below which buildings hide the sun (/160 m), a: sun through the trees
const SIZE = 1200, PX = 1024, NORTH = 300, SZ = SIZE + NORTH, PZ = PX * SZ / SIZE; // x -600..600, z -900 (the suburb) .. 600
const white = new T.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1); white.needsUpdate = true;
export const bake = { tK: { value: white }, bK: { value: new T.Vector2(1 / SIZE, 1) } }; // bK.y=1: shadow map near, baked shadow far; 0 while the sun moves
export const bakeOnly = { value: 0 }; bake.bO = bakeOnly;
// evening only, read inside `if(lk[6].z>0.)`: tN light of street lamps and shop windows (rgb on the ground, a on walls and things) | cR districts without power, cL what is left there
const none = new T.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
bake.tN = { value: none }; bake.cR = { value: [0, 1, 2].map(() => new T.Vector4(1, 1, 0, 0)) }; bake.cL = { value: 1 };
export const POWER = `uniform vec4 cR[3]; uniform float cL; float power(vec2 p){ float k=1.; for(int i=0;i<3;i++) if(p.x>cR[i].x&&p.y>cR[i].y&&p.x<cR[i].z&&p.y<cR[i].w) k=cL; return k; }`;
export const mapView = () => { const c = new T.OrthographicCamera(-SIZE / 2, SIZE / 2, SIZE / 2 + NORTH, -SIZE / 2, 1, 400); c.position.set(0, 300, 0); c.up.set(0, 0, -1); c.lookAt(0, 0, 0); c.updateMatrixWorld(); return [c, PX, PZ]; };
export const BAKE_PARS = `uniform sampler2D tK; uniform sampler2D tN; uniform vec2 bK; uniform float bO; ${POWER}
 vec3 lampAt(vec2 p,float y,float wall){ vec4 k=texture2D(tN,vec2(p.x*bK.x+.5,${(SIZE / 2 / SZ).toFixed(3)}-p.y*${(1 / SZ).toFixed(10)})); return mix(k.rgb*(1.-smoothstep(4.5,6.5,y)),vec3(1.,.70,.40)*k.a*(1.-smoothstep(1.5,9.5,y)),wall)*2.3; }
 vec4 bakeAt(vec2 p){ return texture2D(tK,vec2(p.x*bK.x+.5,${(SIZE / 2 / SZ).toFixed(3)}-p.y*${(1 / SZ).toFixed(10)})); }
 float bakeSun(vec4 k,float y,float w){ float s=smoothstep(-1.2,-.15,y-k.b*160.)*mix(k.a,1.,smoothstep(.8,3.5,y)); return mix(1.,s,max(w,bO)*bK.y); }
 float bakeSky(vec4 k,float y){ return mix(mix(k.r,k.g,clamp(y*.1,0.,1.)),1.,clamp((y-10.)*.028,0.,1.)); }`;
// multiplies the sun light of three's own loop. K = baked sample, Y = height above ground
export const BAKE_SUN = (K, Y) => ['#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace(/(directionalLightShadow\.shadowRadius, vDirectionalShadowCoord\[ i \] \) : 1\.0;\s*#endif)/, `$1
		{ float w=1.;
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
		  vec2 q=abs(vDirectionalShadowCoord[ 0 ].xy/vDirectionalShadowCoord[ 0 ].w-.5); w=smoothstep(.45,.5,max(q.x,q.y));
		#endif
		  directLight.color*=bakeSun(${K},${Y},w); }`)];
export const BAKE_AO = (sky, lamp) => ['#include <aomap_fragment>', `{ float ao=${sky}; reflectedLight.indirectDiffuse*=ao*mix(vec3(1.10,.98,.88),vec3(1.),ao); reflectedLight.indirectSpecular*=mix(ao,1.,.35); if(lk[6].z>0.) reflectedLight.indirectDiffuse+=material.diffuseColor*${lamp}*lk[6].z; }`];
// for materials without their own world position
export function useBake(s, up = '.6') {
  Object.assign(s.uniforms, bake);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vBW;').replace('#include <fog_vertex>', `#include <fog_vertex>
 { vec4 bw=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 bw=instanceMatrix*bw;
 #endif
 vBW=(modelMatrix*bw).xyz; }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vBW;\n' + BAKE_PARS).replace(...BAKE_SUN('bakeAt(vBW.xz)', 'vBW.y')).replace(...BAKE_AO(`mix(bakeSky(bakeAt(vBW.xz),vBW.y),1.,${up})`, 'lampAt(vBW.xz,vBW.y,.75)'));
}

// Signs shine in the evening (own = share of their colour) unless the power is cut; own 0: painted on the road, lit by the lamps. By day nothing changes.
export function nightSign(m, own = .5) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, bake); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vBW;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vBW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vBW;\n' + BAKE_PARS).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n if(lk[6].z>0.) totalEmissiveRadiance+=diffuseColor.rgb*(lampAt(vBW.xz,vBW.y,${own > 0 ? '1.' : '0.'})+${own.toFixed(2)}*power(vBW.xz))*lk[6].z;`); }; m.customProgramCacheKey = () => 'nsign' + own; return m;
}

// Returns bake(SUN) -> texture. Programs are kept, so the second sun position is quick.
export function cityBaker(r, group, trees) {
  const h = SIZE / 2, cam = new T.OrthographicCamera(-h, h, h + NORTH, -h, 1, 400); cam.position.set(0, 300, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const rt = (o = {}) => new T.WebGLRenderTarget(PX, PZ, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, ...o });
  const flatM = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 w=modelMatrix*vec4(position,1.); y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying float y; void main(){ float h=clamp(y,0.,250.); gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.); }' });
  const u = { tH: { value: null }, d: { value: new T.Vector2() }, e: { value: 1 } }, uv = `vec2(${(1 / SIZE).toFixed(8)},${(1 / SZ).toFixed(8)})`, quad = new T.Scene(); quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D tH; uniform vec2 d; uniform float e; float H(vec2 p){ vec2 q=texture2D(tH,p).rg; return q.r*255.+q.g; }
      void main(){ float own=H(v),sh=0.; for(int i=1;i<=84;i++){ float f=float(i),t=f*(.95+f*.0155); sh=max(sh,H(v+d*t)-t*e); }
        float y0=own<2.4?own*smoothstep(.8,.83,v.y):own+.2, y1=max(10.,y0),a=0.,b=0.; for(int i=0;i<12;i++){ float w=float(i)*.5236+.26; vec2 u=vec2(cos(w),sin(w))*${uv}; float m0=0.,m1=0.; for(int j=0;j<7;j++){ float t=1.3*pow(1.72,float(j)); float h=H(v+u*t); m0=max(m0,(h-y0)/t); m1=max(m1,(h-y1)/t); } a+=1./(1.+m0*m0); b+=1./(1.+m1*m1); }
        gl_FragColor=vec4(a/12.,b/12.,clamp(sh/160.,0.,1.),1.); }` })));
  const dotM = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.MinEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, vertexShader: `attribute vec3 c; varying vec2 q; void main(){ q=c.yz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=max(2.,c.x*${(2 * PX / SIZE).toFixed(4)}); }`, fragmentShader: 'varying vec2 q; void main(){ float f=1.-smoothstep(.25,.5,length(gl_PointCoord-.5)); gl_FragColor=vec4(mix(1.,q.x,f),1.,1.,mix(1.,q.y,f)); }' });
  return SUN => {
    const H = rt(), K = rt({ minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), par = group.parent, sc = new T.Scene(), off = [], flat = Math.hypot(SUN.x, SUN.z); sc.overrideMaterial = flatM;
    group.traverse(o => { if (o.isInstancedMesh && o.visible) { o.visible = false; off.push(o); } }); // instances (trees on a plot) have no place in this simple pass
    const ac = r.autoClear, cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 1); sc.add(group); r.setRenderTarget(H); r.clear(); r.render(sc, cam); if (par) par.add(group); for (const o of off) o.visible = true;
    u.tH.value = H.texture; u.d.value.set(SUN.x / flat / SIZE, -SUN.z / flat / SZ); u.e.value = SUN.y / flat; r.setRenderTarget(K); r.render(quad, cam);
    // trees: soft shade round the trunk (r) and the crown's shadow, moved away from the sun (a)
    const p = [], c = []; for (const [x, z, k, s] of trees) { const hgt = (k ? 8.2 : 4.9) * s, o = hgt / (SUN.y / flat), rad = (k ? 2.6 : 2.5) * s; p.push(x, 0, z, x - SUN.x / flat * o, 0, z - SUN.z / flat * o); c.push(rad * 1.3, k ? .85 : .62, 1, rad * 1.35, 1, k ? .62 : .32); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('c', new T.Float32BufferAttribute(c, 3)); const dots = new T.Points(g, dotM); dots.frustumCulled = false; const ds = new T.Scene(); ds.add(dots); r.autoClear = false; r.render(ds, cam);
    r.autoClear = ac; r.setClearColor(cc, ca); r.setRenderTarget(null); H.dispose(); g.dispose(); return K.texture;
  };
}
