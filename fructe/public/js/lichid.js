// Compotul: o suprafață simulată pe coloane (arc + propagare) și două pânze WebGL,
// una în spatele sticlelor (corpul lichidului) și una în față (voal, menisc, bule).
const N = 48;
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uT, uLevel, uAmp, uStir, uScale; uniform float uH[${N}];
uniform vec3 uA, uB, uC; uniform int uFront; out vec4 o;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float surf(float x){
  float f = clamp(x/uRes.x,0.,1.)*${N - 1}.; int i=int(floor(f)); float t=fract(f); t=t*t*(3.-2.*t);
  float h = mix(uH[i],uH[min(i+1,${N - 1})],t);
  return uLevel + h + uAmp*(sin(x*.0062+uT*1.1)+.45*sin(x*.0141-uT*1.7)+.9*sin(x*.0033+uT*.6));
}
float bubbles(vec2 p, float size, float speed, float seed){
  vec2 q = p; q.y += uT*speed; vec2 id = floor(q/size); vec2 f = fract(q/size)-.5;
  float r = hash(id+seed); if(r > .035+.30*uStir) return 0.;
  vec2 c = vec2(hash(id+seed+3.1)-.5, hash(id+seed+7.7)-.5)*.55; c.x += .06*sin(uT*2.+r*40.);
  float R = mix(.05,.16,hash(id+seed+1.7)); float d = length(f-c); float px = 1.6/size;
  float ring = smoothstep(px,0.,abs(d-R)-px*.4); float glint = smoothstep(R*.34,0.,length(f-c+vec2(R*.36,R*.36)));
  return ring*.55 + glint*.9 + smoothstep(R,0.,d)*.10;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uScale*0.+gl_FragCoord.y)/uScale; p.y = uRes.y - p.y;
  float s = surf(p.x); float px = 1./uScale;
  if(uFront==0){
    float lip = 11.+3.*sin(p.x*.004+uT*.5); float back = surf(p.x+140.) - lip; back = min(back, s-3.);
    float a = smoothstep(-px,px,p.y-back); if(a<=0.){ o=vec4(0); return; }
    float d = p.y - s; float t = clamp(d/(uRes.y*.86),0.,1.);
    vec3 col = mix(uA,uB,smoothstep(0.,.30,t)); col = mix(col,uC,smoothstep(.22,1.,t));
    // lumină care intră din stânga sus, ca în poză
    float ray = noise(vec2((p.x+d*.55)*.0062, uT*.10))*.65 + noise(vec2((p.x+d*.55)*.017+9., uT*.16))*.35;
    col += (uA-uC*.35)*pow(ray,2.6)*.85*exp(-t*2.1);
    col += uA*.20*exp(-length((p-vec2(uRes.x*.22,s))/vec2(uRes.x*.42,uRes.y*.42))*1.7);
    // pulpă
    float pulp = noise(p*.055+vec2(uT*.12,-uT*.05)); col += (pulp-.5)*.035;
    if(d<0.){ float k = clamp(-d/max(s-back,1.),0.,1.); col = mix(uA, vec3(1.), .30+.32*k); }
    o = vec4(col*a, a);
  } else {
    float d = p.y - s; if(d < -2.){ o=vec4(0); return; }
    float t = clamp(d/(uRes.y*.75),0.,1.); float in_ = smoothstep(-px,px,d);
    vec3 col = mix(uB,uC,smoothstep(.1,1.,t)); float a = mix(.13,.52,smoothstep(0.,1.,t));
    // rețea de lumină pe tot ce e scufundat
    vec2 q = p*.012; q += .9*vec2(sin(q.y*1.7+uT*.7),cos(q.x*1.5-uT*.6)); float ca = pow(1.-abs(noise(q*1.6+uT*.12)*2.-1.),7.);
    float light = ca*.17*exp(-t*3.2);
    vec3 add = mix(uA,vec3(1.),.45)*light;
    float b = bubbles(p,46.,34.,1.) + bubbles(p,88.,52.,5.)*.9 + bubbles(p,27.,24.,9.)*.7;
    b *= smoothstep(6.,46.,d); add += mix(uA,vec3(1.),.7)*b*.75;
    // meniscul: muchie luminoasă și umbră fină dedesubt
    float rim = smoothstep(0.,1.2,d)*smoothstep(5.,1.6,d); add += mix(uA,vec3(1.),.72)*rim*.85;
    float under = smoothstep(4.,7.,d)*smoothstep(26.,8.,d); col = mix(col,uC,.55*under); a = max(a, .34*under);
    o = vec4(col*a+add, clamp(a+max(add.r,max(add.g,add.b))*.35,0.,1.))*in_;
  }
}`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

export class Lichid {
  constructor(back, front) {
    this.h = new Float32Array(N); this.v = new Float32Array(N);
    this.t = 0; this.level = 1e4; this.amp = 5; this.stir = .1; this.W = this.H = 1; this.calitate = 1;
    this.col = null; this.goal = null;
    this.layers = [[back, 0, .75], [front, 1, 1.4]].map(([c, f, q]) => this.#init(c, f, q));
  }
  #init(canvas, front, q) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return { canvas, front, q, ctx: canvas.getContext('2d') };
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const u = {}; for (const n of ['uRes', 'uT', 'uLevel', 'uAmp', 'uStir', 'uScale', 'uH', 'uA', 'uB', 'uC', 'uFront']) u[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(u.uFront, front);
    return { canvas, front, q, gl, u };
  }
  resize(W, H) {
    this.W = W; this.H = H;
    for (const L of this.layers) {
      L.scale = (L.front ? Math.min(devicePixelRatio || 1, L.q) : L.q) * this.calitate;
      L.canvas.width = Math.round(W * L.scale); L.canvas.height = Math.round(H * L.scale);
      L.gl?.viewport(0, 0, L.canvas.width, L.canvas.height);
    }
  }
  colour(a, now) { this.goal = [a.a, a.b, a.c].map(rgb); if (now || !this.col) this.col = this.goal.map(c => [...c]); }
  // înălțimea suprafeței la x, aceeași formulă ca în shader
  at(x) {
    const f = Math.min(1, Math.max(0, x / this.W)) * (N - 1), i = Math.floor(f); let t = f - i; t = t * t * (3 - 2 * t);
    const h = this.h[i] * (1 - t) + this.h[Math.min(i + 1, N - 1)] * t, T = this.t;
    return this.level + h + this.amp * (Math.sin(x * .0062 + T * 1.1) + .45 * Math.sin(x * .0141 - T * 1.7) + .9 * Math.sin(x * .0033 + T * .6));
  }
  slope(x) { return (this.at(x + 26) - this.at(x - 26)) / 52; }
  splash(x, force, width = 2.2) {
    const c = x / this.W * (N - 1);
    for (let i = 0; i < N; i++) this.v[i] += force * Math.exp(-(((i - c) / width) ** 2));
  }
  slosh(force) { for (let i = 0; i < N; i++) this.v[i] += force * Math.cos(Math.PI * i / (N - 1)); }
  step(dt) {
    this.t += dt; const { h, v } = this, sub = 3, k = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < N; i++) {
        const l = h[Math.max(0, i - 1)], r = h[Math.min(N - 1, i + 1)];
        v[i] += ((l + r - 2 * h[i]) * 900 - h[i] * 15 - v[i] * 2.3) * k;
      }
      for (let i = 0; i < N; i++) h[i] = Math.max(-150, Math.min(150, h[i] + v[i] * k));
    }
    this.stir += (.08 - this.stir) * Math.min(1, dt * .9);
    const m = Math.min(1, dt * 4.5);
    this.col?.forEach((c, i) => c.forEach((_, j) => { c[j] += (this.goal[i][j] - c[j]) * m; }));
  }
  draw() {
    for (const L of this.layers) {
      const { gl, u } = L;
      if (!gl) { this.#flat(L); continue; }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (this.level > this.H + 40) continue;
      gl.uniform2f(u.uRes, this.W, this.H); gl.uniform1f(u.uT, this.t); gl.uniform1f(u.uLevel, this.level); gl.uniform1f(u.uAmp, this.amp);
      gl.uniform1f(u.uStir, this.stir); gl.uniform1f(u.uScale, L.scale); gl.uniform1fv(u.uH, this.h);
      gl.uniform3fv(u.uA, this.col[0]); gl.uniform3fv(u.uB, this.col[1]); gl.uniform3fv(u.uC, this.col[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  #flat({ canvas, ctx, scale, front }) { // fără WebGL: aceeași suprafață, culoare simplă
    if (!ctx) return;
    const css = (c, a) => `rgba(${c.map(x => Math.round(x * 255)).join()},${a})`;
    ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.clearRect(0, 0, this.W, this.H);
    const g = ctx.createLinearGradient(0, this.level, 0, this.H + 1); g.addColorStop(0, css(this.col[front ? 1 : 0], front ? .15 : 1)); g.addColorStop(1, css(this.col[2], front ? .45 : 1));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, this.H); for (let x = 0; x <= this.W; x += 16) ctx.lineTo(x, this.at(x)); ctx.lineTo(this.W, this.H); ctx.fill();
  }
}
