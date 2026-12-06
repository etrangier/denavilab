// Compila la historia jugable: empaqueta el motor para el navegador (esbuild), lee los .twee del proyecto y
// arma el HTML de Twine 2 con el formato SugarCube, sin Tweego (que no tiene binario para Apple Silicon).
// Uso: node twine/construir.ts [--solo-motor]
// Salida: twine/build/denavi.js (motor), twine/build/denavi-life.html (juego), más las imágenes y la música
// que las escenas nombran (arte/escenas.json), copiadas con su misma ruta relativa.
// Con --sitio deja además una copia publicable en site/life/ (el proyecto «life» de denavilab.neocities.org, decisión
// del dueño): index.html con el motor pegado, las ilustraciones y las fuentes. La música no va (queda fuera de git).
import { build } from 'esbuild';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const JUEGO = join(AQUI, '..');
const SRC = join(AQUI, 'denavi-prototipo', 'src');
const BUILD = join(AQUI, 'build');
const FORMATO_LOCAL = join(AQUI, 'formatos', 'sugarcube-2.37.3', 'format.js');
const FORMATO_MCP = join(homedir(), '.twine-mcp', 'storyformats', 'sugarcube', '2.37.3', 'format.js');
const URL_FORMATO = 'https://videlais.github.io/story-formats-archive/official/twine2/sugarcube/2.37.3/format.js';

mkdirSync(BUILD, { recursive: true });

await build({
  entryPoints: [join(AQUI, 'motor-web', 'entrada.ts')],
  bundle: true, format: 'iife', platform: 'browser', target: 'es2020', charset: 'utf8',
  outfile: join(BUILD, 'denavi.js'),
  alias: { 'node:fs': join(AQUI, 'motor-web', 'fs-vacio.ts'), 'node:os': join(AQUI, 'motor-web', 'fs-vacio.ts'), 'node:path': join(AQUI, 'motor-web', 'fs-vacio.ts') },
  logLevel: 'warning',
});
console.log('motor empaquetado en twine/build/denavi.js');
if (process.argv.includes('--solo-motor')) process.exit(0);

import { leerTwee } from './twee.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const archivos = readdirSync(SRC).filter((f) => f.endsWith('.twee')).sort();
const pasajes = archivos.flatMap((f) => leerTwee(readFileSync(join(SRC, f), 'utf8')));
const nombres = new Set<string>();
for (const p of pasajes) { if (nombres.has(p.nombre)) throw new Error(`Pasaje repetido: ${p.nombre}`); nombres.add(p.nombre); }
const titulo = pasajes.find((p) => p.nombre === 'StoryTitle')?.texto.trim() ?? 'Denavi: Life';
const datos = JSON.parse(pasajes.find((p) => p.nombre === 'StoryData')?.texto ?? '{}') as { ifid?: string; start?: string; format?: string; 'format-version'?: string; zoom?: number };
const inicio = datos.start ?? 'Inicio';
const guion = pasajes.filter((p) => p.etiquetas.includes('script')).map((p) => p.texto).join('\n;\n');
const estilos = pasajes.filter((p) => p.etiquetas.includes('stylesheet')).map((p) => p.texto).join('\n');
const motor = readFileSync(join(BUILD, 'denavi.js'), 'utf8');
const contenido = pasajes.filter((p) => !['StoryTitle', 'StoryData'].includes(p.nombre) && !p.etiquetas.includes('script') && !p.etiquetas.includes('stylesheet'));
const indiceInicio = contenido.findIndex((p) => p.nombre === inicio);
if (indiceInicio < 0) throw new Error(`No existe el pasaje de inicio "${inicio}".`);

let cuerpo = `<tw-storydata name="${esc(titulo)}" startnode="${indiceInicio + 1}" creator="denavi/construir.ts" creator-version="0.1" ifid="${esc(datos.ifid ?? '00000000-0000-4000-8000-000000000000')}" zoom="${datos.zoom ?? 1}" format="SugarCube" format-version="2.37.3" options="" hidden>`;
// La hoja va cruda (es un elemento <style>: su texto no se decodifica, así que un `>` escapado rompería los selectores).
cuerpo += `<style role="stylesheet" id="twine-user-stylesheet" type="text/twine-css">${estilos.replace(/<\/style/gi, '<\\/style')}</style>`;
cuerpo += `<script role="script" id="twine-user-script" type="text/twine-javascript">${(motor + '\n;\n' + guion).replace(/<\/script/gi, '<\\/script')}</script>`;
contenido.forEach((p, i) => {
  const pos = (p.meta?.position as string | undefined) ?? `${100 + (i % 8) * 150},${100 + Math.floor(i / 8) * 150}`;
  cuerpo += `<tw-passagedata pid="${i + 1}" name="${esc(p.nombre)}" tags="${esc(p.etiquetas.join(' '))}" position="${esc(pos)}" size="100,100">${esc(p.texto)}</tw-passagedata>`;
});
cuerpo += '</tw-storydata>';

const rutaFormato = [FORMATO_LOCAL, FORMATO_MCP].find((f) => existsSync(f));
if (!rutaFormato) {
  console.error(`Falta el formato SugarCube 2.37.3. Descárgalo de ${URL_FORMATO} y guárdalo como ${FORMATO_LOCAL} (licencia BSD-2; ~250 KB).`);
  process.exit(2);
}
const jsonp = readFileSync(rutaFormato, 'utf8');
const ini = jsonp.indexOf('{'), fin = jsonp.lastIndexOf('}');
const formato = JSON.parse(jsonp.slice(ini, fin + 1)) as { source: string; name: string; version: string };
const html = formato.source.replace(/\{\{STORY_NAME\}\}/g, esc(titulo)).replace(/\{\{STORY_DATA\}\}/g, () => cuerpo);
writeFileSync(join(BUILD, 'denavi-life.html'), html);

// Imágenes y música que nombran las escenas, y los retratos, con la misma ruta relativa a juego/.
const escenas = JSON.parse(readFileSync(join(JUEGO, 'arte', 'escenas.json'), 'utf8')) as { escenas: { imagen: string | null; musica: string | null; variantes?: Record<string, string> }[] };
const retratos = JSON.parse(readFileSync(join(JUEGO, 'arte', 'retratos.json'), 'utf8')) as { retratos: { imagen: string }[] };
let copiados = 0, faltan: string[] = [];
const EMOTES = ['bien', 'muy_bien', 'mal', 'muy_mal', 'roto', 'pausa'].map((n) => `arte/bocetos/vinetas/emotes/${n}.png`);  // «Qué pasó»
const rutas = ['arte/bocetos/vinetas/portada.gif', ...EMOTES, ...escenas.escenas.flatMap((x) => [x.imagen, x.musica, ...Object.values(x.variantes ?? {})]), ...retratos.retratos.map((r) => r.imagen)];  // la portada (pantalla de entrada) también
for (const ruta of rutas.filter((x): x is string => !!x)) {
  const origen = join(JUEGO, ruta);
  if (!existsSync(origen)) { faltan.push(ruta); continue; }
  mkdirSync(dirname(join(BUILD, ruta)), { recursive: true });
  copyFileSync(origen, join(BUILD, ruta)); copiados++;
}
// Fuentes empaquetadas (Lato y Pixelify Sans, OFL): el juego no necesita red.
const FUENTES = join(AQUI, 'fuentes');
mkdirSync(join(BUILD, 'fuentes'), { recursive: true });
for (const f of readdirSync(FUENTES)) copyFileSync(join(FUENTES, f), join(BUILD, 'fuentes', f));
if (process.argv.includes('--sitio')) {
  const SITIO = join(JUEGO, '..', 'site', 'life');
  rmSync(SITIO, { recursive: true, force: true });
  mkdirSync(SITIO, { recursive: true });
  copyFileSync(join(BUILD, 'denavi-life.html'), join(SITIO, 'index.html'));
  cpSync(join(BUILD, 'fuentes'), join(SITIO, 'fuentes'), { recursive: true });
  cpSync(join(BUILD, 'arte'), join(SITIO, 'arte'), { recursive: true, filter: (src) => !src.includes(`${sep}musica`) });
  writeFileSync(join(SITIO, 'README.md'), '# life\n\nCarpeta generada por `npm run twine:sitio` (en `juego/`): no editar a mano. Es el prototipo jugable de Denavi: Life para denavilab.neocities.org/life.\n');
  console.log('copia publicable en site/life/ (index.html, arte/, fuentes/)');
}
console.log(`juego en twine/build/denavi-life.html · ${contenido.length} pasajes · formato ${formato.name} ${formato.version} · ${copiados} archivos de escenas copiados${faltan.length ? ` · faltan: ${faltan.join(', ')}` : ''}`);
