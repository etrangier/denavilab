// Exporta el catálogo de escenas (arte/escenas.json) a Twine: un pasaje por escena con título, imagen, música y
// notas como líneas "campo: valor", y el texto de la escena debajo. Uso: node twine/escenas_a_twee.ts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ESCENAS = join(AQUI, '..', 'arte', 'escenas.json');
const SALIDA = join(AQUI, 'denavi-prototipo', 'src', 'escenas.twee');
type Escena = { id: string; numero: number; grupo: string; titulo: string; texto: string; imagen: string | null; musica: string | null; notas: string; variantes?: Record<string, string> };
const { escenas } = JSON.parse(readFileSync(ESCENAS, 'utf8')) as { escenas: Escena[] };
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let twee = `:: Escenas [hub]
Las escenas del juego (arte/ESCENAS.md como datos). En cada pasaje puedes cambiar el título, el texto, las notas y la música
(\`musica: arte/musica/tu-pista.mp3\`, ver arte/musica/README.md). La imagen la pone el arte cuando la escena está dibujada.

`;
const grupos = [...new Set(escenas.map((e) => e.grupo))];
for (const g of grupos) {
  twee += `''${g}''\n`;
  for (const e of escenas.filter((x) => x.grupo === g)) twee += `* [[${e.id}]]${e.imagen ? ' ✓' : ''}\n`;
  twee += '\n';
}
twee += '[[Inicio]]\n\n';
for (const e of escenas) {
  twee += `:: ${e.id} [escena ${slug(e.grupo)}]\n`;
  const variantes = e.variantes ? `variantes: ${Object.entries(e.variantes).map(([k, v]) => `${k}=${v}`).join('; ')}\n` : '';
  twee += `título: ${e.titulo}\nimagen: ${e.imagen ?? ''}\nmusica: ${e.musica ?? ''}\n${variantes}notas: ${e.notas}\n\n${e.texto}\n\n/* [[Escenas]] */\n\n`;
}
mkdirSync(dirname(SALIDA), { recursive: true });
writeFileSync(SALIDA, twee);
console.log('escrito', SALIDA, `(${escenas.length} escenas)`);
