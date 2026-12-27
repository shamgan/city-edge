// Post chain for computers: 4x multisampled linear target, half-size ambient occlusion from the depth, bloom, sun glare, tone curve.
import * as T from '../vendor/three.module.min.js?v=6f9e428';
import { TONE, hdr, look } from './light-look.js?v=6f9e428';

const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  static ok(r) { return r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'); }
  constructor(r, sun) {
    this.r = r; this.w = this.h = 0; this.ao = true; this.samples = 4; this.sun = sun; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new T.Scene(); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const M = (u, fs, vs = VS) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: vs, fragmentShader: fs }), t = () => ({ value: null }), P = { value: new T.Vector4() }; this.P = P;
    // P = (near, far, 1/proj00, 1/proj11)
    const Z = 'uniform highp sampler2D tD; uniform vec4 P; float Z(vec2 p){ float d=texture2D(tD,p).r; return P.x*P.y/(P.y-d*(P.y-P.x)); } vec3 pos(vec2 p){ float z=Z(p); return vec3((p*2.-1.)*P.zw*z,-z); }';
    this.mA = M({ tD: t(), P, px: { value: new T.Vector2() } }, `varying vec2 v; uniform vec2 px; ${Z}
      void main(){ vec3 p=pos(v); if(-p.z>240.){ gl_FragColor=vec4(1.,1.,0.,1.); return; }
        vec3 a=pos(v+vec2(px.x,0.))-p,b=p-pos(v-vec2(px.x,0.)),c=pos(v+vec2(0.,px.y))-p,d=p-pos(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float R=clamp(-p.z*.05,.75,5.), s=R/(-p.z*P.w*2.), g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0.; s=min(s,.16);
        for(int i=0;i<9;i++){ float f=(float(i)+.6)/9., w=g+f*15.08; vec3 e=pos(v+vec2(cos(w)*P.w/P.z,sin(w))*s*f)-p; float l=dot(e,e); o+=max(0.,dot(e,n)/sqrt(l+1e-4)-.10)*max(0.,1.-l/(R*R*1.4)); }
        gl_FragColor=vec4(clamp(1.-o*.30,0.,1.),clamp(-p.z/250.,0.,1.),0.,1.); }`);
    this.mB = M({ t: t(), px: { value: new T.Vector2() } }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,v).rg; float s=c.r,w=1.; for(int i=0;i<4;i++) for(int j=0;j<4;j++){ vec2 q=texture2D(t,v+(vec2(float(i),float(j))-1.5)*px).rg; float k=max(0.,1.-abs(q.g-c.g)/(c.g*.06+.0015)); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`);
    this.mD = M({ t: t(), px: { value: new T.Vector2() }, first: { value: 0 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-1.1)/max(l,.001)/(1.+l*.12); } s+=c; } gl_FragColor=vec4(s*.25,1.); }`);
    this.mU = M({ t: t(), b: t(), px: { value: new T.Vector2() } }, `varying vec2 v; uniform sampler2D t; uniform sampler2D b; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.7854; s+=texture2D(t,v+vec2(cos(a),sin(a))*px*1.6).rgb; } gl_FragColor=vec4(texture2D(b,v).rgb+s*.125*.85,1.); }`);
    this.mF = M({ t: t(), tA: t(), tB: t(), tD: t(), P, sun: { value: new T.Vector3() }, asp: { value: 1 }, on: { value: 1 }, am: { value: 0 } }, `varying vec2 v; varying float vis; uniform sampler2D t; uniform sampler2D tA; uniform sampler2D tB; uniform vec3 sun; uniform float asp; uniform float on; uniform float am; ${TONE}
      void main(){ vec4 px=texture2D(t,v); vec3 c=px.rgb; float l=dot(c,vec3(.333)); float ao=mix(1.,texture2D(tA,v).r,on); c*=mix(vec3(ao*ao*.55+ao*.45),vec3(1.),smoothstep(.25,1.6,l)*.55)*mix(vec3(1.06,1.,.94),vec3(1.),ao);
        c+=texture2D(tB,v).rgb*.085; vec2 q=(v-sun.xy)*vec2(asp,1.); float d=length(q); c+=mix(vec3(1.,.72,.42),vec3(1.,.83,.62),am)*vis*(.20*exp(-d*3.2)+.42*exp(-d*11.));
        c=lookTone(c); vec2 e=v-.5; c*=1.-dot(e,e)*.30; c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41666))-.055,step(vec3(.0031308),c)); c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; gl_FragColor=vec4(c,1.); }`,
      `varying vec2 v; varying float vis; uniform highp sampler2D tD; uniform vec3 sun; uniform float asp; void main(){ v=uv; vis=0.; if(sun.z>0.){ for(int i=0;i<9;i++){ float a=float(i)*2.4,r=.004*sqrt(float(i)); vec2 p=sun.xy+vec2(cos(a)/asp,sin(a))*r; p=clamp(p,.002,.998); vis+=step(.99999,textureLod(tD,p,0.).r)/9.; } vis*=smoothstep(.0,.3,sun.z)*(1.-smoothstep(.55,1.1,length(sun.xy-.5))); } gl_Position=vec4(position.xy,0.,1.); }`);
  }
  size(w, h) {
    if (this.w === w && this.h === h && this.sm === this.samples) return; this.free(); this.w = w; this.h = h; this.sm = this.samples; const o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    this.A = new T.WebGLRenderTarget(w, h, { ...o, samples: this.samples, depthBuffer: true, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }); const hw = w >> 1, hh = h >> 1; this.O = [0, 1].map(() => new T.WebGLRenderTarget(hw, hh, { depthBuffer: false })); this.B = [4, 8, 16, 32].map(k => new T.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), o)); this.U = [4, 8, 16].map(k => new T.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), o));
  }
  free() { if (this.A) { this.A.depthTexture.dispose(); for (const x of [this.A, ...this.O, ...this.B, ...this.U]) x.dispose(); this.A = null; } this.w = this.h = 0; }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r, s = r.getDrawingBufferSize(this.v2 ||= new T.Vector2()); this.size(s.x, s.y); hdr.value = 1; r.setRenderTarget(this.A); r.render(scene, cam); hdr.value = 0; const sh = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false;
    const e = cam.projectionMatrix.elements; this.P.value.set(cam.near, cam.far, 1 / e[0], 1 / e[5]); const D = this.A.depthTexture;
    if (this.ao) { let u = this.mA.uniforms; u.tD.value = D; u.px.value.set(2 / this.w, 2 / this.h); this.pass(this.mA, this.O[0]); u = this.mB.uniforms; u.t.value = this.O[0].texture; u.px.value.set(2 / this.w, 2 / this.h); this.pass(this.mB, this.O[1]); }
    let src = this.A; this.B.forEach((b, i) => { const u = this.mD.uniforms; u.t.value = src.texture; u.px.value.set((i ? .5 : 1) / src.width, (i ? .5 : 1) / src.height); u.first.value = i ? 0 : 1; this.pass(this.mD, b); src = b; });
    for (let i = 2; i >= 0; i--) { const u = this.mU.uniforms; u.t.value = src.texture; u.b.value = this.B[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mU, this.U[i]); src = this.U[i]; }
    const u = this.mF.uniforms, p = (this.v3 ||= new T.Vector3()).copy(this.sun).multiplyScalar(1000).add(cam.position).project(cam), f = cam.getWorldDirection(this.v4 ||= new T.Vector3()).dot(this.sun); u.sun.value.set(p.x * .5 + .5, p.y * .5 + .5, look[26] > 0 ? f * Math.max(0, 1 - look[26] * 2) : f); u.t.value = this.A.texture; u.tA.value = this.O[1].texture; u.tB.value = src.texture; u.tD.value = D; u.asp.value = this.w / this.h; u.am.value = look[19]; u.on.value = this.ao ? 1 : 0; this.pass(this.mF, null);
    r.shadowMap.autoUpdate = sh; r.shadowMap.needsUpdate = nu;
  }
}
