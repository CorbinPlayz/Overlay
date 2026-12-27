/* The two moderation scenes in real 3D: the ban hammer (full screen) and the jail cell (a box on the side).
   board.html loads this a few seconds after it opens. If a computer can't do 3D, board.html plays its flat versions instead. */
import * as T from './vendor/three.min.js';

const V = (x, y, z) => new T.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => cl((t - a) / (b - a)), smooth = k => k * k * (3 - 2 * k), out3 = k => 1 - (1 - k) ** 3, out5 = k => 1 - (1 - k) ** 5, in3 = k => k * k * k;
let seed = 7; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed - 1) / 2147483646 * (b - a); };

/* ---------- surfaces, painted in code so there is nothing to download ---------- */
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(c, color, rep) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep, rep); t.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 4; return t; }
function noise(n, oct, lo, hi, contrast = 1) {   // tiling cloud noise
  return canvas(n, n, g => { const im = g.createImageData(n, n), f = new Float32Array(n * n); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++) { const c = 4 << o, G = Array.from({ length:c * c }, () => R()); for (let y = 0; y < n; y++) { const v = y / n * c, y0 = v | 0, fy = smooth(v - y0), y1 = (y0 + 1) % c; for (let x = 0; x < n; x++) { const u = x / n * c, x0 = u | 0, fx = smooth(u - x0), x1 = (x0 + 1) % c; f[y * n + x] += amp * mix(mix(G[y0 * c + x0], G[y0 * c + x1], fx), mix(G[y1 * c + x0], G[y1 * c + x1], fx), fy); } } tot += amp; amp *= .55; }
    for (let i = 0; i < n * n; i++) { const v = mix(lo, hi, cl((f[i] / tot - .5) * contrast + .5)); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); });
}
let SURF = null;
const surf = () => SURF || (SURF = { rock:noise(512, 6, 40, 255, 1.9), fine:noise(256, 5, 120, 255, 1.5), puff:canvas(128, 128, g => { g.clearRect(0, 0, 128, 128); for (let i = 0; i < 26; i++) { const a = R(0, 6.28), r = R(0, 26), s = R(18, 34), x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.17)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } }),
  dot:canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) });

/* ---------- a small film camera: glow, contrast, edges, grain ---------- */
export class Film {
  constructor(w, h, scale) {
    this.w = w; this.h = h; const r = this.r = new T.WebGLRenderer({ alpha:true, antialias:false, powerPreference:'high-performance' });
    r.setPixelRatio(1); r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.domElement.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
    const o = { type:T.HalfFloatType, minFilter:T.LinearFilter, magFilter:T.LinearFilter };
    this.main = new T.WebGLRenderTarget(4, 4, { ...o, samples:4 }); this.a = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, o)); this.b = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, o));
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (fs, un) => new T.ShaderMaterial({ vertexShader:vs, fragmentShader:fs, uniforms:un, depthTest:false, depthWrite:false, blending:T.NoBlending });
    this.bright = mk('uniform sampler2D t;varying vec2 u;uniform vec2 d;vec3 s(vec2 o){vec3 c=min(texture2D(t,u+o*d).rgb,vec3(7.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(.95,2.2,l);}void main(){gl_FragColor=vec4((s(vec2(-1.))+s(vec2(1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.)))*.25,1.);}', { t:{ value:null }, d:{ value:new T.Vector2() } });
    this.blur = mk('uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t:{ value:null }, d:{ value:new T.Vector2() } });
    this.fin = mk(`uniform sampler2D t,b1,b2;uniform float glow,vig,grain,ab,ex,flash,time;varying vec2 u;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 q=u-.5;float r=dot(q,q);vec2 s=q*ab*r;vec4 c=texture2D(t,u);c.r=texture2D(t,u+s).r;c.b=texture2D(t,u-s).b;
        vec3 g=(texture2D(b1,u).rgb+texture2D(b2,u).rgb*1.3)*glow;vec3 h=aces((c.rgb+g)*ex);h=mix(h*12.92,1.055*pow(max(h,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,h));
        h*=1.-vig*smoothstep(.12,.62,r);float n=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453);h+=(n-.5)*grain*c.a;
        gl_FragColor=vec4(mix(h,vec3(1.),flash),max(c.a,flash));}`, { t:{ value:null }, b1:{ value:null }, b2:{ value:null }, glow:{ value:.55 }, vig:{ value:.6 }, grain:{ value:.05 }, ab:{ value:0 }, ex:{ value:1 }, flash:{ value:0 }, time:{ value:0 } });
    this.size(scale);
  }
  size(s) { this.scale = s; const w = Math.round(this.w * s), h = Math.round(this.h * s); this.r.setSize(w, h, false); this.main.setSize(w, h); this.a.forEach(t => t.setSize(w >> 2, h >> 2)); this.b.forEach(t => t.setSize(w >> 4, h >> 4)); }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  shoot(scene, cam) {
    const r = this.r, B = this.blur.uniforms; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.d.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.bright, this.a[0]);
    [[this.a, 2], [this.b, 3]].forEach(([p, n]) => { if (p === this.b) { B.t.value = this.a[0].texture; B.d.value.set(1 / this.a[0].width, 0); this.pass(this.blur, p[0]); }
      for (let i = 0; i < n; i++) { B.t.value = p[0].texture; B.d.value.set(1 / p[0].width, 0); this.pass(this.blur, p[1]); B.t.value = p[1].texture; B.d.value.set(0, 1 / p[0].height); this.pass(this.blur, p[0]); } });
    const F = this.fin.uniforms; F.t.value = this.main.texture; F.b1.value = this.a[0].texture; F.b2.value = this.b[0].texture; F.time.value = (F.time.value + 7.13) % 97; this.pass(this.fin, null);
  }
}
function studio(r, warm, cool, back) {   // the lights that metal reflects
  const s = new T.Scene(), box = (c, i, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color:new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), new T.MeshBasicMaterial({ color:back, side:T.BackSide })));
  box(warm, 9, 4, 9, 5, 8, .4, 3); box(cool, 7, -11, 3, -3, .5, 9, 5); box(warm, 3, 11, 2, 6, .5, 5, 2); box('#ffffff', 2, 0, -9, 4, 12, .4, 4);
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, .035).texture; p.dispose(); return t;
}

/* ---------- solid letters, and the same letters already broken into pieces ---------- */
let FONT = null; const loadFont = () => FONT || (FONT = fetch(new URL('fonts/letters3d.json', import.meta.url)).then(r => r.json()));
function glyph(F, ch) {
  const p = new T.ShapePath(), a = F.g[ch].d.split(' '); let i = 0; while (i < a.length) { const c = a[i++], n = () => +a[i++]; if (c === 'M') p.moveTo(n(), n()); else if (c === 'L') p.lineTo(n(), n()); else if (c === 'Q') p.quadraticCurveTo(n(), n(), n(), n()); else p.bezierCurveTo(n(), n(), n(), n(), n(), n()); }
  return p.toShapes();
}
function shatter(shapes, depth, k) {   // cut the flat letter into irregular cells, then give each cell its thickness
  const tris = [], box = [1e9, 1e9, -1e9, -1e9]; shapes.forEach(s => { const e = s.extractPoints(3), pts = [...e.shape, ...e.holes.flat()]; T.ShapeUtils.triangulateShape(e.shape, e.holes).forEach(f => tris.push(f.map(j => pts[j]))); pts.forEach(q => { box[0] = Math.min(box[0], q.x); box[1] = Math.min(box[1], q.y); box[2] = Math.max(box[2], q.x); box[3] = Math.max(box[3], q.y); }); });
  const S = Array.from({ length:k }, () => new T.Vector2(R(box[0], box[2]), R(box[1], box[3]))), out = [];
  S.forEach((s, i) => { const polys = [];
    tris.forEach(t => { let p = t; S.forEach((o, j) => { if (j === i || p.length < 3) return; const nx = o.x - s.x, ny = o.y - s.y, m = (o.x * o.x + o.y * o.y - s.x * s.x - s.y * s.y) / 2, q = []; p.forEach((a, n) => { const b = p[(n + 1) % p.length], da = a.x * nx + a.y * ny - m, db = b.x * nx + b.y * ny - m; if (da <= 0) q.push(a); if (da * db < 0) { const f = da / (da - db); q.push(new T.Vector2(mix(a.x, b.x, f), mix(a.y, b.y, f))); } }); p = q; }); if (p.length > 2) polys.push(p); });
    if (!polys.length) return; let cx = 0, cy = 0, n = 0; polys.forEach(p => p.forEach(q => { cx += q.x; cy += q.y; n++; })); cx /= n; cy /= n; const v = [], h = depth / 2, P = (q, z) => v.push(q.x - cx, q.y - cy, z);
    polys.forEach(p => { for (let a = 1; a < p.length - 1; a++) { P(p[0], h); P(p[a], h); P(p[a + 1], h); P(p[0], -h); P(p[a + 1], -h); P(p[a], -h); } p.forEach((a, m) => { const b = p[(m + 1) % p.length]; P(a, h); P(a, -h); P(b, h); P(b, h); P(a, -h); P(b, -h); }); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); g.computeVertexNormals(); uvBox(g); out.push({ g, x:cx, y:cy }); });
  return out;
}
function uvBox(g, s = .45) { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (az >= ax && az >= ay) { u[i * 2] = p.getX(i); u[i * 2 + 1] = p.getY(i); } else if (ay > ax) { u[i * 2] = p.getX(i); u[i * 2 + 1] = p.getZ(i); } else { u[i * 2] = p.getZ(i); u[i * 2 + 1] = p.getY(i); } u[i * 2] *= s; u[i * 2 + 1] *= s; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); return g; }

/* ---------- smoke and sparks: thrown by one formula in the graphics chip, so hundreds cost nothing ---------- */
function smoke(n, make) {
  const g = new T.BufferGeometry(), p = [], v = [], s = []; for (let i = 0; i < n; i++) { const m = make(i); p.push(...m.p); v.push(...m.v); s.push(m.size, m.life, m.delay || 0, R()); }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('v', new T.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('s', new T.BufferAttribute(new Float32Array(s), 4));
  const m = new T.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ t:{ value:-1 }, map:{ value:tex(surf().puff) }, c1:{ value:new T.Color('#a89a8e') }, c2:{ value:new T.Color('#ff5a26') }, heat:{ value:0 }, px:{ value:900 }, op:{ value:.5 } },
    vertexShader:'attribute vec3 v;attribute vec4 s;uniform float t,px;varying float a,h,r;void main(){float k=(t-s.z)/s.y;float e=max(t-s.z,0.);vec3 p=position+v*(1.-exp(-2.4*e))/2.4+vec3(0.,.16*e*e*step(e,3.),0.);a=k<0.||k>1.?0.:smoothstep(0.,.07,k)*pow(1.-k,1.5);h=exp(-3.*e)*smoothstep(4.5,.4,length(p.xz));r=s.w*6.28+e*(s.w-.5)*.7;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=a>0.?min(s.x*(.45+1.5*sqrt(max(k,0.)))*px/-q.z,900.):0.;}',
    fragmentShader:'uniform sampler2D map;uniform vec3 c1,c2;uniform float heat,op;varying float a,h,r;void main(){vec2 q=gl_PointCoord-.5;q=mat2(cos(r),-sin(r),sin(r),cos(r))*q+.5;float m=texture2D(map,q).a*a*op*smoothstep(.5,.24,length(gl_PointCoord-.5));gl_FragColor=vec4(c1*(.35+.75*(1.-gl_PointCoord.y))+c2*h*heat,m);}' });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}
function sparks(n, make, col, grav = 9) {
  const g = new T.BufferGeometry(), p = [], v = [], s = []; for (let i = 0; i < n; i++) { const m = make(i); for (let e = 0; e < 2; e++) { p.push(...m.p); v.push(...m.v); s.push(m.life, e * (m.len || .035), m.delay || 0); } }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('v', new T.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('s', new T.BufferAttribute(new Float32Array(s), 3));
  const m = new T.ShaderMaterial({ transparent:true, depthWrite:false, blending:T.AdditiveBlending, uniforms:{ t:{ value:-1 }, c:{ value:new T.Color(col).multiplyScalar(5) }, g:{ value:grav } },
    vertexShader:'attribute vec3 v,s;uniform float t,g;varying float a;void main(){float e=max(t-s.z-s.y,0.);vec3 p=position+v*(1.-exp(-1.3*e))/1.3-vec3(0.,g*.5*e*e,0.);p.y=max(p.y,.02);float k=(t-s.z)/s.x;a=k<=0.||k>1.?0.:(1.-k)*(s.y>0.?0.:1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);if(k<=0.||k>1.)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader:'uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c*(.4+a),a);}' });
  const o = new T.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}

/* ================= THE BAN HAMMER =================
   0.00 lights out, the name stands alone        1.05 low angle: the hammer hangs over it
   1.60 it swings                                1.85 impact, then slow motion while everything breaks
   3.00 real time again, dust and embers         3.20 BANNED lands          6.40 gone */
const HIT = 1.85, STAMP = 3.2, END = 6.4;
class Ban {
  constructor(scale) {
    const F = this.film = new Film(1920, 1080, scale), S = this.scene = new T.Scene(), U = surf(); this.cam = new T.PerspectiveCamera(34, 16 / 9, .1, 80); S.environment = studio(F.r, '#ffd9ae', '#6fb0ff', '#07090c'); S.environmentIntensity = .55;
    F.fin.uniforms.ex.value = 1.05;
    // floor: a ring of slabs that will lift, and a wide dark floor around it that fades into the stream
    const rockC = tex(U.rock, true), rockB = tex(U.rock), stone = this.stone = new T.MeshStandardMaterial({ color:'#6d6660', map:rockC, bumpMap:rockB, bumpScale:3.2, roughness:.92, metalness:.05, envMapIntensity:.35 });
    const fade = canvas(512, 512, g => { const q = g.createRadialGradient(256, 256, 60, 256, 256, 256); q.addColorStop(0, '#fff'); q.addColorStop(.45, '#c8c8c8'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); });
    const wide = new T.RingGeometry(6.55, 24, 72, 1); { const p = wide.attributes.position, u = wide.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * .13, p.getY(i) * .13); const u2 = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u2[i * 2] = p.getX(i) / 48 + .5; u2[i * 2 + 1] = p.getY(i) / 48 + .5; } wide.setAttribute('uv1', new T.BufferAttribute(u2, 2)); }
    const fm = stone.clone(); fm.transparent = true; fm.alphaMap = tex(fade); fm.alphaMap.channel = 1; const fl = new T.Mesh(wide, fm); fl.rotation.x = -Math.PI / 2; fl.position.y = -.02; fl.receiveShadow = true; S.add(fl);
    this.slabs = []; const rad = [0, 1.15, 2.2, 3.4, 5, 7], cnt = [7, 11, 13, 15, 17], J = rad.map((r, i) => Array.from({ length:40 }, () => [i === 5 ? 0 : R(-.22, .22), R(-.13, .13)])), pt = (i, k, n) => { const j = J[i][k % n], a = (k + j[1] * 2) / n * 6.2832, r = rad[i] ? rad[i] + j[0] : 0; return [Math.cos(a) * r, Math.sin(a) * r]; };
    for (let i = 0; i < 5; i++) for (let k = 0; k < cnt[i]; k++) { const n = cnt[i], inner = i ? (() => { const a0 = k / n, a1 = (k + 1) / n, m = cnt[i - 1], o = []; for (let q = Math.ceil(a1 * m - .001); q >= Math.floor(a0 * m + .001); q--) { const w = pt(i, q, m); const an = (Math.atan2(w[1], w[0]) / 6.2832 + 1) % 1; if (an > a0 && an < a1) o.push(w); } const e = f => { const a = f * 6.2832; return [Math.cos(a) * rad[i], Math.sin(a) * rad[i]]; }; return [e(a1), ...o, e(a0)]; })() : [[0, 0]];
      const poly = [pt(i + 1, k, n), pt(i + 1, k + 1, n), ...inner], cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cy = poly.reduce((a, q) => a + q[1], 0) / poly.length, sh = new T.Shape(poly.map(q => new T.Vector2((q[0] - cx) * .994, (q[1] - cy) * .994)));
      const g = new T.ExtrudeGeometry(sh, { depth:.42, bevelEnabled:false }); g.rotateX(-Math.PI / 2); { const p = g.attributes.position, u = g.attributes.uv; for (let q = 0; q < p.count; q++) u.setXY(q, (p.getX(q) + cx) * .13, (p.getZ(q) - cy) * .13 + p.getY(q) * .3); }
      const m = new T.Mesh(g, stone); m.position.set(cx, -.42, -cy); m.castShadow = m.receiveShadow = true; const d = Math.hypot(cx, cy); m.userData = { d, base:-.42, ax:V(-(-cy) / (d || 1), 0, cx / (d || 1)).normalize(), lift:d < 1 ? -.42 : R(.25, .75) * Math.exp(-((d - 1.9) ** 2) / 3.2), tilt:d < 1 ? R(-.12, .12) : R(.3, .62) * Math.exp(-((d - 1.8) ** 2) / 3.4), tw:R(-.12, .12) }; S.add(m); this.slabs.push(m); }
    const lava = canvas(512, 512, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); const q = g.createRadialGradient(256, 256, 0, 256, 256, 250); q.addColorStop(0, '#ffd08a'); q.addColorStop(.18, '#ff7a2c'); q.addColorStop(.5, '#b81d0c'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .75; g.drawImage(U.rock, 0, 0); });
    this.lava = new T.Mesh(new T.CircleGeometry(6.6, 48), new T.MeshBasicMaterial({ map:tex(lava, true), color:'#000' })); this.lava.rotation.x = -Math.PI / 2; this.lava.position.y = -.5; S.add(this.lava);
    // hammer
    const steel = new T.MeshStandardMaterial({ color:'#aab2bd', metalness:1, roughness:.52, roughnessMap:tex(U.fine), bumpMap:tex(U.rock), bumpScale:1.1, flatShading:true, envMapIntensity:1.7 }), dark = new T.MeshStandardMaterial({ color:'#454b55', metalness:1, roughness:.6, roughnessMap:tex(U.fine), bumpMap:tex(U.rock), bumpScale:1.6, flatShading:true, envMapIntensity:1.5 }), gold = new T.MeshStandardMaterial({ color:'#e0a544', metalness:1, roughness:.34, envMapIntensity:1.8, flatShading:true });
    const lathe = (pts, m) => { const g = uvBox(new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), 8).toNonIndexed()); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.rotation.y = Math.PI / 8; return o; }, H = this.head = new T.Group();
    H.add(lathe([[0, -1.8], [1.18, -1.8], [1.46, -1.62], [1.46, -1.05], [1.28, -.88]], steel), lathe([[1.28, -.88], [1.02, -.74], [1.02, .74], [1.28, .88]], dark), lathe([[1.28, .88], [1.46, 1.05], [1.46, 1.62], [1.18, 1.8], [0, 1.8]], steel));
    [-.66, .66].forEach(y => H.add(lathe([[1.0, y - .1], [1.12, y - .1], [1.12, y + .1], [1.0, y + .1]], gold)));
    this.hot = new T.MeshStandardMaterial({ color:'#3a0605', emissive:'#ff2a12', emissiveIntensity:1.2, roughness:.5 });
    { const e = new T.Group(), z = 1.0; const back = new T.Mesh(new T.CylinderGeometry(.62, .62, .1, 40), gold); back.rotation.x = Math.PI / 2; const r1 = new T.Mesh(new T.TorusGeometry(.4, .085, 10, 40), this.hot), bar = new T.Mesh(new T.BoxGeometry(.8, .15, .12), this.hot); bar.rotation.z = -Math.PI / 4; r1.position.z = bar.position.z = .07; e.add(back, r1, bar); e.position.z = z - .02; H.add(e); }
    for (const y of [-1.33, 1.33]) for (let k = 0; k < 8; k++) { const b = new T.Mesh(new T.SphereGeometry(.085, 10, 8), gold), a = k / 8 * 6.2832 + Math.PI / 8 * 2; b.position.set(Math.sin(a) * 1.35, y, Math.cos(a) * 1.35); H.add(b); }
    const A = this.arm = new T.Group(), LEN = 13, PIV = 8; H.position.x = -PIV; A.add(H); const hl = new T.Group(); hl.position.set(-PIV, 0, 0); A.add(hl);
    const wood = new T.MeshStandardMaterial({ color:'#5b3520', map:tex(U.fine, true), roughness:.75, bumpMap:tex(U.fine), bumpScale:2, envMapIntensity:.5 }), leather = new T.MeshStandardMaterial({ color:'#2c1a14', roughness:.85, bumpMap:tex(U.fine), bumpScale:3 });
    const cyl = (r, a, b, m) => { const c = new T.Mesh(new T.CylinderGeometry(r, r, b - a, 20), m); c.rotation.z = Math.PI / 2; c.position.x = (a + b) / 2; hl.add(c); return c; }; cyl(.24, 0, LEN, wood); cyl(.36, .9, 1.55, gold); cyl(.31, 1.55, 2.0, dark); for (let k = 0; k < 26; k++) { const q = new T.Mesh(new T.TorusGeometry(.25, .055, 6, 18), leather); q.position.x = 3.2 + k * .17; q.rotation.set(.18, Math.PI / 2, 0); hl.add(q); }
    A.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); A.position.set(8, 1.72, 0); S.add(A);
    // light
    const key = this.key = new T.SpotLight('#ffe2bd', 900, 60, .5, .7, 2); key.position.set(-4.5, 13, 8); key.target.position.set(0, 0, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.camera.near = 4; key.shadow.camera.far = 34; S.add(key, key.target);
    this.rim = new T.DirectionalLight('#6fa8ff', 3.2); this.rim.position.set(5, 5, -9); S.add(this.rim); this.rim2 = new T.DirectionalLight('#ff5a3a', 0); this.rim2.position.set(-8, 3, -4); S.add(this.rim2);
    this.under = new T.PointLight('#ff5a24', 0, 16, 1.6); this.under.position.set(0, .5, 1.2); S.add(this.under, new T.HemisphereLight('#5a7390', '#1a1210', .55));
    this.beam = new T.Mesh(new T.ConeGeometry(4.6, 15, 48, 1, true), new T.ShaderMaterial({ transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending, uniforms:{ o:{ value:.1 } }, vertexShader:'varying float h;varying vec3 n,w;void main(){h=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);w=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader:'uniform float o;varying float h;varying vec3 n,w;void main(){float e=pow(abs(dot(normalize(n),w)),2.);gl_FragColor=vec4(vec3(1.,.86,.66),o*e*smoothstep(0.,.5,h)*(1.-h*.4));}' })); this.beam.position.set(-2, 6.8, 2.2); this.beam.rotation.set(.33, 0, .18); S.add(this.beam);
    // rubble
    this.rub = Array.from({ length:110 }, () => ({ s:R(.05, .22), sy:R(.5, 1) })); this.rocks = new T.InstancedMesh((() => { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), f = seen[k] = seen[k] || R(.55, 1.15); p.setXYZ(i, p.getX(i) * f * 1.25, p.getY(i) * f, p.getZ(i) * f * .85); } g.computeVertexNormals(); return g; })(), new T.MeshStandardMaterial({ color:'#7d746c', roughness:.95, flatShading:true, envMapIntensity:.4 }), 110); this.rocks.castShadow = true; this.rocks.frustumCulled = false; S.add(this.rocks);
    this.sm = smoke(170, i => { const a = i / 150 * 6.283 * 9, r = R(.4, 1.5), sp = R(2.5, 11) * (i % 4 ? 1 : .5); return { p:[Math.cos(a) * r, R(.05, .5), Math.sin(a) * r], v:[Math.cos(a) * sp, R(.2, i % 4 ? 1.4 : 5), Math.sin(a) * sp * .8], size:R(1.1, 2.7), life:R(1.8, 4.6), delay:R(0, .1) }; }); this.sm.material.uniforms.op.value = .72; S.add(this.sm);
    this.sp = sparks(260, () => { const a = R(0, 6.283), sp = R(3, 17); return { p:[Math.cos(a) * 1.3, .1, Math.sin(a) * 1.3], v:[Math.cos(a) * sp, R(1, 11), Math.sin(a) * sp], life:R(.4, 1.7), len:R(.015, .05) }; }, '#ff9a3c'); S.add(this.sp);
    this.em = sparks(90, () => ({ p:[R(-6, 6), R(-.2, .4), R(-4, 4)], v:[R(-.5, .5), R(.7, 2.4), R(-.3, .3)], life:R(1.6, 3.6), delay:R(.2, 2.6), len:.03 }), '#ff6a2a', -.35); S.add(this.em);
    this.dust = smoke(40, () => ({ p:[R(-6, 6), R(0, .4), R(-4, 3)], v:[R(-.7, .7), R(0, .2), 0], size:R(2, 4), life:R(5, 9), delay:R(-3, 0) })); this.dust.material.uniforms.op.value = .12; S.add(this.dust);
    this.letM = new T.MeshStandardMaterial({ color:'#e9dcc4', roughness:.62, metalness:.05, bumpMap:rockB, bumpScale:1.4, envMapIntensity:.7 }); this.words = new T.Group(); S.add(this.words); this.chunks = [];
  }
  name(F, s) {   // build the name in stone, whole and broken
    this.words.children.slice().forEach(m => { this.words.remove(m); m.geometry.dispose(); }); this.chunks = []; const cs = s.toUpperCase().replace(/[^A-Z0-9_@]/g, '').split(''); let w = 0; cs.forEach(c => w += F.g[c].w + 14); const H = Math.min(2.3, 10.5 / (w / F.cap)), k = H / F.cap, D = cl(H * .5, .3, .62); let x = -w * k / 2; this.H = H; this.half = w * k / 2;
    cs.forEach(c => { const sh = glyph(F, c); if (c === '_') sh.forEach(q => q.curves.forEach(v => ['v0', 'v1', 'v2', 'v3'].forEach(n => { if (v[n] && !v[n].up) { v[n] = v[n].clone(); v[n].y += 150; v[n].up = 1; } }))); const g = new T.ExtrudeGeometry(sh, { depth:D / k - 24, bevelEnabled:true, bevelThickness:12, bevelSize:9, bevelOffset:-9, bevelSegments:2, curveSegments:6 }); g.translate(0, 0, -(D / k - 24) / 2); g.scale(k, k, k); uvBox(g.index ? g.toNonIndexed() : g);
      const m = new T.Mesh(g, this.letM); m.position.set(x, 0, 0); m.castShadow = m.receiveShadow = true; m.userData.whole = true; this.words.add(m);
      const n = cs.length > 16 ? 5 : cs.length > 9 ? 7 : 10; shatter(sh, D / k, n).forEach(q => { q.g.scale(k, k, k); const b = new T.Mesh(q.g, this.letM); b.castShadow = true; b.receiveShadow = true; b.visible = false; this.words.add(b); this.chunks.push({ m:b, x:x + q.x * k, y:q.y * k, r:Math.min(.16, H * .1) }); }); x += (F.g[c].w + 14) * k; });
  }
  reset() {
    this.tau = 0; this.last = 0; this.hit = false; this.sm.material.uniforms.t.value = this.sp.material.uniforms.t.value = this.em.material.uniforms.t.value = -1; this.lava.material.color.set('#000'); this.under.intensity = 0; this.rim2.intensity = 0; this.words.children.forEach(m => { m.visible = !!m.userData.whole; });
    this.slabs.forEach(m => { m.position.y = m.userData.base; m.quaternion.identity(); });
    this.chunks.forEach(c => { const d = c.x / 1.4, a = Math.abs(c.x), f = Math.exp(-a * .16); c.p = V(c.x, c.y, 0); c.q = new T.Quaternion(); const crush = a < 1.5; c.v = V(Math.sign(d || 1) * R(1.5, 5.5) * f + (crush ? R(-5, 5) : 0), crush ? R(.6, 3) : R(2.5, 7.5) * f + c.y * 1.1, R(-2.2, 6.5) * f); c.w = V(R(-9, 9), R(-9, 9), R(-9, 9)).multiplyScalar(.4 + f); c.wait = Math.max(0, a - 1.2) * .022; if (crush) c.p.y *= .25; });
    this.rub.forEach(o => { const a = R(0, 6.283), sp = R(1.5, 7); o.p = V(Math.cos(a) * 1.4, .1, Math.sin(a) * 1.4); o.v = V(Math.cos(a) * sp, R(3, 10), Math.sin(a) * sp); o.q = new T.Quaternion(); o.w = V(R(-8, 8), R(-8, 8), R(-8, 8)); o.r = o.s * .7; o.wait = R(0, .05); o.show = 0; }); this.place();
  }
  place() { const M = new T.Matrix4(), s = V(1, 1, 1); this.rub.forEach((o, i) => { const k = this.hit ? o.s : 0; s.set(k, k * o.sy, k); this.rocks.setMatrixAt(i, M.compose(o.p, o.q, s)); }); this.rocks.instanceMatrix.needsUpdate = true; }
  move(o, dt) { if (this.tau < o.wait) return; o.v.y -= 11 * dt; o.p.addScaledVector(o.v, dt); const w = o.w.length(); if (w > .01) o.q.premultiply(new T.Quaternion().setFromAxisAngle(o.w.clone().divideScalar(w), w * dt)); if (o.p.y < o.r) { o.p.y = o.r; if (o.v.y < 0) o.v.y *= -.32; o.v.x *= .74; o.v.z *= .74; o.w.multiplyScalar(.6); if (Math.abs(o.v.y) < .5) { o.v.y = 0; o.w.multiplyScalar(.5); } } }
  frame(t) {
    const dt = cl(t - this.last, 0, .1); this.last = t; const C = this.cam, F = this.film.fin.uniforms, h = t - HIT;
    // time itself: a freeze on the hit, then slow, then back to real time
    const speed = h < .06 ? 0 : h < .85 ? .2 : mix(.2, 1, smooth(seg(h, .85, 1.25)));
    if (h >= 0 && !this.hit) { this.hit = true; this.words.children.forEach(m => { m.visible = !m.userData.whole; }); }
    if (this.hit) { let s = dt * speed; this.tau += s; const n = Math.max(1, Math.ceil(s / .012)); for (let i = 0; i < n; i++) { this.chunks.forEach(c => this.move(c, s / n)); this.rub.forEach(c => this.move(c, s / n)); } this.chunks.forEach(c => { c.m.position.copy(c.p); c.m.quaternion.copy(c.q); }); this.place();
      this.slabs.forEach(m => { const u = m.userData, k = out5(seg(this.tau, u.d * .02, u.d * .02 + .2)), wob = Math.sin(this.tau * 30 - u.d) * Math.exp(-this.tau * 7) * .06; m.position.y = u.base + u.lift * k * .85; m.quaternion.setFromAxisAngle(u.ax, -(u.tilt + wob) * k); m.rotateY(u.tw * k); }); }
    const tau = this.tau, on = this.hit; this.sm.material.uniforms.t.value = on ? tau + .02 : -1; this.sp.material.uniforms.t.value = on ? tau + .015 : -1; this.em.material.uniforms.t.value = on ? tau : -1; this.dust.material.uniforms.t.value = t;
    const heat = on ? out3(seg(tau, 0, .12)) * mix(1, .5, seg(h, 1.6, 4)) * (1 + .1 * Math.sin(t * 17) * Math.sin(t * 7.3)) : 0; this.lava.material.color.setScalar(heat * 2.2); this.under.intensity = heat * 34; this.rim2.intensity = heat * 1.8; this.sm.material.uniforms.heat.value = heat * 1.3; this.hot.emissiveIntensity = t < 1.05 ? 1 : 1.6 + 1.6 * smooth(seg(t, 1.05, 1.5)) - 1.6 * smooth(seg(h, 0, .3));
    // the swing
    const up = .98 + .16 * smooth(seg(t, .95, 1.5)), sw = Math.pow(seg(t, 1.42, HIT), 2.5); let a = up * (1 - sw); if (h > 0) a = .035 * Math.exp(-h * 9) * Math.abs(Math.sin(h * 26)); this.arm.rotation.z = -a; this.head.rotation.z = a * .0; this.arm.visible = t > .55; this.arm.position.y = 1.62 - (h > 0 ? .22 * out5(seg(h, 0, .1)) : 0);
    // light: a lone lamp comes on, dims under the hammer, flares on the hit
    const lamp = t < .12 ? 0 : t < .17 ? .8 : t < .23 ? .15 : 1; this.key.intensity = 1150 * lamp * mix(1, .7, seg(t, 1.05, 1.5)) * (h > 0 ? mix(1.35, .9, seg(h, 0, .5)) : 1); this.rim.intensity = 3.4 * lamp + (t > 1.05 && h < 0 ? 5 : 0); this.beam.material.uniforms.o.value = .09 * lamp * (h > 0 ? .7 : 1);
    // camera: wide and low, then under the hammer, then the hit
    const P = C.position, L = this.look = this.look || V(); let fov = 34, roll = 0;
    const k0 = Math.max(1, this.half / 4.2);
    if (t < 1.05) { const k = smooth(seg(t, 0, 1.15)), g = Math.max(.93, this.half / 4.6); P.set(mix(-4.4, -2.9, k) * g, mix(.55, .7, k), mix(10.4, 9.0, k) * g); L.set(-.55 * g, mix(1.05, 1.15, k), 0); fov = 32; }
    else if (t < 1.6) { const k = seg(t, 1.05, 1.6); P.set(mix(-1.7, -1.3, k), .3, mix(6.0, 5.6, k)); L.set(mix(2.5, 2.1, k), mix(4.1, 3.8, k), -.3); fov = 56; roll = mix(-.12, -.06, k); }
    else if (h < 0) { P.set(-1.2, 1.25, 11.6 * Math.max(.95, k0 * .85)); L.set(.35, 2.9, 0); fov = 41; roll = -.03; }
    else { const k = smooth(seg(h, 0, 1.15)), q = smooth(seg(h, 1.05, 2.3)), d = smooth(seg(h, 2, 4.6)); const an = mix(mix(-.3, .34, k), .1, q) - d * .06, r = mix(mix(9.6, 8.2, k), 12.6, q) + d * .5; P.set(Math.sin(an) * r, mix(mix(1.05, 1.35, k), 2.9, q), Math.cos(an) * r); L.set(0, mix(1.15, 2.0, q), 0); fov = mix(mix(40, 36, k), 34, q); roll = mix(.035, 0, k); }
    const sh = h > 0 ? .34 * Math.exp(-h * 3.4) + (t > STAMP ? .11 * Math.exp(-(t - STAMP) * 7) : 0) : t > 1.05 && h < 0 ? .012 + .03 * sw : 0; P.x += sh * Math.sin(t * 71); P.y += sh * .8 * Math.sin(t * 89 + 1); C.up.set(Math.sin(roll + sh * .16 * Math.sin(t * 63)), 1, 0); if (P.y < .18) P.y = .18; C.fov = fov; C.updateProjectionMatrix(); C.lookAt(L); this.sm.material.uniforms.px.value = this.dust.material.uniforms.px.value = this.film.h * this.film.scale / (2 * Math.tan(fov * Math.PI / 360));
    F.flash.value = h >= 0 ? .85 * (1 - out3(seg(h, .03, .2))) : 0; F.ab.value = h > 0 ? .09 * Math.exp(-h * 2.4) : .006; F.glow.value = h > 0 ? .5 : .4;
    this.film.shoot(this.scene, C);
  }
}

/* ================= THE JAIL =================
   0.10 thrown in     0.82 the door slams     1.15 padlock     1.55 runs to the bars, shakes them     3.0 gives up     4.6 lights out */
const JW = 460, JH = 330, SLAM = .82, LOCK = 1.2, JEND = 5;
class Jail {
  constructor(scale) {
    const F = this.film = new Film(JW, JH, scale), S = this.scene = new T.Scene(), U = surf(); this.cam = new T.PerspectiveCamera(36, JW / JH, .1, 60); S.environment = studio(F.r, '#ffe0b0', '#88b4ff', '#0b0d12'); S.environmentIntensity = .5; F.fin.uniforms.vig.value = .45; F.fin.uniforms.grain.value = .035; F.fin.uniforms.ex.value = 1.5;
    const brick = canvas(512, 512, g => { g.fillStyle = '#3b3f46'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = R(92, 128); g.fillStyle = 'rgb(' + (v * .98 | 0) + ',' + (v | 0) + ',' + (v * 1.05 | 0) + ')'; g.beginPath(); g.roundRect(x * 128 + (y % 2) * 64 + 4, y * 64 + 4, 120, 56, 7); g.fill(); } g.globalCompositeOperation = 'multiply'; g.globalAlpha = .6; g.drawImage(U.rock, 0, 0); }), bB = canvas(512, 512, g => { g.fillStyle = '#222'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = '#ddd'; g.beginPath(); g.roundRect(x * 128 + (y % 2) * 64 + 4, y * 64 + 4, 120, 56, 9); g.fill(); } g.globalAlpha = .35; g.drawImage(U.rock, 0, 0); });
    const wall = new T.MeshStandardMaterial({ map:tex(brick, true), bumpMap:tex(bB), bumpScale:4, roughness:.95 }), floorM = new T.MeshStandardMaterial({ color:'#77797c', map:tex(U.rock, true), bumpMap:tex(U.rock), bumpScale:1.5, roughness:.7 }), iron = new T.MeshStandardMaterial({ color:'#8f98a5', metalness:.9, roughness:.6, roughnessMap:tex(U.fine), envMapIntensity:1.5 }), darkI = new T.MeshStandardMaterial({ color:'#3c434d', metalness:.9, roughness:.55, envMapIntensity:1.4 });
    const add = (g, m, x, y, z, p = S) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, box = (w, h, d) => new T.BoxGeometry(w, h, d);
    const W = 5.6, H = 4, D = 4.2; { const b = add(new T.PlaneGeometry(W, H), wall, 0, H / 2, -D); b.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 1.25 : 1.75); }); [-1, 1].forEach(s => { const w = add(new T.PlaneGeometry(D, H), wall, s * W / 2, H / 2, -D / 2); w.rotation.y = -s * Math.PI / 2; w.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 1.25 : 1.3); }); }); const f = add(new T.PlaneGeometry(W, D + 1.4), floorM, 0, 0, -D / 2 + .7); f.rotation.x = -Math.PI / 2; const c = add(new T.PlaneGeometry(W, D), darkI, 0, H, -D / 2); c.rotation.x = Math.PI / 2; }
    // window, moonlight, bunk
    add(box(1.35, .95, .1), new T.MeshBasicMaterial({ color:new T.Color('#5f8fd0').multiplyScalar(1.5) }), 1.35, 2.85, -D + .0); add(box(1.55, .12, .22), darkI, 1.35, 2.33, -D + .1); add(box(1.55, .12, .22), darkI, 1.35, 3.37, -D + .1); add(box(.12, 1.1, .22), darkI, .62, 2.85, -D + .1); add(box(.12, 1.1, .22), darkI, 2.08, 2.85, -D + .1); [-.36, 0, .36].forEach(x => add(new T.CylinderGeometry(.045, .045, 1, 8), iron, 1.35 + x, 2.85, -D + .12));
    const bed = new T.MeshStandardMaterial({ color:'#5d7a86', roughness:.95 }); [.95, 2.35].forEach(y => { add(box(1.25, .12, 2.9), darkI, -2.1, y, -2.5); add(box(1.18, .2, 2.8), bed, -2.1, y + .14, -2.5); add(box(.9, .18, .5), new T.MeshStandardMaterial({ color:'#dfe4e2', roughness:1 }), -2.1, y + .3, -3.55); }); [[-1.52, -1.08], [-1.52, -3.92]].forEach(([x, z]) => add(box(.1, 3, .1), darkI, x, 1.5, z));
    this.moon = new T.SpotLight('#8fb8ff', 60, 14, .5, .6, 1.6); this.moon.position.set(1.5, 3.4, -D + .3); this.moon.target.position.set(.1, 0, -.6); S.add(this.moon, this.moon.target);
    // the lamp really swings, so every shadow swings with it
    this.lamp = new T.Group(); this.lamp.position.set(.25, H, -1.7); S.add(this.lamp); add(new T.CylinderGeometry(.018, .018, 1, 6), darkI, 0, -.5, 0, this.lamp); const sh = add(new T.ConeGeometry(.36, .28, 24, 1, true), new T.MeshStandardMaterial({ color:'#2f6b54', side:T.DoubleSide, roughness:.5, metalness:.3 }), 0, -1.05, 0, this.lamp); sh.castShadow = false; this.bulb = add(new T.SphereGeometry(.1, 12, 10), new T.MeshBasicMaterial({ color:'#fff' }), 0, -1.17, 0, this.lamp); this.bulb.castShadow = false;
    const Lp = this.lpt = new T.SpotLight('#ffd18a', 90, 12, 1.12, .55, 1.7); Lp.position.set(0, -1.05, 0); Lp.target.position.set(0, -4, 0); Lp.castShadow = true; Lp.shadow.mapSize.set(1024, 1024); Lp.shadow.bias = -.001; Lp.shadow.normalBias = .03; this.lamp.add(Lp, Lp.target);
    this.front = new T.SpotLight('#dfe8f2', 55, 16, .5, .8, 1.6); this.front.position.set(-2.4, 4.4, 5.5); this.front.target.position.set(0, 1.4, 0); this.front.castShadow = true; this.front.shadow.mapSize.set(1024, 1024); this.front.shadow.bias = -.001; this.front.shadow.normalBias = .03; S.add(this.front, this.front.target, new T.HemisphereLight('#8aa4c0', '#2a2624', .75));
    this.red = new T.PointLight('#ff3428', 0, 9, 1.8); this.red.position.set(-2.6, 2.6, 2); this.blue = new T.PointLight('#2f6bff', 0, 9, 1.8); this.blue.position.set(2.6, 2.6, 2); S.add(this.red, this.blue);
    // steel front and the sliding door
    const Z = .12; add(box(W + .5, .42, .5), darkI, 0, H - .1, Z); add(box(W + .5, .3, .5), darkI, 0, .06, Z); [-1, 1].forEach(s => add(box(.42, H, .5), darkI, s * (W / 2 + .04), H / 2, Z)); for (let i = 0; i < 9; i++) [H - .1].forEach(y => { const b = add(new T.SphereGeometry(.055, 8, 6), iron, -2.6 + i * .65, y, Z + .26); b.castShadow = false; });
    const Dr = this.door = new T.Group(); S.add(Dr); for (let i = 0; i < 6; i++) add(new T.CylinderGeometry(.09, .09, H - .4, 16), iron, -2.375 + i * .95, H / 2, Z, Dr); [.62, 3.05].forEach(y => add(box(5.1, .17, .13), iron, 0, y, Z, Dr)); [-1, 1].forEach(s => add(box(.16, H - .4, .2), iron, s * 2.56, H / 2, Z, Dr));
    this.pad = new T.Group(); this.pad.position.set(1.9, 1.02, Z + .2); this.door.add(this.pad); const brass = new T.MeshStandardMaterial({ color:'#eab04a', metalness:1, roughness:.3, envMapIntensity:1.8 }); add(box(.62, .52, .24), brass, 0, -.42, 0, this.pad); add(new T.CylinderGeometry(.07, .07, .26, 12), new T.MeshBasicMaterial({ color:'#20140a' }), 0, -.38, .01, this.pad).rotation.x = Math.PI / 2; add(box(.05, .16, .26), new T.MeshBasicMaterial({ color:'#20140a' }), 0, -.5, .01, this.pad); this.shk = add(new T.TorusGeometry(.19, .055, 8, 20, Math.PI), iron, 0, -.16, 0, this.pad);
    // the prisoner: the little yellow player from the rest of the site
    const G = this.guy = new T.Group(); G.scale.setScalar(1.34); S.add(G); this.body = new T.Group(); G.add(this.body); const stripes = canvas(64, 256, g => { for (let y = 0; y < 256; y += 32) { g.fillStyle = y % 64 ? '#23262e' : '#eceae2'; g.fillRect(0, y, 64, 32); } }), skin = new T.MeshStandardMaterial({ color:'#ffc22e', roughness:.55, envMapIntensity:.5 }), suit = new T.MeshStandardMaterial({ map:tex(stripes, true), roughness:.9 });
    add(new T.CapsuleGeometry(.56, .62, 8, 28), skin, 0, .92, 0, this.body); { const s = add(new T.CylinderGeometry(.578, .578, .42, 32, 1, true), suit, 0, .55, 0, this.body); s.material.map.repeat.set(1, .375); const b = add(new T.SphereGeometry(.57, 28, 12, 0, 6.2832, Math.PI / 2, Math.PI / 2), new T.MeshStandardMaterial({ color:'#23262e', roughness:.9 }), 0, .36, 0, this.body); b.scale.y = .72; }
    const cap = new T.Group(); cap.position.y = 1.7; this.body.add(cap); const cs = tex(stripes, true); cs.repeat.set(1, .25); add(new T.CylinderGeometry(.4, .47, .32, 28), new T.MeshStandardMaterial({ map:cs, roughness:.9 }), 0, 0, 0, cap); add(new T.CylinderGeometry(.4, .4, .03, 28), new T.MeshStandardMaterial({ color:'#eceae2', roughness:.9 }), 0, .17, 0, cap); this.cap = cap;
    const white = new T.MeshStandardMaterial({ color:'#fff', roughness:.25 }), black = new T.MeshStandardMaterial({ color:'#14161b', roughness:.2 }); this.eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .2, 1.14, .47); this.body.add(e); const w = add(new T.SphereGeometry(.145, 18, 14), white, 0, 0, 0, e); w.scale.z = .6; w.castShadow = false; const p = add(new T.SphereGeometry(.072, 14, 10), black, 0, 0, .075, e); p.castShadow = false; const lid = add(new T.SphereGeometry(.158, 18, 8, 0, 6.2832, 0, Math.PI / 2), skin, 0, .0, 0, e); lid.scale.z = .66; lid.castShadow = false; return { e, p, lid }; });
    this.mouth = add(new T.TorusGeometry(.1, .022, 8, 16, Math.PI), black, 0, .86, .545, this.body); this.mouth.castShadow = false; this.hands = [-1, 1].map(() => add(new T.SphereGeometry(.19, 16, 12), skin, 0, 0, 0)); this.feet = [-1, 1].map(s => { const f = add(new T.SphereGeometry(.17, 14, 10), black, s * .24, .09, .08, G); f.scale.set(1, .55, 1.3); return f; });
    this.sm = smoke(46, i => { const s = i % 2 ? 1 : -1, low = i > 22; return { p:[low ? R(-2.6, 2.6) : s * R(2.3, 2.7), low ? .1 : R(.2, 3.8), .3], v:[low ? R(-1, 1) : -s * R(.2, 1.4), R(-.1, .5), R(.3, 1.6)], size:R(.35, .9), life:R(.8, 2) }; }); this.sm.material.uniforms.op.value = .4; this.sm.material.uniforms.c1.value.set('#a9a39a'); S.add(this.sm);
    this.sp = sparks(70, () => ({ p:[2.5, R(.4, 3.6), .35], v:[R(-7, 1), R(-1, 4), R(.5, 4)], life:R(.25, .8), len:.03 }), '#ffb14a'); S.add(this.sp); this.sp2 = sparks(26, () => ({ p:[1.9, .85, .5], v:[R(-2, 2), R(0, 3), R(.5, 2)], life:R(.2, .5), len:.03 }), '#ffd27a'); S.add(this.sp2);
  }
  reset() {}
  frame(t) {
    const h = t - SLAM, C = this.cam, G = this.guy, F = this.film.fin.uniforms, sad = smooth(seg(t, 3.0, 3.5));
    // door: it gathers speed and hits the post
    const dx = h < 0 ? 5.4 * (1 - Math.pow(seg(t, .3, SLAM), 2.4)) : -.05 * Math.exp(-h * 14) * Math.cos(h * 60); const rat = seg(t, 1.95, 2.0) * (1 - seg(t, 2.75, 2.85)), rj = rat * Math.sin(t * 46); this.door.position.set(-dx, 0, rj * .035); this.door.rotation.y = rj * .006;
    // lamp keeps swinging from the slam
    const swing = h > 0 ? .5 * Math.exp(-h * .55) * Math.sin(h * 4.2) : .05 * Math.sin(t * 3); this.lamp.rotation.z = swing; this.lamp.rotation.x = swing * .35;
    const fl = h > 0 && h < .3 ? (Math.sin(h * 90) > -.2 ? 1 : .25) : 1, off = t > 4.35 ? (t > 4.62 ? 0 : Math.sin(t * 70) > 0 ? 1 : .12) : 1, pw = fl * off; this.lpt.intensity = 62 * pw; this.bulb.material.color.set('#ffdfa4').multiplyScalar(.15 + 5 * pw); this.front.intensity = 50 * mix(.25, 1, off);
    const cop = 1 - seg(t, 2.2, 3); this.red.intensity = 17 * cop * Math.max(0, Math.sin(t * 9)); this.blue.intensity = 24 * cop * Math.max(0, -Math.sin(t * 9));
    // padlock drops in, swings, clicks
    this.pad.visible = t > LOCK - .22; { const k = seg(t, LOCK - .22, LOCK), a = t - LOCK; this.pad.position.y = 1.02 + (1 - k * k) * 1.1; this.pad.rotation.z = a > 0 ? .5 * Math.exp(-a * 2.6) * Math.sin(a * 9) + rj * .12 : -.3; this.shk.position.y = -.16 + .1 * (1 - seg(t, LOCK, LOCK + .07)); }
    // the prisoner: thrown in, bounces, jumps at the bang, runs to the bars, rattles them, gives up
    const th = seg(t, .08, .5), bo = seg(t, .5, .74); let x = mix(-3.4, .15, th) + .25 * out3(bo), y = 0, z = mix(1.2, -1.5, th), rz = 0, sq = 1, ry = 0; if (t < .5) { y = 1.5 * Math.sin(th * Math.PI * .86) + .15; rz = -6.9 * th; } else if (t < .74) { y = .32 * Math.sin(bo * Math.PI); rz = mix(-6.9, -6.283, out3(bo)); sq = 1 - .3 * Math.sin(seg(t, .5, .6) * Math.PI); } else rz = 0;
    if (h > 0) { const j = seg(h, 0, .34); y += .42 * Math.sin(j * Math.PI); sq = 1 + .13 * Math.sin(j * Math.PI) - .12 * Math.sin(seg(h, .34, .48) * Math.PI); }
    const run = smooth(seg(t, 1.4, 1.82)), hop = Math.abs(Math.sin(seg(t, 1.4, 1.82) * Math.PI * 3)); x = mix(x, 0, run); z = mix(z, -.74, run); if (run > 0 && run < 1) { y += hop * .2; rz = Math.sin(t * 24) * .1; } z += rat * rj * .05; x += rat * Math.sin(t * 23) * .02;
    ry = t < SLAM ? .5 * (1 - th) : 0; const lk = t > 2.85 ? Math.sin(seg(t, 2.85, 3.35) * 6.283) * .55 * (1 - sad * .7) : 0, sigh = sad * (1 + .5 * Math.sin((t - 3.3) * 3.2)); ry += lk * .55;
    G.position.set(x, 0, z); G.rotation.y = ry; this.body.position.y = y + (t < .74 ? .0 : 0); this.body.rotation.z = rz; this.body.rotation.x = rat * .1 + sad * .1; this.body.scale.set(1 / Math.sqrt(sq), sq * (1 - .05 * sigh), 1 / Math.sqrt(sq)); if (t < .74) { const c = Math.cos(rz), s = Math.sin(rz); this.body.position.y = y + .9 - .9 * c; this.body.position.x = .9 * s; } else this.body.position.x = 0;
    this.feet.forEach((f, i) => { f.visible = true; f.position.y = .09 + (t < .74 ? y + .1 : y * .8) + (run > 0 && run < 1 ? Math.max(0, Math.sin(t * 30 + i * 3.14)) * .16 : 0); });
    const hold = smooth(seg(t, 1.7, 1.92)), slip = sad * .5; this.hands.forEach((m, i) => { const s = i ? 1 : -1, idle = V(x + s * .84, .95 + y * 1.34 + (h > 0 && h < .4 ? .55 * Math.sin(seg(h, 0, .4) * Math.PI) : 0), z + .2), bar = V(s * .475, 1.12 - slip * .6, .2 + rj * .035); m.position.copy(idle.lerp(bar, hold)); if (t < .6) m.position.set(x + s * .8 * Math.cos(rz), 1.2 + y * 1.34 + s * .7 * Math.sin(rz), z + .3); });
    const wide = h > 0 && h < .6 ? 1.25 : 1, blink = [1.25, 2.9, 3.75].some(b => t > b && t < b + .11) ? 1 : 0, lid = Math.max(blink, sad * .52); this.eyes.forEach(e => { e.e.scale.setScalar(wide); e.p.position.x = cl(lk, -1, 1) * .1; e.p.position.y = -.035 * sad + (h > 0 && h < .5 ? .02 : 0); e.lid.rotation.x = mix(-1.5, .25, lid); e.lid.visible = lid > .02; });
    this.mouth.position.y = mix(.86, .8, sad); this.mouth.scale.set(1, h > 0 && h < .6 ? 1.9 : rat ? 1.3 : 1, 1); this.cap.position.y = 1.7 + (h > 0 ? .3 * Math.sin(seg(h, .03, .36) * Math.PI) : 0); this.cap.rotation.z = -.1;
    this.sm.material.uniforms.t.value = h > 0 ? h : -1; this.sp.material.uniforms.t.value = h > 0 ? h : -1; this.sp2.material.uniforms.t.value = t > LOCK ? t - LOCK : -1;
    // camera leans in slowly, jolts on the slam
    const k = smooth(seg(t, 0, 4.6)), j = h > 0 ? .1 * Math.exp(-h * 8) + (t > LOCK ? .025 * Math.exp(-(t - LOCK) * 14) : 0) : 0; C.position.set(mix(1.5, -.75, k) + j * Math.sin(t * 90), mix(2.25, 1.75, k) + j * Math.sin(t * 77), mix(7.5, 6.5, k)); C.lookAt(mix(.1, 0, k), mix(1.86, 1.72, k), -.4); C.fov = 36; C.updateProjectionMatrix(); this.sm.material.uniforms.px.value = JH * this.film.scale / (2 * Math.tan(18 * Math.PI / 180)); F.glow.value = .5; F.ab.value = h > 0 ? .05 * Math.exp(-h * 5) : .004;
    this.film.shoot(this.scene, C);
  }
}

/* ---------- playing them ---------- */
function play(scene, host, len, cues, done) {   // cues: [[seconds, function], ...]
  scene.reset(); host.appendChild(scene.film.r.domElement); let t0 = 0, raf = 0, n = 0, slow = 0, prev = 0, dead = false; const q = cues.slice().sort((a, b) => a[0] - b[0]);
  const stop = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); scene.film.r.domElement.remove(); };
  const tick = now => {
    if (dead) return; if (!t0) t0 = prev = now; const t = (now - t0) / 1000; while (q.length && t >= q[0][0]) q.shift()[1]();
    if (t >= len) { stop(); return done && done(); }
    scene.frame(t); if (++n > 4 && scene.film.scale > .5 && !scene.fixed) { slow += now - prev > 30 ? 1 : -.5; slow = Math.max(0, slow); if (slow > 6) { slow = 0; scene.film.size(scene.film.scale * .72); } } prev = now; raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick); return stop;
}
const want = new URLSearchParams(location.search).get('cine'), S = {};
export function can() {   // a computer without a real graphics chip gets the flat versions
  if (want === '0') return false; if (want) return true;
  try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const i = g.getExtension('WEBGL_debug_renderer_info'), n = i ? String(g.getParameter(i.UNMASKED_RENDERER_WEBGL)) : ''; const l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); return !/swiftshader|llvmpipe|software|basic render/i.test(n); } catch (e) { return false; }
}
function get(k) { if (!S[k]) { const s = S[k] = k === 'ban' ? new Ban(+want || 1) : new Jail(+want ? +want * 2 : 2); s.fixed = !!+want; s.film.r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); S[k] = null; }); } return S[k]; }
/* build everything and draw one hidden frame, so the first real ban doesn't stutter */
export async function warm(ban, jail) { const F = await loadFont(); if (jail) { const j = get('jail'); j.frame(1.3); } if (ban) { const b = get('ban'); b.name(F, 'READY'); b.reset(); b.frame(HIT + .4); b.reset(); } S.font = F; }
export const TIMES = { hit:HIT, stamp:STAMP, end:END, slam:SLAM, lock:LOCK, jail:JEND };
export const ready = () => !!S.font;
/* give the graphics memory back when both effects are switched off */
export function free() { ['ban', 'jail'].forEach(k => { const s = S[k]; if (!s) return; S[k] = null; const r = s.film.r; r.dispose(); r.forceContextLoss(); r.domElement.remove(); }); }
export function ban(name, host, cues, done) { const b = get('ban'); b.name(S.font, name || 'VIEWER'); return play(b, host, END, cues, done); }
export function jail(host, cues, done) { return play(get('jail'), host, JEND, cues, done); }
