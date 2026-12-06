// Exporta los retratos (arte/retratos.json) a Twine: un pasaje «Retratos» con una línea «Nombre | ruta» por persona.
// El puente lo lee para poner el retrato en el cuadro de diálogo bajo la escena. Uso: node twine/retratos_a_twee.ts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RETRATOS = join(AQUI, '..', 'arte', 'retratos.json');
const SALIDA = join(AQUI, 'denavi-prototipo', 'src', 'retratos.twee');
type Retrato = { id: string; imagen: string; personas: string[] };
const { retratos } = JSON.parse(readFileSync(RETRATOS, 'utf8')) as { retratos: Retrato[] };

let twee = `:: Retratos [datos]
Quién aparece dibujado en el cuadro de diálogo bajo la escena: una línea por persona, «Nombre | ruta del retrato».
Los nombres son los de \`persona.nombre\` en las situaciones; una persona sin línea sale solo con su nombre y rol.
Se genera desde arte/retratos.json (npm run twine:exportar); los retratos salen de arte/bocetos/retratos.py.

`;
for (const r of retratos) for (const p of r.personas) twee += `${p} | ${r.imagen}\n`;
twee += '\n/* [[Inicio]] */\n';
mkdirSync(dirname(SALIDA), { recursive: true });
writeFileSync(SALIDA, twee);
console.log('escrito', SALIDA, `(${retratos.length} retratos)`);
