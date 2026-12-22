// Catorce dientes de porcelana en su sitio. Cada diente se modela con bolas de barro que se funden; la arcada es una media
// elipse con dos tramos rectos. Ejes de cada diente: x a lo largo de la arcada, y hacia fuera, z hacia arriba.
import { CatmullRomCurve3, Color, Group, Mesh, MeshPhysicalMaterial, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { barro, bola, rulo } from './comun/barro.js';

const B = '#ffffff';
const FORMAS = {
  central: { ancho: 0.66, piezas: [bola([0, 0, 0.05], [0.25, 0.25, 0.6], B, { k: 0.2 }), bola([0, 0.03, 0.6], [0.33, 0.15, 0.44], B, { k: 0.2 }), rulo([-0.2, 0.05, 0.92], [0.2, 0.05, 0.92], 0.095, 0.095, B, { k: 0.14 })] },
  lateral: { ancho: 0.57, piezas: [bola([0, 0, 0.05], [0.22, 0.24, 0.6], B, { k: 0.2 }), bola([0, 0.03, 0.55], [0.28, 0.15, 0.42], B, { k: 0.2 }), rulo([-0.15, 0.05, 0.85], [0.15, 0.05, 0.85], 0.09, 0.09, B, { k: 0.14 })] },
  colmillo: { ancho: 0.62, piezas: [bola([0, 0, 0.1], [0.27, 0.3, 0.6], B, { k: 0.2 }), bola([0, 0.03, 0.55], [0.3, 0.2, 0.42], B, { k: 0.2 }), rulo([0, 0.04, 0.6], [0, 0.05, 0.98], 0.2, 0.12, B, { k: 0.24 })] },
  premolar: { ancho: 0.66, piezas: [bola([0, 0, 0.2], [0.31, 0.37, 0.62], B, { k: 0.18 }), bola([0, 0.19, 0.66], [0.24, 0.18, 0.26], B, { k: 0.12 }), bola([0, -0.18, 0.6], [0.22, 0.17, 0.24], B, { k: 0.12 }), rulo([-0.3, 0.01, 0.9], [0.3, 0.01, 0.9], 0.05, 0.05, B, { quita: 1, k: 0.12 })] },
  molar: { ancho: 0.95, piezas: [...[[-1, 1], [1, 1], [-1, -1], [1, -1]].flatMap(([a, b]) => [bola([a * 0.21, b * 0.19, 0.2], [0.29, 0.29, 0.6], B, { k: 0.2 }), bola([a * 0.23, b * 0.21, 0.66], [0.22, 0.21, 0.24], B, { k: 0.1 })]), rulo([-0.42, 0, 0.92], [0.42, 0, 0.92], 0.055, 0.055, B, { quita: 1, k: 0.12 }), rulo([0, -0.42, 0.93], [0, 0.42, 0.93], 0.05, 0.05, B, { quita: 1, k: 0.12 })] },
};
const LADO = ['central', 'lateral', 'colmillo', 'premolar', 'premolar', 'molar', 'molar'];
const A = 3.15, H = 3.05;
// recorrido desde el centro: s con signo
const TABLA = (() => { const t = [[0, 0, H, 0, 1]]; let s = 0, px = 0, py = H; for (let i = 1; i <= 240; i++) { const q = (i / 240) * (Math.PI / 2), x = A * Math.sin(q), y = H * Math.cos(q); s += Math.hypot(x - px, y - py); const nx = Math.sin(q) / A, ny = Math.cos(q) / H, l = Math.hypot(nx, ny); t.push([s, x, y, nx / l, ny / l]); px = x; py = y; } for (let i = 1; i <= 40; i++) t.push([s + i * 0.05, A + i * 0.004, -i * 0.05, 1, 0]); return t; })();
export function punto(s) { const a = Math.abs(s), g = s < 0 ? -1 : 1; let i = 0; while (i < TABLA.length - 2 && TABLA[i + 1][0] < a) i++; const p = TABLA[i], q = TABLA[i + 1], k = Math.min(1, (a - p[0]) / (q[0] - p[0])); const m = (n) => p[n] + (q[n] - p[n]) * k; return { x: g * m(1), y: m(2), nx: g * m(3), ny: m(4), a: Math.atan2(m(4), g * m(3)) - Math.PI / 2 }; }

export const ESMALTE = new Color('#fffdf8');
export function arcada({ encia = '#f0705f', res = 0.036 } = {}) {
  const g = new Group(), geos = {}; for (const [n, f] of Object.entries(FORMAS)) { const q = barro(f.piezas, { res, mano: 0 }), p = q.attributes.position, c = q.attributes.color; const cuello = new Color('#fbe9c9'), punta = new Color('#ffffff'), m = new Color(); for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getZ(i) - 0.05) / 0.5)); m.copy(cuello).lerp(punta, t * t * (3 - 2 * t)); c.setXYZ(i, m.r, m.g, m.b); } geos[n] = q; }
  const dientes = []; for (const lado of [-1, 1]) { let s = 0.01; for (const [k, n] of LADO.entries()) { const w = FORMAS[n].ancho; const c = s + w / 2; s += w + 0.025; dientes.push({ tipo: n, orden: k, lado, s: lado * c }); } } dientes.sort((a, b) => a.s - b.s);
  dientes.forEach((d, i) => { const p = punto(d.s); d.i = i; d.casa = p; d.g = new Group(); d.g.position.set(p.x, p.y, 0); d.g.rotation.z = p.a; d.mat = new MeshPhysicalMaterial({ color: ESMALTE, vertexColors: true, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.08, emissive: '#fff4ea', emissiveIntensity: 0.2 }); d.m = new Mesh(geos[d.tipo], d.mat); d.m.castShadow = d.m.receiveShadow = true; d.m.userData.diente = i; d.g.add(d.m); g.add(d.g); d.z = 0; d.v = 0; });
  // la encía: un cordón del mismo color que la página
  const L = 5.5, pts = []; for (let i = 0; i <= 60; i++) { const p = punto(-L + (2 * L * i) / 60); pts.push(new Vector3(p.x, p.y, 0)); } const e = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 160, 0.5, 28), new MeshPhysicalMaterial({ color: encia, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.55 })); e.scale.z = 0.62; e.position.z = -0.16; e.receiveShadow = true; e.castShadow = true; g.add(e);
  for (const p of [pts[0], pts[60]]) { const b = new Mesh(new SphereGeometry(0.5, 32, 24), e.material); b.scale.z = 0.62; b.position.set(p.x, p.y, -0.16); b.receiveShadow = b.castShadow = true; g.add(b); }
  return { g, dientes, geos, encia: e };
}
