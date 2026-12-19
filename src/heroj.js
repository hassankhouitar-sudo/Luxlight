// Animacija na pocetnoj: cim se sajt otvori, reflektor pridje sini, zakaci se, upali i osvetli tri dugmeta.
// Kad se skroluje unazad, ugasi se i skine sa sine; kad se krene napred, ponovo se zakaci.
const VS = `attribute vec3 aPos;
attribute vec3 aNrm;
attribute float aMat;
uniform mat4 uMVP;
varying vec3 vObj;
varying vec3 vNrm;
varying float vMat;
void main() {
  vObj = aPos;
  vNrm = aNrm;
  vMat = aMat;
  gl_Position = uMVP * vec4(aPos, 1.0);
}`;
const FS = `precision mediump float;
varying vec3 vObj;
varying vec3 vNrm;
varying float vMat;
uniform mat3 uRot;
uniform float uLight;
void main() {
  vec3 n = normalize(vNrm);
  // rebra hladnjaka na gornjem delu tela
  if (vMat < 0.5 && abs(n.y) < 0.5 && vObj.y < -10.0 && vObj.y > -82.0) {
    float th = atan(vObj.z, vObj.x);
    vec3 t = vec3(-sin(th), 0.0, cos(th));
    n = normalize(n + t * 0.55 * sin(th * 44.0));
  }
  n = normalize(uRot * n);
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L1 = normalize(vec3(-0.55, 0.7, 0.5));
  vec3 L2 = normalize(vec3(0.85, -0.05, 0.4));

  vec3 base = vec3(0.205, 0.208, 0.222);
  float shin = 42.0;
  vec3 sc = vec3(0.55);
  if (vMat > 0.5 && vMat < 1.5) {
    base = vec3(0.6, 0.48, 0.24);
    shin = 60.0;
    sc = vec3(0.9, 0.76, 0.48);
  } else if (vMat > 2.5) {
    base = vec3(0.12, 0.122, 0.13);
    shin = 20.0;
    sc = vec3(0.25);
  }

  float d1 = max(dot(n, L1), 0.0);
  float d2 = max(dot(n, L2), 0.0);
  vec3 col = base * (0.2 + 1.05 * d1 * vec3(1.0, 0.95, 0.88) + 0.55 * d2 * vec3(0.55, 0.65, 0.9));
  col += sc * (pow(max(dot(n, normalize(L1 + V)), 0.0), shin) * 0.9
            + pow(max(dot(n, normalize(L2 + V)), 0.0), shin) * 0.35);
  float fr = pow(1.0 - max(n.z, 0.0), 3.0);
  col += fr * vec3(0.5, 0.52, 0.56) * 0.42;
  col += uLight * max(-n.y, 0.0) * vec3(0.6, 0.44, 0.2) * 0.6;

  if (vMat > 1.5 && vMat < 2.5) {
    col = mix(vec3(0.07, 0.065, 0.06), vec3(1.0, 0.95, 0.8), uLight)
        + pow(max(dot(n, normalize(L1 + V)), 0.0), 80.0) * 0.4;
  }
  if (vObj.y < -158.5 && length(vObj.xz) < 19.3) col = mix(col, vec3(1.0, 0.84, 0.52), uLight * 0.85);
  gl_FragColor = vec4(col, 1.0);
}`;
const G = { left: -130, right: 130, top: 60, bottom: -270 }, N = 72;
const uz = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]); return r; };
const rx = e => [1, 0, 0, 0, Math.cos(e), -Math.sin(e), 0, Math.sin(e), Math.cos(e)];
function telo() {
  const t = [], a = (...x) => t.push(...x), u = e => e / N * Math.PI * 2;
  const cil = (r, g, d, mat, kapa) => { for (let l = 0; l < N; l++) { const c = Math.cos(u(l)), s = Math.sin(u(l)), C = Math.cos(u(l + 1)), S = Math.sin(u(l + 1)); a(r * c, g, r * s, c, 0, s, mat); a(r * c, d, r * s, c, 0, s, mat); a(r * C, d, r * S, C, 0, S, mat); a(r * c, g, r * s, c, 0, s, mat); a(r * C, d, r * S, C, 0, S, mat); a(r * C, g, r * S, C, 0, S, mat); if (kapa !== null) { a(0, g, 0, 0, 1, 0, kapa); a(r * c, g, r * s, 0, 1, 0, kapa); a(r * C, g, r * S, 0, 1, 0, kapa); } } };
  const prs = (r, q, y, n, mat) => { for (let l = 0; l < N; l++) { const c = Math.cos(u(l)), s = Math.sin(u(l)), C = Math.cos(u(l + 1)), S = Math.sin(u(l + 1)); a(r * c, y, r * s, 0, n, 0, mat); a(q * c, y, q * s, 0, n, 0, mat); a(q * C, y, q * S, 0, n, 0, mat); a(r * c, y, r * s, 0, n, 0, mat); a(q * C, y, q * S, 0, n, 0, mat); a(r * C, y, r * S, 0, n, 0, mat); } };
  cil(9, 8, 0, 3, 3); cil(26, 0, -148, 0, 0); cil(26.8, -148, -153, 3, null); cil(26.4, -153, -168, 0, null); prs(19, 26.4, -168, -1, 3); cil(19, -160, -168, 3, null); prs(0, 19, -160, -1, 2);
  for (let e = 0; e < N; e++) { const c = Math.cos(u(e)), s = Math.sin(u(e)), C = Math.cos(u(e + 1)), S = Math.sin(u(e + 1)), y = -22; a(25, y + 6.5 * c, 6.5 * s, 0, c, s, 3); a(33, y + 6.5 * c, 6.5 * s, 0, c, s, 3); a(33, y + 6.5 * C, 6.5 * S, 0, C, S, 3); a(25, y + 6.5 * c, 6.5 * s, 0, c, s, 3); a(33, y + 6.5 * C, 6.5 * S, 0, C, S, 3); a(25, y + 6.5 * C, 6.5 * S, 0, C, S, 3); a(33, y, 0, 1, 0, 0, 3); a(33, y + 6.5 * c, 6.5 * s, 1, 0, 0, 3); a(33, y + 6.5 * C, 6.5 * S, 1, 0, 0, 3); }
  return new Float32Array(t);
}
function crtac(cv) {
  const d = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!d) return null;
  const sh = (t, s) => { const r = d.createShader(t); d.shaderSource(r, s); d.compileShader(r); return d.getShaderParameter(r, d.COMPILE_STATUS) ? r : null; };
  const v = sh(d.VERTEX_SHADER, VS), f = sh(d.FRAGMENT_SHADER, FS), p = d.createProgram(); if (!v || !f) return null;
  d.attachShader(p, v); d.attachShader(p, f); d.linkProgram(p); if (!d.getProgramParameter(p, d.LINK_STATUS)) return null; d.useProgram(p);
  const m = telo(), br = m.length / 7; d.bindBuffer(d.ARRAY_BUFFER, d.createBuffer()); d.bufferData(d.ARRAY_BUFFER, m, d.STATIC_DRAW);
  [['aPos', 3, 0], ['aNrm', 3, 12], ['aMat', 1, 24]].forEach(([n, k, o]) => { const l = d.getAttribLocation(p, n); d.enableVertexAttribArray(l); d.vertexAttribPointer(l, k, d.FLOAT, false, 28, o); });
  const U = n => d.getUniformLocation(p, n), mvp = U('uMVP'), rot = U('uRot'), li = U('uLight'); d.enable(d.DEPTH_TEST); d.clearColor(0, 0, 0, 0);
  const { left: L, right: R, top: T, bottom: B } = G, X = 2 / (R - L), Y = 2 / (T - B), tx = -(R + L) / (R - L), ty = -(T + B) / (T - B); let z = [0.3, 0, 0];
  const crtaj = (e, t, s = 0) => { z = [e, t, s]; const i = 1 - Math.min(1, Math.max(0, e)), r = .28 * i, a = -.6 + 3.6 * i + s;
    const o = uz(rx(.24 - .58 * e), uz([Math.cos(r), -Math.sin(r), 0, Math.sin(r), Math.cos(r), 0, 0, 0, 1], uz(rx(-(.95 * i)), [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)])));
    d.viewport(0, 0, cv.width, cv.height); d.clear(d.COLOR_BUFFER_BIT | d.DEPTH_BUFFER_BIT);
    d.uniformMatrix4fv(mvp, false, new Float32Array([X * o[0], Y * o[3], -.0025 * o[6], 0, X * o[1], Y * o[4], -.0025 * o[7], 0, X * o[2], Y * o[5], -.0025 * o[8], 0, tx, ty, 0, 1]));
    d.uniformMatrix3fv(rot, false, new Float32Array([o[0], o[3], o[6], o[1], o[4], o[7], o[2], o[5], o[8]])); d.uniform1f(li, Math.min(1, Math.max(0, t))); d.drawArrays(d.TRIANGLES, 0, br); };
  const vel = () => { const q = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(cv.clientWidth * q)), h = Math.max(1, Math.round(cv.clientHeight * q)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } crtaj(...z); };
  new ResizeObserver(vel).observe(cv); vel(); return crtaj;
}
const R1 = e => Math.min(1, Math.max(0, e)), BT = (e, a, b) => R1((e - a) / (b - a)), gl = e => e * e * (3 - 2 * e), S3 = e => 1 - Math.pow(1 - e, 3);
const DY = 150, ISPOD = 14; // pocetna udaljenost od sine i polozaj u kom ga magnet povuce (u jedinicama crteza)
// svetlo se pali kao prava LED lampa: blic, kratak pad, pa puno
const paljenje = t => t < 120 ? 0 : t < 190 ? .75 * BT(t, 120, 190) : t < 290 ? .75 - .6 * BT(t, 190, 290) : t < 350 ? .15 + .6 * BT(t, 290, 350) : t < 420 ? .75 - .3 * BT(t, 350, 420) : .45 + .55 * S3(BT(t, 420, 900));
// Snop: mekan, racunat po pikselu (bez filtera, radi isto u svim pregledacima)
function snop(cv, w, h, r0, rd, yd) {
  const q = w * h > 5e5 ? 3 : 2, W = cv.width = Math.max(1, Math.round(w / q)), H = cv.height = Math.max(1, Math.round(h / q)), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, X0 = W / 2, k = (rd - r0) / yd;
  for (let y = 0, i = 0; y < H; y++) { const py = y * q, r = r0 + k * py, dal = Math.pow(1 - .62 * R1(py / h), 1.1), pod = Math.exp(-Math.pow((py - yd) / (yd * .34 + 30), 2)), kraj = 1 - gl(BT(py, h * .84, h)), poc = gl(BT(py, 0, 10));
    for (let x = 0; x < W; x++, i += 4) { const u = Math.abs(x + .5 - X0) * q / r, iv = 1 - gl(BT(u, .52, 1.04)), jz = Math.exp(-u * u * 9), a = (iv * (.2 * dal + .2 * pod) + jz * .34 * dal * dal) * kraj * poc; const j = jz * dal; d[i] = 255; d[i + 1] = 194 + 36 * j; d[i + 2] = 102 + 82 * j; d[i + 3] = Math.max(0, a * 255 + Math.random() - .5); } }
  c.putImageData(im, 0, 0);
}
export function heroj(sek, el) {
  const $ = s => el.querySelector(s), sk = $('[data-sklop]'), dug = $('[data-dug]'), telo = $('[data-c=telo]'), cs = $('[data-c=snop]'), zag = document.querySelector('header'), cr = telo && crtac(telo), st = (k, v) => el.style.setProperty(k, v);
  if (cr) $('[data-telo]')?.setAttribute('visibility', 'hidden'); else telo?.remove();
  const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches; let k = 1, r = 40, zad = '', nap = false;
  // e: put do sine 0..1, t: ms od kontakta (-1 = nije zakacen)
  const crtaj = (e, t) => {
    const p = e < 1 ? gl(BT(e, 0, .86)) : 1, dy = e < 1 ? ISPOD + (DY - ISPOD) * (1 - p) - ISPOD * gl(BT(e, .86, 1)) : 0, l = t < 0 ? 0 : paljenje(t), uz = t < 0 ? 0 : Math.max(0, 1 - t / 260);
    st('--dy', dy.toFixed(2)); st('--l', l.toFixed(3)); st('--k', (t < 0 ? 0 : t < 60 ? t / 60 : Math.max(0, 1 - (t - 60) / 420)).toFixed(3)); st('--trz', (uz * 3 * Math.sin(t / 22)).toFixed(2)); st('--s', (nap ? 1 - BT(e, 0, .25) : 0).toFixed(3)); el.dataset.ready = t >= 330 ? '1' : '0'; cr?.(p, l, 0);
  };
  const mesto = () => { const g = sek.getBoundingClientRect().top, z = zag ? Math.max(0, zag.getBoundingClientRect().bottom) : 0, v = Math.max(0, g); st('--gap', Math.round(v) + 'px'); st('--py', (Math.max(0, z - v) + r - 210 * k).toFixed(1)); st('--sy', (Math.max(0, z - v) - (zag ? zag.offsetHeight : 0)).toFixed(1)); };
  const mere = () => {
    const W = el.clientWidth, H = el.clientHeight, s = Math.max(Math.min(1.2 * W, 1600, 1.75 * H), Math.min(800, 1.7 * H)); k = s / 1400; r = Math.min(64, Math.max(16, .06 * H)); st('--w', s.toFixed(1) + 'px'); mesto();
    const z = zag ? zag.offsetHeight : 0, y0 = z + r + (452 - 210) * k, D = dug.getBoundingClientRect(), o = el.getBoundingClientRect().top, gap = parseFloat(el.style.getPropertyValue('--gap')) || 0, dt = D.top - o + gap, db = D.bottom - o + gap, yd = Math.max(40, (dt + db) / 2 - y0), rd = Math.min(D.width, dug.scrollWidth, W) / 2, sr = [...dug.querySelectorAll('a')].map(a => a.getBoundingClientRect()), pol = sr.length ? Math.max(...sr.map(a => Math.max(Math.abs(a.left - W / 2), Math.abs(a.right - W / 2)))) : rd;
    const R = pol * 1.16 + 24, h = H - y0, w = 2 * (R * h / yd + 20), kl = [w, h, yd, R].map(Math.round).join(); cs.style.cssText = `top:${y0}px;width:${w}px;height:${h}px;margin-left:${-w / 2}px`; if (kl !== zad && h > 20) { zad = kl; snop(cs, w, h, 17 * k, R, yd); }
  };
  mere(); el.dataset.js = '1'; if (document.fonts?.ready) document.fonts.ready.then(mere);
  if (mirno) { crtaj(1, 2000); addEventListener('scroll', mesto, { passive: true }); addEventListener('resize', mere); return; }
  const BR = { prilaz: .86 / 1350, skok: .14 / 150, pad: .86 / 900, otkaci: .14 / 130 }; // brzine po milisekundi
  let smer = 1, e = 0, t = -1, ek = scrollY, raf = 0, pre = 0; if (scrollY > .5 * innerHeight) { e = 1; t = 2000; }
  const korak = n => { raf = 0; const d = pre ? Math.min(40, n - pre) : 16; pre = n;
    if (smer > 0) { if (e < 1) e = Math.min(1, e + d * (e < .86 ? BR.prilaz : BR.skok)); else t = t < 0 ? 0 : Math.min(2000, t + d); }
    else if (t >= 0) { t = t > 330 ? 330 : t - d * 2; if (t < 0) t = -1; } else e = Math.max(0, e - d * (e > .86 ? BR.otkaci : BR.pad));
    nap = smer < 0; crtaj(e, t); if (smer > 0 ? t < 2000 : t >= 0 || e > 0) raf = requestAnimationFrame(korak); else pre = 0; };
  const kreni = () => { if (!raf) raf = requestAnimationFrame(korak); };
  const skrol = () => { mesto(); const y = scrollY; if (smer > 0) { ek = Math.max(ek, y); if (y < ek - 70 && sek.getBoundingClientRect().bottom > .35 * innerHeight) { smer = -1; ek = y; kreni(); } } else { ek = Math.min(ek, y); if (y > ek + 24) { smer = 1; ek = y; kreni(); } } };
  const pusti = () => { if (t < 2000) setTimeout(kreni, 350); }; crtaj(e, t); if (document.readyState === 'complete') pusti(); else addEventListener('load', pusti, { once: true });
  addEventListener('pageshow', x => { if (x.persisted && scrollY < .5 * innerHeight) { smer = 1; e = 0; t = -1; ek = scrollY; crtaj(e, t); setTimeout(kreni, 350); } }); // povratak na stranu: ispocetka
  addEventListener('scroll', skrol, { passive: true }); let tr; addEventListener('resize', () => { mesto(); clearTimeout(tr); tr = setTimeout(mere, 120); }); new ResizeObserver(mere).observe(dug);
}
