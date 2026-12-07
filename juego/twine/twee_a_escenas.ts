// Trae de vuelta a arte/escenas.json lo editado en Twine: título, imagen, música, notas y texto de cada escena.
// Uso: node twine/twee_a_escenas.ts [--escribir]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerTwee } from './twee.ts';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ESCENAS = join(AQUI, '..', 'arte', 'escenas.json');
const TWEE = join(AQUI, 'denavi-prototipo', 'src', 'escenas.twee');
const CAMPOS = ['título', 'imagen', 'musica', 'variantes', 'notas'] as const;

export function leerEscena(texto: string) {
  const campos: Record<string, string> = {}; const resto: string[] = [];
  for (const l of texto.split('\n')) {
    const t = l.trim();
    if (t.startsWith('/*') && t.endsWith('*/')) continue;
    const m = /^(título|imagen|musica|variantes|notas):\s*(.*)$/.exec(t);
    if (m && !(m[1]! in campos) && resto.join('').trim() === '') campos[m[1]!] = m[2]!.trim(); else resto.push(l);
  }
  return { campos, texto: resto.join('\n').trim() };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const escribir = process.argv.includes('--escribir');
  const datos = JSON.parse(readFileSync(ESCENAS, 'utf8')) as { escenas: Record<string, unknown>[] };
  const pasajes = new Map(leerTwee(readFileSync(TWEE, 'utf8')).map((p) => [p.nombre, p]));
  let n = 0;
  for (const e of datos.escenas) {
    const p = pasajes.get(String(e.id)); if (!p) continue;
    const { campos, texto } = leerEscena(p.texto);
    const nuevo: Record<string, unknown> = { titulo: campos['título'], imagen: campos.imagen || null, musica: campos.musica || null, notas: campos.notas ?? '', texto };
    // «variantes: quien=ruta; quien=ruta» (la escena con el acompañante del retrato): vuelve como objeto
    if (campos.variantes !== undefined) {
      const obj: Record<string, string> = {};
      for (const par of campos.variantes.split(';')) { const [k, v] = par.split('=').map((x) => x.trim()); if (k && v) obj[k] = v; }
      nuevo.variantes = Object.keys(obj).length ? obj : undefined;
    }
    for (const [k, v] of Object.entries(nuevo)) {
      if (v === undefined) continue;
      const igual = typeof v === 'object' && v !== null ? JSON.stringify(e[k] ?? null) === JSON.stringify(v) : (e[k] ?? null) === (v ?? null);
      if (!igual && !(k === 'texto' && v === '')) { console.log(`${e.id}.${k}:\n  - ${JSON.stringify(e[k] ?? '')}\n  + ${JSON.stringify(v ?? '')}`); e[k] = v; n++; }
    }
  }
  void CAMPOS;
  if (escribir && n) writeFileSync(ESCENAS, JSON.stringify(datos, null, 2) + '\n');
  console.log(n ? `${n} cambio(s)${escribir ? ' guardados' : ' (pasa --escribir para guardarlos)'}` : 'sin cambios');
}
