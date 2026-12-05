/* Entrada al panel: quién eres (queda en «Soy …» y en el registro de operaciones de cada cambio).
   En la versión real el panel va con usuario y contraseña en el servidor del bot; en esta demostración
   todo funciona dentro del navegador y no hace falta contraseña. */
(() => {
  const CLAVE = 'dental-panel-sesion';
  if (sessionStorage.getItem(CLAVE)) return;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const equipo = ['Recepción', ...((window.BOT?.negocio?.profesionales) || []).map((p) => p.nombre)];
  const n = window.BOT?.negocio || {};
  const icono = n.marca?.icono || '';
  const f = document.createElement('div');
  f.className = 'acceso';
  f.innerHTML = `<form class="acceso-caja" aria-labelledby="accTit">
    <div class="acceso-marca"><svg viewBox="0 0 24 24" aria-hidden="true">${icono}</svg><span>${esc(n.nombre || 'Clínica')}</span></div>
    <h1 id="accTit">Panel de la clínica</h1>
    <p>Citas, recordatorios y conversaciones del asistente de WhatsApp, en un solo sitio.</p>
    <fieldset><legend>¿Quién entra?</legend><div class="acceso-quien">${equipo.map((q, i) => `<label><input type="radio" name="quien" value="${esc(q)}" ${i === 0 ? 'checked' : ''}><span>${esc(q)}</span></label>`).join('')}</div></fieldset>
    <button type="submit">Entrar al panel</button>
    <p class="acceso-nota">Demostración con datos inventados: todo se guarda solo en este navegador. La versión de la clínica pide usuario y contraseña.</p>
    <a class="acceso-volver" href="../">← Volver a la web</a>
  </form>`;
  f.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    const quien = f.querySelector('input[name="quien"]:checked')?.value || 'Recepción';
    sessionStorage.setItem(CLAVE, quien); localStorage.setItem('soy', quien);
    const s = document.getElementById('soy'); if (s) s.value = quien;
    f.classList.add('fuera'); setTimeout(() => f.remove(), 350);
  };
  document.body.appendChild(f);
  f.querySelector('button').focus();
})();
