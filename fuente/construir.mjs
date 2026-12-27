// Construye lo que publica GitHub Pages a partir del bot dental:
//   js/dientes.js     la boca en 3D de la portada y de los tratamientos (fuente/diseno/, con three.js)
//   js/bot.js         el motor del bot (mismo código que Plantillas/Clínica_dental/BOT_dental-bot/src) para el navegador
//   panel/index.html  el panel del bot (Bot/public/index.html) con acceso, vuelta a la web y el motor dentro
//   assets/fuentes/   la letra del panel
// Uso:  npm run construir        (BOT_DIR=<carpeta del bot> si no está en ../BOT_dental-bot)
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..');
const BOT = path.resolve(process.env.BOT_DIR || path.join(RAIZ, '..', 'BOT_dental-bot'));
if (!fs.existsSync(path.join(BOT, 'src', 'app.js'))) { console.error(`No encuentro el bot en ${BOT} (pon BOT_DIR=...)`); process.exit(1); }

const ADAPT = path.join(AQUI, 'adaptadores');
const nodo = {
  'node:fs': path.join(ADAPT, 'fs.js'),
  'node:path': path.join(ADAPT, 'path.js'),
  'node:async_hooks': path.join(ADAPT, 'async_hooks.js'),
  'node:crypto': path.join(ADAPT, 'crypto.js'),
  'node:url': path.join(ADAPT, 'url.js'),
};
// varios.js lleva todos los sustitutos; cada módulo de Node lee la parte que le toca
const reexporta = {
  'path.js': "import { path } from './varios.js'; export default path; export const { join, resolve, dirname, basename, extname, sep } = path;",
  'async_hooks.js': "export { AsyncLocalStorage } from './varios.js';",
  'crypto.js': "import { crypto } from './varios.js'; export default crypto;",
  'url.js': "export { fileURLToPath } from './varios.js';",
};
for (const [f, c] of Object.entries(reexporta)) fs.writeFileSync(path.join(ADAPT, f), `// generado por construir.mjs\n${c}\n`);

const navegador = {
  name: 'bot-en-el-navegador',
  setup(b) {
    b.onResolve({ filter: /^node:/ }, (a) => (nodo[a.path] ? { path: nodo[a.path] } : { errors: [{ text: `Módulo de Node sin sustituto: ${a.path}` }] }));
    // la configuración del bot lee archivos y variables del servidor: en el navegador se usa la suya
    const CONFIG = path.join(AQUI, 'config-navegador.js');
    b.onResolve({ filter: /(^|\/)config\.js$/ }, (a) => (a.path.startsWith('bot/') || a.path.startsWith('.') ? { path: CONFIG } : undefined));
    b.onResolve({ filter: /^bot\// }, (a) => ({ path: path.join(BOT, 'src', a.path.slice(4)) }));
    b.onResolve({ filter: /^bot-ficha$/ }, () => ({ path: path.join(BOT, 'negocio.json') }));
  },
};

await build({
  entryPoints: [path.join(AQUI, 'entrada.js')],
  bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8',
  outfile: path.join(RAIZ, 'js', 'bot.js'),
  banner: { js: '/* Bot de citas de ImpactWere (demo en el navegador). Datos de demostración inventados. */\nvar process={env:{},pid:1};var Buffer={from:(s)=>String(s)};' },
  plugins: [navegador], logLevel: 'warning',
});

// --- la portada y los tratamientos en 3D (fuente/diseno) -------------------------------------------
await build({ entryPoints: [path.join(AQUI, 'diseno', 'dientes.js')], bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'none', outfile: path.join(RAIZ, 'js', 'dientes.js'), logLevel: 'warning' });

// --- el panel ----------------------------------------------------------------------------------
// En Windows, con core.autocrlf, el panel llega con CRLF: se pasa a LF para que los textos que se buscan encajen
let h = fs.readFileSync(path.join(BOT, 'public', 'index.html'), 'utf8').split('\r\n').join('\n');
const cambia = (de, a, que) => { if (!h.includes(de)) throw new Error(`El panel ha cambiado: no encuentro ${que}`); h = h.replace(de, a); };
h = h.replaceAll('url(/fuentes/', 'url(../assets/fuentes/');
// W0008 y W0017 en la demo: 40 px para el dedo en el móvil y chips de 11 px (el panel base usa 36 px y 10,5 px)
// vino y coral, los de la web, desde el primer pintado (y también cuando el panel lee la ficha)
cambia('</head>', '<style>:root{--azul:#8a1f2b;--azul2:#3b0b12;--amarillo:#f26d5b}</style>\n</head>', 'los colores');
h = h.replace("document.documentElement.style.setProperty('--azul', m.color)", "document.documentElement.style.setProperty('--azul', '#8a1f2b')").replace("document.documentElement.style.setProperty('--azul2', m.color2)", "document.documentElement.style.setProperty('--azul2', '#3b0b12')").replace("document.documentElement.style.setProperty('--amarillo', m.acento)", "document.documentElement.style.setProperty('--amarillo', '#f26d5b')");
cambia('</head>', '<style>.chip-pas,.chip-sig{font-size:11px!important}@media (max-width:720px),(pointer:coarse){.btn,#nuevo,.volver,.sug,#soy,.gr-b{min-height:40px}.volver{min-width:40px}}</style>\n</head>', 'el final de la cabecera');
cambia('<title>Citas por WhatsApp y panel</title>', '<title>Panel de la clínica · Sonrisa Alcarria</title>\n<meta name="robots" content="noindex">\n<link rel="icon" href="../assets/marca/icono.svg" type="image/svg+xml">\n<link rel="stylesheet" href="../css/acceso.css">', 'el título');
cambia('<header class="barra">', '<header class="barra">\n  <a class="volver" href="../" title="Volver a la web de la clínica" aria-label="Volver a la web de la clínica">←</a>', 'la cabecera');
cambia('<span class="chip">Datos de demostración</span>', '<span class="chip">Demostración · los datos viven en este navegador</span>', 'el aviso de demostración');
// en el teléfono y la tableta: campos de 16 px (el iPhone amplía la página al tocar uno más pequeño), botones que se aciertan y una cabecera que cabe
cambia('</head>', '<style>@media (max-width:1100px),(pointer:coarse){#soy,#texto{font-size:16px!important}.ver{min-height:32px}}@media (min-width:701px) and (max-width:1000px){.barra .chip,.barra .sub{display:none}}</style>\n</head>', 'el final de la cabecera');
// el motor del bot va antes que el código del panel: sus fetch('/api/...') los atiende él
cambia('</main>\n\n<script>', '</main>\n\n<script src="../js/bot.js"></script>\n<script src="../js/acceso.js"></script>\n<script>', 'el código del panel');
// la burbuja de ayuda solo repite el aria-label de cada elemento: los lectores de pantalla no la necesitan (axe aria-tooltip-name)
cambia("tip.setAttribute('role', 'tooltip');", "tip.setAttribute('aria-hidden', 'true');", 'la burbuja de ayuda');
// enlace legal en el pie del panel (lista de publicación L2)
cambia('</main>\n', '</main>\n<footer class="pie-panel">Demostración de ImpactWere · <a href="../legal.html">Aviso legal y privacidad</a> · <a href="../legal.html#almacenamiento">Qué se guarda en este navegador</a></footer>\n', 'el final del contenido');
// política de seguridad (CSP): los scripts en línea del panel pasan a archivos propios; los estilos en línea se quedan
// porque el panel base usa atributos style="" (riesgo bajo; scripts y conexiones siguen cerrados)
fs.mkdirSync(path.join(RAIZ, 'panel'), { recursive: true });
let nScripts = 0;
h = h.replace(/<script( id="([a-z-]+)")?>\n?([\s\S]*?)<\/script>/g, (m, _a, id, codigo) => {
  const nombre = id ? `${id}.js` : 'panel.js'; nScripts++;
  fs.writeFileSync(path.join(RAIZ, 'panel', nombre), `// generado por fuente/construir.mjs a partir de Bot/public/index.html: no editar aquí\n${codigo}`);
  return `<script src="${nombre}"></script>`;
});
if (nScripts !== 2) throw new Error(`El panel ha cambiado: esperaba 2 scripts en línea y hay ${nScripts}`);
cambia('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'">\n<meta name="referrer" content="strict-origin-when-cross-origin">`, 'la cabecera charset');
fs.mkdirSync(path.join(RAIZ, 'panel'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'panel', 'index.html'), `<!-- generado por fuente/construir.mjs a partir de Bot/public/index.html: no editar aquí -->\n${h}`);

fs.mkdirSync(path.join(RAIZ, 'assets', 'fuentes'), { recursive: true });
for (const f of fs.readdirSync(path.join(BOT, 'public', 'fuentes'))) fs.copyFileSync(path.join(BOT, 'public', 'fuentes', f), path.join(RAIZ, 'assets', 'fuentes', f));

console.log(`Listo: js/bot.js (${(fs.statSync(path.join(RAIZ, 'js', 'bot.js')).size / 1024).toFixed(0)} KB) y panel/index.html, desde ${BOT}`);
