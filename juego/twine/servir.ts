// Sirve twine/build en http://localhost:8765 para probar el juego compilado (los navegadores limitan audio e
// imágenes abiertos como file://). Uso: node twine/servir.ts [puerto] [--raiz carpeta]
// Con --raiz sirve otra carpeta (por ejemplo site/, para ver site/life/ como lo verá Neocities: /life/ → index.html).
// Solo en local (sin --raiz) sirve además el editor del juego en /editor (textos, personajes, rostros y escenas;
// pedido del dueño, 2026-12-13). Escribe en los archivos fuente, así que solo atiende a este computador.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as editor from './editor.ts';

const args = process.argv.slice(2);
const iRaiz = args.indexOf('--raiz');
const RAIZ = iRaiz >= 0 ? resolve(args[iRaiz + 1]!) : join(dirname(fileURLToPath(import.meta.url)), 'build');
const PUERTO = Number(args.find((a, i) => /^\d+$/.test(a) && i !== iRaiz + 1) ?? process.env.PORT ?? 8765);
const TIPOS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.gif': 'image/gif', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json', '.svg': 'image/svg+xml' };
const AQUI = dirname(fileURLToPath(import.meta.url));

/** Solo las páginas servidas por este servidor pueden pedirle cambios: ni otro sitio abierto en el navegador ni la red. */
export function esPropio(host: string | undefined, origen: string | undefined, puerto: number): boolean {
  const propios = [`localhost:${puerto}`, `127.0.0.1:${puerto}`];
  return !!host && propios.includes(host) && (origen === undefined || propios.some((h) => origen === `http://${h}`));
}

const ACCIONES: Record<string, (c: any) => unknown> = {
  texto: (c) => ({ veces: editor.cambiarTexto(editor.JUEGO, String(c.antes), String(c.despues)) }),
  persona: (c) => editor.cambiarPersona(editor.JUEGO, String(c.nombre), c.cara, c.sprite),
  renombrar: (c) => ({ veces: editor.renombrar(editor.JUEGO, String(c.antes), String(c.despues)) }),
  situacion: (c) => editor.cambiarEscena(editor.JUEGO, String(c.id), String(c.escena)),
  escena: (c) => editor.ajustarEscena(editor.JUEGO, String(c.id), c.ajuste),
  abrir: (c) => ({ archivo: editor.abrirEnAseprite(editor.JUEGO, String(c.tipo), String(c.nombre)) }),
  original: (c) => editor.volverAlOriginal(editor.JUEGO, String(c.tipo), String(c.nombre)),
  deshacer: () => ({ deshecho: editor.deshacer(editor.JUEGO) }),
  aplicar: () => ({ registro: editor.aplicar() }),
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) createServer((req, res) => {
  const ruta = decodeURIComponent((req.url ?? '/').split('?')[0]!);
  const responder = (estado: number, cuerpo: unknown) => { res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(cuerpo ?? {})); };
  const enviar = (ruta: string) => { res.writeHead(200, { 'Content-Type': TIPOS[extname(ruta)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); createReadStream(ruta).pipe(res); };
  if (iRaiz < 0 && (ruta === '/editor' || ruta.startsWith('/api/') || ruta.startsWith('/arte/'))) {
    // Las imágenes del editor salen de juego/arte (recién dibujadas, antes de compilar).
    if (ruta.startsWith('/arte/')) {
      const a = join(AQUI, '..', normalize(ruta));
      if (a.startsWith(join(AQUI, '..', 'arte')) && existsSync(a) && statSync(a).isFile()) return enviar(a);
    } else {
      if (!esPropio(req.headers.host, req.headers.origin, PUERTO)) return responder(403, { error: 'El editor solo se usa desde este computador' });
      if (ruta === '/editor') return enviar(join(AQUI, 'editor.html'));
      try {
        if (req.method === 'GET' && ruta === '/api/textos') return responder(200, editor.textos());
        if (req.method === 'GET' && ruta === '/api/reparto') return responder(200, editor.reparto());
        if (req.method === 'GET' && ruta === '/api/mejoras') return responder(200, editor.traerMejoras());
      } catch (e) { return responder(500, { error: String((e as Error).message) }); }
      const accion = ACCIONES[ruta.slice(5)];
      if (req.method === 'POST' && accion && req.headers['content-type'] === 'application/json') {
        let cuerpo = '';
        req.on('data', (c) => { cuerpo += c; });
        req.on('end', () => {
          try { responder(200, accion(JSON.parse(cuerpo || '{}'))); if (ruta !== '/api/mejoras') console.log(`editor: ${ruta.slice(5)}`); }
          catch (e) { console.log(`editor: ${ruta.slice(5)} no se hizo: ${(e as Error).message}`); responder(400, { error: String((e as Error).message) }); }
        });
        return;
      }
    }
  }
  let archivo = join(RAIZ, normalize(ruta === '/' && iRaiz < 0 ? '/denavi-life.html' : ruta));
  if (archivo.startsWith(RAIZ) && existsSync(archivo) && statSync(archivo).isDirectory()) archivo = join(archivo, 'index.html');
  if (!archivo.startsWith(RAIZ) || !existsSync(archivo) || statSync(archivo).isDirectory()) { res.writeHead(404); res.end('no está'); return; }
  // CORS abierto: la historia reproducida desde la app de Twine (otro origen) pide aquí el motor, las fuentes y las imágenes.
  res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
  createReadStream(archivo).pipe(res);
}).listen(PUERTO, '127.0.0.1', () => console.log(`sirviendo ${RAIZ} en http://localhost:${PUERTO}${iRaiz < 0 ? ` · editor en http://localhost:${PUERTO}/editor` : ''}`));

