// Draws all traffic vehicles: per kind one instanced mesh close by and a cheap one far away, which also casts every shadow.
// The shader adds what would cost triangles: plates, lamps, a cabin with seats and driver behind the glass, turning wheels, crash damage. (owner: vehicles agent)
import * as T from '../vendor/three.module.min.js?v=d85abd8';
import { SPEC, build, paint } from './veh-body.js?v=d85abd8';
import { useBake } from './light-look.js?v=d85abd8';
import { SUN } from './materials.js?v=d85abd8';

function digits() { // number plate glyphs 0-9 and the dash
  const c = document.createElement('canvas'); c.width = 352; c.height = 48; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 352, 48); x.fillStyle = '#000'; x.font = 'bold 44px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 11; i++) { x.save(); x.translate(i * 32 + 16, 26); x.scale(1.12, 1.06); x.fillText('0123456789-'[i], 0, 0); x.restore(); }
  const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}
let glyphs = null;

function material(s, W, H, phone) {
  const [a, b] = paint(s, W, H), m = phone ? new T.MeshStandardMaterial({ roughness: 1, metalness: 1 }) : new T.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .04 });
  const u = { mA: { value: a }, mB: { value: b }, mD: { value: glyphs ||= digits() }, cab: { value: new T.Vector3(...s.cab) }, dim: { value: new T.Vector4(s.w * .93, 0, s.H, s.w) }, sunW: { value: SUN }, axle: { value: s.w - .115 } };
  { const z0 = s.dlo ? s.dlo[0] : s.busy ? -5.4 : 0; u.dim.value.y = s.belt[1][1]; u.rows = { value: s.busy ? 1 : 0 }; u.tailZ = { value: z0 }; }
  m.onBeforeCompile = q => { useBake(q, '.0'); Object.assign(q.uniforms, u);
    q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aP,iA,iD,iS; uniform float axle; uniform vec3 sunW;
      varying vec2 vQ; varying vec3 vL; varying vec3 vTint; varying float vDent; flat varying float vType,vSide,vSeed,vFlags; flat varying vec3 vCam,vSun;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float ws=0.,wc=1.,ss=0.,sc=1.; if(aP.x>1.5){ ws=sin(iS.x);wc=cos(iS.x); objectNormal.yz=mat2(wc,-ws,ws,wc)*objectNormal.yz; if(aP.w>0.){ ss=sin(iS.y);sc=cos(iS.y); objectNormal.xz=mat2(sc,-ss,ss,sc)*objectNormal.xz; } }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if(aP.x>1.5){ transformed.yz-=aP.zw; transformed.yz=mat2(wc,-ws,ws,wc)*transformed.yz; if(aP.w>0.){ float hx=axle*sign(position.x); transformed.x-=hx; transformed.xz=mat2(sc,-ss,ss,sc)*transformed.xz; transformed.x+=hx; } transformed.yz+=aP.zw; }
        vDent=0.; if(iD.z>0.){ // crumpled metal: folds push the panels in and up around the hit
          float w=1.-smoothstep(.15,iD.w,length(transformed.xz-iD.xy)); vec2 dir=-normalize(iD.xy+1e-4); vec3 k=floor(transformed*6.3+.5); float n=fract(sin(dot(k,vec3(12.9,78.2,37.7)))*4375.5),n2=fract(sin(dot(k,vec3(39.3,11.1,83.1)))*2911.7); float fold=.5+.5*sin(dot(transformed,vec3(9.,17.,11.))+n*3.);
          if(aP.x<1.5){ float am=min(iD.z,.2); transformed.xz+=dir*w*(iD.z*.78+am*(.55*fold+.22*n-.2)); transformed.y+=w*am*(fold-.5+(n2-.5)*.3)*.5; transformed.x+=w*am*(n2-.5)*.28; } vDent=w*smoothstep(.02,.14,iD.z); }
        vQ=uv; vL=transformed; vTint=iA.rgb; vType=aP.x; vSide=aP.y; vSeed=iA.w; vFlags=iS.z+iS.w*16.; mat3 iM3=mat3(instanceMatrix); vCam=(cameraPosition-instanceMatrix[3].xyz)*iM3; vSun=sunW*iM3;`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D mA,mB,mD; uniform vec3 cab; uniform vec4 dim; uniform float rows,tailZ;
      varying vec2 vQ; varying vec3 vL; varying vec3 vTint; varying float vDent; flat varying float vType,vSide,vSeed,vFlags; flat varying vec3 vCam,vSun;
      float gRough,gMetal,gPaint,gGlassV; vec3 gGlow;
      float hs(float n){return fract(sin(n)*43758.5453);} float hs2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void ball(vec3 o,vec3 d,vec3 c,vec3 r,vec3 col,inout float t,inout vec3 res){ vec3 p=(o-c)/r,q=d/r; float a=dot(q,q),b=dot(p,q),k=dot(p,p)-1.,h=b*b-a*k; if(h>0.){ float s=(-b-sqrt(h))/a; if(s>0.&&s<t){ t=s; vec3 n=normalize((p+q*s)/r); res=col*(.05+.05*max(n.y,0.)+.30*max(dot(n,vSun),0.)); } } }
      vec3 cabin(vec3 o,vec3 d){ // what is behind the tinted glass: far windows, seats, people
        float tx=((d.x>0.?dim.x:-dim.x)-o.x)/(abs(d.x)<1e-4?1e-4:d.x), tz=((d.z>0.?cab.z+1.1:tailZ-.2)-o.z)/(abs(d.z)<1e-4?1e-4:d.z), t=min(tx,tz); float y=o.y+d.y*t; float sky=smoothstep(dim.y,dim.y+.08,y)*(1.-smoothstep(dim.z-.22,dim.z-.12,y));
        vec3 res=mix(vec3(.010,.010,.011),vec3(.062,.064,.060),sky); if(rows<.5&&tz<tx&&d.z<0.&&cab.z>.5) res=vec3(.012);
        float ps=mod(floor(vFlags/16.),2.); vec3 S=vec3(.030,.031,.034), K=mix(vec3(.62,.40,.27),vec3(.36,.21,.13),hs(vSeed*3.1)), C=mix(vec3(.05+.55*hs(vSeed)),vec3(hs(vSeed),hs(vSeed+1.3),hs(vSeed+2.7)),.35); float h=cab.y;
        for(int i=0;i<2;i++){ vec3 c=vec3(i==0?cab.x:-cab.x,h-.36,cab.z-.17); ball(o,d,c,vec3(.23,.36,.085),S,t,res); ball(o,d,c+vec3(0.,.37,-.01),vec3(.125,.13,.055),S,t,res); }
        if(ps>.5){ ball(o,d,vec3(cab.x,h+.03,cab.z+.02),vec3(.082,.118,.098),K,t,res); ball(o,d,vec3(cab.x,h+.075,cab.z-.005),vec3(.09,.095,.105),vec3(.05,.035,.025),t,res); ball(o,d,vec3(cab.x,h-.33,cab.z+.02),vec3(.215,.25,.125),C,t,res); ball(o,d,vec3(cab.x-.16,h-.36,cab.z+.24),vec3(.045,.05,.21),K,t,res); ball(o,d,vec3(cab.x+.16,h-.36,cab.z+.24),vec3(.045,.05,.21),K,t,res); if(hs(vSeed*7.7)>.62){ ball(o,d,vec3(-cab.x,h,cab.z+.02),vec3(.08,.115,.095),K,t,res); ball(o,d,vec3(-cab.x,h-.34,cab.z+.02),vec3(.20,.25,.125),C.zxy,t,res); } }
        if(rows>.5){ float z0=floor((o.z+d.z*min(tx,1.2))/.85+.5); for(int i=-1;i<2;i++){ float k=z0+float(i),z=k*.85; if(z>3.4||z<-5.2)continue; for(int e=0;e<2;e++){ float sx=e==0?.72:-.72; ball(o,d,vec3(sx,1.18,z),vec3(.42,.42,.08),vec3(.05,.10,.16),t,res); if(ps>.5&&hs(k*5.3+float(e)*2.1+vSeed)>.5){ ball(o,d,vec3(sx,1.58,z+.13),vec3(.085,.12,.1),K,t,res); ball(o,d,vec3(sx,1.24,z+.14),vec3(.21,.24,.13),.1+.5*vec3(hs(k),hs(k+2.),hs(k+4.)),t,res); } } } }
        else if(cab.z<.5) ball(o,d,vec3(0.,h-.38,tailZ+.42),vec3(dim.x*.8,.32,.12),S,t,res);
        return res; }`)
      .replace('#include <map_fragment>', `
        vec4 A=texture2D(mA,vQ),B=texture2D(mB,vQ); vec3 ac=pow(A.rgb,vec3(2.2)); gPaint=A.a; gRough=B.r; gMetal=B.g; gGlassV=smoothstep(.35,.75,B.b); gGlow=vec3(0.); float lum=dot(vTint,vec3(.3,.5,.2));
        if(vType>.5&&vType<1.5){ // yellow plate, blue strip, eight digits of its own
          vec2 p=vQ; float px=max(fwidth(p.x),1e-5); gPaint=0.; gMetal=0.; gRough=.38; ac=vec3(.93,.62,.045); float e=min(min(p.x,1.-p.x)*4.5,min(p.y,1.-p.y)); float k=(p.x-.125)/.0845; float i=floor(k); if(i>=0.&&i<10.&&p.y>.12&&p.y<.88){ float g=i==3.||i==6.?10.:floor(hs(vSeed*91.7+i*1.37)*10.); float lod=clamp(log2(px/.0845*32.),0.,4.); vec2 gu=vec2((g+clamp(fract(k),.06,.94))/11.,(p.y-.12)/.76); ac=mix(ac,vec3(.012),1.-textureLod(mD,gu,lod).r); } if(p.x<.085) ac=vec3(.02,.09,.42); if(e<.05) ac=vec3(.03); }
        else ac=mix(ac,ac*vTint,gPaint);
        gMetal*=mix(1.,smoothstep(.85,.25,lum),gPaint);
        float br=mod(vFlags,2.),bl=mod(floor(vFlags/2.),2.),bR=mod(floor(vFlags/4.),2.),run=mod(floor(vFlags/8.),2.); float lamp=smoothstep(.25,.9,B.a); if(vType>.5) lamp=0.;
        if(vDent>.02){ float n=hs2(floor(vL.zy*vec2(61.,61.)+vL.x*17.)),s=hs2(floor(vec2(vL.y*85.+vL.x*23.+sin(vL.z*21.)*1.2,vL.z*4.+vL.x*3.))); float bad=smoothstep(.25,.8,vDent); lamp*=1.-step(.35,vDent); if(gPaint>.5){ float pt=hs2(floor(vL.zy*vec2(3.1,4.3)+vL.x*2.7)); float sc=bad*smoothstep(.45,.9,pt)*smoothstep(.5,.8,s)*.75; ac=mix(ac,mix(vec3(.20,.19,.18),vec3(.42,.42,.43),n),sc); ac*=1.-.30*bad*step(.6,n); gRough=mix(gRough,.55,bad); gPaint*=1.-sc; } else if(gGlassV<.5){ ac=mix(ac,vec3(.02),vType>.5?0.:bad*step(.4,n)); gRough=mix(gRough,.7,bad); } }
        if(lamp>0.){ if(ac.r>ac.g*2.6) gGlow=vec3(1.,.045,.02)*lamp*(run*.16+br*3.2); else if(ac.r>ac.b*3.) gGlow=vec3(1.,.36,.03)*lamp*((vSide==0.||abs(vL.x)>.2)?(vL.x>0.?bl:bR)*3.2:run*.9); else gGlow=vec3(1.,.96,.88)*lamp*run*(vSide>0.?1.1:0.); }
        if(gGlassV>.01){ vec3 rd=normalize(vL-vCam); gGlow+=cabin(vL,rd)*gGlassV*(1.-vDent*.5); if(vDent>.2){ float cr=hs2(floor(vL.xy*13.)+floor(vL.zx*13.)); ac=mix(ac,vec3(.42),step(.72,cr)*vDent*.3); gRough=mix(gRough,.5,step(.72,cr)*vDent); } }
        ac*=mix(.55,1.,smoothstep(.12,.62,vL.y)); diffuseColor.rgb=ac;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>', `if(vDent>.04){ vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); normal=normalize(mix(normal,fn,min(1.,vDent*1.6))); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
        material.clearcoat*=gPaint*(1.-vDent*.7);
        #endif`); };
  m.customProgramCacheKey = () => 'vehicle'; m.envMapIntensity = phone ? 1.35 : 1.2; return m;
}

export class Fleet {
  // count = how many of each kind can be drawn at once
  constructor(scene, count) {
    const phone = matchMedia('(pointer:coarse)').matches, W = phone ? 512 : 1024; this.near = []; this.far = []; this.mini = []; this.sc = new T.Vector3(); this.M = new T.Matrix4(); this.q = new T.Quaternion(); this.one = new T.Vector3(1, 1, 1); this.P = new T.Vector3(); this.e = new T.Euler(); this.phone = phone;
    SPEC.forEach((s, k) => { const mat = material(s, W, W / 2, phone); for (const lo of [0, 1, 2]) { const g = build(s, lo), n = lo ? Math.ceil(count[k] * (lo > 1 ? 3 : 2.2)) : count[k], m = new T.InstancedMesh(g, mat, n); for (const a of ['iA', 'iD', 'iS']) { m[a] = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); m[a].setUsage(T.DynamicDrawUsage); g.setAttribute(a, m[a]); } m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.name = 'veh-' + s.id + ['', '-far', '-mini'][lo]; [this.near, this.far, this.mini][lo].push(m); scene.add(m); if (lo > 1) m.castShadow = true;
        if (lo === 1) { m.castShadow = true; m.all = 0; m.onBeforeShadow = () => { m.seen = m.count; m.count = m.all; }; m.onAfterShadow = () => { m.count = m.seen; }; } } });
    { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), im = x.createImageData(64, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const u = Math.max(0, Math.abs(i - 31.5) / 31.5 - .62) / .38, v = Math.max(0, Math.abs(j - 63.5) / 63.5 - .78) / .22, d = Math.min(1, Math.hypot(u, v)); im.data[(j * 64 + i) * 4 + 3] = 205 * Math.pow(1 - d, 1.4); } x.putImageData(im, 0, 0);
      const n = 110, m = this.blob = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), n); m.frustumCulled = false; m.renderOrder = 2; m.count = 0; m.name = 'veh-blob'; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); this.S = new T.Vector3(); }
    this.lists = SPEC.map(() => [[], [], [], []]);
  }
  put(m, i, c) { this.P.set(c.x, c.y || .01, c.z); this.e.set(c.pitch || 0, c.h, c.roll || 0, 'YXZ'); this.M.compose(this.P, this.q.setFromEuler(this.e), c.sc === undefined || c.sc >= 1 ? this.one : this.sc.setScalar(Math.max(.02, c.sc))); m.setMatrixAt(i, this.M); m.iA.setXYZW(i, c.c[0], c.c[1], c.c[2], c.seed); const d = c.dent; d ? m.iD.setXYZW(i, d[0], d[1], d[2], d[3]) : m.iD.setXYZW(i, 0, 0, 0, 0); m.iS.setXYZW(i, c.spin || 0, c.st || 0, c.lamps || 0, c.drv === false ? 0 : 1); }
  // cars: those to draw, with .q = distance to the camera and .vis = inside the picture; the others only throw a shadow
  draw(list, nearD) {
    { let n = 0; const m = this.blob; for (const c of list) { if (!c.vis || c.q > 95 || n >= m.instanceMatrix.count || (c.y || 0) > .6 || (c.sc !== undefined && c.sc < .9) || Math.abs(c.roll || 0) > .6) continue; const s = SPEC[c.kd]; this.P.set(c.x, (c.still ? .19 : (c.gy || 0) + .025), c.z); this.e.set(0, c.h, 0); this.M.compose(this.P, this.q.setFromEuler(this.e), this.S.set(s.w * 2.36, 1, s.L * 1.1)); m.setMatrixAt(n++, this.M); } m.count = n; if (n) m.instanceMatrix.needsUpdate = true; }
    const miniD = this.phone ? 85 : 125; for (const l of this.lists) for (const q of l) q.length = 0; for (const c of list) this.lists[c.kd][!c.vis ? 2 : c.q < nearD ? 0 : c.q < miniD ? 1 : 3].push(c);
    this.lists.forEach(([a, b, s, d], k) => { const m = this.near[k], f = this.far[k], t = this.mini[k], cap = m.instanceMatrix.count, cf = f.instanceMatrix.count, ct = t.instanceMatrix.count; let n = 0, i = 0, j = 0; for (const c of a) if (n < cap) this.put(m, n++, c); else b.push(c); for (const c of b) if (i < cf) this.put(f, i++, c); else d.push(c); for (const c of d) if (j < ct) this.put(t, j++, c); m.count = n; f.count = i; t.count = j; for (const l of [a, s]) for (const c of l) if (i < cf && c.q < 130) this.put(f, i++, c); f.all = i; for (const [x, z] of [[m, n], [f, i], [t, j]]) if (z) x.instanceMatrix.needsUpdate = x.iA.needsUpdate = x.iD.needsUpdate = x.iS.needsUpdate = true; });
  }
}
