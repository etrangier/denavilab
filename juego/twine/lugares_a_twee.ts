// Exporta los lugares de sampledelia (datos/sampledelia/lugares.json) a Twine: un pasaje por lugar con
// "nombre:" y el texto que se lee al volver. Los números van en comentario. Uso: node twine/lugares_a_twee.ts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const LUGARES = join(AQUI, '..', 'datos', 'sampledelia', 'lugares.json');
const SALIDA = join(AQUI, 'denavi-prototipo', 'src', 'lugares.twee');
type Lugar = { id: string; tipo: string; nombre: string; texto: string; horas: number; pesos?: number; discos?: number; comercial?: boolean; prestado?: boolean; estilos: string[] };
const { lugares } = JSON.parse(readFileSync(LUGARES, 'utf8')) as { lugares: Lugar[] };

let twee = `:: Lugares [hub]
Sampledelia: a dónde sales a buscar discos y dónde grabas afuera. En cada pasaje se edita el nombre (\`nombre:\`) y el texto
que se lee al volver; horas, pesos y estilos siguen en datos/sampledelia/lugares.json.

`;
for (const tipo of ['buscar', 'grabar']) {
  twee += `''${tipo === 'buscar' ? 'Buscar discos' : 'Grabar afuera'}''\n`;
  for (const l of lugares.filter((x) => x.tipo === tipo)) twee += `* [[lugar_${l.id}]]\n`;
  twee += '\n';
}
twee += '[[Inicio]]\n\n';
for (const l of lugares) {
  const nota = [`${l.horas} h`, l.pesos ? `$${l.pesos.toLocaleString('es-CL')}` : '', l.discos ? `${l.discos} discos` : '', l.comercial ? 'comercial' : '', l.prestado ? 'prestado' : '', `estilos: ${l.estilos.join(', ')}`].filter(Boolean).join(', ');
  twee += `:: lugar_${l.id} [lugar ${l.tipo}]\nnombre: ${l.nombre}\n/* ${nota} */\n${l.texto}\n\n/* [[Lugares]] */\n\n`;
}
mkdirSync(dirname(SALIDA), { recursive: true });
writeFileSync(SALIDA, twee);
console.log('escrito', SALIDA, `(${lugares.length} lugares)`);
