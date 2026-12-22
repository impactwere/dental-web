# Web de clínica dental + panel del bot de WhatsApp

Plantilla de **ImpactWere** para clínicas dentales: la web pública de la clínica y, arriba, el enlace al
**panel** donde se gestiona el asistente de WhatsApp (citas, agenda de cada doctor, recordatorios, avisos,
conversaciones, «no entendidos», estadísticas y registro de operaciones).

> **Datos de demostración inventados** («Clínica Dental Sonrisa Alcarria», equipo, precios y pacientes).
> Las fotos son provisionales de Wikimedia Commons (créditos en el pie) hasta tener las de la clínica.

## Qué tiene
- **`index.html`** — la web: una boca de porcelana en 3D que dice qué se le hace a cada diente, tratamientos y precios que
  se ven en la boca, la cita por WhatsApp a cualquier hora, el tono del blanqueamiento, equipo, niños y miedo al dentista,
  preguntas, horario y cómo llegar. Cada precio o doctor abre el chat
  con la frase ya escrita («Quiero una limpieza con Carla»).
- **Chat de WhatsApp de la web** — es el **bot real** de la plantilla dental (el mismo código que
  `impactwere/dental-bot`) funcionando dentro del navegador: busca huecos, reserva, cambia y cancela citas,
  contesta precios y dudas, y pasa a una persona lo urgente.
- **`panel/`** — el panel del bot (el mismo de `dental-bot`), con pantalla de entrada («¿Quién entra?») y botón
  para volver a la web. **Comparte los datos con la web**: una cita pedida en el chat aparece en el panel, y lo que
  recepción escribe desde el panel le llega al paciente en el chat.
- **`legal.html`** — aviso legal, privacidad y cookies (con lo que falta rellenar con los datos de la clínica).

En esta demo todo se guarda en el `localStorage` del navegador (no hay servidor). «Reiniciar demo» en el panel
vuelve a los datos de ejemplo.

## Cómo está hecho
El código del bot no se copia a mano: `fuente/construir.mjs` lo empaqueta con esbuild desde la carpeta del bot
(`../BOT_dental-bot`, o `BOT_DIR=...`) cambiando solo lo que depende del servidor:
- `fuente/adaptadores/` — el «disco» (`node:fs` → localStorage) y sustitutos de `path`, `async_hooks` y `crypto`.
- `fuente/config-navegador.js` — la ficha `negocio.json` sin variables de entorno.
- `fuente/entrada.js` — atiende en la página las rutas `/api/...` del panel (las mismas que `src/server.js`).
- `fuente/diseno/` — las piezas en 3D (three.js): `dientes.js` lleva la portada («Toca el diente que te preocupa») y la boca de los
  tratamientos, y `arcada.js` hace las 14 piezas. Se empaquetan en `js/`. Si el navegador no puede con el 3D se ven
  `assets/img/portada-boca.webp` y `tratamientos-boca.webp`: si cambia la escena, hay que volver a capturarlas.

Salen `js/bot.js` (el motor, ~90 KB) y `panel/index.html` (generado a partir de `Bot/public/index.html`: **no
editarlo aquí**). Si cambia el bot dental (en la base común `plantilla-citas` y `python oficios.py`), se vuelve a
construir y se sube:

```
npm install
npm run construir
npm run ver          # http://localhost:8080
git add -A && git commit -m "..." && git push
```

## Para una clínica real
1. Sus datos en `negocio.json` del bot (servicios, precios, equipo, horario, preguntas) y en `index.html`
   (textos, dirección, horario, JSON-LD) y `legal.html` (razón social, NIF, registro sanitario).
2. Sus fotos en `assets/img/` (sustituyen a las provisionales; quitar los créditos que sobren).
3. El panel de verdad es el del bot en su servidor (Render, con contraseña y WhatsApp oficial): el enlace
   «Panel de la clínica» de la cabecera pasa a apuntar a esa dirección y el chat de la web se cambia por el
   botón de WhatsApp de su número. Seguir `Información_general/Protocolos/ENTREGA-DE-UN-BOT.md`.
