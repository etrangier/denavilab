// Junta los .twee de src/ en uno solo, con las cajas ya ordenadas en el grafo (posiciones.ts), twine/denavi-prototipo/denavi-life.twee, que es el que se importa en la
// app de Twine (Twine abre una historia por archivo). El archivo juntado no se versiona: se arma con
// `npm run twine:exportar` y se vuelve a partir con `npm run twine:importar` (partir_twee.ts).
// Uso: node twine/juntar_twee.ts
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerTwee } from './twee.ts';
import { posiciones } from './posiciones.ts';

const AQUI = dirname(fileURLToPath(import.meta.url));
export const SRC = join(AQUI, 'denavi-prototipo', 'src');
export const JUNTADO = join(AQUI, 'denavi-prototipo', 'denavi-life.twee');
/** juego.twee primero (trae StoryTitle y StoryData), después los generados en orden. */
export const ORDEN = ['juego.twee', 'situaciones.twee', 'fragmentos.twee', 'escenas.twee', 'lugares.twee', 'retratos.twee'];

/** El texto de src/ tal cual, en orden. */
export function juntarCrudo(src = SRC): string {
  const nombres = readdirSync(src).filter((f) => f.endsWith('.twee'));
  const ordenados = [...ORDEN.filter((n) => nombres.includes(n)), ...nombres.filter((n) => !ORDEN.includes(n)).sort()];
  return ordenados.map((n) => readFileSync(join(src, n), 'utf8').replace(/\n+$/, '') + '\n').join('\n');
}

/** Lo mismo, con la posición de cada caja en el grafo (twine/posiciones.ts) en la cabecera del pasaje, como la escribe Twine. */
export function juntar(src = SRC): string {
  const pasajes = leerTwee(juntarCrudo(src));
  const donde = posiciones(pasajes);
  return pasajes.map((p) => {
    const etiquetas = p.etiquetas.length ? ` [${p.etiquetas.join(' ')}]` : '';
    const meta = donde.has(p.nombre) ? ` {"position":"${donde.get(p.nombre)}","size":"100,100"}` : '';
    return `:: ${p.nombre}${etiquetas}${meta}\n${p.texto}\n`;
  }).join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const texto = juntar();
  writeFileSync(JUNTADO, texto);
  console.log(`${JUNTADO}: ${(texto.match(/^:: /gm) ?? []).length} pasajes`);
}
