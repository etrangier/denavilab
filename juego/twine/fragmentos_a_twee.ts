// Exporta los fragmentos de texto (datos/fragmentos.json, DISENO_FRAGMENTOS.md) a Twine: un hub «Fragmentos» con
// cuántos textos cita cada uno, y un pasaje frag_<id> por fragmento con su nota como comentario y su texto.
// Uso: node twine/fragmentos_a_twee.ts   → twine/denavi-prototipo/src/fragmentos.twee
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { citas } from '../motor/texto.ts';

const AQUI = dirname(fileURLToPath(import.meta.url));
const FRAGMENTOS = join(AQUI, '..', 'datos', 'fragmentos.json');
const SITUACIONES = join(AQUI, '..', 'datos', 'situaciones');
const SALIDA = join(AQUI, 'denavi-prototipo', 'src', 'fragmentos.twee');
type Fragmento = { id: string; texto: string; nota?: string };

/** La nota del autor como comentario de bloque, en la primera línea del pasaje (SugarCube no la muestra). */
export const comentarioNota = (nota: string | undefined) => (nota ? `/* nota: ${nota} */\n` : '');

const { fragmentos } = JSON.parse(readFileSync(FRAGMENTOS, 'utf8')) as { fragmentos: Fragmento[] };
// Quién cita a quién, para que el hub diga cuántos textos cambian al editar cada fragmento.
const usos = new Map<string, string[]>();
for (const a of readdirSync(SITUACIONES).filter((f) => f.endsWith('.json')).sort()) {
  const { situaciones } = JSON.parse(readFileSync(join(SITUACIONES, a), 'utf8')) as { situaciones: { id: string; texto: string; opciones: { id: string; texto: string; consecuencia?: string }[] }[] };
  for (const s of situaciones) {
    for (const c of citas(s.texto)) usos.set(c, [...(usos.get(c) ?? []), s.id]);
    for (const o of s.opciones) for (const c of citas(`${o.texto} ${o.consecuencia ?? ''}`)) usos.set(c, [...(usos.get(c) ?? []), `${s.id}/${o.id}`]);
  }
}

let twee = `:: Fragmentos [hub]
Trozos de texto que se escriben una vez y se leen en varias situaciones (DISENO_FRAGMENTOS.md). Se citan con \`{frag:nombre}\` en cualquier situación, opción, consecuencia o escena; el juego los pega al mostrar, igual que \`{secuenciar}\` con tu equipo. Corregir un fragmento corrige todos los textos que lo citan.
Para uno nuevo: crea un pasaje \`frag_nombre\` con la etiqueta \`fragmento\`, escribe la nota en la primera línea como \`/* nota: … */\` y el texto debajo; al importar entra solo al catálogo.

`;
for (const f of fragmentos) {
  const u = usos.get(f.id) ?? [];
  twee += `* [[frag_${f.id}]] (${u.length} ${u.length === 1 ? 'texto' : 'textos'})${u.length ? `: ${u.join(', ')}` : ''}\n`;
}
twee += '\n[[Situaciones]]\n\n';
for (const f of fragmentos) twee += `:: frag_${f.id} [fragmento]\n${comentarioNota(f.nota)}${f.texto}\n\n/* [[Fragmentos]] */\n\n`;
mkdirSync(dirname(SALIDA), { recursive: true });
writeFileSync(SALIDA, twee);
console.log('escrito', SALIDA, `(${fragmentos.length} fragmentos)`);
