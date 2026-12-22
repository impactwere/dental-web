// generado por fuente/construir.mjs a partir de Bot/public/index.html: no editar aquí
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const euro = (n) => `${Number(n).toFixed(Number.isInteger(Number(n)) ? 0 : 2).replace('.', ',')} €`;
const iniciales = (n) => n.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const telBonito = (t) => `+${t.slice(0, 2)} ${t.slice(2, 5)} ${t.slice(5, 8)} ${t.slice(8)}`;
const cuandoCorto = (ts) => { const d = new Date(ts); return d.toDateString() === new Date().toDateString() ? hora(ts) : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', ''); };
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fechaBonita = (iso) => { const [y, m, d] = iso.split('-').map(Number); return mayus(new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'numeric' })); };
const isoDe = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

let tel = localStorage.getItem('tel') || '';
let soloVer = false; let pestana = 'hoy'; let datos = null;
let huellaChat = '', huellaContactos = '', huellaPanel = '', huellaEstado = '';
let previa = null, resultado = null, busca = '', filtroAl = 'todos', diaAgenda = '', filtroOp = '';

async function api(ruta, cuerpo) {
  const r = await fetch(ruta, cuerpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Quien': encodeURIComponent(soy()) }, body: JSON.stringify(cuerpo) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Error');
  return d;
}
let versionTel = 0;
async function refrescar() {
  const v = versionTel; let nuevos;
  try { nuevos = await api(`/api/estado?tel=${encodeURIComponent(tel)}`); } catch { return; }
  if (v !== versionTel) return;
  datos = nuevos;
  if (!tel || !datos.contactos.some((c) => c.tel === tel)) { tel = datos.contactos[0]?.tel || ''; if (tel) return refrescar(); }
  if (!diaAgenda || diaAgenda < datos.hoy) diaAgenda = (datos.dias || []).find((x) => (x.horas || x.tramos || []).length && !x.cerrado)?.fecha || datos.hoy; // el primer día que abre
  pintarEstado(); pintarContactos(); pintarChat(); pintarPestanas(); pintarPanel();
}

function pintarEstado() {
  const ap = datos.apertura || {};
  const h = JSON.stringify([ap, datos.whatsappReal, datos.nombre]);
  if (h === huellaEstado) return; huellaEstado = h;
  // marca del negocio (negocio.json → marca): icono propio y colores; sin ella, la de la plantilla
  if (datos.marca && !document.body.dataset.marca) {
    document.body.dataset.marca = '1'; const m = datos.marca;
    if (m.icono) document.querySelectorAll('.senal svg, .avatar svg').forEach((s) => { s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = `<g fill="${m.color || '#5b2a4e'}" transform="translate(2.4 2.4) scale(.8)">${m.icono}</g>`; });
    if (m.color) document.documentElement.style.setProperty('--azul', '#8a1f2b');
    if (m.color2) document.documentElement.style.setProperty('--azul2', '#3b0b12');
    if (m.acento) document.documentElement.style.setProperty('--amarillo', '#f26d5b');
  }
  $('nombreNegocio').textContent = datos.nombre; $('nombreChat').textContent = datos.nombre; document.title = `${datos.nombre} · panel`; $('subNegocio').textContent = `Citas por WhatsApp y panel de ${datos.textos?.negocio || 'tu negocio'}`;
  if (datos.sugerencias?.length) SUGERENCIAS = datos.sugerencias;
  $('estado').innerHTML = `<span class="est ${ap.abierto ? 'ok' : 'off'}"><i></i><b>${ap.abierto ? 'Abierto' : 'Cerrado'}</b></span>
    <span class="est ${datos.whatsappReal ? 'ok' : ''}"><i></i>${datos.whatsappReal ? '<b>WhatsApp conectado</b>' : 'Solo simulador'}</span>`;
}

function pintarContactos() {
  const h = JSON.stringify([datos.contactos, tel]);
  if (h === huellaContactos) return; huellaContactos = h;
  const fila = (c) => `<button class="contacto ${c.tel === tel ? 'sel' : ''}" data-tel="${esc(c.tel)}">
      <div class="avatar">${esc(c.cliente || c.canal === 'whatsapp' ? iniciales(c.nombre) || '?' : '?')}</div>
      <div class="txt"><div class="fila1"><div class="n">${esc(c.nombre)}</div>${c.ts ? `<span class="cuando">${esc(cuandoCorto(c.ts))}</span>` : ''}</div><div class="e">${esc(c.ultimo || c.etiqueta || telBonito(c.tel))}</div></div>
      ${c.derivado ? '<span class="punto" title="Atendido por la oficina"></span>' : ''}</button>`;
  const reales = datos.contactos.filter((c) => c.canal === 'whatsapp');
  const prueba = datos.contactos.filter((c) => c.canal !== 'whatsapp');
  $('contactos').innerHTML = `<div class="grupo">Pruebas en el simulador</div>${prueba.map(fila).join('')}` + (reales.length ? `<div class="grupo">WhatsApp real · ${reales.length}</div>${reales.map(fila).join('')}` : '');
  const yo = datos.contactos.find((c) => c.tel === tel);
  soloVer = yo?.canal === 'whatsapp';
  $('quien').textContent = yo ? (soloVer ? `WhatsApp real · ${telBonito(yo.tel)} · solo lectura` : `Escribes como ${yo.nombre} · ${telBonito(yo.tel)}`) : '';
  $('form').hidden = soloVer; $('lectura').hidden = !soloVer; $('pausa').hidden = !yo?.derivado;
}
$('contactos').onclick = (e) => { const b = e.target.closest('[data-tel]'); if (!b) return; versionTel++; tel = b.dataset.tel; localStorage.setItem('tel', tel); huellaChat = ''; refrescar(); };
$('nuevo').onclick = async () => { const r = await api('/api/contacto', {}); versionTel++; tel = r.tel; localStorage.setItem('tel', tel); huellaChat = ''; refrescar(); };

let SUGERENCIAS = ['Hola', '¿Cuánto cuesta un tinte?', 'Quiero cita para cortarme el pelo el viernes por la tarde', 'Corte y barba con Rubén mañana a las 5', 'Mis citas', '¿Abrís el sábado?', '¿Tenéis tarjeta regalo?'];
function burbuja(m) {
  const msg = m.msg; const mio = m.dir === 'in';
  const etiqueta = m.autor === 'staff' ? '<div class="tag">Oficina</div>' : '';
  let extra = '';
  if (msg.type === 'buttons') extra = (msg.buttons || []).map((b) => `<button class="acc" data-id="${esc(b.id)}" data-titulo="${esc(b.title)}" ${soloVer ? 'disabled' : ''}>${esc(b.title)}</button>`).join('');
  else if (msg.type === 'list') extra = `<button class="acc" data-lista="${esc(m.id)}" ${soloVer ? 'disabled' : ''}>☰ ${esc(msg.button)}</button>`;
  const fallo = m.fallo ? `<div class="fallo">⚠ No entregado: ${esc(m.fallo)}<button class="btn" data-reintentar="${esc(m.id)}">Reintentar</button></div>` : '';
  return `<div class="m ${mio ? 'in' : 'out'}"><div class="b">${etiqueta}${fmt(msg.text)}<div class="h">${hora(m.ts)}</div>${fallo}</div>${extra}</div>`;
}
function pintarChat() {
  const h = `${tel}:${datos.chat.length}:${soloVer}:${datos.chat.filter((x) => x.fallo).length}`;
  if (h === huellaChat) return; huellaChat = h;
  const chat = $('chat');
  chat.innerHTML = datos.chat.length ? datos.chat.map(burbuja).join('') : (soloVer ? '<div class="vacio">Todavía no hay mensajes.</div>' : `<div class="vacio">Escribe algo o prueba una de estas frases:<div class="sugerencias">${SUGERENCIAS.map((s) => `<button class="sug">${esc(s)}</button>`).join('')}</div></div>`);
  chat.scrollTop = chat.scrollHeight;
}
async function enviar(cuerpo) { if (!tel || soloVer) return; try { await api('/api/mensaje', { tel, ...cuerpo }); } catch (e) { console.error(e); } refrescar(); }
$('form').onsubmit = (e) => { e.preventDefault(); const t = $('texto').value.trim(); if (!t) return; $('texto').value = ''; enviar({ texto: t }); };
$('chat').onclick = async (e) => {
  const re = e.target.closest('[data-reintentar]');
  if (re) { re.disabled = true; try { await api('/api/kit', { accion: 'reintentar_mensaje', tel, id: re.dataset.reintentar }); toast('Mensaje entregado'); } catch (x) { toast(x.message, 'mal'); } huellaChat = ''; return refrescar(); }
  if (soloVer) return;
  const sug = e.target.closest('.sug'); if (sug) return enviar({ texto: sug.textContent });
  const lista = e.target.closest('[data-lista]'); if (lista) return abrirLista(lista.dataset.lista);
  const b = e.target.closest('[data-id]'); if (b) enviar({ id: b.dataset.id, titulo: b.dataset.titulo });
};
function abrirLista(idMsg) {
  const m = datos.chat.find((x) => x.id === idMsg); if (!m) return;
  const filas = m.msg.sections.flatMap((s) => s.rows);
  const f = document.createElement('div'); f.className = 'hoja-fondo';
  f.innerHTML = `<div class="hoja" role="dialog" aria-label="${esc(m.msg.button)}"><h3>${esc(m.msg.sections[0].title)}</h3>${filas.map((r) => `<button class="fila" data-id="${esc(r.id)}" data-titulo="${esc(r.title)}"><div class="t1">${esc(r.title)}</div><div class="t2">${esc(r.description || '')}</div></button>`).join('')}</div>`;
  f.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) enviar({ id: b.dataset.id, titulo: b.dataset.titulo }); if (b || e.target === f) f.remove(); };
  document.querySelector('.tel').appendChild(f); f.querySelector('.fila')?.focus();
}

// ---------------- Panel ----------------
let pestPintada = '';

// ===================================================================================================
// Plantilla nueva (de Hecsport): «Soy», avisos breves, solo panel, secciones agrupadas, cola de trabajo,
// bandeja asignable, respuestas aprendidas, pausa del bot y reintento de mensajes.
// ===================================================================================================
/** Quién está en el panel. Se recuerda en este navegador y va con cada orden (cabecera X-Quien). */
const soy = () => $('soy').value.trim() || '';
$('soy').value = localStorage.getItem('soy') || '';
$('soy').onchange = () => localStorage.setItem('soy', $('soy').value.trim());
function toast(texto, tipo = 'ok') {
  const t = document.createElement('div'); t.className = `toast ${tipo}`; t.textContent = texto;
  $('toast').appendChild(t); setTimeout(() => t.remove(), tipo === 'mal' ? 7000 : 3500);
}
if (localStorage.getItem('soloPanel') === '1') document.body.classList.add('solo-panel');
const textoSolo = () => { $('vistaPanel').textContent = document.body.classList.contains('solo-panel') ? 'Ver simulador' : 'Solo panel'; };
$('vistaPanel').onclick = () => { localStorage.setItem('soloPanel', document.body.classList.toggle('solo-panel') ? '1' : '0'); textoSolo(); };
textoSolo();

const GRUPOS = [["hoy","Hoy",[["hoy","Hoy"]]],["agenda","Agenda",[["agenda","Agenda"],["clientes","Clientes"]]],["atencion","Atención",[["avisos","Avisos"],["sinentender","No entendidos"],["recordatorios","Recordatorios"]]],["salon","Negocio",[["servicios","Servicios"],["novedades","Novedades"]]],["estadisticas","Estadísticas",[["estadisticas","Estadísticas"]]],["registro","Registro",[["operaciones","Operaciones"]]]];
const grupoDe = (p) => (GRUPOS.find((g) => g[2].some(([id]) => id === p)) || GRUPOS[0])[0];
const ultimaDe = {};
function cuentaDe(id) {
  if (id === 'avisos') return datos.avisos.filter((a) => !a.resuelto).length;
  if (id === 'sinentender') return -(datos.sinEntender || []).length; // en gris
  return 0;
}
let huellaPest = '';
function pintarPestanas() {
  const grupo = grupoDe(pestana);
  const h = JSON.stringify([pestana, datos.avisos.filter((a) => !a.resuelto).length, (datos.sinEntender || []).length]);
  if (h === huellaPest) return; huellaPest = h;
  const cifra = (v) => (v > 0 ? `<span class="cuenta">${v}</span>` : v < 0 ? `<span class="cuenta gris">${-v}</span>` : '');
  $('pestanas').innerHTML = `<div class="grupos" role="tablist" aria-label="Secciones">${GRUPOS.map(([id, nom, subs]) => `<button class="gr-b ${id === grupo ? 'sel' : ''}" role="tab" aria-selected="${id === grupo}" data-g="${id}">${nom}${cifra(subs.reduce((n, [s]) => n + Math.max(0, cuentaDe(s)), 0))}</button>`).join('')}</div>
    <div class="subs">${GRUPOS.flatMap(([gid, , subs]) => subs.map(([id, nom]) => `<button class="pest ${id === pestana ? 'sel' : ''}" data-p="${id}" ${gid !== grupo || subs.length < 2 ? 'hidden' : ''}>${nom}${cifra(cuentaDe(id))}</button>`)).join('')}</div>`;
}
function irA(p) { pestana = p; ultimaDe[grupoDe(p)] = p; localStorage.setItem('pestana', p); huellaPanel = ''; huellaPest = ''; pintarPestanas(); pintarPanel(); $('cont').scrollTop = 0; }
$('pestanas').onclick = (e) => {
  const b = e.target.closest('[data-p],[data-g]'); if (!b) return;
  if (b.dataset.g) { const g = GRUPOS.find((x) => x[0] === b.dataset.g); irA(ultimaDe[g[0]] || g[2][0][0]); } else irA(b.dataset.p);
};
{ const guardada = localStorage.getItem('pestana'); if (guardada && GRUPOS.some((g) => g[2].some(([id]) => id === guardada))) pestana = guardada; }

const haceKit = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
/** «Hoy» como cola de trabajo: lo que hay que hacer, de más a menos urgente. */
function colaTrabajo() {
  const t = [];
  if (datos.botPausado) t.push({ u: 0, tipo: 'Bot en pausa', txt: `Todas las conversaciones pasan a una persona desde ${haceKit(datos.botPausado.ts)}.`, acc: '<button class="btn mini p" data-a="kit-pausa" data-v="0">Reactivar el bot</button>' });
  for (const a of datos.avisos.filter((x) => !x.resuelto)) {
    const u = a.tipo === 'humano' || a.tipo === 'envio' ? 1 : 2;
    t.push({ u, ts: a.ts, tipo: (TIPO_AV[a.tipo] || ['Aviso'])[0], txt: esc(a.texto.length > 220 ? `${a.texto.slice(0, 220)}…` : a.texto), quien: a.responsable,
      acc: `${a.responsable ? '' : `<button class="btn mini p" data-a="kit-asumir" data-id="${esc(a.id)}">Lo atiendo yo</button>`}${a.tel ? `<button class="btn mini" data-a="abrir" data-tel="${esc(a.tel)}">Ver chat</button>` : ''}<button class="btn mini" data-a="kit-ir" data-p="avisos">Ir a avisos</button>` });
  }
  // tareas del mismo tipo: si son muchas, una sola con los primeros nombres (lo urgente no queda enterrado)
  const propias = colaPropia(); const porTipo = {};
  for (const x of propias) (porTipo[x.tipo] ||= []).push(x);
  for (const [tipo, l] of Object.entries(porTipo)) {
    if (l.length <= 2) { t.push(...l); continue; }
    const nombres = l.slice(0, 3).map((x) => (x.txt.match(/<b>([^<]+)<\/b>/) || [])[1]).filter(Boolean);
    t.push({ u: l[0].u, ts: l[0].ts, tipo: `${tipo} (${l.length})`, txt: `${nombres.map((n) => `<b>${n}</b>`).join(', ')} y ${l.length - nombres.length} más están sin marcar.`, acc: `<button class="btn mini p" data-a="kit-ir" data-p="${IR_PROPIAS[0]}">${IR_PROPIAS[1]}</button>` });
  }
  const sin = (datos.sinEntender || []).length;
  if (sin) t.push({ u: 4, tipo: 'Preguntas sin respuesta', txt: `El bot no supo contestar ${sin} ${sin === 1 ? 'pregunta' : 'preguntas'}. Enséñale la respuesta y la próxima vez contestará solo.`, acc: '<button class="btn mini" data-a="kit-ir" data-p="sinentender">Revisar</button>' });
  t.sort((a, b) => a.u - b.u || (a.ts || 0) - (b.ts || 0));
  const URG = ['urg', 'urg', 'alta', 'media', 'baja'];
  return `<div class="cola"><div class="cola-cab"><b>Para hacer ahora</b><span>${t.length ? `${t.length} ${t.length === 1 ? 'tarea' : 'tareas'}, de más a menos urgente` : 'al día'}</span></div>
    ${t.length ? t.slice(0, 10).map((x) => `<div class="tarea ${URG[x.u] || 'baja'}"><div class="tt"><span class="tipo">${esc(x.tipo)}</span>${x.ts ? `<span class="sec">${haceKit(x.ts)}</span>` : ''}${x.quien ? `<span class="quien">Lo atiende ${esc(x.quien)}</span>` : ''}</div><div class="tx">${x.txt}</div>${x.acc ? `<div class="acciones">${x.acc}</div>` : ''}</div>`).join('') + (t.length > 10 ? `<div class="tarea"><div class="tx">Y ${t.length - 10} más.</div></div>` : '')
      : '<div class="cola-vacia">Nada pendiente. Cuando alguien pida hablar con vosotros o haya algo que revisar, aparecerá aquí.</div>'}</div>`;
}
/** Ajustes al final de «Hoy»: pausar el bot. */
function ajustesKit() {
  return `<div class="caja ajuste"><p><b>Pausar el bot</b> · si algo falla, en pausa todas las conversaciones pasan a una persona por el mismo chat. No se pierde nada.</p>${datos.botPausado ? '<button class="btn p" data-a="kit-pausa" data-v="0">Reactivar el bot</button>' : '<button class="btn r" data-a="kit-pausa" data-v="1">Poner el bot en pausa</button>'}</div>`;
}

// ---- respuestas aprendidas (en «No entendidos»)
let ensenar = null;
const borradoresKit = {};
function formEnsenar() {
  if (!ensenar) return '';
  return `<div class="caja form"><h4>Enseñar una respuesta al bot</h4>
    <label>Preguntas de ejemplo <span class="sec">(una por línea; cuantas más formas distintas, mejor)</span><textarea class="campo" id="ens-ej" rows="3">${esc(borradoresKit.ej ?? ensenar.ej)}</textarea></label>
    <label>Respuesta que dará el bot<textarea class="campo" id="ens-tx" rows="3" placeholder="Tal y como la leerá el cliente">${esc(borradoresKit.tx ?? '')}</textarea></label>
    <label>Probar con otras frases <span class="sec">(opcional)</span><textarea class="campo" id="ens-pr" rows="2">${esc(borradoresKit.pr ?? '')}</textarea></label>
    ${ensenar.resultados ? ensenar.resultados.map((r) => `<div class="lin"><span class="pill ${r.encaja ? 'bien' : 'av'}">${r.encaja ? 'Usaría esta respuesta' : 'No la usaría'}</span> «${esc(r.frase)}»</div>`).join('') : ''}
    <div class="acciones"><button class="btn mini" data-a="kit-probar">Probar</button><button class="btn mini p" data-a="kit-publicar">Publicar respuesta</button><button class="btn mini" data-a="kit-descartar">Descartar</button></div></div>`;
}
function listaAprendidas() {
  const l = datos.aprendidas || [];
  return `<div class="titulo">Respuestas que ya ha aprendido (${l.length})</div>${l.length ? l.map((a) => `<div class="caja"><b>${a.ejemplos.map((e) => `«${esc(e)}»`).join(' · ')}</b><p style="margin:6px 0">${fmt(a.texto)}</p><div class="sec">Añadida ${haceKit(a.ts)}${a.quien && a.quien !== 'panel' ? ` por ${esc(a.quien)}` : ''} · usada ${a.usos || 0} ${a.usos === 1 ? 'vez' : 'veces'}</div><div class="acciones"><button class="btn mini r" data-a="kit-olvidar" data-id="${esc(a.id)}">Retirar</button></div></div>`).join('') : '<div class="sin">Todavía ninguna. Con «Enseñar respuesta» en una pregunta de arriba, el bot aprende a contestarla.</div>'}`;
}
const guardarBorradoresKit = () => { for (const [k, id] of [['ej', 'ens-ej'], ['tx', 'ens-tx'], ['pr', 'ens-pr']]) if ($(id)) borradoresKit[k] = $(id).value; };

/** Acciones de la plantilla. Devuelve true si la ha atendido. */
async function accionKit(a, b) {
  const kit = (accion, d = {}) => api('/api/kit', { accion, ...d });
  switch (a) {
    case 'kit-ir': irA(b.dataset.p); return 'sin-refresco';
    case 'kit-asumir': await kit('asumir', { id: b.dataset.id }); toast('Aviso asignado a ti'); return true;
    case 'kit-forzar': await kit('forzar', { id: b.dataset.id }); toast('Te lo quedas tú'); return true;
    case 'kit-soltar': await kit('soltar', { id: b.dataset.id }); return true;
    case 'kit-ensenar': { const x = datos.sinEntender.find((s) => s.id === b.dataset.id); ensenar = { ids: x ? [x.id] : [], ej: x ? x.texto : '' }; for (const k in borradoresKit) delete borradoresKit[k]; return true; }
    case 'kit-descartar': ensenar = null; for (const k in borradoresKit) delete borradoresKit[k]; return true;
    case 'kit-probar': guardarBorradoresKit(); { const r = await kit('probar_aprendida', { ejemplos: $('ens-ej').value.split('\n'), pruebas: $('ens-pr').value.split('\n') }); ensenar.resultados = r.resultados; } return true;
    case 'kit-publicar': guardarBorradoresKit(); await kit('aprender', { texto: $('ens-tx').value, ejemplos: $('ens-ej').value.split('\n'), ids: ensenar?.ids || [] }); ensenar = null; for (const k in borradoresKit) delete borradoresKit[k]; toast('Respuesta publicada: el bot ya la usa'); return true;
    case 'kit-olvidar': await kit('aprendida_borrar', { id: b.dataset.id }); toast('Respuesta retirada'); return true;
    case 'kit-pausa': if (b.dataset.v === '1' && !confirm('Con el bot en pausa, una persona tendrá que contestar todas las conversaciones. ¿Pausar el bot?')) return 'sin-refresco'; await kit('pausar_bot', { pausado: b.dataset.v === '1' }); toast(b.dataset.v === '1' ? 'Bot en pausa' : 'Bot reactivado'); return true;
    default: return false;
  }
}
const IR_PROPIAS = ["agenda","Marcar en la agenda"];
function colaPropia() {
  const ahoraHm = new Date().toTimeString().slice(0, 5);
  return datos.reservas.filter((r) => r.fecha === datos.hoy && r.estado === 'confirmada' && r.hora <= ahoraHm).map((r) => ({ u: 3, tipo: '¿Se atendió?', txt: `<b>${esc(r.nombre)}</b> · cita de las ${esc(r.hora)}`, acc: `<button class="btn mini v" data-a="atendida" data-id="${esc(r.id)}">Atendida</button><button class="btn mini r" data-a="no_vino" data-id="${esc(r.id)}">No vino</button>` }));
}

function pintarPanel() {
  const base = { estadisticas: datos.estadisticas, hoy: [datos.reservas.filter((r) => r.fecha === datos.hoy), datos.avisos, datos.operaciones.slice(0, 6)], agenda: [datos.reservas, diaAgenda], clientes: [datos.clientes, filtroAl], servicios: datos.servicios, novedades: [datos.anuncios, datos.cierres], recordatorios: [previa, resultado], avisos: [datos.avisos, datos.derivados], sinentender: [datos.sinEntender, datos.aprendidas, ensenar], operaciones: [datos.operaciones, filtroOp] }[pestana];
  const h = pestana + JSON.stringify(base) + (pestana === 'agenda' || pestana === 'hoy' ? new Date().getMinutes() : '');
  if (h === huellaPanel) return;
  if (pestPintada === pestana && document.activeElement?.closest?.('.resp, .formex, textarea, .form')) return;
  pestPintada = pestana;
  huellaPanel = h;
  const enfocado = document.activeElement?.id === 'buscar';
  $('cont').innerHTML = { estadisticas: vistaEstadisticas, hoy: vistaHoy, agenda: vistaAgenda, clientes: vistaClientes, servicios: vistaServicios, novedades: vistaNovedades, recordatorios: vistaRecordatorios, avisos: vistaAvisos, sinentender: vistaSinEntender, operaciones: vistaOperaciones }[pestana]();
  if (pestana === 'clientes') { aplicarBusqueda(); if (enfocado) { const b = $('buscar'); b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }
}

const serv = (id) => datos.servicios.find((s) => s.id === id) || { nombre: id, precio: 0 };
const pro = (id) => datos.profesionales.find((p) => p.id === id) || { nombre: id };
const min = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const ESTADO_C = { confirmada: ['Confirmada', 'az'], atendida: ['Atendida', 'bien'], no_vino: ['No vino', 'mal'], cancelada: ['Cancelada', ''] };
function accionesCita(r) {
  return r.estado === 'confirmada' ? `<div class="acciones"><button class="btn mini v" data-a="atendida" data-id="${esc(r.id)}">Atendida</button><button class="btn mini r" data-a="no_vino" data-id="${esc(r.id)}">No vino</button><button class="btn mini" data-a="cancelar" data-id="${esc(r.id)}">Cancelar</button><button class="btn mini" data-a="abrir" data-tel="${esc(r.tel)}">Chat</button></div>` : `<button class="btn mini" data-a="abrir" data-tel="${esc(r.tel)}">Chat</button>`;
}
function filaCita(r, marca = {}) {
  const [n, c] = ESTADO_C[r.estado] || [r.estado, ''];
  return `<tr class="mov${marca.siguiente || marca.ahora ? ' siguiente' : ''}${marca.pasada ? ' pasada' : ''}"><td class="num"><b>${esc(r.hora)}</b>${marca.ahora ? '<span class="chip-sig ahora">En curso</span>' : marca.siguiente ? '<span class="chip-sig">Siguiente</span>' : marca.pasada ? '<span class="chip-pas">¿Vino?</span>' : ''}<div class="sec">${esc(hm(min(r.hora) + r.duracion))}</div></td><td><b>${esc(r.nombre)}</b><div class="sec">${esc(serv(r.servicio).nombre)}</div>${r.nota ? `<div class="sec">📝 ${esc(r.nota)}</div>` : ''}</td><td>${esc(pro(r.profesional).nombre)}</td><td class="num">${euro(r.precio)}</td><td><span class="pill ${c}">${n}</span></td><td>${accionesCita(r)}</td></tr>`;
}

// ---- Estadísticas: citas, dinero, faltas, clientes, demanda y WhatsApp, más lo propio de cada oficio
const MES_E = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIA_E = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const fCorta = (iso) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}${iso.slice(0, 4) !== String(new Date().getFullYear()) ? `/${iso.slice(2, 4)}` : ''}`;
function deltaE(v, antes, fmt = (x) => x) {
  if (!antes) return '';
  const pct = Math.round(((v - antes) / antes) * 100);
  if (!pct) return '<small class="igual">igual que los 30 días anteriores</small>';
  return `<small class="${pct > 0 ? 'sube' : 'baja'}">${pct > 0 ? '▲' : '▼'} ${Math.abs(pct)} % vs 30 días antes</small>`;
}
function grafSemanas(sem) {
  const W = 680, H = 210, iz = 8, ab = 22, ar = 22, n = sem.length, paso = (W - iz * 2) / n;
  const maxC = Math.max(1, ...sem.map((x) => x.citas + x.faltas)); const maxI = Math.max(1, ...sem.map((x) => x.ingresos));
  const yI = (v) => ar + (1 - v / maxI) * (H - ab - ar - 10);
  let g = '';
  sem.forEach((x, i) => {
    const X = iz + i * paso + paso * 0.18, w = paso * 0.64, alto = H - ab - ar;
    const hc = (x.citas / maxC) * alto, hf = (x.faltas / maxC) * alto;
    g += `<rect x="${X}" y="${H - ab - hc}" width="${w}" height="${hc}" rx="3" fill="var(--azul)" opacity="${i === n - 1 ? 0.5 : 0.85}"/>`;
    if (hf) g += `<rect x="${X}" y="${H - ab - hc - hf}" width="${w}" height="${hf}" rx="2" fill="var(--rojo)"/>`;
    if (i % 2 === 0 || i === n - 1) g += `<text x="${X + w / 2}" y="${H - 6}" text-anchor="middle">${fCorta(x.semana)}</text>`;
  });
  const pts = sem.map((x, i) => `${iz + i * paso + paso / 2},${yI(x.ingresos)}`).join(' ');
  g += `<polyline points="${pts}" fill="none" stroke="var(--amarillo)" stroke-width="2.5" stroke-linejoin="round"/>`;
  sem.forEach((x, i) => { g += `<rect class="hit" x="${iz + i * paso}" y="${ar - 12}" width="${paso}" height="${H - ab - ar + 12}" fill="transparent"><title>Semana del ${fCorta(x.semana)}${i === n - 1 ? ' (en curso)' : ''}
${x.citas} citas atendidas · ${x.faltas} ${x.faltas === 1 ? 'no vino' : 'no vinieron'}
${euro(x.ingresos)} facturado</title></rect>`; });
  const u = sem.at(-2) || sem.at(-1);
  if (u) g += `<text class="val" x="${iz + (n - 2) * paso + paso / 2}" y="${yI(u.ingresos) - 8}" text-anchor="middle">${euro(u.ingresos)}</text>`;
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Citas por semana">${g}</svg>`;
}
function grafMeses(meses) {
  const W = 420, H = 170, ab = 22, ar = 16, n = meses.length, paso = (W - 10) / n, max = Math.max(1, ...meses.map((m) => m.nuevos + m.repiten));
  let g = '';
  meses.forEach((m, i) => {
    const X = 5 + i * paso + paso * 0.2, w = paso * 0.6, alto = H - ab - ar;
    const hr = (m.repiten / max) * alto, hn = (m.nuevos / max) * alto;
    g += `<rect x="${X}" y="${H - ab - hr}" width="${w}" height="${hr}" rx="3" fill="var(--azul)"/>`;
    g += `<rect x="${X}" y="${H - ab - hr - hn}" width="${w}" height="${hn}" rx="3" fill="var(--amarillo)"/>`;
    g += `<rect class="hit" x="${5 + i * paso}" y="${ar - 6}" width="${paso}" height="${H - ab - ar + 6}" fill="transparent"><title>${MES_E[Number(m.mes.slice(5)) - 1]}: ${m.nuevos + m.repiten} personas
${m.nuevos} nuevas · ${m.repiten} repiten</title></rect>`;
    g += `<text class="val" x="${X + w / 2}" y="${H - ab - hr - hn - 4}" text-anchor="middle">${m.nuevos + m.repiten}</text><text x="${X + w / 2}" y="${H - 6}" text-anchor="middle">${MES_E[Number(m.mes.slice(5)) - 1]}</text>`;
  });
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`;
}
function calorDemanda(dem) {
  const horas = [...new Set(dem.flatMap((d) => Object.keys(d)))].sort();
  if (!horas.length) return '<p class="sec">Aún no hay citas suficientes.</p>';
  const max = Math.max(1, ...dem.flatMap((d) => Object.values(d)));
  const dias = [1, 2, 3, 4, 5, 6, 0].filter((d) => Object.keys(dem[d]).length);
  let h = `<div class="calor-g" style="grid-template-columns:34px repeat(${horas.length},1fr)"><span></span>${horas.map((x) => `<span style="text-align:center">${Number(x)}h</span>`).join('')}`;
  for (const d of dias) h += `<span>${DIA_E[d]}</span>` + horas.map((x) => { const v = dem[d][x] || 0; return `<div class="c" title="${DIA_E[d]} ${x}:00 · ${v} citas" style="${v ? `background:color-mix(in srgb,var(--azul) ${Math.round(12 + (v / max) * 88)}%,#fff)` : ''}"></div>`; }).join('');
  return `${h}</div>`;
}
function calorWa(calor) {
  const max = Math.max(1, ...calor.flat());
  let h = `<div class="calor-g" style="grid-template-columns:34px repeat(24,1fr)"><span></span>${Array.from({ length: 24 }, (_, i) => `<span style="text-align:center">${i % 3 === 0 ? i : ''}</span>`).join('')}`;
  for (const d of [1, 2, 3, 4, 5, 6, 0]) h += `<span>${DIA_E[d]}</span>` + calor[d].map((v, hh) => `<div class="c" style="height:14px;${v ? `background:color-mix(in srgb,var(--amarillo) ${Math.round(15 + (v / max) * 85)}%,#fff)` : ''}" title="${DIA_E[d]} ${hh}:00 · ${v} mensajes"></div>`).join('');
  return `${h}</div>`;
}
// mini tendencia de las últimas semanas cerradas (sin la semana en curso) para las cifras
function mini(vals, color, fmt = (x) => x) {
  if (!vals || vals.length < 3) return '';
  const W = 84, H = 26, max = Math.max(...vals), min = Math.min(...vals), r = max - min || 1;
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * (W - 4) + 2, H - 3 - ((v - min) / r) * (H - 6)]);
  const u = pts.at(-1);
  return `<svg class="graf mini" viewBox="0 0 ${W} ${H}" aria-hidden="false"><title>Últimas ${vals.length} semanas: de ${fmt(vals[0])} a ${fmt(vals.at(-1))} (máximo ${fmt(max)})</title><polyline points="${pts.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${u[0]}" cy="${u[1]}" r="2.6" fill="${color}"/></svg>`;
}
function vistaEstadisticas() {
  const e = datos.estadisticas; if (!e) return '<div class="sin">Aún no hay datos.</div>';
  const k = e.kpi; const P = e.personas;
  const maxS = Math.max(1, ...e.servicios.map((x) => x.veces));
  const maxR = Math.max(1, ...e.reglas.map((r) => r[1]));
  const v = e.vuelven; const em = e.embudo;
  return `<p class="sec" style="margin:0 0 12px">Cifras de las citas (atendidas, faltas y cancelaciones), los ${esc(P)} y WhatsApp. «30 días» cuenta hasta ayer.</p>
  <div class="cifras est-cifras">
    <div class="cifra">${mini(e.semanas.slice(0, -1).map((x) => x.citas), 'var(--azul)', (x) => `${x} citas`)}<b>${k.citas30}${deltaE(k.citas30, k.citas60)}</b><span>Citas atendidas en 30 días</span></div>
    <div class="cifra ve">${mini(e.semanas.slice(0, -1).map((x) => x.ingresos), 'var(--verde)', euro)}<b>${euro(k.ingresos30)}${deltaE(k.ingresos30, k.ingresos60)}</b><span>Facturado en 30 días (precio de cada servicio)</span></div>
    <div class="cifra ${k.faltasPct > 8 ? 'ro' : 'am'}"><b>${k.faltasPct} %<small class="igual">${k.faltas30} faltas · ${euro(k.perdidoFaltas)} perdidos</small></b><span>No vinieron a su cita</span></div>
    <div class="cifra ${k.ultimaHora > 3 ? 'ro' : 'am'}"><b>${k.ultimaHora}<small class="igual">de ${k.cancelaciones30} cancelaciones · ${euro(k.perdidoUltimaHora)}</small></b><span>Cancelan con menos de 24 h</span></div>
    <div class="cifra ve"><b>${k.nuevos30}<small class="igual">${k.repiten} de ${k.clientes} repiten</small></b><span>${esc(P[0].toUpperCase() + P.slice(1))} nuevos en 30 días</span></div>
    <div class="cifra ${k.ocupacion > 85 ? 'ro' : ''}"><b>${k.ocupacion} %</b><span>Agenda ocupada los próximos 7 días</span></div>
  </div>
  <div class="est-b"><h3>Semana a semana <span class="sec">16 semanas</span></h3>
    <div class="ley"><span><i style="background:var(--azul)"></i>Citas atendidas</span><span><i style="background:var(--rojo)"></i>No vinieron</span><span><i style="background:var(--amarillo)"></i>Facturado</span></div>${grafSemanas(e.semanas)}</div>
  <div class="est-g" style="margin-top:14px">
    <div class="est-b"><h3>Servicios más pedidos <span class="sec">90 días</span></h3>${e.servicios.map((x) => `<div class="fb"><span>${esc(x.nombre)} <span class="sec">· ${euro(x.ingresos)}</span></span><b>${x.veces}</b><div class="bo"><span style="width:${(x.veces / maxS) * 100}%"></span></div></div>`).join('') || '<p class="sec">Sin citas todavía.</p>'}</div>
    <div class="est-b"><h3>Por profesional</h3>${e.porProf.map((p) => `<div class="fb"><span>${esc(p.nombre)} <span class="sec">· ${p.citas30} citas · ${euro(p.ingresos30)} en 30 días</span></span><b>${p.ocupacion}%</b><div class="bo ${p.ocupacion > 85 ? 'ro' : p.ocupacion > 65 ? 'am' : ''}"><span style="width:${p.ocupacion}%"></span></div></div>`).join('')}
      <p class="sec" style="margin:6px 0 0">El % es lo que tiene ocupado de su horario los próximos 7 días. Si uno va lleno y otro vacío, el bot ya reparte con «me da igual».</p></div>
  </div>
  <p class="titulo-e">Cuándo os buscan</p>
  <div class="est-g">
    <div class="est-b"><h3>Horas con más citas <span class="sec">90 días</span></h3>${calorDemanda(e.demanda)}<p class="sec" style="margin:6px 0 0">Las horas más oscuras se llenan antes: buen sitio para poner más gente o subir algún precio; las claras, para ofertas.</p></div>
    <div class="est-b"><h3>Cuándo escribe la gente por WhatsApp <span class="sec">${e.whatsapp.mensajes} mensajes de ${e.whatsapp.personas} personas</span></h3>${calorWa(e.whatsapp.calor)}
      <p class="sec" style="margin:6px 0 0"><b>${e.whatsapp.mensajes ? Math.round((e.whatsapp.fuera / e.whatsapp.mensajes) * 100) : 0} %</b> llegan con el negocio cerrado: esos los atiende solo el bot.</p></div>
  </div>
  <p class="titulo-e">${esc(P[0].toUpperCase() + P.slice(1))}</p>
  <div class="est-g">
    <div class="est-b"><h3>Nuevos y que repiten <span class="sec">por mes</span></h3><div class="ley"><span><i style="background:var(--amarillo)"></i>Nuevos</span><span><i style="background:var(--azul)"></i>Repiten</span></div>${grafMeses(e.meses)}</div>
    ${v ? `<div class="est-b"><h3>${esc(v.titulo)} <span class="n-chip">${v.total}</span></h3><p class="sec" style="margin:0 0 8px">${esc(v.texto)}</p>
      <div class="lista-e">${v.lista.map((c) => `<div><b>${esc(c.nombre)}</b><span>${esc(c.servicio)} · ${fCorta(c.ultima)}</span></div>`).join('') || '<p class="sec">Nadie por ahora.</p>'}</div></div>` : ''}
    ${em ? `<div class="est-b"><h3>${esc(em.titulo)}</h3><div class="embudo-e">${em.pasos.map((p, i) => `<div style="width:${Math.max(38, em.pasos[0].clientes ? (p.clientes / em.pasos[0].clientes) * 100 : 100)}%;opacity:${1 - i * 0.18}"><span>${esc(p.nombre)}</span><span>${p.clientes}${i && em.pasos[0].clientes ? ` · ${Math.round((p.clientes / em.pasos[0].clientes) * 100)} %` : ''}</span></div>`).join('')}</div></div>` : ''}
    ${e.reglas.length ? `<div class="est-b"><h3>Lo que pasa a una persona <span class="sec">30 días</span></h3>${e.reglas.map(([n, c]) => `<div class="fb"><span>${esc(n)}</span><b>${c}</b><div class="bo ro"><span style="width:${(c / maxR) * 100}%"></span></div></div>`).join('')}<p class="sec" style="margin:6px 0 0">Veces que el bot lo pasó directamente al equipo, sin intentar contestar.</p></div>` : ''}
  </div>`;
}

function vistaHoy() {
  const hoy = datos.reservas.filter((r) => r.fecha === datos.hoy && r.estado !== 'cancelada');
  const avisos = datos.avisos.filter((a) => !a.resuelto);
  const caja = hoy.filter((r) => r.estado !== 'no_vino').reduce((n, r) => n + r.precio, 0);
  const ocup = datos.profesionales.map((p) => { const d = datos.dias.find((x) => x.fecha === datos.hoy); const total = (d?.tramos || []).reduce((n, [a, b]) => n + min(b) - min(a), 0); const usado = hoy.filter((r) => r.profesional === p.id).reduce((n, r) => n + r.duracion, 0); return [p, total ? Math.round(100 * usado / total) : 0]; });
  return `${colaTrabajo()}<div class="cifras">
      <div class="cifra"><b>${hoy.length}</b><span>Citas hoy</span></div>
      <div class="cifra ve"><b>${euro(caja)}</b><span>Caja prevista hoy</span></div>
      <div class="cifra ro"><b>${avisos.length}</b><span>Avisos sin atender</span></div>
      <div class="cifra am"><b>${datos.clientes.length}</b><span>Clientes · ${datos.noVinieron} no vinieron</span></div></div>
    <div class="titulo">Ocupación de hoy</div>
    <div class="caja">${ocup.map(([p, o]) => `<div style="display:flex;gap:10px;align-items:center;margin:4px 0"><b style="width:60px">${esc(p.nombre)}</b><div class="barrita" style="flex:1;margin:0"><i style="width:${o}%"></i></div><span class="num sec" style="width:40px;text-align:right">${o} %</span></div>`).join('')}</div>
    <div class="titulo">Citas de hoy · ${esc(fechaBonita(datos.hoy))}</div>
    ${hoy.length ? `<table><thead><tr><th>Hora</th><th>Cliente</th><th>Con</th><th>Precio</th><th>Estado</th><th></th></tr></thead><tbody>${(() => { const ya = new Date().toTimeString().slice(0, 5); const sig = hoy.filter((r) => r.estado === 'confirmada' && r.hora >= ya).sort((x, y) => x.hora.localeCompare(y.hora))[0]?.hora; return hoy.map((r) => filaCita(r, { ahora: r.estado === 'confirmada' && r.hora <= ya && hm(min(r.hora) + r.duracion) > ya, siguiente: r.estado === 'confirmada' && r.hora === sig, pasada: r.estado === 'confirmada' && hm(min(r.hora) + r.duracion) <= ya })).join(''); })()}</tbody></table>` : '<div class="sin">Hoy no hay citas.</div>'}
    <div class="titulo">Últimos movimientos</div>
    <table><tbody>${datos.operaciones.slice(0, 6).map((o) => `<tr class="mov"><td class="num">${hora(o.ts)}</td><td><span class="pill ${(TIPO_OP[o.tipo] || ['', 'av'])[1]}">${esc((TIPO_OP[o.tipo] || [o.tipo])[0])}</span></td><td><b>${esc(o.nombre || 'Panel')}</b><div class="sec">${esc(o.detalle)}</div></td></tr>`).join('') || '<tr><td>Todavía no hay movimientos.</td></tr>'}</tbody></table>${ajustesKit()}`;
}
function selectorDias() {
  return `<div class="acciones">${datos.dias.filter((d) => d.tramos.length || d.cerrado).slice(0, 9).map((d) => `<button class="btn mini ${d.fecha === diaAgenda ? 'p' : ''}" data-a="dia" data-d="${d.fecha}">${esc(fechaBonita(d.fecha))}${d.cerrado ? ' · cerrado' : ` (${datos.reservas.filter((r) => r.fecha === d.fecha && r.estado !== 'cancelada').length})`}</button>`).join('')}</div>`;
}
function vistaAgenda() {
  const d = datos.dias.find((x) => x.fecha === diaAgenda) || { tramos: [] };
  const del = datos.reservas.filter((r) => r.fecha === diaAgenda && r.estado !== 'cancelada');
  if (!d.tramos.length) return `<div class="caja">${selectorDias()}</div><div class="sin">${d.cerrado ? 'Ese día está cerrado.' : 'Ese día no se abre.'}</div>`;
  const ini = min(d.tramos[0][0]); const fin = min(d.tramos[d.tramos.length - 1][1]); const P = 15;
  const filas = (fin - ini) / P; const fila = (h) => Math.floor((min(h) - ini) / P) + 2;
  let celdas = `<div class="tl-h"></div>${datos.profesionales.map((p) => `<div class="tl-h">${esc(p.nombre)}<span>${esc(p.rol)}</span></div>`).join('')}`;
  for (let m = ini; m < fin; m += 30) celdas += `<div class="tl-hora" style="grid-row:${(m - ini) / P + 2} / span 2">${hm(m)}</div>`;
  // franjas cerradas (mediodía) en gris
  for (let i = 0; i < d.tramos.length - 1; i++) celdas += `<div class="tl-cerrado" style="grid-row:${fila(d.tramos[i][1])} / ${fila(d.tramos[i + 1][0])};grid-column:2 / span ${datos.profesionales.length}">Cerrado</div>`;
  for (const r of del) {
    const col = datos.profesionales.findIndex((p) => p.id === r.profesional) + 2;
    celdas += `<div class="tl-cita ${r.estado}" style="grid-row:${fila(r.hora)} / span ${Math.max(1, Math.round(r.duracion / P))};grid-column:${col}" title="${esc(`${r.nombre} · ${serv(r.servicio).nombre}`)}"><b>${esc(r.hora)} ${esc(r.nombre)}</b><span>${esc(serv(r.servicio).nombre)}</span>${r.estado === 'confirmada' ? `<span class="tl-acc"><button class="btn mini v" data-a="atendida" data-id="${esc(r.id)}" title="Atendida">✓</button><button class="btn mini r" data-a="no_vino" data-id="${esc(r.id)}" title="No vino">✗</button></span>` : ''}</div>`;
  }
  if (diaAgenda === datos.hoy) { // línea de «ahora»
    const d0 = new Date(); const m = d0.getHours() * 60 + d0.getMinutes();
    if (m >= ini && m < fin) celdas += `<div class="tl-ahora" style="grid-row:${Math.floor((m - ini) / P) + 2};grid-column:1 / -1;margin-top:${(((m - ini) % P) / P) * 22}px" aria-label="Ahora, ${hm(m)}"><span>${hm(m)}</span></div>`;
  }
  return `<div class="caja"><p>Las citas que piden los clientes por WhatsApp, por profesional. Cada cita ocupa lo que dura su servicio; el bot solo ofrece huecos donde cabe entero. Al terminar, márcala como <b>atendida</b> o <b>no vino</b>.</p>${selectorDias()}</div>
    <div class="tl" style="grid-template-columns:56px repeat(${datos.profesionales.length},minmax(0,1fr));grid-template-rows:42px repeat(${filas},22px)">${celdas}</div>
    ${del.length ? `<div class="titulo">Lista del día</div><table><tbody>${del.map(filaCita).join('')}</tbody></table>` : ''}`;
}
function aplicarBusqueda() {
  const q = busca.trim().toLowerCase(); let n = 0;
  for (const tr of $('cont').querySelectorAll('tbody tr[data-busca]')) { const v = !q || tr.dataset.busca.includes(q); tr.hidden = !v; if (v) n++; }
  const c = $('cuentaCl'); if (c) c.textContent = `${n} de ${datos.clientes.length} clientes`;
}
function vistaClientes() {
  const lista = [...datos.clientes].sort((a, b) => (b.visitas || 0) - (a.visitas || 0));
  return `<div class="filtros"><input class="buscar" id="buscar" type="search" placeholder="Buscar por nombre o teléfono" value="${esc(busca)}" aria-label="Buscar cliente"><span class="sec" id="cuentaCl"></span></div>
    <table><thead><tr><th>Cliente</th><th>Visitas</th><th>Último servicio</th><th>Próxima cita</th><th></th></tr></thead><tbody>
    ${lista.map((c) => `<tr data-busca="${esc(`${c.nombre} ${c.tel}`.toLowerCase())}"><td><b>${esc(c.nombre)}</b><div class="sec">${esc(telBonito(c.tel))}</div></td><td class="num">${c.visitas || 0}</td><td>${c.ultimo ? `${esc(serv(c.ultimo.servicio).nombre)}<div class="sec">${esc(fechaBonita(c.ultimo.fecha))}</div>` : '<span class="sec">—</span>'}</td><td>${c.proxima ? `${esc(fechaBonita(c.proxima.fecha))} · ${esc(c.proxima.hora)}<div class="sec">${esc(serv(c.proxima.servicio).nombre)} con ${esc(pro(c.proxima.profesional).nombre)}</div>` : '<span class="sec">Sin cita</span>'}</td><td><button class="btn mini" data-a="abrir" data-tel="${esc(c.tel)}">Chat</button></td></tr>`).join('')}</tbody></table>`;
}
function vistaServicios() {
  return `<div class="caja"><p>Servicios, precios y duración que usa el bot (se cambian en <b>negocio.json</b>). La duración decide cuánto hueco ocupa cada cita en la agenda.</p></div>
    <table><thead><tr><th>Servicio</th><th>Precio</th><th>Duración</th><th>Lo hace</th></tr></thead><tbody>
    ${datos.servicios.map((s) => `<tr><td><b>${esc(s.nombre)}</b><div class="sec">${esc(s.detalle)}</div></td><td class="num">${s.desde ? 'desde ' : ''}${euro(s.precio)}</td><td class="num">${s.duracion} min</td><td>${datos.profesionales.filter((p) => p.servicios.includes(s.id)).map((p) => esc(p.nombre)).join(', ')}</td></tr>`).join('')}</tbody></table>`;
}
function vistaNovedades() {
  const hoy = datos.hoy;
  return `<div class="caja"><p><b>Novedades y ofertas</b> · salen en el saludo del bot y cuando preguntan por novedades</p>
      <div class="formex"><input id="novTexto" style="flex:1;min-width:260px" placeholder="Ej.: Esta semana, 15 % en tu primera cita" aria-label="Texto de la novedad"><label class="sec">hasta <input id="novHasta" type="date" min="${hoy}"></label><button class="btn p" data-a="anuncio">Publicar</button></div>
      ${datos.anuncios.map((a) => `<div class="nov"><span>📢</span><div class="tx">${esc(a.texto)}<div class="sec">${a.hasta ? `hasta el ${esc(fechaBonita(a.hasta))}` : 'sin fecha de fin'} · ${datos.activos.includes(a.id) ? '<span class="pill bien">Visible</span>' : '<span class="pill">Caducada</span>'}</div></div><button class="btn mini r" data-a="anuncio_borrar" data-id="${esc(a.id)}">Retirar</button></div>`).join('') || '<div class="sin">No hay novedades publicadas.</div>'}</div>
    <div class="caja"><p><b>Días cerrados</b> · el bot no da citas esos días y avisa a quien pregunte</p>
      <div class="formex"><input id="cierreFecha" type="date" min="${hoy}" aria-label="Día cerrado"><input id="cierreMotivo" placeholder="Motivo (opcional)" aria-label="Motivo"><button class="btn p" data-a="cierre">Cerrar ese día</button></div>
      ${datos.cierres.map((c) => `<div class="nov"><span>🚫</span><div class="tx"><b>${esc(fechaBonita(c.fecha))}</b>${c.motivo ? ` · ${esc(c.motivo)}` : ''}</div><button class="btn mini" data-a="cierre_borrar" data-id="${esc(c.id)}">Reabrir</button></div>`).join('') || '<div class="sin">Ningún día cerrado.</div>'}</div>`;
}
function vistaRecordatorios() {
  let h = `<div class="caja"><p>El bot prepara el recordatorio de las <b>citas de mañana</b>, con botones para confirmar o cancelar: así se recuperan huecos de quien no va a venir. <b>No envía nada hasta que lo apruebas.</b></p><button class="btn p" data-a="preparar">Preparar recordatorios de mañana</button></div>`;
  if (resultado) h += `<div class="caja"><p><b>${resultado.enviados.length} ${resultado.enviados.length === 1 ? 'recordatorio enviado' : 'recordatorios enviados'}.</b></p>${resultado.omitidos.map((o) => `<div class="sec">No enviado: ${esc(o.motivo)}</div>`).join('')}</div>`;
  if (previa) {
    h += `<div class="caja"><p><b>${previa.lista.length} citas mañana</b> (${esc(fechaBonita(previa.fecha))})</p>
      ${previa.lista.map((s) => `<label class="lin"><input type="checkbox" data-n="${esc(s.numero)}" ${s.enviado ? 'disabled' : 'checked'}><span style="flex:1"><b>${esc(s.hora)} · ${esc(s.nombre)}</b><br><span class="sec">${esc(s.servicio)} con ${esc(s.profesional)} · ${esc(telBonito(s.telefono))}</span></span>${s.enviado ? `<span class="pill bien">Enviado ${hora(s.enviado)}</span>` : ''}</label>`).join('') || '<div class="sin">Mañana no hay citas.</div>'}
      ${previa.lista.some((s) => !s.enviado) ? `<div class="previa"><b>Mensaje que recibirán</b><br>${datos.textos?.emoji || '📅'} Hola, ${esc(previa.lista[0].nombre.split(' ')[0])}. Te recordamos tu cita en ${esc(datos.nombre)} mañana, <b>a las ${esc(previa.lista[0].hora)}</b>: ${esc(previa.lista[0].servicio)} con ${esc(previa.lista[0].profesional)}. ¿Vienes?<br><span class="sec">Botones: Sí, allí estaré · Cancelar cita</span></div><button class="btn p" data-a="enviar">Aprobar y enviar</button>` : ''}</div>`;
  }
  return h;
}
const TIPO_AV = { queja: ['Queja', 'mal'], humano: ['Quiere hablar con vosotros', 'av'], cancelacion: ['Cancelación de última hora', 'mal'], cierre: ['Día cerrado con citas', 'mal'], envio: ['Mensaje no entregado', 'mal'], privacidad: ['Pide borrar sus datos', 'mal'] };
function cajaAviso(a) {
  const [nombre, clase] = TIPO_AV[a.tipo] || ['Aviso', 'av'];
  const enPausa = a.tipo === 'humano' && !a.resuelto && datos.derivados.some((d) => d.tel === a.tel);
  return `<div class="caja" style="${a.resuelto ? 'opacity:.55' : ''}"><div><span class="pill ${clase}">${nombre}</span> <span class="sec">${hora(a.ts)}</span>${a.responsable ? ` <span class="quien">Lo atiende ${esc(a.responsable)}</span>` : ''}</div><p style="margin:6px 0 0">${fmt(a.texto)}</p>
    ${enPausa ? `<div class="resp"><input placeholder="Responder como el negocio…" data-resp="${esc(a.tel)}" aria-label="Respuesta del negocio"><button class="btn mini p" data-a="responder" data-tel="${esc(a.tel)}">Enviar</button></div>` : ''}
    ${a.resuelto ? '' : `<div class="acciones">${!a.responsable ? `<button class="btn mini" data-a="kit-asumir" data-id="${esc(a.id)}">Lo atiendo yo</button>` : a.responsable === soy() ? `<button class="btn mini" data-a="kit-soltar" data-id="${esc(a.id)}">Soltar</button>` : `<button class="btn mini" data-a="kit-forzar" data-id="${esc(a.id)}">Quedármelo</button>`}${a.tel ? `<button class="btn mini" data-a="abrir" data-tel="${esc(a.tel)}">Ver chat</button>` : ''}${enPausa ? `<button class="btn mini" data-a="devolver" data-tel="${esc(a.tel)}">Devolver al bot</button>` : `<button class="btn mini" data-a="resuelto" data-id="${esc(a.id)}">Marcar como hecho</button>`}</div>`}</div>`;
}
function vistaAvisos() { return datos.avisos.length ? datos.avisos.map(cajaAviso).join('') : '<div class="sin">Sin avisos. Aquí llegan quien quiere hablar con vosotros y las cancelaciones de última hora (para llenar el hueco).</div>'; }
function vistaSinEntender() {
  return `${formEnsenar()}<div class="caja"><p>Lo que los clientes han escrito y <b>el bot no ha sabido contestar</b>, agrupado. Revísalo cada semana: con <b>Enseñar respuesta</b> el bot aprende a contestarlo; si no hace falta, márcalo como revisado.</p></div>
    <table><thead><tr><th>Veces</th><th>Mensaje</th><th>Última vez</th><th></th></tr></thead><tbody>
    ${datos.sinEntender.map((x) => `<tr><td class="num">${x.veces}×</td><td>«${esc(x.texto)}»${x.tipo !== 'texto' ? ` <span class="pill av">${esc(x.tipo)}</span>` : ''}</td><td class="num">${cuandoCorto(x.ts)}${new Date(x.ts).toDateString() === new Date().toDateString() ? '' : ` ${hora(x.ts)}`}</td><td><div class="acciones"><button class="btn mini" data-a="abrir" data-tel="${esc(x.tels[0])}">Ver chat</button><button class="btn mini p" data-a="kit-ensenar" data-id="${esc(x.id)}">Enseñar respuesta</button><button class="btn mini" data-a="revisado" data-id="${esc(x.id)}">Revisado</button></div></td></tr>`).join('') || '<tr><td colspan="4">Nada pendiente: el bot lo ha entendido todo.</td></tr>'}</tbody></table>${listaAprendidas()}`;
}
const TIPO_OP = { aprendida: ['Respuesta aprendida', 'bien'], traspaso: ['Traspaso', 'av'], cita: ['Cita', 'az'], cancelacion: ['Cancelación', 'av'], atendida: ['Atendida', 'bien'], no_vino: ['No vino', 'mal'], novedad: ['Novedad', 'az'], cierre: ['Día cerrado', 'av'], recordatorio: ['Recordatorio', 'av'], sistema: ['Sistema', 'av'] };
function vistaOperaciones() {
  const todas = datos.operaciones; const ops = filtroOp ? todas.filter((o) => o.tipo === filtroOp) : todas;
  const porDia = {}; for (const o of ops) (porDia[isoDe(o.ts)] ||= []).push(o);
  const tipos = [...new Set(todas.map((o) => o.tipo))];
  return `<div class="caja"><p>Todo lo que <b>cambia los datos</b>, con día, hora y quién: citas, cancelaciones, atendidas, novedades, días cerrados y recordatorios. Es un registro: solo se añade, nunca se borra.</p>
    <div class="acciones"><button class="btn mini ${filtroOp ? '' : 'p'}" data-a="fop" data-t="">Todas (${todas.length})</button>${tipos.map((t) => `<button class="btn mini ${filtroOp === t ? 'p' : ''}" data-a="fop" data-t="${esc(t)}">${esc((TIPO_OP[t] || [t])[0])} (${todas.filter((o) => o.tipo === t).length})</button>`).join('')}</div></div>
    <table><thead><tr><th>Hora</th><th>Operación</th><th>Quién y qué</th></tr></thead><tbody>
    ${Object.keys(porDia).sort().reverse().map((k) => `<tr class="dia"><th colspan="3">${esc(fechaBonita(k))} · ${porDia[k].length}</th></tr>` + porDia[k].map((o) => `<tr><td class="num">${new Date(o.ts).toLocaleTimeString('es-ES')}<div class="sec">${o.quien === 'bot' ? 'Chat' : o.quien === 'panel' || !o.quien ? 'Panel' : esc(o.quien)}</div></td><td><span class="pill ${(TIPO_OP[o.tipo] || ['', 'av'])[1]}">${esc((TIPO_OP[o.tipo] || [o.tipo])[0])}</span></td><td><b>${esc(o.nombre || (o.tel ? telBonito(o.tel) : 'Panel'))}</b><div>${esc(o.detalle)}</div></td></tr>`).join('')).join('') || '<tr><td colspan="3">Todavía no hay operaciones.</td></tr>'}</tbody></table>`;
}

$('cont').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-resp]')) e.target.parentElement.querySelector('button').click(); });
$('cont').oninput = (e) => { if (e.target.id === 'buscar') { busca = e.target.value; aplicarBusqueda(); } };
$('cont').onclick = async (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  const panel = (cuerpo) => api('/api/panel', cuerpo);
  try {
    const nueva = await accionKit(a, b);
    if (nueva === 'sin-refresco') return;
    if (nueva) { huellaPanel = ''; huellaPest = ''; return refrescar(); }
    if (a === 'abrir') { versionTel++; tel = b.dataset.tel; localStorage.setItem('tel', tel); huellaChat = ''; }
    if (a === 'dia') diaAgenda = b.dataset.d;
    if (a === 'fop') filtroOp = b.dataset.t || '';
    if (a === 'atendida' || a === 'no_vino') { b.disabled = true; await panel({ accion: a, id: b.dataset.id }); }
    if (a === 'cancelar') { if (!confirm('¿Cancelar esta cita? El cliente recibirá un mensaje.')) return; b.disabled = true; await panel({ accion: 'cancelar', id: b.dataset.id }); }
    if (a === 'anuncio') { const t = $('novTexto').value.trim(); if (!t) return; b.disabled = true; await panel({ accion: 'anuncio', texto: t, hasta: $('novHasta').value }); $('novTexto').value = ''; b.blur(); }
    if (a === 'anuncio_borrar') await panel({ accion: 'anuncio_borrar', id: b.dataset.id });
    if (a === 'cierre') { if (!$('cierreFecha').value) return; b.disabled = true; const r = await panel({ accion: 'cierre', fecha: $('cierreFecha').value, motivo: $('cierreMotivo').value }); b.blur(); if (r.afectadas) toast(`Ese día hay ${r.afectadas} cita(s). Tienes un aviso para cancelarlas y que les llegue el mensaje.`); }
    if (a === 'cierre_borrar') await panel({ accion: 'cierre_borrar', id: b.dataset.id });
    if (a === 'resuelto') await api('/api/aviso/resolver', { id: b.dataset.id });
    if (a === 'revisado') await api('/api/sin-entender/revisado', { id: b.dataset.id });
    if (a === 'devolver') await api('/api/staff/devolver', { tel: b.dataset.tel });
    if (a === 'responder') { const i = b.parentElement.querySelector('input'); const t = i.value.trim(); if (!t) return; i.value = ''; i.blur(); await api('/api/staff/mensaje', { tel: b.dataset.tel, texto: t }); }
    if (a === 'preparar') { resultado = null; previa = await api('/api/recordatorios'); }
    if (a === 'enviar') { const numeros = [...$('cont').querySelectorAll('input[data-n]:checked')].map((i) => i.dataset.n); if (!numeros.length) return; b.disabled = true; resultado = await api('/api/recordatorios', { numeros }); previa = await api('/api/recordatorios'); }
  } catch (x) { toast(x.message, 'mal'); }
  huellaPanel = ''; refrescar();
};
$('reiniciar').onclick = async () => {
  if (!confirm('Se borran las conversaciones y se vuelven a generar los datos de demostración (antes se guarda una copia). ¿Continuar?')) return;
  try { await api('/api/reiniciar', {}); } catch (x) { toast(x.message, 'mal'); return; }
  previa = resultado = null; tel = ''; localStorage.removeItem('tel'); huellaChat = huellaPanel = huellaContactos = ''; refrescar();
};
refrescar();
setInterval(refrescar, 1200);
