// Exporta las situaciones del motor a Twine: un pasaje por situación (solo el texto que se lee) y un pasaje por
// opción (primera línea: lo que dice la opción; después: la consecuencia). Los números del motor van en
// comentarios /* */, que SugarCube no muestra: en Twine se editan textos, no reglas. El juego compilado
// (twine/construir.ts) lee estos pasajes en tiempo de juego, así que lo que edites aquí es lo que se juega.
// Uso: node twine/situaciones_a_twee.ts   → twine/denavi-prototipo/src/situaciones.twee
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const CARPETA = join(AQUI, '..', 'datos', 'situaciones');
const SALIDA_DIR = join(AQUI, 'denavi-prototipo', 'src');
const SALIDA = join(SALIDA_DIR, 'situaciones.twee');
export const SIN_CONSECUENCIA = '(sin consecuencia escrita todavía)';

type Opcion = { id: string; texto: string; prob?: number; horas?: number; costoPesos?: number; consecuencia?: string; costo?: Record<string, number>; habilidad?: string | null };
type Situacion = { id: string; texto: string; persona?: { nombre: string; rol: string }; opciones: Opcion[]; escena?: string };

const nota = (o: Opcion) => {
  const partes: string[] = [];
  if (o.prob != null) partes.push(`${o.prob}% de éxito`);
  if (o.horas) partes.push(`${o.horas} h`);
  if (o.costoPesos) partes.push(`$${o.costoPesos.toLocaleString('es-CL')}`);
  if (o.costo) for (const [k, v] of Object.entries(o.costo)) partes.push(`${k} ${v > 0 ? '+' : ''}${v}`);
  partes.push(o.habilidad ? `oficio: ${o.habilidad}` : 'sin oficio');
  return `/* ${partes.join(', ')} */`;
};

let twee = `:: Situaciones [hub]
Las situaciones del catálogo. Cada pasaje es lo que se lee en el juego; cada opción tiene su pasaje con lo que dice y lo que pasa después.
Los comentarios /* */ traen los números del motor: son referencia, no se editan aquí. Para que la escena que acompaña a una situación sea otra, cambia \`escena:\` en su primera línea.

`;
const archivos = readdirSync(CARPETA).filter((f) => f.endsWith('.json')).sort();
for (const archivo of archivos) {
  const datos = JSON.parse(readFileSync(join(CARPETA, archivo), 'utf8')) as { nombre: string; situaciones: Situacion[] };
  twee += `''${datos.nombre}'' (${archivo})\n`;
  for (const s of datos.situaciones) twee += `* [[${s.id}]]\n`;
  twee += '\n';
}
twee += '[[Inicio]]\n\n';
for (const archivo of archivos) {
  const datos = JSON.parse(readFileSync(join(CARPETA, archivo), 'utf8')) as { situaciones: Situacion[] };
  for (const s of datos.situaciones) {
    twee += `:: ${s.id} [situacion ${archivo.replace('.json', '')}]\n`;
    twee += `/* ${s.persona ? `${s.persona.nombre}, ${s.persona.rol}` : 'sin persona'} · escena: ${s.escena ?? 'pieza'} */\n`;
    twee += `${s.texto}\n\n`;
    twee += `/* opciones: ${s.opciones.map((o) => `[[${s.id}/${o.id}]]`).join(' ')} · [[Situaciones]] */\n\n`;
    for (const o of s.opciones) {
      twee += `:: ${s.id}/${o.id} [opcion]\n${o.texto}\n${nota(o)}\n${o.consecuencia ?? SIN_CONSECUENCIA}\n\n/* [[${s.id}]] */\n\n`;
    }
  }
}
mkdirSync(SALIDA_DIR, { recursive: true });
writeFileSync(SALIDA, twee);
console.log('escrito', SALIDA);
