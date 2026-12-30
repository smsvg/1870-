// Vue inclinée des batailles : le terrain peint est posé sur un vrai relief (WebGL) et vu en perspective.
// Les troupes, fumées et étiquettes restent dessinées par-dessus, aux positions données par VUE.pr().
// Sans WebGL 2, la carte reste vue de dessus.
(function () {
  'use strict';
  const M = MLT, Q = 50, NX = M.W / Q, NY = M.H / Q, V = (NX + 1) * (NY + 1), HZ = new Float32Array(V), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const can = document.createElement('canvas'), opt = { alpha: false, antialias: true, powerPreference: 'high-performance' }, CLE = 'g1870-relief';
  let choix = null; try { choix = localStorage.getItem(CLE); } catch (_) { } // '1' : relief demandé, '0' : refusé
  const gl = can.getContext('webgl2', { ...opt, failIfMajorPerformanceCaveat: true }) || (choix === '1' ? can.getContext('webgl2', opt) : null); // sans carte graphique, la vue de dessus est bien plus fluide
  let S = Math.sin(Math.acos(.66)), Fz = .66, loin = 0; let F = gl && choix !== '0' ? .66 : 1, K = 0, cam = null, vw = 1, vh = 1, h0 = 0, lost = false, amp = 0, casse = false;
  // hauteur du sol, en mètres exagérés, lissée entre les points de la grille
  function haut(x, y) {
    if (F === 1) return 0; const a = clamp(x / Q, 0, NX - .001), b = clamp(y / Q, 0, NY - .001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * (NX + 1) + i;
    return (HZ[k] * (1 - u) + HZ[k + 1] * u) * (1 - v) + (HZ[k + NX + 1] * (1 - u) + HZ[k + NX + 2] * u) * v;
  }
  // point du terrain vers l'écran : [x, y, échelle]
  function pr(x, y, up) { const z = cam.z, q = (y - cam.y) * z * Fz, w = Math.max(.12, 1 - K * q); return [vw / 2 + (x - cam.x) * z / w, vh / 2 + (q - (haut(x, y) - h0 + (up || 0)) * z * S) / w, 1 / w]; }
  // écran vers le terrain ; la hauteur du sol est trouvée par approches successives
  function inv(px, py) {
    const z = cam.z, t = py - vh / 2; let x = cam.x, y = cam.y; for (let n = 0; n < 7; n++) { const L = F === 1 ? 0 : (haut(x, y) - h0) * z * S, q = (t + L) / Math.max(.2, 1 + K * t), w = 1 - K * q, X = cam.x + (px - vw / 2) * w / z, Y = cam.y + q / (z * Fz); x = n ? (x + X) / 2 : X; y = n ? (y + Y) / 2 : Y; }
    return [x, y];
  }
  // plus on s'éloigne, plus on regarde d'en haut : tout le champ de bataille se lit comme une carte
  function set(c, w, h) { cam = c; vw = w; vh = h; const t = clamp((c.z - .042) / .06, 0, 1), p = t * t * (3 - 2 * t); loin = 1 - p; Fz = F === 1 ? 1 : .95 - .29 * p; S = Math.sin(Math.acos(Fz)); K = F === 1 ? 0 : (.08 + .52 * p) / h; h0 = haut(c.x, c.y); }

  // ---------- WebGL ----------
  let P, U, buf, blocs, tb = null, gens = 0;
  const VS = `#version 300 es
  in vec2 p; in float h; in vec2 n; uniform vec4 cam; uniform vec4 v; uniform vec4 t; uniform float S; uniform vec4 mir; uniform float up; out vec2 uv; out vec2 g; out vec2 m; out float w0;
  void main(){ vec2 P=p*mir.xy+mir.zw; float q=(P.y-cam.y)*cam.z*v.z; float w=1.-v.w*q; float L=(h+up-cam.w)*cam.z*S; float d=w-v.w*cam.z*v.z*up*v.z/S; gl_Position=vec4((P.x-cam.x)*cam.z/(v.x*.5),-(q-L)/(v.y*.5),(d-.2)/d*w,w); uv=(p-t.xy)/t.zw; g=n*mir.xy; m=P; w0=w; }`;
  const FS = `#version 300 es
  precision highp float; in vec2 uv; in vec2 g; in vec2 m; in float w0; uniform sampler2D T; uniform sampler2D N; uniform vec3 fog; uniform float hf; uniform vec4 sun; uniform vec4 o; uniform vec2 dim; uniform sampler2D B; uniform float ep; out vec4 c;
  float b(vec2 p){ return texture(N,p/64.).r; }
  void main(){
    // récoltes : le sol est redessiné en couches de plus en plus hautes et clairsemées (ep de 0 à 1), ce qui donne l'épaisseur des blés
    float ble=0.; if(ep>=0.){ ble=texture(B,m/dim).r; if(ep>0.&&ble*(.62+.55*b(m/1.7))<ep) discard; }
    vec3 k=texture(T,uv).rgb; if(ble>.1) k*=ep>0.?mix(.66,1.12,ep/max(ble,.2))+.16*(b(m/70.+vec2(o.x*.35,o.x*.2))-.5):.62; float l=-dot(g,sun.xy)*sun.z; l=l/(1.+abs(l)*1.1); 
    // bosses du sol : un relief fin qui accroche la lumière quand on s'approche
    vec2 r=vec2(m.x*.8-m.y*.6,m.x*.6+m.y*.8); float g1=b(r/7.), g2=b(m/2.6); // repère tourné : pas de lignes droites dans le grain
    l+=clamp((g1-b(r/7.+vec2(.05,.28)))*1.1+(g2-b(m/2.6+vec2(.4,.4)))*.6,-.5,.5)*o.z*1.5;
    // lumière chaude au soleil, ombres froides
    k*=1.+l*.66; k+=vec3(.085,.055,.006)*max(l,0.); k=mix(k,k*vec3(.84,.94,1.16),clamp(-l*1.1,0.,.65));
    float nu=b(m/1500.+vec2(o.x*.012,0.))*.65+b(m/620.+vec2(o.x*.02,7.))*.35; float nb=o.y*smoothstep(.46,.72,nu); k*=mix(vec3(1.),vec3(.72,.8,.95),nb*1.5); k+=vec3(.03,.022,.004)*smoothstep(.5,.3,nu);
    float gr=g1*.5+g2*.5; k*=1.+(gr-.5)*o.z;
    float y=dot(k,vec3(.3,.59,.11)); k=mix(vec3(y),k,1.14); k=mix(k,k*k*(3.-2.*k),.28);
    float eau=smoothstep(.02,.1,k.b-k.r)*step(k.r*1.02,k.g+.02)*o.w; vec2 v=m/9.+vec2(o.x*.5,o.x*.3); float on=b(v)*b(v.yx*1.7-o.x*.4); k=mix(k,mix(vec3(y),k,.62)*(.72+on*.6)+vec3(1.,.95,.82)*smoothstep(.44,.66,on)*.42,eau*step(.5,o.w*2.)*(1.-smoothstep(.55,.75,k.r)));
    vec2 e=max(max(-m,m-dim),vec2(0.)); float hors=length(e)+80.*(b(m/160.)-.5); k*=1.-.3*smoothstep(-20.,90.,hors); float loin=max(smoothstep(1.03,1.5,w0)*o.w,smoothstep(60.,mix(3400.,1100.,hf),hors));
    c=vec4(mix(k,mix(fog,vec3(.125,.11,.09),hf*step(20.,hors)),loin),1.);
  }`;
  function init() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); ['p', 'h', 'n'].forEach((a, i) => gl.bindAttribLocation(P, i, a)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    U = {}; for (const n of ['cam', 'v', 't', 'S', 'fog', 'sun', 'o', 'dim', 'mir', 'N', 'hf', 'up', 'ep', 'B']) U[n] = gl.getUniformLocation(P, n); buf = gl.createBuffer(); tb = null;
    // bruit doux, sans couture, pour le grain du sol et l'ombre des nuages
    const N = 64, R = new Float32Array(N * N).map(() => Math.random()), D = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) D[k] = R[k] * 255; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.uniform1i(U.N, 1); gl.uniform1i(U.B, 2); if (champs) cultures(champs); gl.activeTexture(gl.TEXTURE0);
    // triangles rangés par carrés de 500 m : chaque carreau de texture ne dessine que les siens
    const I = []; blocs = {}; for (let J = 0; J * 10 < NY; J++) for (let A = 0; A * 10 < NX; A++) { const s = I.length; for (let j = J * 10; j < Math.min(NY, J * 10 + 10); j++) for (let i = A * 10; i < A * 10 + 10; i++) { const k = j * (NX + 1) + i; I.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1); } blocs[A + ',' + J] = [s * 2, I.length - s]; } blocs.n = I.length;
    blocs.buf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, blocs.buf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.enable(gl.DEPTH_TEST);
  }
  let champs = null, tch = null, bles = { n: 0 }; function cultures(c) { // c : plan des récoltes au 1/8
    champs = c; if (bles.buf) gl.deleteBuffer(bles.buf); bles = { n: 0 }; if (F === 1 || !gl) return; const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, I = [], seme = (i, j) => { for (let y = Math.floor(j * Q / 8) - 1; y <= (j + 1) * Q / 8 + 1; y += 2) for (let x = Math.floor(i * Q / 8) - 1; x <= (i + 1) * Q / 8 + 1; x += 2) if (x >= 0 && y >= 0 && x < c.width && y < c.height && px[(y * c.width + x) * 4] > 30) return true; return false; };
    for (let J = 0; J * 10 < NY; J++) for (let A = 0; A * 10 < NX; A++) { const s = I.length; for (let j = J * 10; j < Math.min(NY, J * 10 + 10); j++) for (let i = A * 10; i < A * 10 + 10; i++) if (seme(i, j)) { const k = j * (NX + 1) + i; I.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1); } if (I.length > s) bles[A + ',' + J] = [s * 2, I.length - s]; }
    bles.n = I.length; bles.buf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bles.buf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); if (blocs) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, blocs.buf);
    gl.activeTexture(gl.TEXTURE2); if (tch && gl.isTexture(tch)) gl.deleteTexture(tch); tch = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tch); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0); }
  function build() { // relief de la bataille : les plaines sont plus exagérées que les vallées profondes
    if (F === 1) return; let lo = 1e9, hi = -1e9; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const z = M.rawHeight(i * Q, j * Q); HZ[j * (NX + 1) + i] = z; lo = Math.min(lo, z); hi = Math.max(hi, z); }
    amp = clamp(400 / (hi - lo + 1), 2.8, 6.5); const mid = (lo + hi) / 2; for (let k = 0; k < V; k++) HZ[k] = (HZ[k] - mid) * amp; mesh();
  }
  function mesh() {
    const a = new Float32Array(V * 5); for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i, h = (x, y) => HZ[clamp(y, 0, NY) * (NX + 1) + clamp(x, 0, NX)]; a.set([i * Q, j * Q, HZ[k], (h(i + 1, j) - h(i - 1, j)) / Q / 2, (h(i, j + 1) - h(i, j - 1)) / Q / 2], k * 5); }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); [[0, 2, 0], [1, 1, 8], [2, 2, 12]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 20, o); });
  }
  function tex(c, old, mip) { // peinture vers la carte graphique
    const t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
  }
  const FOG = { ete: [.6, .62, .5], automne: [.58, .54, .45], hiver: [.79, .81, .83] };
  let tac = 0, lent = 20, vus = 0, cran = 0; // base : image de toute la carte ; L : carreaux fins visibles [{ c, x, y, w, h, m }]
  function draw(g, base, S0, L, dpr, A) {
    // définition adaptée au téléphone : si l'image rame, le sol est calculé plus petit
    const n0 = performance.now(), dt = n0 - tac; tac = n0; if (dt < 400) { lent = lent * .95 + dt * .05; if (++vus > 50 && lent > 36 && cran < 3) { cran++; vus = 0; lent = 20; } else if (vus > 80 && lent > 90 && choix !== '1') VUE.trop = true; }
    const r = Math.min(dpr, [2, 1.5, 1.1, .8][cran]), W = Math.round(vw * r), H = Math.round(vh * r); if (can.width !== W || can.height !== H) { can.width = W; can.height = H; } gl.viewport(0, 0, W, H);
    const f = FOG[A.season] || FOG.ete, now = performance.now(); const cf = [.125, .11, .09].map((v, i) => f[i] + (v - f[i]) * loin); gl.clearColor(cf[0], cf[1], cf[2], 1); gl.uniform1f(U.hf, loin); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(U.cam, cam.x, cam.y, cam.z, h0); gl.uniform4f(U.v, vw, vh, Fz, K); gl.uniform1f(U.S, S); gl.uniform3f(U.fog, ...f); gl.uniform4f(U.sun, -.72, -.62, A.rase, 0); gl.uniform4f(U.o, A.calm ? 0 : now / 1000, A.nuages, clamp((cam.z - .12) * 1.6, 0, .32), A.loin); gl.uniform2f(U.dim, M.W, M.H);
    if (!tb || tb.b !== base) { if (tb) gl.deleteTexture(tb.t); tb = { b: base, t: tex(base), d: 0 }; base.sale = 0; } else if (base.sale && now - tb.d > (L ? 6000 : 1500)) { tex(base, tb.t); tb.d = now; base.sale = 0; }
    // blés : seules les mailles semées sont redessinées, de la couche haute à la basse, avant le sol qu'elles cachent
    const etages = L && bles.n ? Math.min([4, 3, 0, 0][cran], cam.z < .2 ? 2 : 4) : 0; gl.uniform4f(U.mir, 1, 1, 0, 0); if (etages) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bles.buf); for (const t of L) if (!t.g) t.g = tex(t.c, null, 1); for (let e = etages; e; e--) { gl.uniform1f(U.up, 13 * e / etages); gl.uniform1f(U.ep, cam.z < .2 ? e * .3 : (e - .4) / etages); /* de loin : une nappe pleine, sans grain */ for (const t of L) { let lie = 0; for (let j = 0; j < t.m / 500; j++) for (let i = 0; i < t.m / 500; i++) { const b = bles[(t.x / 500 + i) + ',' + (t.y / 500 + j)]; if (!b) continue; if (!lie) { lie = 1; gl.bindTexture(gl.TEXTURE_2D, t.g); gl.uniform4f(U.t, t.x, t.y, t.w, t.h); } gl.drawElements(gl.TRIANGLES, b[1], gl.UNSIGNED_SHORT, b[0]); } } } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, blocs.buf); }
    gl.uniform1f(U.up, 0); gl.uniform1f(U.ep, etages ? 0 : -1); const done = new Set(); let up = 0; if (L) for (const t of L) {
      if (!t.g) t.g = tex(t.c, null, 1); else if (t.c.sale && up < 2) { tex(t.c, t.g, 1); up++; } else gl.bindTexture(gl.TEXTURE_2D, t.g); if (up || !t.c.sale) t.c.sale = 0;
      gl.uniform4f(U.t, t.x, t.y, t.w, t.h); for (let j = 0; j < t.m / 500; j++) for (let i = 0; i < t.m / 500; i++) { const k = (t.x / 500 + i) + ',' + (t.y / 500 + j), b = blocs[k]; if (b) { gl.drawElements(gl.TRIANGLES, b[1], gl.UNSIGNED_SHORT, b[0]); done.add(k); } }
    }
    gl.uniform1f(U.up, 0); gl.uniform1f(U.ep, -1); gl.bindTexture(gl.TEXTURE_2D, tb.t); gl.uniform4f(U.t, 0, 0, M.W, M.H); if (!done.size) gl.drawElements(gl.TRIANGLES, blocs.n, gl.UNSIGNED_SHORT, 0); else for (const k in blocs) if (k !== 'n' && k !== 'buf' && !done.has(k)) gl.drawElements(gl.TRIANGLES, blocs[k][1], gl.UNSIGNED_SHORT, blocs[k][0]);
    // au-delà du champ de bataille, le pays continue en miroir et se perd dans la brume
    const c = [[0, 0], [vw, 0], [0, vh], [vw, vh]].map(p => inv(p[0], p[1])), x0 = Math.min(...c.map(p => p[0])), x1 = Math.max(...c.map(p => p[0])), y0 = Math.min(...c.map(p => p[1])), y1 = Math.max(...c.map(p => p[1]));
    for (const [i, on] of [[-1, x0 < 200], [0, 1], [1, x1 > M.W - 200]]) for (const [j, at] of [[-1, y0 < 300], [0, 1], [1, y1 > M.H - 300]]) if (on && at && (i || j)) { gl.uniform4f(U.mir, i ? -1 : 1, j ? -1 : 1, i > 0 ? 2 * M.W : 0, j > 0 ? 2 * M.H : 0); gl.drawElements(gl.TRIANGLES, blocs.n, gl.UNSIGNED_SHORT, 0); }
    if (L) { VOL.draw(gl, gens, { cam: [cam.x, cam.y, cam.z, h0], v: [vw, vh, Fz, K], S, o: [A.calm ? 0 : now / 1000, A.nuages, 0, A.loin], fog: f }, y0, y1); gl.useProgram(P); }
    g.drawImage(can, 0, 0, vw, vh);
  }
  if (gl) {
    try { init(); } catch (e) { console.warn('Relief indisponible', e); F = 1; casse = true; }
    can.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); can.addEventListener('webglcontextrestored', () => { gens++; blocs = null; tch = null; bles = { n: 0 }; init(); mesh(); lost = false; VUE.gen++; });
  }
  function regler(on, auto) { F = on && gl && !casse ? .66 : 1; VUE.trop = false; if (auto) return; choix = on ? '1' : '0'; try { localStorage.setItem(CLE, on ? '1' : '0'); } catch (_) { } }
  window.VUE = { regler, dispo: !!gl && !casse, pr, inv, set, haut, build, draw, cultures, gen: 0, get F() { return F; }, get f() { return F === 1 ? 1 : Fz; }, get K() { return K; }, get on() { return F !== 1 && !lost; }, get lent() { return cran > 1; }, get amp() { return amp; }, free(t) { if (t.g && gl) gl.deleteTexture(t.g); } };
})();
