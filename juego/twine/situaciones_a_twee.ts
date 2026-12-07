// Exporta las situaciones del motor a Twine: un pasaje por situación (solo el texto que se lee) y un pasaje por
// opción (primera línea: lo que dice la opción; después: la consecuencia). Los números del motor van en
// comentarios /* */, que SugarCube no muestra: en Twine se editan textos, no reglas. El juego compilado
// (twine/construir.ts) lee estos pasajes en tiempo de juego, así que lo que edites aquí es lo que se juega.
// Uso: node twine/situaciones_a_twee.ts   → twine/denavi-prototipo/src/situaciones.twee
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ETAPAS, etiquetasEtapa, tipoDe } from './etiquetas.ts';
import { comentarioNota } from './fragmentos_a_twee.ts';

const AQUI = dirname(fileURLToPath(import.meta.url));
const CARPETA = join(AQUI, '..', 'datos', 'situaciones');
const SALIDA_DIR = join(AQUI, 'denavi-prototipo', 'src');
const SALIDA = join(SALIDA_DIR, 'situaciones.twee');
export const SIN_CONSECUENCIA = '(sin consecuencia escrita todavía)';

type Opcion = { id: string; nota?: string; texto: string; prob?: number; horas?: number; costoPesos?: number; consecuencia?: string; costo?: Record<string, number>; habilidad?: string | null };
type Situacion = { id: string; texto: string; nota?: string; persona?: { nombre: string; rol: string }; opciones: Opcion[]; escena?: string; etapaMin?: number; etapaMax?: number };
const GRUPO_ESCENA = new Map((JSON.parse(readFileSync(join(AQUI, '..', 'arte', 'escenas.json'), 'utf8')) as { escenas: { id: string; grupo: string }[] }).escenas.map((e) => [e.id, e.grupo]));
/** Etiquetas de navegación de una situación: catálogo, etapas y escena tipo (twine/etiquetas.ts). */
export const etiquetasDe = (s: Situacion, catalogo: string) => [catalogo, ...etiquetasEtapa(s), tipoDe(GRUPO_ESCENA.get(s.escena ?? 'pieza') ?? 'Pantalla')];
const NOMBRE_ETAPA: Record<string, string> = { 'etapa-maquetas': 'Maquetas', 'etapa-escena-local': 'Escena local', 'etapa-circuito': 'Circuito emergente', 'etapa-media-jornada': 'Media jornada', 'etapa-vivir': 'Vivir de la música', 'toda-etapa': 'En toda etapa' };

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
Los comentarios /* */ traen los números del motor: son referencia, no se editan aquí. El que empieza por \`nota:\` es tuyo: dice de qué se trata el pasaje y para qué está, y vuelve al JSON al importar. Los trozos que se repiten en varias situaciones se citan con \`{frag:nombre}\` ([[Fragmentos]]). Para que la escena que acompaña a una situación sea otra, cambia \`escena:\` en su primera línea.

`;
const archivos = readdirSync(CARPETA).filter((f) => f.endsWith('.json')).sort();
for (const archivo of archivos) {
  const datos = JSON.parse(readFileSync(join(CARPETA, archivo), 'utf8')) as { nombre: string; situaciones: Situacion[] };
  twee += `''${datos.nombre}'' (${archivo})\n`;
  for (const s of datos.situaciones) twee += `* [[${s.id}]]\n`;
  twee += '\n';
}
twee += 'Otras entradas: [[Por tipo]] (por la escena que acompaña) · [[Por etapa]] · [[Plantillas]] (para escribir una situación nueva) · [[Fragmentos]] (textos que se repiten).\n\n[[Inicio]]\n\n';

// Índices por escena tipo y por etapa: las mismas situaciones, agrupadas para revisarlas juntas.
const todas = archivos.flatMap((archivo) => (JSON.parse(readFileSync(join(CARPETA, archivo), 'utf8')) as { situaciones: Situacion[] }).situaciones.map((s) => ({ s, catalogo: archivo.replace('.json', '') })));
const porEtiqueta = (prefijo: string) => {
  const grupos = new Map<string, string[]>();
  for (const { s, catalogo } of todas) for (const e of etiquetasDe(s, catalogo)) if (e.startsWith(prefijo) || (prefijo === 'etapa-' && e === 'toda-etapa')) grupos.set(e, [...(grupos.get(e) ?? []), s.id]);
  return grupos;
};
twee += `:: Por tipo [hub]\nLas situaciones según la escena que las acompaña (etiqueta \`tipo-…\`): para revisar juntos todos los textos que pasan en el mismo lugar.\n\n`;
for (const [e, ids] of [...porEtiqueta('tipo-')].sort()) twee += `''${e}''\n${ids.map((id) => `* [[${id}]]`).join('\n')}\n\n`;
twee += '[[Situaciones]]\n\n';
twee += `:: Por etapa [hub]\nLas situaciones según la etapa de la carrera en que pueden salir (etiqueta \`etapa-…\`). Una situación puede estar en varias.\n\n`;
const ordenEtapas = [...ETAPAS.map((e) => `etapa-${e}`), 'toda-etapa'];
const pe = porEtiqueta('etapa-');
for (const e of ordenEtapas) if (pe.has(e)) twee += `''${NOMBRE_ETAPA[e]}'' (${e})\n${pe.get(e)!.map((id) => `* [[${id}]]`).join('\n')}\n\n`;
twee += '[[Situaciones]]\n\n';

for (const archivo of archivos) {
  const datos = JSON.parse(readFileSync(join(CARPETA, archivo), 'utf8')) as { situaciones: Situacion[] };
  for (const s of datos.situaciones) {
    const etiquetas = etiquetasDe(s, archivo.replace('.json', ''));
    twee += `:: ${s.id} [situacion ${etiquetas.join(' ')}]\n${comentarioNota(s.nota)}`;
    twee += `/* ${s.persona ? `${s.persona.nombre}, ${s.persona.rol}` : 'sin persona'} · escena: ${s.escena ?? 'pieza'} */\n`;
    twee += `${s.texto}\n\n`;
    twee += `/* opciones: ${s.opciones.map((o) => `[[${s.id}/${o.id}]]`).join(' ')} · [[Situaciones]] */\n\n`;
    for (const o of s.opciones) {
      twee += `:: ${s.id}/${o.id} [opcion ${etiquetas.join(' ')}]\n${comentarioNota(o.nota)}${o.texto}\n${nota(o)}\n${o.consecuencia ?? SIN_CONSECUENCIA}\n\n/* [[${s.id}]] */\n\n`;
    }
  }
}

// Plantillas: la forma que necesita el motor para una situación nueva escrita desde Twine. Se copian, se renombran y
// se rellenan; después hay que pasarlas al JSON con sus reglas y su test (los importadores no crean situaciones).
twee += `:: Plantillas [hub]
Para escribir una situación nueva desde Twine: copia la plantilla que más se parezca (y sus cuatro opciones), cámbiale el nombre por el id nuevo (minúsculas y guiones bajos; las opciones se llaman \`id/opcion\`), rellena los textos y deja los comentarios /* */ con los números que propones. Nada de esto entra al juego solo: al importar, Claude la pasa al JSON con sus reglas y su test.

* [[plantilla_en_vivo]]: tocar en vivo (un set con el sampler, un bar, un café)
* [[plantilla_persona]]: un encuentro con alguien de tu red (entra o vuelve a tu red si sale bien)
* [[plantilla_momento]]: un momento sin mucha apuesta (escuchar, descansar, crear)

[[Situaciones]]

`;
type Plantilla = { id: string; persona: string; escena: string; texto: string; etiquetas: string; opciones: [string, string, string][] };
const PLANTILLAS: Plantilla[] = [
  { id: 'plantilla_en_vivo', persona: 'Nombre de pila, quién es (o el lugar, si no es una persona)', escena: 'escena_55', etiquetas: 'etapa-maquetas tipo-en-vivo',
    texto: 'Dónde estás, quién te lo ofrece y qué te propone, en tres o cuatro frases. Nombra tu equipo con {samplear} o {en_vivo}: el juego lo cambia por el tuyo.',
    opciones: [['tocar', 'Lo que haces si te lanzas (pide tocar en vivo)', '55% de éxito, 4 h, salud -1, oficio: directo, pide: en_vivo, estilo: Lo-fi, si sale bien: contactos +1, si falla: credibilidad -1'],
      ['prudente', 'La versión más segura de lo mismo', '65% de éxito, 3 h, oficio: difusion, si sale bien: contactos +1'],
      ['negociar', 'Pides algo a cambio (plata, otra fecha, otro trato)', '40% de éxito, oficio: difusion, si sale bien: credibilidad +1, si falla: contactos -1'],
      ['no', 'No vas, con una razón que se lea', '90% de éxito, sin oficio, si sale bien: salud +1']] },
  { id: 'plantilla_persona', persona: 'Nombre de pila, su relación contigo · id de la persona en tu red', escena: 'escena_30', etiquetas: 'toda-etapa tipo-relaciones',
    texto: 'Qué pasa con esa persona y qué te pide o te ofrece. Si sale bien y no era de tu red, entra a ella.',
    opciones: [['escuchar', 'Le dedicas tiempo', '70% de éxito, 3 h, sin oficio, si sale bien: vinculos +1'],
      ['ayudar', 'Haces algo concreto por ella', '60% de éxito, 4 h, costo caja -1 o pesos, si sale bien: vinculos +1, credibilidad +1'],
      ['proponer', 'Le propones algo de música', '50% de éxito, oficio: difusion, si sale bien: contactos +1'],
      ['postergar', 'Lo dejas para después', '90% de éxito, sin oficio, costo vinculos -1']] },
  { id: 'plantilla_momento', persona: 'El lugar o el objeto (institución: no entra a la red)', escena: 'escena_48', etiquetas: 'toda-etapa tipo-practicar',
    texto: 'Una noche o una tarde sin nada que entregar. Qué hay delante y qué eliges hacer con ese rato.',
    opciones: [['escuchar', 'Escuchas algo con atención (lleva estilo)', '75% de éxito, 3 h, sin oficio, estilo: Ambient, si sale bien: motivacion +1'],
      ['practicar', 'Practicas algo concreto', '65% de éxito, 3 h, oficio: produccion, si sale bien: motivacion +1'],
      ['crear', 'Empiezas o terminas algo tuyo', '55% de éxito, 4 h, oficio: produccion, si sale bien: credibilidad +1'],
      ['dormir', 'Descansas', '90% de éxito, sin oficio, si sale bien: salud +1']] },
];
for (const p of PLANTILLAS) {
  twee += `:: ${p.id} [plantilla ${p.etiquetas}]\n/* nota: de qué se trata esta situación y para qué está (esta línea vuelve al JSON) */\n/* ${p.persona} · escena: ${p.escena} */\n${p.texto}\n\n/* opciones: ${p.opciones.map(([o]) => `[[${p.id}/${o}]]`).join(' ')} · [[Plantillas]] */\n\n`;
  for (const [o, texto, regla] of p.opciones) twee += `:: ${p.id}/${o} [plantilla]\n${texto}\n/* ${regla} */\nLo que pasa después, en una o dos frases (la consecuencia).\n\n/* [[${p.id}]] */\n\n`;
}
mkdirSync(SALIDA_DIR, { recursive: true });
writeFileSync(SALIDA, twee);
console.log('escrito', SALIDA);
