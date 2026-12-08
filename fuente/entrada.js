// El bot de la clínica funcionando dentro del navegador (sin servidor), para GitHub Pages.
// Es el MISMO código que el bot de verdad (Plantillas/Clínica_dental/BOT_dental-bot/src): aquí solo se cambian el disco
// (localStorage) y el servidor (las llamadas /api/... del panel se atienden en esta misma página).
// La web y el panel comparten los datos: una cita pedida en el chat de la web aparece en el panel.
import * as app from 'bot/app.js';
import { contextoPanel, estado } from 'bot/datos/estado.js';
import { generarDatos, hayDatos } from 'bot/datos/generar.js';
import { negocio } from 'bot/config.js';

const CLAVE = 'dental-fs:/datos/estado.json';
const listo = (async () => { if (!hayDatos()) await generarDatos(); })();

// Otra pestaña (la web o el panel) ha guardado: se cargan sus datos para que las dos vean lo mismo
addEventListener('storage', (e) => {
  if (e.key !== CLAVE || !e.newValue) return;
  try { const nuevo = JSON.parse(e.newValue); for (const k of Object.keys(estado)) delete estado[k]; Object.assign(estado, nuevo); } catch { /* a medias: la siguiente vale */ }
});

const txt = (x) => (typeof x === 'string' ? x : '');
const R = (codigo, datos) => ({ codigo, datos });
const rutas = {
  'POST /api/kit': async (d) => { const r = await app.accionKit(String(d.accion || ''), d); return R(r?.error ? 409 : 200, r || { ok: true }); },
  'GET /api/estado': async (d, url) => R(200, await app.vista(url.searchParams.get('tel') || '')),
  'POST /api/mensaje': async (d) => {
    const tel = txt(d.tel); const texto = txt(d.texto); const id = txt(d.id); const titulo = txt(d.titulo);
    if (!/^\d{8,15}$/.test(tel) || (!texto.trim() && !id)) return R(400, { error: 'Mensaje no válido' });
    await app.recibir(tel, { texto: texto.slice(0, 2000), id: id.slice(0, 200), titulo: titulo.slice(0, 60) });
    return R(200, { ok: true });
  },
  'POST /api/contacto': async () => R(200, { tel: app.nuevoContacto() }),
  'GET /api/recordatorios': async () => R(200, app.previsualizarRecordatorios()),
  'POST /api/recordatorios': async (d) => (Array.isArray(d.numeros) ? R(200, await app.enviarRecordatorios(d.numeros.slice(0, 500))) : R(400, { error: 'Falta la lista de reservas' })),
  'POST /api/panel': async (d) => { const r = await app.accionPanel(txt(d.accion), d); return R(r?.error ? 409 : 200, r || { ok: true }); },
  'POST /api/staff/mensaje': async (d) => {
    const tel = txt(d.tel); const texto = txt(d.texto);
    if (!/^\d{8,15}$/.test(tel) || !texto.trim()) return R(400, { error: 'Falta el teléfono o el texto' });
    await app.mensajeStaff(tel, texto.slice(0, 2000)); return R(200, { ok: true });
  },
  'POST /api/staff/devolver': async (d) => { app.devolverAlBot(txt(d.tel)); return R(200, { ok: true }); },
  'POST /api/aviso/resolver': async (d) => { app.resolverAviso(txt(d.id)); return R(200, { ok: true }); },
  'POST /api/sin-entender/revisado': async (d) => { app.revisarSinEntender(txt(d.id)); return R(200, { ok: true }); },
  'POST /api/reiniciar': async () => R(200, await app.reiniciar()),
};

async function atender(metodo, url, cuerpo, quien) {
  await listo;
  const ruta = rutas[`${metodo} ${url.pathname.replace(/^.*(\/api\/)/, '$1')}`];
  if (!ruta) return R(404, { error: 'No encontrado' });
  let d = {}; try { d = cuerpo ? JSON.parse(cuerpo) : {}; } catch { return R(400, { error: 'JSON no válido' }); }
  try { return await contextoPanel.run({ quien }, () => ruta(d, url)); } catch (e) { console.error(e); return R(500, { error: 'Error interno' }); }
}

// fetch('/api/…') se atiende aquí; cualquier otra petición sale a internet como siempre
const fetchReal = globalThis.fetch.bind(globalThis);
globalThis.fetch = async (entrada, op = {}) => {
  const url = new URL(typeof entrada === 'string' ? entrada : entrada.url, location.href);
  if (url.origin !== location.origin || !/\/api\//.test(url.pathname)) return fetchReal(entrada, op);
  let quien = ''; try { quien = decodeURIComponent(new Headers(op.headers || {}).get('X-Quien') || '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 40); } catch { /* nada */ }
  const { codigo, datos } = await atender((op.method || 'GET').toUpperCase(), url, op.body, quien);
  return new Response(JSON.stringify(datos), { status: codigo, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};

globalThis.BOT = { negocio, listo, estado };
