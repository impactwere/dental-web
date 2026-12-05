// «Disco» del bot dentro del navegador: cada archivo es una entrada de localStorage.
// El bot cree que escribe datos/estado.json; aquí queda en localStorage['dental-fs:/datos/estado.json'].
// Las copias (.bak y datos/copias/) no se guardan: ocuparían el doble y el navegador tiene ~5 MB.
const PRE = 'dental-fs:';
const memoria = new Map(); // si localStorage no está disponible (modo privado estricto), se trabaja en memoria
const ls = (() => { try { const k = '__p'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch { return null; } })();
const leer = (r) => (ls ? ls.getItem(PRE + r) : memoria.get(r) ?? null);
const poner = (r, v) => {
  if (/\.bak$|\/copias\/|\.corrupto-/.test(r)) return;
  if (ls) { try { ls.setItem(PRE + r, v); } catch (e) { console.error('No cabe en el navegador:', e.message); } } else memoria.set(r, v);
};
const quitar = (r) => (ls ? ls.removeItem(PRE + r) : memoria.delete(r));
const claves = () => (ls ? Object.keys(ls).filter((k) => k.startsWith(PRE)).map((k) => k.slice(PRE.length)) : [...memoria.keys()]);
const noExiste = (r) => Object.assign(new Error(`ENOENT: ${r}`), { code: 'ENOENT' });

const fds = new Map(); let sig = 3;
const fs = {
  existsSync: (r) => leer(r) !== null || claves().some((k) => k.startsWith(`${r}/`)),
  readFileSync: (r) => { const v = leer(r); if (v === null) throw noExiste(r); return v; },
  writeFileSync: (r, v) => poner(r, String(v)),
  mkdirSync: () => {},
  copyFileSync: (a, b) => { const v = leer(a); if (v === null) throw noExiste(a); poner(b, v); },
  renameSync: (a, b) => { const v = leer(a); if (v === null) throw noExiste(a); poner(b, v); quitar(a); },
  rmSync: (r) => quitar(r),
  unlinkSync: (r) => quitar(r),
  readdirSync: (dir) => [...new Set(claves().filter((k) => k.startsWith(`${dir}/`)).map((k) => k.slice(dir.length + 1).split('/')[0]))],
  openSync: (r) => { const fd = sig++; fds.set(fd, { r, txt: '' }); return fd; },
  writeSync: (fd, v) => { fds.get(fd).txt += String(v); },
  fsyncSync: () => {},
  closeSync: (fd) => { const f = fds.get(fd); if (f) poner(f.r, f.txt); fds.delete(fd); },
};
export default fs;
export const { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, renameSync, rmSync, unlinkSync, readdirSync, openSync, writeSync, fsyncSync, closeSync } = fs;
