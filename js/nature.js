// Sky, sea, trees, smoke.
import * as T from '../vendor/three.module.min.js?v=3a89209';
import { SUN, rnd, setSeed } from './materials.js?v=3a89209';
import { hdr, lk, TO_SCENE, HAZE, SMOG } from './light-look.js?v=3a89209';
import { DUSK } from './light-dusk.js?v=3a89209';
export { makeTrees } from './light-trees.js?v=3a89209';

const dirGLSL = `vec3 sky(vec3 d){ float el=asin(clamp(d.y,-1.,1.))*57.29578; float v=pow(clamp((el+1.5)/91.5,0.,1.),1./1.7); float u=atan(d.z,d.x)/6.2831853; u=fract(u); float k=lk[3].w; if(k>=1.) return textureLod(tS,vec2(u,v),0.).rgb; if(lk[6].w>.5) u=fract(.5-u); vec3 m=textureLod(tM,vec2(u,v),0.).rgb; return k<=0.?m:mix(m,textureLod(tS,vec2(fract(atan(d.z,d.x)/6.2831853),v),0.).rgb,k); }`; // tS afternoon, tM morning

export function makeSky(tex) {
  const prep = t => { t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; }, tM = { value: null }; prep(tex);
  const mk = env => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: !env, toneMapped: false, fog: false,
    uniforms: { tS: { value: tex }, tM, sun: { value: SUN }, hdr, lk },
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `uniform sampler2D tS; uniform sampler2D tM; uniform vec3 sun; varying vec3 vD; ${env ? '' : TO_SCENE} ${HAZE} ${SMOG} ${dirGLSL} ${DUSK}
      void main(){ vec3 d=normalize(vD); vec3 c=sky(d); float m=max(dot(d,sun),0.); vec3 pic=c; if(lk[6].z>0.) m*=1.-smoothstep(.35,.6,lk[6].z);
      ${env ? `c=pow(c,vec3(2.2)); c=c/(1.02-c*.62)*1.5; c+=mix(vec3(1.,.72,.42),vec3(1.,.83,.63),lk[4].w)*pow(m,24.)*1.6; if(d.y<0.) c=mix(c,vec3(.24,.21,.175),smoothstep(0.,-.12,d.y)); if(lk[6].z>0.) c=mix(c,dusk(d,pic,0.),lk[6].z); gl_FragColor=vec4(c,1.);`
        : `c+=mix(vec3(1.,.80,.50),vec3(1.,.90,.72),lk[4].w)*(pow(m,900.)*2.+pow(m,90.)*.34+pow(m,12.)*.10); c=toScene(c); if(hdr>.5) c+=mix(vec3(1.,.74,.42),vec3(1.,.86,.66),lk[4].w)*(pow(m,2600.)*60.+pow(m,240.)*2.2); c*=lk[5].w; if(lk[6].x>0.) c=hdr>.5?smog(c,d,3000.):pow(lookTone(smog(lookUntone(pow(clamp(c,0.,1.),vec3(2.2))),d,3000.)),vec3(1./2.2)); if(lk[6].z>0.){ vec3 e=dusk(d,pic,1.); float g=smoothstep(0.,.62,lk[6].z); c=mix(c*(1.-.45*g),hdr>.5?e:pow(lookTone(e),vec3(1./2.2)),g); } if(lk[7].w>0.){ float g=dot(c,vec3(.3,.59,.11)); c=mix(c,(hdr>.5?vec3(.27,.30,.325)*(.72+.75*g):vec3(.60,.63,.655)*(.70+.42*g))*(1.-.16*d.y),lk[7].w*.94); } gl_FragColor=vec4(c,1.);`} }` });
  const sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), mk(false)); sky.frustumCulled = false; sky.renderOrder = -10;
  const env = new T.Scene(); const e = new T.Mesh(new T.SphereGeometry(10, 48, 24), mk(true)); e.frustumCulled = false; env.add(e);
  return { sky, env, morning(t) { tM.value = t ? prep(t) : tex; return !!t; } }; // without the morning picture the afternoon one is mirrored
}

export function makeSea(nm) {
  nm.wrapS = nm.wrapT = T.RepeatWrapping; nm.colorSpace = T.NoColorSpace; nm.anisotropy = 4;
  const g = new T.PlaneGeometry(2600, 3000, 1, 1); g.rotateX(-Math.PI / 2); g.translate(-470 - 1300, -.62, 0);
  const u = { tm: { value: 0 }, nm: { value: nm } };
  const m = new T.MeshStandardMaterial({ color: 0x0f4450, roughness: .16, metalness: 0, envMapIntensity: .92 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vP;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vP; uniform float tm; uniform sampler2D nm; float shore,foam,far,swell;')
      // depth colour from the shore outwards, two breaking lines, lace of foam left behind them, darker wet edge
      .replace('#include <map_fragment>', `far=length(vViewPosition); vec2 p=vP.xz; float off=-478.-p.x; shore=clamp(off/95.,0.,1.); float w=texture2D(nm,p*.012+tm*.004).r*7.; float edge=-484.+sin(tm*.55+p.y*.02)*3.2+w;
        float set=fract(tm*.055+w*.05), run=edge-2.-(1.-set)*26.; float f1=smoothstep(3.4,.0,abs(p.x-edge)); float f2=smoothstep(1.5+set*1.6,0.,p.x-run)*smoothstep(-7.*set-1.5,0.,p.x-run)*smoothstep(0.,.25,set)*(1.-smoothstep(.85,1.,set));
        float t1=texture2D(nm,p*.11+tm*.012).g, t2=texture2D(nm,p*.037-tm*.006).r; float lace=smoothstep(.52,.72,t1*.6+t2*.5)*smoothstep(26.,4.,off-8.)*.5; foam=clamp((f1*.9+f2)*smoothstep(.30,.60,t1+f1*.22+f2*.12)+lace,0.,1.); swell=f2;
        diffuseColor.rgb=mix(vec3(.16,.30,.24),vec3(.030,.165,.165),smoothstep(.0,.22,shore)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.052,.082),smoothstep(.15,1.,shore)); diffuseColor.rgb*=.80+.4*t2; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.80,.77),foam);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.10+.16*clamp(far/450.,0.,1.),.85,foam);')
      // far away the visible wave faces lean towards the eye, so they mirror higher, darker sky: the water keeps its blue
      .replace('#include <normal_fragment_maps>', `{ vec3 a=texture2D(nm,vP.xz*.018+vec2(tm*.010,tm*.006)).xyz*2.-1.; vec3 b=texture2D(nm,vP.xz*.055-vec2(tm*.018,-tm*.011)).xyz*2.-1.; vec3 c=texture2D(nm,vP.zx*.0045+tm*.0018).xyz*2.-1.; vec3 e=texture2D(nm,vP.xz*.19+vec2(-tm*.03,tm*.02)).xyz*2.-1.; vec2 n=(a.xy*.55+b.xy*.45+c.xy*.45)*(.34/(1.+far*.0016))+e.xy*.10/(1.+far*.03); vec2 vh=normalize(cameraPosition.xz-vP.xz); n+=vh*.16*smoothstep(20.,260.,far)*(1.-smoothstep(20.,120.,cameraPosition.y)); n.x+=swell*.35; normal=normalize((viewMatrix*vec4(normalize(vec3(n.x,1.,n.y)),0.)).xyz); }`); };
  const mesh = new T.Mesh(g, m); mesh.receiveShadow = false; return { mesh, u };
}

// drifting smoke: a pool of soft camera-facing puffs pushed east by the sea breeze
export class Smoke {
  constructor(n, tint) {
    this.n = n; this.i = 0; this.pos = new Float32Array(n * 3); this.dat = new Float32Array(n * 3); this.life = new Float32Array(n).fill(9e9); this.vel = new Float32Array(n * 3); this.max = new Float32Array(n).fill(1); this.sz = new Float32Array(n * 2);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); setSeed(5); for (let k = 0; k < 46; k++) { const a = rnd() * 6.28, r = rnd() * 34, R = 12 + rnd() * 20, X = 64 + Math.cos(a) * r, Y = 64 + Math.sin(a) * r, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    const g = new T.BufferGeometry(); g.setAttribute('position', this.pa = new T.BufferAttribute(this.pos, 3)); g.setAttribute('dat', this.da = new T.BufferAttribute(this.dat, 3)); this.pa.usage = this.da.usage = T.DynamicDrawUsage;
    this.u = { t: { value: new T.CanvasTexture(c) }, tint: { value: new T.Color(...tint) }, h: { value: 800 }, hdr, lk };
    this.mesh = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, toneMapped: false,
      vertexShader: `attribute vec3 dat; varying vec2 vA; uniform float h; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(900.,dat.x*h*projectionMatrix[1][1]*.5/max(.1,-m.z)); vA=dat.yz; if(dat.y<=.001) gl_Position=vec4(9.,9.,9.,1.); }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 tint; varying vec2 vA; ${TO_SCENE} uniform vec4 lk[8]; void main(){ vec2 p=gl_PointCoord-.5; float c=cos(vA.y),s=sin(vA.y); p=mat2(c,-s,s,c)*p+.5; float a=texture2D(t,p).a; float l=.80+.34*(1.-gl_PointCoord.y); gl_FragColor=vec4(toScene((lk[6].z>0.?mix(vec3(1.),vec3(.30,.31,.38),lk[6].z):vec3(1.))*tint*l*mix(vec3(1.),vec3(1.06,1.,.92),.7)),hdr>.5?pow(a*vA.x,.86):a*vA.x); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  emit(x, y, z, vx, vy, vz, s0, s1, life, a) { const i = this.i = (this.i + 1) % this.n; this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3); this.life[i] = 0; this.max[i] = life; this.sz[i * 2] = s0; this.sz[i * 2 + 1] = s1; this.dat[i * 3 + 1] = a; this.dat[i * 3 + 2] = Math.random() * 6.28; this['a' + i] = a; }
  clear() { this.life.fill(9e9); }
  update(dt, wind = 7.5) { for (let i = 0; i < this.n; i++) { const m = this.max[i]; if (this.life[i] > m) { this.dat[i * 3 + 1] = 0; continue; } const t = (this.life[i] += dt) / m, k = i * 3; const v = this.vel; v[k] += (wind - v[k]) * dt * .8; v[k + 1] *= Math.exp(-dt * .38); v[k + 2] *= Math.exp(-dt * .5); this.pos[k] += v[k] * dt; this.pos[k + 1] += v[k + 1] * dt; this.pos[k + 2] += (v[k + 2] + Math.sin(i + this.life[i] * .5) * .5) * dt; this.dat[k] = this.sz[i * 2] + (this.sz[i * 2 + 1] - this.sz[i * 2]) * Math.sqrt(t); this.dat[k + 1] = (this['a' + i] || .3) * Math.min(1, t * 9) * (1 - t * t); this.dat[k + 2] += dt * .12 * (i % 2 ? 1 : -1); } this.pa.needsUpdate = this.da.needsUpdate = true; }
}
