// Construye lo que publica GitHub Pages a partir del bot dental:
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

// --- el panel ----------------------------------------------------------------------------------
// En Windows, con core.autocrlf, el panel llega con CRLF: se pasa a LF para que los textos que se buscan encajen
let h = fs.readFileSync(path.join(BOT, 'public', 'index.html'), 'utf8').split('\r\n').join('\n');
const cambia = (de, a, que) => { if (!h.includes(de)) throw new Error(`El panel ha cambiado: no encuentro ${que}`); h = h.replace(de, a); };
h = h.replaceAll('url(/fuentes/', 'url(../assets/fuentes/');
// W0008 y W0017 en la demo: 40 px para el dedo en el móvil y chips de 11 px (el panel base usa 36 px y 10,5 px)
cambia('</head>', '<style>.chip-pas,.chip-sig{font-size:11px!important}@media (max-width:720px),(pointer:coarse){.btn,#nuevo,.volver,.sug,#soy,.gr-b{min-height:40px}.volver{min-width:40px}}</style>\n</head>', 'el final de la cabecera');
cambia('<title>Citas por WhatsApp y panel</title>', '<title>Panel de la clínica · Sonrisa Alcarria</title>\n<meta name="robots" content="noindex">\n<link rel="icon" href="../assets/marca/icono.svg" type="image/svg+xml">\n<link rel="stylesheet" href="../css/acceso.css">', 'el título');
cambia('<header class="barra">', '<header class="barra">\n  <a class="volver" href="../" title="Volver a la web de la clínica" aria-label="Volver a la web de la clínica">←</a>', 'la cabecera');
cambia('<span class="chip">Datos de demostración</span>', '<span class="chip">Demostración · los datos viven en este navegador</span>', 'el aviso de demostración');
// el motor del bot va antes que el código del panel: sus fetch('/api/...') los atiende él
cambia('</main>\n\n<script>', '</main>\n\n<script src="../js/bot.js"></script>\n<script src="../js/acceso.js"></script>\n<script>', 'el código del panel');
fs.mkdirSync(path.join(RAIZ, 'panel'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'panel', 'index.html'), `<!-- generado por fuente/construir.mjs a partir de Bot/public/index.html: no editar aquí -->\n${h}`);

fs.mkdirSync(path.join(RAIZ, 'assets', 'fuentes'), { recursive: true });
for (const f of fs.readdirSync(path.join(BOT, 'public', 'fuentes'))) fs.copyFileSync(path.join(BOT, 'public', 'fuentes', f), path.join(RAIZ, 'assets', 'fuentes', f));

console.log(`Listo: js/bot.js (${(fs.statSync(path.join(RAIZ, 'js', 'bot.js')).size / 1024).toFixed(0)} KB) y panel/index.html, desde ${BOT}`);
