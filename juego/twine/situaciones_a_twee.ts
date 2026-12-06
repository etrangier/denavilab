// Exporta las situaciones del motor a un archivo .twee para prototipar textos en Twine.
// Cada situación es un pasaje; cada opción, un enlace a un pasaje hijo con su consecuencia.
// Los números del motor (prob, costos, horas) van como nota al pie: en Twine se editan textos, no reglas.
// Uso: node twine/situaciones_a_twee.ts   → twine/denavi-prototipo/src/situaciones.twee
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const CARPETA = join(AQUI, '..', 'datos', 'situaciones');
const SALIDA_DIR = join(AQUI, 'denavi-prototipo', 'src');
const SALIDA = join(SALIDA_DIR, 'situaciones.twee');

type Opcion = { id: string; texto: string; prob?: number; horas?: number; costoPesos?: number; consecuencia?: string; costo?: Record<string, number> };
type Situacion = { id: string; texto: string; persona?: { nombre: string; rol: string }; opciones: Opcion[] };

const nota = (o: Opcion) => {
  const partes: string[] = [];
  if (o.prob != null) partes.push(`${o.prob}% de éxito`);
  if (o.horas) partes.push(`${o.horas} h`);
  if (o.costoPesos) partes.push(`$${o.costoPesos.toLocaleString('es-CL')}`);
  if (o.costo) for (const [k, v] of Object.entries(o.costo)) partes.push(`${k} ${v > 0 ? '+' : ''}${v}`);
  return partes.length ? `//(${partes.join(', ')})//` : '';
};

let twee = `:: StoryTitle
Denavi: Life — prototipo de escenas

:: StoryData
{
  "ifid": "7B2E6D3A-1C7E-4F4B-9B6D-0DE1AB100001",
  "format": "SugarCube",
  "format-version": "2.37.3",
  "start": "Inicio",
  "zoom": 0.6
}

:: StoryInit [script]
/* Variables de prueba; en el juego real las lleva el motor. */
State.variables.pesos = 180000; State.variables.salud = 6; State.variables.motivacion = 6;

:: Inicio [hub]
Prototipo de textos de Denavi: Life. Cada enlace es una situación del catálogo; sus opciones llevan a lo que pasa después.
Los números entre paréntesis vienen del motor y son solo referencia: aquí se editan los textos.

`;

const archivos = readdirSync(CARPETA).filter(f => f.endsWith('.json'));
for (const archivo of archivos) {
  const datos = JSON.parse(readFileSync(join(CARPETA, archivo), 'utf8')) as { nombre: string; situaciones: Situacion[] };
  twee += `''${datos.nombre}'' (${archivo})\n`;
  for (const s of datos.situaciones) twee += `* [[${s.id}]]\n`;
  twee += '\n';
}

for (const archivo of archivos) {
  const datos = JSON.parse(readFileSync(join(CARPETA, archivo), 'utf8')) as { situaciones: Situacion[] };
  for (const s of datos.situaciones) {
    twee += `:: ${s.id} [situacion ${archivo.replace('.json', '')}]\n`;
    if (s.persona) twee += `''${s.persona.nombre}'', ${s.persona.rol}\n\n`;
    twee += `${s.texto}\n\n`;
    for (const o of s.opciones) twee += `> [[${o.texto}->${s.id}/${o.id}]] ${nota(o)}\n`;
    twee += `\n[[Volver al inicio->Inicio]]\n\n`;
    for (const o of s.opciones) {
      twee += `:: ${s.id}/${o.id} [opcion]\n`;
      twee += `${o.consecuencia ?? '(sin consecuencia escrita todavía)'}\n\n[[Volver->${s.id}]] · [[Inicio]]\n\n`;
    }
  }
}
mkdirSync(SALIDA_DIR, { recursive: true });
writeFileSync(SALIDA, twee);
console.log('escrito', SALIDA);
