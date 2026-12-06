// Trae de vuelta a datos/sampledelia/lugares.json el nombre y el texto de cada lugar editados en Twine.
// Uso: node twine/twee_a_lugares.ts [--escribir]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerTwee } from './twee.ts';

const AQUI = dirname(fileURLToPath(import.meta.url));
const LUGARES = join(AQUI, '..', 'datos', 'sampledelia', 'lugares.json');
const TWEE = join(AQUI, 'denavi-prototipo', 'src', 'lugares.twee');

export function leerLugar(texto: string): { nombre?: string; texto: string } {
  let nombre: string | undefined; const resto: string[] = [];
  for (const l of texto.split('\n')) {
    const t = l.trim();
    if (t.startsWith('/*') && t.endsWith('*/')) continue;
    const m = /^nombre:\s*(.*)$/.exec(t);
    if (m && nombre === undefined && resto.join('').trim() === '') nombre = m[1]!.trim(); else resto.push(l);
  }
  return { nombre, texto: resto.join('\n').trim() };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const escribir = process.argv.includes('--escribir');
  const datos = JSON.parse(readFileSync(LUGARES, 'utf8')) as { lugares: { id: string; nombre: string; texto: string }[] };
  const pasajes = new Map(leerTwee(readFileSync(TWEE, 'utf8')).map((p) => [p.nombre, p]));
  let n = 0;
  for (const l of datos.lugares) {
    const p = pasajes.get(`lugar_${l.id}`); if (!p) continue;
    const { nombre, texto } = leerLugar(p.texto);
    if (nombre && nombre !== l.nombre) { console.log(`${l.id}.nombre:\n  - ${l.nombre}\n  + ${nombre}`); l.nombre = nombre; n++; }
    if (texto && texto !== l.texto) { console.log(`${l.id}.texto:\n  - ${l.texto}\n  + ${texto}`); l.texto = texto; n++; }
  }
  if (escribir && n) writeFileSync(LUGARES, JSON.stringify(datos, null, 1) + '\n');
  console.log(n ? `${n} cambio(s)${escribir ? ' guardados' : ' (pasa --escribir para guardarlos)'}` : 'sin cambios');
}
