/* Web de la clínica: menú y chat de WhatsApp.
   El chat habla con el bot real de la clínica, que funciona en esta misma página (js/bot.js atiende /api/...).
   Lo que se reserva aquí aparece en el panel (panel/), y lo que recepción escribe desde el panel llega aquí. */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

  // ---- cabecera y menú
  const cab = $('cab');
  const sombra = () => cab.classList.toggle('con-sombra', scrollY > 8);
  addEventListener('scroll', sombra, { passive: true }); sombra();
  const menu = $('menu'); const mb = $('menuBoton');
  const ponMenu = (abrir) => { menu.classList.toggle('abierto', abrir); mb.setAttribute('aria-expanded', String(abrir)); mb.setAttribute('aria-label', abrir ? 'Cerrar el menú' : 'Abrir el menú'); document.body.style.overflow = abrir ? 'hidden' : ''; };
  mb.onclick = () => ponMenu(!menu.classList.contains('abierto'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) ponMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (menu.classList.contains('abierto')) ponMenu(false); else if (!$('chat').hidden) cerrar(); } });

  // en el móvil, el botón flotante espera a que se pase la portada
  const portada = document.querySelector('main > section');
  if (portada) new IntersectionObserver(([e]) => document.body.classList.toggle('en-portada', e.isIntersecting && e.boundingClientRect.bottom > innerHeight * 0.55), { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] }).observe(portada);

  // la guía de tonos: al elegir un diente, dice qué tono es
  document.querySelector('.guia')?.addEventListener('change', (e) => { $('tonoDice').querySelector('b').textContent = `Tono ${e.target.value} de 10.`; });

  // el ejemplo de conversación: los mensajes van llegando y el reloj avanza con ellos
  const hilo = $('hilo');
  if (hilo && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    hilo.classList.add('espera'); const ms = [...hilo.children];
    const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); ms.forEach((m, i) => setTimeout(() => { m.classList.add('llega'); $('reloj').textContent = m.dataset.hora; }, 300 + i * 1100)); }, { threshold: 0.35 });
    o.observe(hilo);
  } else if (hilo) $('reloj').textContent = '23:05';

  // ---- chat
  const CLAVE_TEL = 'dental-web-tel';
  const SUG = ['¿Cuánto cuesta una limpieza?', 'Quiero cita para revisión', 'Primera visita de ortodoncia', '¿Financiáis los tratamientos?', 'Mis citas', '¿Atendéis a niños?'];
  let tel = localStorage.getItem(CLAVE_TEL) || '';
  let mensajes = []; let huella = ''; let ocupado = false; let sondeo = null; let pendiente = null;

  async function api(ruta, cuerpo) {
    const r = await fetch(ruta, cuerpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Error'); return d;
  }
  async function miTel() {
    if (/^\d{8,15}$/.test(tel)) return tel;
    tel = (await api('/api/contacto', {})).tel; localStorage.setItem(CLAVE_TEL, tel); return tel;
  }
  async function cargar() {
    if (!tel) return;
    try { const d = await api(`/api/estado?tel=${encodeURIComponent(tel)}`); mensajes = d.chat || []; } catch { return; }
    pintar();
  }
  function burbuja(m, ultimoBot) {
    const msg = m.msg || {}; const yo = m.dir === 'in';
    const tag = m.autor === 'staff' ? '<b class="tag">Recepción</b><br>' : '';
    let acc = '';
    if (!yo && msg.type === 'buttons') acc = `<div class="cm-acc">${(msg.buttons || []).map((b) => `<button data-id="${esc(b.id)}" data-titulo="${esc(b.title)}" ${m === ultimoBot ? '' : 'disabled'}>${esc(b.title)}</button>`).join('')}</div>`;
    if (!yo && msg.type === 'list') acc = `<div class="cm-acc"><button data-lista="${esc(m.id)}" ${m === ultimoBot ? '' : 'disabled'}>☰ ${esc(msg.button || 'Ver opciones')}</button></div>`;
    return `<p class="cm ${yo ? 'yo' : 'el'}">${tag}${fmt(msg.text || msg.titulo || '')}<span class="h">${hora(m.ts)}</span></p>${acc}`;
  }
  function pintar() {
    const ultimoBot = [...mensajes].reverse().find((m) => m.dir !== 'in');
    const h = `${mensajes.length}:${pendiente || ''}:${ocupado}`;
    if (h === huella) return; huella = h;
    const caja = $('chatMsgs');
    let html = mensajes.length ? '' : '<p class="cm el">Hola 👋 Soy el asistente de la clínica. Pide cita, pregunta precios o escribe «mis citas». Te contesto al momento.</p>';
    html += mensajes.map((m) => burbuja(m, ultimoBot)).join('');
    // en la demo nadie contesta cuando el asistente pasa el chat a una persona: se explica para que no parezca roto
    const ult = mensajes[mensajes.length - 1];
    if (!pendiente && !ocupado && ult && ult.dir === 'in' && mensajes.some((m) => m.dir !== 'in')) html += '<p class="cm nota" role="status">Demostración: el asistente ha pasado esta conversación a una persona del negocio, que la contestaría desde el <a href="panel/">panel</a> (en «Atención»). </p><div class="cm-acc"><button type="button" data-nuevo>Empezar de nuevo</button></div>';
    if (pendiente) html += `<p class="cm yo">${fmt(pendiente)}</p>`;
    if (ocupado) html += '<div class="escribiendo" aria-label="Escribiendo"><i></i><i></i><i></i></div>';
    caja.innerHTML = html;
    caja.scrollTop = caja.scrollHeight;
    $('chatSug').innerHTML = mensajes.length > 2 ? '' : SUG.map((s) => `<button type="button">${esc(s)}</button>`).join('');
  }
  async function enviar(cuerpo, visible) {
    if (ocupado) return;
    ocupado = true; pendiente = visible; pintar();
    const espera = new Promise((r) => setTimeout(r, 650 + Math.random() * 500)); // como en WhatsApp: «escribiendo…»
    try { await miTel(); await api('/api/mensaje', { tel, ...cuerpo }); } catch (e) { console.error(e); }
    await espera;
    ocupado = false; pendiente = null; huella = ''; await cargar();
  }
  function abrirLista(id) {
    const m = mensajes.find((x) => x.id === id); if (!m) return;
    const hoja = document.createElement('div'); hoja.className = 'hoja'; hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', m.msg.button || 'Opciones');
    hoja.innerHTML = (m.msg.sections || []).map((s) => `<h3>${esc(s.title || '')}</h3>${(s.rows || []).map((r) => `<button data-id="${esc(r.id)}" data-titulo="${esc(r.title)}">${esc(r.title)}${r.description ? `<small>${esc(r.description)}</small>` : ''}</button>`).join('')}`).join('');
    hoja.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) { enviar({ id: b.dataset.id, titulo: b.dataset.titulo }, b.dataset.titulo); hoja.remove(); } };
    document.querySelector('.chat-caja').appendChild(hoja);
    hoja.querySelector('button')?.focus();
  }
  $('chatMsgs').onclick = (e) => {
    const l = e.target.closest('[data-lista]'); if (l) return abrirLista(l.dataset.lista);
    if (e.target.closest('[data-nuevo]')) { $('chatNuevo').click(); return; }
    const b = e.target.closest('button[data-id]'); if (b) enviar({ id: b.dataset.id, titulo: b.dataset.titulo }, b.dataset.titulo);
  };
  $('chatSug').onclick = (e) => { const b = e.target.closest('button'); if (b) enviar({ texto: b.textContent }, b.textContent); };
  $('chatForm').onsubmit = (e) => { e.preventDefault(); const t = $('chatTexto').value.trim(); if (!t) return; $('chatTexto').value = ''; enviar({ texto: t }, t); };

  let foco = null;
  async function abrir(texto) {
    foco = document.activeElement;
    $('chat').hidden = false; document.body.classList.add('chat-abierto');
    document.querySelector('.hoja')?.remove();
    huella = ''; pintar();
    await window.BOT?.listo; await cargar();
    clearInterval(sondeo); sondeo = setInterval(() => { if (!ocupado) cargar(); }, 2000); // lo que conteste recepción desde el panel
    if (texto) enviar({ texto }, texto); else $('chatTexto').focus();
  }
  function cerrar() {
    $('chat').hidden = true; document.body.classList.remove('chat-abierto'); clearInterval(sondeo);
    (foco && document.contains(foco) ? foco : $('chatFlotante')).focus?.();
  }
  $('chatCerrar').onclick = cerrar;
  // empezar de nuevo: otro número de prueba, como alguien que escribe por primera vez (lo de antes sigue en el panel)
  $('chatNuevo')?.addEventListener('click', () => { localStorage.removeItem(CLAVE_TEL); tel = ''; mensajes = []; huella = ''; pintar(); $('chatTexto').focus(); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-chat]'); if (b) { e.preventDefault(); abrir(b.dataset.texto || ''); } });
})();
