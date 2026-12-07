// Trae de vuelta a datos/fragmentos.json lo editado en Twine: el texto y la nota de cada pasaje frag_<id>, y los
// fragmentos nuevos (un pasaje frag_<id> con la etiqueta fragmento que el catálogo no tenía). Es texto, no regla:
// por eso un fragmento nuevo sí entra solo. Uso: node twine/twee_a_fragmentos.ts [--escribir]
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerTwee } from './twee.ts';
import { partir, notaDe } from './twee_a_situaciones.ts';

const AQUI = dirname(fileURLToPath(import.meta.url));
const FRAGMENTOS = join(AQUI, '..', 'datos', 'fragmentos.json');
const TWEE = join(AQUI, 'denavi-prototipo', 'src', 'fragmentos.twee');
type Fragmento = { id: string; texto: string; nota?: string };

/** Los fragmentos tal como están en el twee: id (sin «frag_»), texto y nota. */
export function leerFragmentos(twee: string): Fragmento[] {
  return leerTwee(twee).filter((p) => p.etiquetas.includes('fragmento') && p.nombre.startsWith('frag_')).map((p) => {
    const { comentarios, lineas } = partir(p.texto);
    const nota = notaDe(comentarios);
    return { id: p.nombre.slice(5), texto: lineas.join('\n').trim(), ...(nota ? { nota } : {}) };
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const escribir = process.argv.includes('--escribir');
  const datos = JSON.parse(readFileSync(FRAGMENTOS, 'utf8')) as { _nota: string; fragmentos: Fragmento[] };
  let n = 0;
  const cambiar = (donde: string, campo: string, antes: unknown, despues: unknown) => { console.log(`${donde}.${campo}:\n  - ${antes ?? ''}\n  + ${despues ?? ''}`); n++; };
  for (const t of leerFragmentos(readFileSync(TWEE, 'utf8'))) {
    if (!/^[a-z0-9_]+$/.test(t.id)) { console.log(`frag_${t.id}: id inválido (minúsculas, números y guiones bajos); no se importa`); continue; }
    if (!t.texto) continue;
    const f = datos.fragmentos.find((x) => x.id === t.id);
    if (!f) { console.log(`frag_${t.id}: fragmento nuevo`); datos.fragmentos.push(t); n++; continue; }
    if (t.texto !== f.texto) { cambiar(t.id, 'texto', f.texto, t.texto); f.texto = t.texto; }
    if ((t.nota ?? '') !== (f.nota ?? '')) { cambiar(t.id, 'nota', f.nota, t.nota); if (t.nota) f.nota = t.nota; else delete f.nota; }
  }
  if (escribir && n) writeFileSync(FRAGMENTOS, JSON.stringify(datos, null, 2) + '\n');
  console.log(n ? `${n} cambio(s)${escribir ? ' guardados' : ' (pasa --escribir para guardarlos)'}` : 'sin cambios');
}
