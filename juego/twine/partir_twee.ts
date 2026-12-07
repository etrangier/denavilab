// Parte el .twee exportado desde la app de Twine (Historia → Detalles → Exportar como Twee, guardado como
// twine/denavi-prototipo/denavi-life.twee) de vuelta en los cuatro archivos de src/, por etiquetas:
//   situacion / opcion / plantilla → situaciones.twee · escena → escenas.twee · fragmento → fragmentos.twee · lugar → lugares.twee · el resto → juego.twee
// Los hubs van con su familia por nombre (Situaciones, Escenas, Lugares, y Retratos a retratos.twee). Se quitan los metadatos de posición que
// agrega Twine ({"position":..,"size":..}) para que los archivos no cambien por mover cajas en el grafo.
// Uso: node twine/partir_twee.ts [archivo.twee]   (sin archivo: denavi-life.twee; si no existe, no hace nada)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerTwee, type Pasaje } from './twee.ts';
import { JUNTADO, SRC } from './juntar_twee.ts';

const HUBS: Record<string, string> = { Situaciones: 'situaciones.twee', 'Por tipo': 'situaciones.twee', 'Por etapa': 'situaciones.twee', Plantillas: 'situaciones.twee', Fragmentos: 'fragmentos.twee', Escenas: 'escenas.twee', Lugares: 'lugares.twee', Retratos: 'retratos.twee' };
/** Twine exporta el guion y la hoja de estilo con estos nombres; aquí se llaman Puente y Estilos. */
const RENOMBRES: Record<string, string> = { 'Story JavaScript': 'Puente', 'Story Stylesheet': 'Estilos' };

export function destino(p: Pasaje): string {
  if (HUBS[p.nombre] && p.etiquetas.includes('hub')) return HUBS[p.nombre]!;
  if (p.etiquetas.some((e) => e === 'situacion' || e === 'opcion' || e === 'plantilla')) return 'situaciones.twee';
  if (p.etiquetas.includes('escena')) return 'escenas.twee';
  if (p.etiquetas.includes('fragmento')) return 'fragmentos.twee';
  if (p.etiquetas.includes('lugar')) return 'lugares.twee';
  if (p.nombre === 'Retratos' && p.etiquetas.includes('datos')) return 'retratos.twee';
  return 'juego.twee';
}

export function escribirPasaje(p: Pasaje): string {
  const etiquetas = p.etiquetas.length ? ` [${p.etiquetas.join(' ')}]` : '';
  return `:: ${p.nombre}${etiquetas}\n${p.texto}\n`;
}

/** Devuelve el contenido de cada archivo de src/ a partir del twee juntado. */
export function partir(contenido: string): Map<string, string> {
  const grupos = new Map<string, Pasaje[]>();
  for (const p of leerTwee(contenido)) {
    if (RENOMBRES[p.nombre]) p.nombre = RENOMBRES[p.nombre]!;
    const d = destino(p);
    if (!grupos.has(d)) grupos.set(d, []);
    grupos.get(d)!.push(p);
  }
  return new Map([...grupos].map(([archivo, ps]) => [archivo, ps.map(escribirPasaje).join('\n')]));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const archivo = process.argv[2] ?? JUNTADO;
  if (!existsSync(archivo)) { console.log(`no hay ${archivo}: nada que partir`); process.exit(0); }
  const partes = partir(readFileSync(archivo, 'utf8'));
  let cambiados = 0;
  for (const [nombre, texto] of partes) {
    const ruta = join(SRC, nombre);
    const antes = existsSync(ruta) ? readFileSync(ruta, 'utf8') : '';
    if (antes.replace(/\n+$/, '') === texto.replace(/\n+$/, '')) continue; // solo cambió el final de archivo
    writeFileSync(ruta, texto + (antes.endsWith('\n\n') ? '\n' : ''));
    cambiados++; console.log(`${nombre}: actualizado`);
  }
  console.log(cambiados ? `${cambiados} archivo(s) de src/ cambiaron` : 'src/ sin cambios');
}
