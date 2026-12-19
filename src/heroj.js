// Animacija na pocetnoj: reflektor na sini koji se pali dok se skroluje (WebGL).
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

  vec3 base = vec3(0.105, 0.11, 0.128);
  float shin = 42.0;
  vec3 sc = vec3(0.55);
  if (vMat > 0.5 && vMat < 1.5) {
    base = vec3(0.6, 0.48, 0.24);
    shin = 60.0;
    sc = vec3(0.9, 0.76, 0.48);
  } else if (vMat > 2.5) {
    base = vec3(0.06, 0.062, 0.07);
    shin = 20.0;
    sc = vec3(0.25);
  }

  float d1 = max(dot(n, L1), 0.0);
  float d2 = max(dot(n, L2), 0.0);
  vec3 col = base * (0.2 + 1.05 * d1 * vec3(1.0, 0.95, 0.88) + 0.55 * d2 * vec3(0.55, 0.65, 0.9));
  col += sc * (pow(max(dot(n, normalize(L1 + V)), 0.0), shin) * 0.9
            + pow(max(dot(n, normalize(L2 + V)), 0.0), shin) * 0.35);
  float fr = pow(1.0 - max(n.z, 0.0), 3.0);
  col += fr * vec3(0.32, 0.4, 0.55) * 0.3;
  col += uLight * max(-n.y, 0.0) * vec3(0.35, 0.25, 0.1) * 0.35;

  if (vMat > 1.5 && vMat < 2.5) {
    col = mix(vec3(0.07, 0.065, 0.06), vec3(1.0, 0.88, 0.62), uLight)
        + pow(max(dot(n, normalize(L1 + V)), 0.0), 80.0) * 0.4;
  }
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
    const o = uz(rx(.24), uz([Math.cos(r), -Math.sin(r), 0, Math.sin(r), Math.cos(r), 0, 0, 0, 1], uz(rx(-(.95 * i)), [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)])));
    d.viewport(0, 0, cv.width, cv.height); d.clear(d.COLOR_BUFFER_BIT | d.DEPTH_BUFFER_BIT);
    d.uniformMatrix4fv(mvp, false, new Float32Array([X * o[0], Y * o[3], -.0025 * o[6], 0, X * o[1], Y * o[4], -.0025 * o[7], 0, X * o[2], Y * o[5], -.0025 * o[8], 0, tx, ty, 0, 1]));
    d.uniformMatrix3fv(rot, false, new Float32Array([o[0], o[3], o[6], o[1], o[4], o[7], o[2], o[5], o[8]])); d.uniform1f(li, Math.min(1, Math.max(0, t))); d.drawArrays(d.TRIANGLES, 0, br); };
  const vel = () => { const q = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(cv.clientWidth * q)), h = Math.max(1, Math.round(cv.clientHeight * q)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } crtaj(...z); };
  new ResizeObserver(vel).observe(cv); vel(); return crtaj;
}
const R1 = e => Math.min(1, Math.max(0, e)), S3 = e => 1 - Math.pow(1 - e, 3), BT = (e, a, b) => R1((e - a) / (b - a));
export function heroj(sek, el) {
  const cv = el.querySelector('canvas'), cr = cv && crtac(cv), st = (k, v) => el.style.setProperty(k, v);
  const p = (e, t, s) => { const o = R1((e - .3) / .7), l = S3(BT(t, 0, .4)), n = -(Math.cos(Math.PI * BT(t, .3, .75)) - 1) / 2, c = S3(BT(t, .55, 1)); st('--a', e.toFixed(4)); st('--t', o.toFixed(4)); st('--dy', (90 * (1 - S3(o)) + 16 * (1 - l)).toFixed(2)); st('--l', n.toFixed(3)); st('--h', c.toFixed(3)); el.dataset.ready = c > .01 ? '1' : '0'; cr?.(e, n, s); };
  const gap = () => st('--gap', Math.max(0, Math.round(sek.getBoundingClientRect().top)) + 'px'); gap();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return p(1, 1, 0);
  let n = Math.max(sek.offsetHeight, 1); const c = e => .3 + .7 * R1(e / (.3 * n)), d = e => 1.6 * R1((e - .3 * n) / Math.max(n - .3 * n, 1)), x = e => st('--py', (.35 * Math.min(Math.max(e, 0), n)).toFixed(1));
  let h = c(scrollY), q = d(scrollY), m = h, f = q, u = m >= .995, g = +u, v = 0, j = 0;
  const korak = e => { v = 0; const t = j ? Math.min(50, e - j) : 16; j = e; const s = h - m, r = q - f; m = Math.abs(s) < 5e-4 ? h : m + .16 * s; f = Math.abs(r) < 5e-4 ? q : f + .16 * r; if (!u && m >= .995) u = true; else if (u && m < .98) u = false; const a = +u; if (g < a) g = Math.min(1, g + t / 1500); else if (g > a) g = Math.max(0, g - t / 800); p(m, g, f); if (m !== h || f !== q || g !== a) v = requestAnimationFrame(korak); else j = 0; };
  const sk = () => { gap(); x(scrollY); h = c(scrollY); q = d(scrollY); if (!v) v = requestAnimationFrame(korak); };
  x(scrollY); p(m, g, f); addEventListener('scroll', sk, { passive: true }); addEventListener('resize', () => { n = Math.max(sek.offsetHeight, 1); sk(); });
}
