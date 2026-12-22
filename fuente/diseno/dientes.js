// Sonrisa Alcarria: en la portada se toca un diente y sale qué se le hace; en los tratamientos, la misma boca enseña cada uno.
import { BoxGeometry, CatmullRomCurve3, Color, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Plane, PlaneGeometry, Raycaster, ShadowMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { escenario } from './comun/tres.js';
import { $, $$, encargo, limita, mezcla, quieto, suave } from './comun/pieza.js';
import { ESMALTE, arcada, punto } from './arcada.js';

const LUZ = { base: '#d9c4c0', paneles: [[-6, 7, 7, 7, 6, 5], [7, 5, 6, 4, 8, 2.6, '#fff1e2'], [0, 0, 9.8, 5, 3, 2.4], [0, -9, 4, 12, 3, 1.4]] };
const sombra = (z) => { const m = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: 0.26, color: '#6b0f14' })); m.position.z = z; m.receiveShadow = true; return m; };
const tramo = (u, a, b) => suave(limita((u - a) / (b - a), 0, 1));

// ---- portada
function portada() {
  const caja = $('#boca'); if (!caja) return; const sec = caja.closest('section'), dice = $('#dice'), boton = $('#pedir'); const RESP = JSON.parse(caja.dataset.dientes);
  let D = null, ancho = true, t0 = 0, elegido = -1; const raton = { x: 99, y: 99, X: 99, Y: 99 }; const grupo = new Group();
  const T = escenario(caja, { campo: 22, camara: [0, -8.6, 18.6], mira: [0, 0, 0], tono: 'neutro', exposicion: 1.02, luz: LUZ, sol: { pos: [-6, 6, 11], fuerza: 1.7, color: '#fff3e6', alcance: 8, radio: 6, mapa: 2048 },
    alMedida: (w, h, E) => { ancho = w / h > 1.05; const W = (7.97 * w) / h; const e = ancho ? limita(W / 9.1, 0.95, 1.36) : (W * 0.6) / 3.15; grupo.scale.setScalar(e); grupo.position.y = ancho ? 3.05 - 3.05 * e - 0.15 : 2.32 - 3.05 * e; void E; },
    alPintar: (dt, t) => { if (D) pinta(dt, t); } });
  if (!T) return; const A = arcada(); D = A.dientes; grupo.add(A.g); T.escena.add(grupo, sombra(-0.2));
  const rayo = new Raycaster(), n2 = new Vector2(), pl = new Plane(new Vector3(0, 0, 1), -0.6), P = new Vector3(), mallas = D.map((d) => d.m);
  const apunta = (e) => { const r = caja.getBoundingClientRect(); n2.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); rayo.setFromCamera(n2, T.cam); }; const cual = (e) => { apunta(e); return rayo.intersectObjects(mallas, false)[0]?.object.userData.diente ?? -1; };
  function toca(i) { const d = D[i], r = RESP[d.orden]; if (!r) return; elegido = i; d.v -= 7; D.forEach((x) => { const l = Math.abs(x.i - i); if (l) x.v -= 2.6 / l; }); dice.innerHTML = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = r[0]; s.textContent = r[1]; dice.append(b, s); dice.classList.remove('nuevo'); void dice.offsetWidth; dice.classList.add('nuevo'); encargo(boton, r[2], r[3]); T.pinta(); }
  sec.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const i = cual(e); caja.classList.toggle('sobre', i >= 0); if (rayo.ray.intersectPlane(pl, P)) { grupo.worldToLocal(P); raton.X = P.x; raton.Y = P.y; } }, { passive: true }); sec.addEventListener('pointerleave', () => { raton.X = raton.Y = 99; }); caja.addEventListener('click', (e) => { const i = cual(e); if (i >= 0) toca(i); }); 
  caja.addEventListener('keydown', (e) => { const p = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!p) return; e.preventDefault(); toca(elegido < 0 ? 7 : limita(elegido + p, 0, D.length - 1)); });
  function pinta(dt, t) {
    t0 += dt; raton.x = raton.X; raton.y = raton.Y; for (const d of D) { const nace = quieto ? 1 : limita((t0 - 0.25 - Math.abs(d.s) * 0.1) / 0.5, 0, 1); const l = Math.hypot(d.casa.x - raton.x, d.casa.y - raton.y); const alza = (l < 1.7 ? 0.3 * (1 - l / 1.7) ** 2 * 1.6 : 0) + (d.i === elegido ? 0.42 : 0) + (quieto ? 0 : Math.sin(t * 1.1 - d.s * 0.9) * 0.02); const meta = mezcla(-1.5, alza, nace > 0 ? 1 : 0); if (quieto) d.z = meta; else { d.v += ((meta - d.z) * 190 - d.v * 15) * dt; d.z += d.v * dt; } d.g.position.z = d.z; const inc = limita(d.v * 0.012, -0.12, 0.12); d.m.rotation.x = inc; }
  }
  T.pinta();
}

// ---- tratamientos
function tratamientos() {
  const caja = $('#muestra'), filas = $$('[data-trata]'); if (!caja) return; let D = null, W = 1, u = 1, modo = 'revision', cam = null; const mueve = new Group();
  const T = escenario(caja, { campo: 24, camara: [0, -12, 11], mira: [0, 0, 0], tono: 'neutro', exposicion: 1.02, luz: LUZ, sol: { pos: [-6, -3, 11], fuerza: 1.7, color: '#fff3e6', alcance: 6, radio: 6, mapa: 2048 }, alMedida: (w, h, E) => { W = w / h; E.cam.setViewOffset(w, h, 0, h * 0.075, w, h); }, alPintar: (dt, t, E) => { if (D) pinta(dt, t, E); } });
  if (!T) return; const A = arcada(); D = A.dientes; A.g.rotation.z = Math.PI; A.g.position.y = 1.1; mueve.add(A.g); T.escena.add(mueve, sombra(-0.2));
  const acero = new MeshStandardMaterial({ color: '#d6dadc', metalness: 1, roughness: 0.18, envMapIntensity: 1.5 }); const malla = (geo, m, p = A.g) => { const x = new Mesh(geo, m); x.castShadow = true; p.add(x); return x; };
  // el espejo de la revisión
  const espejo = new Group(); malla(new TorusGeometry(0.46, 0.05, 14, 60), acero, espejo); const luna = malla(new CylinderGeometry(0.45, 0.45, 0.03, 60), new MeshStandardMaterial({ color: '#f4f8fa', metalness: 1, roughness: 0.04, envMapIntensity: 1.7 }), espejo); luna.rotation.x = Math.PI / 2; const mango = malla(new CylinderGeometry(0.05, 0.075, 3.4, 20), acero, espejo); mango.position.set(0, 2.05, 0.5); mango.rotation.x = 0.28; A.g.add(espejo);
  // espuma de la limpieza
  const jabon = new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 }), pompas = Array.from({ length: 34 }, (_, i) => { const m = malla(new SphereGeometry(1, 20, 16), jabon); m.userData = { a: (i * 2.399) % 6.283, r: 0.12 + ((i * 7) % 10) / 24, h: 0.55 + ((i * 13) % 10) / 14, e: 0.05 + ((i * 5) % 7) / 60, d: ((i * 3) % 10) / 90 }; return m; });
  // caries y empaste, sobre una muela
  const MUELA = D[1], caries = malla(new SphereGeometry(1, 28, 20), new MeshPhysicalMaterial({ color: '#2c120c', roughness: 0.6 }), MUELA.g), pasta = malla(new SphereGeometry(1, 28, 20), new MeshPhysicalMaterial({ color: '#fff4dd', roughness: 0.25, clearcoat: 0.8 }), MUELA.g); caries.position.set(0.02, 0.02, 0.72); pasta.position.set(0.02, 0.02, 0.72);
  // brackets y arco
  const ORTO = D.slice(2, 12), torcido = ORTO.map((_, i) => [[0.55, 0.16], [-0.35, -0.2], [0.3, 0.24], [-0.6, -0.12], [0.42, 0.2], [-0.45, 0.22], [0.5, -0.2], [-0.3, 0.2], [0.42, -0.16], [-0.5, 0.12]][i]); const brackets = ORTO.map((d) => { const b = malla(new BoxGeometry(0.17, 0.08, 0.15), acero, d.g); b.position.set(0, d.tipo === 'central' || d.tipo === 'lateral' ? 0.2 : d.tipo === 'colmillo' ? 0.27 : 0.38, 0.52); return b; }); let hilo = null; const mHilo = acero;
  // el implante: un tornillo de titanio y su corona
  const HUECO = D[10], tornillo = new Group(), titanio = new MeshStandardMaterial({ color: '#aab1b6', metalness: 1, roughness: 0.28, envMapIntensity: 1.4 }); malla(new CylinderGeometry(0.17, 0.1, 1.15, 28), titanio, tornillo).rotation.x = Math.PI / 2; const vuelta = new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 121 }, (_, i) => { const q = i / 120, a = q * Math.PI * 14, r = mezcla(0.11, 0.185, q); return new Vector3(Math.cos(a) * r, Math.sin(a) * r, -0.55 + q * 1.1); })), 260, 0.03, 8); malla(vuelta, titanio, tornillo); const pilar = malla(new CylinderGeometry(0.1, 0.15, 0.26, 24), titanio, tornillo); pilar.rotation.x = Math.PI / 2; pilar.position.z = 0.69; tornillo.position.set(HUECO.casa.x, HUECO.casa.y, 0); A.g.add(tornillo);
  const JUICIO = D[13]; const amarillo = new Color('#ecd49b'), sarro = new Color('#f0dcab'); const DUR = { revision: 3.6, limpieza: 3, empaste: 3.6, ortodoncia: 3.6, blanqueamiento: 2.6, extraccion: 2.8, implantes: 3.8 };
  // a dónde mira la cámara en cada uno: [x, y, z, distancia, altura del punto de vista 0-1]
  const mundo = (d) => new Vector3(-d.casa.x, -d.casa.y + 1.1, 0.4); const M = mundo(MUELA), J = mundo(JUICIO), H = mundo(HUECO); const VISTA = { revision: [0, -0.35, 0.2, 17.6, 0.68], limpieza: [0, -0.35, 0.2, 17.6, 0.6], empaste: [M.x * 0.82, M.y - 0.1, 0.5, 8.6, 0.86], ortodoncia: [0, -0.95, 0.35, 13.6, 0.42], blanqueamiento: [0, -1.25, 0.45, 11, 0.3], extraccion: [J.x * 0.8, J.y - 0.9, 0.9, 10.4, 0.6], implantes: [H.x * 0.85, H.y - 0.1, 0.7, 9.4, 0.5] };

  function pinta(dt, t, E) {
    u = quieto ? 1 : Math.min(1, u + dt / DUR[modo]); const v = VISTA[modo], k = quieto || !cam ? 1 : 1 - Math.exp(-dt * 4.2); cam ||= [...v]; for (let i = 0; i < 5; i++) cam[i] = mezcla(cam[i], v[i], k); const alt = cam[4] * Math.PI * 0.5, d = cam[3] * Math.max(1, 1.16 / W); E.cam.position.set(cam[0] + (quieto ? 0 : Math.sin(t * 0.3) * 0.35), cam[1] - Math.cos(alt) * d, cam[2] + Math.sin(alt) * d); E.cam.lookAt(cam[0], cam[1], cam[2]);
    const corona = HUECO.mat, vidrio = modo === 'implantes' && u > 0.93 ? 0.42 : 1; corona.opacity = quieto ? vidrio : mezcla(corona.opacity, vidrio, Math.min(1, dt * 4)); { const v = corona.opacity < 0.99; if (corona.transparent !== v) { corona.transparent = v; corona.needsUpdate = true; } } /* three compila aparte los materiales opacos */ corona.depthWrite = !corona.transparent; // al acabar, la corona se vuelve de cristal y se ve el tornillo
    espejo.visible = modo === 'revision'; for (const p of pompas) p.visible = modo === 'limpieza' && u < 1; caries.visible = pasta.visible = false; tornillo.visible = modo === 'implantes'; const onda = mezcla(-6.6, 6.6, u);
    for (const x of D) { let z = 0, y = 0, a = 0, c = 0, col = ESMALTE; x.g.visible = true; x.m.visible = true; const cerca = Math.max(0, 1 - Math.abs(x.s - onda) / 1.1);
      if (modo === 'revision') z = 0.34 * cerca * cerca; if (modo === 'limpieza') { col = sarro; c = 1 - tramo(onda - x.s, -0.5, 0.5); z = 0.08 * cerca; } if (modo === 'blanqueamiento') { col = amarillo; c = 1 - tramo(onda - x.s, -1.6, 1.2); }
      if (modo === 'ortodoncia') { const i = ORTO.indexOf(x); if (i >= 0) { const f = 1 - tramo(u, 0.22 + i * 0.012, 0.8); a = torcido[i][0] * f; y = torcido[i][1] * f; } } if (modo === 'extraccion' && x === JUICIO) { const f = tramo(u, 0.35, 1); z = f * f * 4.6; a = Math.sin(u * 40) * 0.1 * tramo(u, 0.02, 0.1) * (1 - tramo(u, 0.32, 0.42)) + f * 0.6; x.m.visible = u < 0.99 && !quieto; } if (modo === 'implantes' && x === HUECO) { const f = tramo(u, 0.6, 0.92); z = (1 - f) * 3.4; x.m.visible = u > 0.55; } if (modo === 'empaste' && x === MUELA) z = 0.22 * tramo(u, 0, 0.18);
      x.g.position.set(x.casa.x + x.casa.nx * y, x.casa.y + x.casa.ny * y, z); x.g.rotation.z = x.casa.a + a; x.mat.color.copy(ESMALTE); if (c > 0) x.mat.color.lerp(col, c); }
    if (modo === 'revision') { const p = punto(limita(onda, -5, 5)); espejo.position.set(p.x * 0.8, p.y * 0.8 - 0.1, 1.55); espejo.rotation.set(-0.5, 0, Math.sin(u * 5) * 0.15 + Math.PI); const f = tramo(u, 0.9, 1); espejo.position.z += f * 6; espejo.visible = f < 0.98; }
    if (modo === 'limpieza') { const p = punto(limita(onda, -5, 5)); for (const o of pompas) { const q = o.userData, f = (u * 3 + q.d * 9) % 1; o.position.set(p.x + Math.cos(q.a) * q.r * 1.7, p.y + Math.sin(q.a) * q.r * 1.7, q.h + f * 0.6); o.scale.setScalar(q.e * Math.sin(f * Math.PI) * 1.6 + 0.001); } }
    if (modo === 'empaste') { const quita = tramo(u, 0.28, 0.46), pone = tramo(u, 0.5, 0.68); caries.visible = quita < 0.99; caries.scale.set(0.23 * (1 - quita * 0.9), 0.2 * (1 - quita * 0.9), 0.1); pasta.visible = pone > 0.01; pasta.scale.set(0.27 * pone, 0.23 * pone, 0.09); pasta.material.color.set('#fff6e4').lerp(new Color('#4aa3ff'), tramo(u, 0.68, 0.76) * (1 - tramo(u, 0.84, 0.94)) * 0.85); }
    for (const [i, b] of brackets.entries()) { b.visible = modo === 'ortodoncia'; b.scale.setScalar(tramo(u, 0.02 + i * 0.012, 0.12 + i * 0.012) || 0.001); }
    if (hilo) { hilo.geometry.dispose(); hilo.removeFromParent(); hilo = null; } if (modo === 'ortodoncia' && (u > 0.14 || quieto)) { const pts = ORTO.map((x, i) => { const b = brackets[i].position, c = Math.cos(x.g.rotation.z), s = Math.sin(x.g.rotation.z), y = b.y + 0.05; return new Vector3(x.g.position.x - s * y, x.g.position.y + c * y, b.z); }); hilo = malla(new TubeGeometry(new CatmullRomCurve3(pts), 90, 0.022, 7), mHilo); }
    if (modo === 'implantes') { const f = tramo(u, 0.05, 0.5); tornillo.position.z = mezcla(3.2, 0.04, f); tornillo.rotation.z = -f * 26; }
  }
  const boton = $('#pedir-trata'); function pon(f) { const n = f.dataset.trata; filas.forEach((x) => x.classList.toggle('mirada', x === f)); if (n === modo && u < 1) return; if (n === ultimo) return; ultimo = n; modo = n; u = 0; if (boton) encargo(boton, f.dataset.rotulo, f.dataset.texto); T.pinta(); } let ultimo = '';
  let encima = null; const raton = matchMedia('(hover:hover) and (min-width:961px)'); for (const f of filas) { f.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && raton.matches) { encima = scrollY; pon(f); } }); f.addEventListener('focus', () => { encima = scrollY; pon(f); }); }
  const elige = () => { if (encima !== null && Math.abs(scrollY - encima) < 90) return; encima = null; const y = raton.matches ? innerHeight * 0.45 : caja.getBoundingClientRect().bottom + 60; let m = null, d = 1e9; for (const f of filas) { const r = f.getBoundingClientRect(), q = Math.abs((r.top + r.bottom) / 2 - y); if (q < d) { d = q; m = f; } } if (m) pon(m); }; let id = 0; addEventListener('scroll', () => { id ||= requestAnimationFrame(() => { id = 0; const r = caja.getBoundingClientRect(); if (r.top < innerHeight * 0.7 && r.bottom > 0) elige(); }); }, { passive: true }); pon(filas[0]);
}

portada(); tratamientos();
