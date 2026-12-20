// Mali QR generator (byte mod, nivo M, verzije 1-15) za IPS kod.
const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24], BL = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10], TOT = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346, 404, 466, 532, 581, 655];
const X = [], L = []; { let x = 1; for (let i = 0; i < 255; i++) { X[i] = x; L[x] = i; x <<= 1; if (x & 256) x ^= 285; } for (let i = 255; i < 512; i++) X[i] = X[i - 255]; }
const mul = (a, b) => a && b ? X[L[a] + L[b]] : 0;
const gen = n => { let p = [1]; for (let i = 0; i < n; i++) { const q = Array(p.length + 1).fill(0); p.forEach((c, j) => { q[j] ^= c; q[j + 1] ^= mul(c, X[i]); }); p = q; } return p; };
const rem = (d, g) => { const r = [...d, ...Array(g.length - 1).fill(0)]; for (let i = 0; i < d.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => r[i + j] ^= mul(c, f)); } return r.slice(d.length); };
const poz = v => { if (v === 1) return []; const n = (v / 7 | 0) + 2, s = v * 4 + 17, k = Math.ceil((s - 13) / (n * 2 - 2)) * 2, r = [6]; for (let p = s - 7; r.length < n; p -= k) r.splice(1, 0, p); return r; };
const bch = (d, g, n) => { let r = d << n; const l = x => 32 - Math.clz32(x); while (l(r) >= l(g)) r ^= g << (l(r) - l(g)); return d << n | r; };
export function qr(txt) {
  const b = [...new TextEncoder().encode(txt)]; let v = 1; for (; v < 16; v++) if ((v < 10 ? 12 : 20) + 8 * b.length <= 8 * (TOT[v] - EC[v] * BL[v])) break; if (v > 15) throw Error('QR: predug tekst');
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); }, cap = (TOT[v] - EC[v] * BL[v]) * 8;
  put(4, 4); put(b.length, v < 10 ? 8 : 16); b.forEach(x => put(x, 8)); put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8); for (let p = 236; bits.length < cap; p ^= 253) put(p, 8);
  const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const nb = BL[v], kr = Math.floor(d.length / nb), vis = d.length % nb, g = gen(EC[v]), bl = []; let o = 0;
  for (let i = 0; i < nb; i++) { const n = kr + (i >= nb - vis ? 1 : 0), x = d.slice(o, o += n); bl.push([x, rem(x, g)]); }
  const out = []; for (let i = 0; i <= kr; i++) bl.forEach(([x]) => i < x.length && out.push(x[i])); for (let i = 0; i < EC[v]; i++) bl.forEach(([, e]) => out.push(e[i]));
  const s = v * 4 + 17, M = Array.from({ length: s }, () => Array(s).fill(0)), F = Array.from({ length: s }, () => Array(s).fill(false)), set = (x, y, c) => { if (x >= 0 && y >= 0 && x < s && y < s) { M[y][x] = c ? 1 : 0; F[y][x] = true; } };
  for (let i = 0; i < s; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [s - 4, 3], [3, s - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, r !== 2 && r !== 4); }
  const A = poz(v), n = A.length; A.forEach((a, i) => A.forEach((c, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(a + x, c + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  const fmt = m => { const f = bch(0 << 3 | m, 0x537, 10) ^ 0x5412, t = i => f >>> i & 1; for (let i = 0; i <= 5; i++) set(8, i, t(i)); set(8, 7, t(6)); set(8, 8, t(7)); set(7, 8, t(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, t(i)); for (let i = 0; i < 8; i++) set(s - 1 - i, 8, t(i)); for (let i = 8; i < 15; i++) set(8, s - 15 + i, t(i)); set(8, s - 8, 1); };
  fmt(0); if (v >= 7) { const f = bch(v, 0x1f25, 12); for (let i = 0; i < 18; i++) { const t = f >>> i & 1, a = s - 11 + i % 3, c = i / 3 | 0; set(a, c, t); set(c, a, t); } }
  let k = 0; for (let r = s - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let z = 0; z < s; z++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? s - 1 - z : z; if (!F[y][x] && k < out.length * 8) { M[y][x] = out[k >>> 3] >>> (7 - (k & 7)) & 1; k++; } } }
  const K = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const mask = m => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (!F[y][x] && K[m](x, y) === 0) M[y][x] ^= 1; };
  const kaz = () => { let p = 0, dark = 0; for (const T of [M, M[0].map((_, i) => M.map(r => r[i]))]) for (const r of T) { let c = 1; for (let i = 1; i <= s; i++) { if (i < s && r[i] === r[i - 1]) c++; else { if (c >= 5) p += c - 2; c = 1; } } const t = r.join(''); for (const q of ['10111010000', '00001011101']) { let i = -1; while ((i = t.indexOf(q, i + 1)) >= 0) p += 40; } } for (let y = 0; y < s - 1; y++) for (let x = 0; x < s - 1; x++) if (M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) p += 3; M.forEach(r => r.forEach(c => dark += c)); return p + Math.floor(Math.abs(dark * 20 - s * s * 10) / (s * s)) * 10; };
  let naj = 0, min = 1 / 0; for (let m = 0; m < 8; m++) { mask(m); fmt(m); const p = kaz(); if (p < min) { min = p; naj = m; } mask(m); } mask(naj); fmt(naj);
  return M;
}
export const qrSvg = (txt, opis) => { const M = qr(txt), s = M.length + 8; let d = ''; M.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; })); return `<svg viewBox="0 0 ${s} ${s}" role="img" aria-label="${opis}" shape-rendering="crispEdges" class="block h-auto w-full"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; };
// IPS QR kod za placanje (NBS): isti na kasi, na strani porudzbine i na predracunu
export const ipsKod = ({ racun, primalac, ukupno, broj }) => `K:PR|V:01|C:1|R:${racun}|N:${primalac}|I:RSD${ukupno.toFixed(2).replace('.', ',')}|SF:221|S:${`Porudzbina #${broj}`.slice(0, 35)}|RO:00${broj}`;
export const racunLepo = r => `${r.slice(0, 3)}-${r.slice(3, 16)}-${r.slice(16)}`;
