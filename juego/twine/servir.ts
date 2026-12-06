// Sirve twine/build en http://localhost:8765 para probar el juego compilado (los navegadores limitan audio e
// imágenes abiertos como file://). Uso: node twine/servir.ts [puerto]
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), 'build');
const PUERTO = Number(process.argv[2] ?? process.env.PORT ?? 8765);
const TIPOS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.gif': 'image/gif', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.css': 'text/css' };
createServer((req, res) => {
  const ruta = decodeURIComponent((req.url ?? '/').split('?')[0]!);
  let archivo = join(RAIZ, normalize(ruta === '/' ? '/denavi-life.html' : ruta));
  if (!archivo.startsWith(RAIZ) || !existsSync(archivo) || statSync(archivo).isDirectory()) { res.writeHead(404); res.end('no está'); return; }
  // CORS abierto: la historia reproducida desde la app de Twine (otro origen) pide aquí el motor, las fuentes y las imágenes.
  res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
  createReadStream(archivo).pipe(res);
}).listen(PUERTO, () => console.log(`sirviendo ${RAIZ} en http://localhost:${PUERTO}`));
