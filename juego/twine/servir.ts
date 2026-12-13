// Sirve twine/build en http://localhost:8765 para probar el juego compilado (los navegadores limitan audio e
// imágenes abiertos como file://). Uso: node twine/servir.ts [puerto] [--raiz carpeta]
// Con --raiz sirve otra carpeta (por ejemplo site/, para ver site/life/ como lo verá Neocities: /life/ → index.html).
// Solo en local (sin --raiz) acepta POST /editar con {"pasaje": nombre, "texto": texto visible}: el editor de textos del
// juego (menú «Editar textos», pedido del dueño 2026-12-14) escribe el pasaje en su archivo de src/ sin tocar los
// comentarios; después `npm run twine:importar` lleva los textos al JSON y `twine:sitio` los publica.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reemplazarPasaje } from './twee.ts';

const args = process.argv.slice(2);
const iRaiz = args.indexOf('--raiz');
const RAIZ = iRaiz >= 0 ? resolve(args[iRaiz + 1]!) : join(dirname(fileURLToPath(import.meta.url)), 'build');
const PUERTO = Number(args.find((a, i) => /^\d+$/.test(a) && i !== iRaiz + 1) ?? process.env.PORT ?? 8765);
const TIPOS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.gif': 'image/gif', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json', '.svg': 'image/svg+xml' };
const SRC = join(dirname(fileURLToPath(import.meta.url)), 'denavi-prototipo', 'src');
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };

/** Escribe el texto visible de un pasaje en el archivo de src/ donde vive. Devuelve el archivo o null si no está. */
export function editarPasaje(nombre: string, texto: string, src = SRC): string | null {
  for (const archivo of readdirSync(src).filter((a) => a.endsWith('.twee'))) {
    const ruta = join(src, archivo);
    const nuevo = reemplazarPasaje(readFileSync(ruta, 'utf8'), nombre, texto);
    if (nuevo !== null) { writeFileSync(ruta, nuevo); return archivo; }
  }
  return null;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) createServer((req, res) => {
  const ruta = decodeURIComponent((req.url ?? '/').split('?')[0]!);
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); res.end(); return; }
  if (req.method === 'POST' && ruta === '/editar') {
    if (iRaiz >= 0) { res.writeHead(403, CORS); res.end('el editor solo funciona sirviendo twine/build'); return; }
    let cuerpo = '';
    req.on('data', (c) => { cuerpo += c; });
    req.on('end', () => {
      try {
        const { pasaje, texto } = JSON.parse(cuerpo) as { pasaje?: unknown; texto?: unknown };
        if (typeof pasaje !== 'string' || typeof texto !== 'string') throw new Error('faltan pasaje o texto');
        const archivo = editarPasaje(pasaje, texto);
        if (!archivo) { res.writeHead(404, CORS); res.end(JSON.stringify({ error: `no hay un pasaje «${pasaje}»` })); return; }
        console.log(`editado «${pasaje}» en src/${archivo}`);
        res.writeHead(200, { 'Content-Type': 'application/json', ...CORS }); res.end(JSON.stringify({ archivo }));
      } catch (e) { res.writeHead(400, CORS); res.end(JSON.stringify({ error: String((e as Error).message) })); }
    });
    return;
  }
  let archivo = join(RAIZ, normalize(ruta === '/' && iRaiz < 0 ? '/denavi-life.html' : ruta));
  if (archivo.startsWith(RAIZ) && existsSync(archivo) && statSync(archivo).isDirectory()) archivo = join(archivo, 'index.html');
  if (!archivo.startsWith(RAIZ) || !existsSync(archivo) || statSync(archivo).isDirectory()) { res.writeHead(404); res.end('no está'); return; }
  // CORS abierto: la historia reproducida desde la app de Twine (otro origen) pide aquí el motor, las fuentes y las imágenes.
  res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
  createReadStream(archivo).pipe(res);
}).listen(PUERTO, () => console.log(`sirviendo ${RAIZ} en http://localhost:${PUERTO}`));

