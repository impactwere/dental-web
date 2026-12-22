// Barro: se describe una figura con bolas y rulos (elipsoides y conos redondeados) que se funden entre sí, como plastilina, y
// sale una malla lisa con su color por vértice. Así los modelos pesan unas líneas de texto y no un archivo 3D.
import { BufferAttribute, BufferGeometry, Color, Euler, Matrix4, Vector3 } from 'three';

// bola([x,y,z],[rx,ry,rz],color,{giro,k,pinta,quita}) · rulo([a],[b],ra,rb,color,{k,…})
export const bola = (c, r, color, op = {}) => ({ t: 0, c, r, color, ...op });
export const rulo = (a, b, ra, rb, color, op = {}) => ({ t: 1, a, b, ra, rb, color, ...op });

function prepara(p) {
  const q = { ...p, col: new Color(p.color || '#fff'), k: p.k ?? 0.12 };
  if (p.t === 0) { const m = Math.max(...p.r); q.lo = p.c.map((v) => v - m); q.hi = p.c.map((v) => v + m); if (p.giro) q.inv = new Matrix4().makeRotationFromEuler(new Euler(...p.giro)).invert().elements; }
  else { const m = Math.max(p.ra, p.rb); q.lo = p.a.map((v, i) => Math.min(v, p.b[i]) - m); q.hi = p.a.map((v, i) => Math.max(v, p.b[i]) + m); q.ba = p.b.map((v, i) => v - p.a[i]); q.bb = q.ba[0] ** 2 + q.ba[1] ** 2 + q.ba[2] ** 2 || 1; }
  return q;
}
function dist(q, x, y, z) {
  if (q.t === 0) {
    let a = x - q.c[0], b = y - q.c[1], c = z - q.c[2]; if (q.inv) { const e = q.inv, u = a, v = b, w = c; a = e[0] * u + e[4] * v + e[8] * w; b = e[1] * u + e[5] * v + e[9] * w; c = e[2] * u + e[6] * v + e[10] * w; }
    const [rx, ry, rz] = q.r; const k0 = Math.hypot(a / rx, b / ry, c / rz); if (k0 < 1e-4) return -Math.min(rx, ry, rz); const k1 = Math.hypot(a / (rx * rx), b / (ry * ry), c / (rz * rz)); return (k0 * (k0 - 1)) / k1;
  }
  const a = x - q.a[0], b = y - q.a[1], c = z - q.a[2]; const t = Math.min(1, Math.max(0, (a * q.ba[0] + b * q.ba[1] + c * q.ba[2]) / q.bb));
  return Math.hypot(a - q.ba[0] * t, b - q.ba[1] * t, c - q.ba[2] * t) - (q.ra + (q.rb - q.ra) * t);
}

export function barro(piezas, { res = 0.045, mano = 0.004 } = {}) {
  const P = piezas.map(prepara); const forma = P.filter((q) => !q.pinta); const lo = [0, 1, 2].map((i) => Math.min(...forma.map((q) => q.lo[i])) - res * 3), hi = [0, 1, 2].map((i) => Math.max(...forma.map((q) => q.hi[i])) + res * 3);
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / res) + 1);
  const campo = (x, y, z) => {
    let d = 1e3; for (const q of forma) { const di = dist(q, x, y, z); if (q.quita) { const h = Math.min(1, Math.max(0, 0.5 - (0.5 * (d + di)) / q.k)); d = d + (-di - d) * h + q.k * h * (1 - h); } else { const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (d - di)) / q.k)); d = d + (di - d) * h - q.k * h * (1 - h); } }
    return mano ? d + mano * (Math.sin(x * 23 + y * 7) * Math.sin(y * 19 + z * 11) + Math.sin(z * 27 + x * 5)) : d;
  };
  const F = new Float32Array(nx * ny * nz); let n = 0; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[n++] = campo(lo[0] + i * res, lo[1] + j * res, lo[2] + k * res);
  const at = (i, j, k) => i + nx * (j + ny * k); const mapa = new Int32Array(nx * ny * nz).fill(-1); const pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]; const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let masc = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (v[c] < 0) masc |= 1 << c; } if (masc === 0 || masc === 255) continue;
    let sx = 0, sy = 0, sz = 0, m = 0; for (const [a, b] of E) { if (v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + t * ((b & 1) - (a & 1)); sy += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); sz += (a >> 2) + t * ((b >> 2) - (a >> 2)); m++; }
    mapa[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + sx / m) * res, lo[1] + (j + sy / m) * res, lo[2] + (k + sz / m) * res);
  }
  const cara = (a, b, c, d, fuera) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fuera) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) cara(mapa[at(i, j, k)], mapa[at(i, j - 1, k)], mapa[at(i, j - 1, k - 1)], mapa[at(i, j, k - 1)], s);
    if (s !== F[at(i, j + 1, k)] < 0) cara(mapa[at(i, j, k)], mapa[at(i, j, k - 1)], mapa[at(i - 1, j, k - 1)], mapa[at(i - 1, j, k)], s);
    if (s !== F[at(i, j, k + 1)] < 0) cara(mapa[at(i, j, k)], mapa[at(i - 1, j, k)], mapa[at(i - 1, j - 1, k)], mapa[at(i, j - 1, k)], s);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), w = new Vector3(), e = res * 0.6;
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; w.set(campo(x + e, y, z) - campo(x - e, y, z), campo(x, y + e, z) - campo(x, y - e, z), campo(x, y, z + e) - campo(x, y, z - e)).normalize().toArray(nor, i * 3);
    let d = 1e3, r = 1, g = 1, b = 1; // el color cambia de una pieza a otra en un borde corto; las que «pintan» solo tiñen
    for (const q of P) { if (q.quita && !q.color) continue; const di = q.quita ? Math.abs(dist(q, x, y, z)) : dist(q, x, y, z); const bk = q.borde ?? 0.05; const h = q.pinta ? Math.min(1, Math.max(0, 0.5 - di / bk)) : Math.min(1, Math.max(0, 0.5 + (0.5 * (d - di)) / bk)); r += (q.col.r - r) * h; g += (q.col.g - g) * h; b += (q.col.b - b) * h; if (!q.pinta) d = Math.min(d, di); }
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
  }
  const G = new BufferGeometry(); G.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); G.setAttribute('normal', new BufferAttribute(nor, 3)); G.setAttribute('color', new BufferAttribute(col, 3)); G.setIndex(idx); return G;
}
