// Trae de vuelta al motor lo editado en Twine, sin tocar las reglas: `texto` de la situación y de sus opciones,
// `consecuencia` y `escena`, buscando por id. Muestra qué cambió; con --escribir guarda los JSON.
// Uso: node twine/twee_a_situaciones.ts [--escribir]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerTwee } from './twee.ts';

const AQUI = dirname(fileURLToPath(import.meta.url));
const CARPETA = join(AQUI, '..', 'datos', 'situaciones');
const TWEE = join(AQUI, 'denavi-prototipo', 'src', 'situaciones.twee');
const SIN_CONSECUENCIA = '(sin consecuencia escrita todavía)';

/** Separa los comentarios de bloque (una línea cada uno) del texto que se lee. */
export function partir(cuerpo: string): { comentarios: string[]; lineas: string[] } {
  const comentarios: string[] = [], lineas: string[] = [];
  let abierto: string[] | null = null; // un bloque /* … */ que ocupa varias líneas (una nota larga)
  for (const l of cuerpo.split('\n')) {
    const t = l.trim();
    if (abierto) { abierto.push(t.endsWith('*/') ? t.slice(0, -2).trim() : t); if (t.endsWith('*/')) { comentarios.push(abierto.filter(Boolean).join(' ')); abierto = null; } continue; }
    if (t.startsWith('/*') && t.endsWith('*/')) comentarios.push(t.slice(2, -2).trim());
    else if (t.startsWith('/*')) abierto = [t.slice(2).trim()];
    else lineas.push(l);
  }
  return { comentarios, lineas: lineas.join('\n').trim().split('\n') };
}
export const escenaDe = (comentarios: string[]) => comentarios.map((c) => /escena:\s*(\S+)/.exec(c)?.[1]).find(Boolean);
/** La nota del autor (DISENO_FRAGMENTOS.md §4): el comentario que empieza por «nota:». Los demás comentarios los generan los exportadores y no vuelven. */
export const notaDe = (comentarios: string[]) => comentarios.map((c) => /^nota:\s*([\s\S]*)$/.exec(c)?.[1]?.trim()).find(Boolean);

export function leerSituaciones(twee: string) {
  const pasajes = new Map(leerTwee(twee).map((p) => [p.nombre, p]));
  return {
    situacion(id: string) {
      const p = pasajes.get(id); if (!p) return undefined;
      const { comentarios, lineas } = partir(p.texto);
      return { texto: lineas.join('\n').trim(), escena: escenaDe(comentarios), nota: notaDe(comentarios) };
    },
    opcion(idSit: string, idOp: string) {
      const p = pasajes.get(`${idSit}/${idOp}`); if (!p) return undefined;
      const { comentarios, lineas } = partir(p.texto);
      const texto = lineas[0]?.trim() ?? '';
      const consecuencia = lineas.slice(1).join('\n').trim();
      return { texto, consecuencia: consecuencia && consecuencia !== SIN_CONSECUENCIA ? consecuencia : undefined, nota: notaDe(comentarios) };
    },
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const escribir = process.argv.includes('--escribir');
  const lector = leerSituaciones(readFileSync(TWEE, 'utf8'));
  let cambios = 0;
  for (const archivo of readdirSync(CARPETA).filter((f) => f.endsWith('.json'))) {
    const ruta = join(CARPETA, archivo);
    const datos = JSON.parse(readFileSync(ruta, 'utf8'));
    let n = 0;
    const cambiar = (donde: string, campo: string, antes: unknown, despues: unknown) => { console.log(`${donde}.${campo}:\n  - ${antes ?? ''}\n  + ${despues ?? ''}`); n++; };
    for (const s of datos.situaciones) {
      const t = lector.situacion(s.id);
      if (!t) continue;
      if (t.texto && t.texto !== s.texto) { cambiar(s.id, 'texto', s.texto, t.texto); s.texto = t.texto; }
      const escena = t.escena === 'pieza' ? undefined : t.escena;
      if (escena !== s.escena) { cambiar(s.id, 'escena', s.escena, escena); if (escena) s.escena = escena; else delete s.escena; }
      if ((t.nota ?? '') !== (s.nota ?? '')) { cambiar(s.id, 'nota', s.nota, t.nota); if (t.nota) s.nota = t.nota; else delete s.nota; }
      for (const o of s.opciones) {
        const op = lector.opcion(s.id, o.id);
        if (!op) continue;
        if (op.texto && op.texto !== o.texto) { cambiar(`${s.id}/${o.id}`, 'texto', o.texto, op.texto); o.texto = op.texto; }
        if (op.consecuencia !== o.consecuencia) { cambiar(`${s.id}/${o.id}`, 'consecuencia', o.consecuencia, op.consecuencia); if (op.consecuencia) o.consecuencia = op.consecuencia; else delete o.consecuencia; }
        if ((op.nota ?? '') !== (o.nota ?? '')) { cambiar(`${s.id}/${o.id}`, 'nota', o.nota, op.nota); if (op.nota) o.nota = op.nota; else delete o.nota; }
      }
    }
    if (escribir && n) writeFileSync(ruta, JSON.stringify(datos, null, 2) + '\n');
    cambios += n;
  }
  console.log(cambios ? `${cambios} cambio(s)${escribir ? ' guardados' : ' (pasa --escribir para guardarlos)'}` : 'sin cambios');
}
