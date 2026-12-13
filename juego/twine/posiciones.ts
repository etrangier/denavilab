// Posiciones de las cajas en el grafo de la app de Twine (pedido del dueño, 2026-12-07): el archivo que se importa
// (denavi-life.twee) llega ordenado por familias, en vez de que Twine reparta las cajas como le toque. Solo vive en
// el archivo juntado: partir_twee.ts las descarta al importar, así que mover cajas en Twine no cambia nada en src/.
//
// Fila de arriba: las pantallas del juego y los hubs. Debajo, una columna por catálogo de situaciones (provisional,
// escalera, etapas, momentos, restoranes, plantillas): cada situación en su fila con sus cuatro opciones a la derecha.
// Después, la columna de fragmentos; a la derecha de todo, las escenas por tipo (seis por fila) y, debajo, los lugares.
import type { Pasaje } from './twee.ts';

export const PASO = 125;           // caja de 100 más la reja de 25 de Twine
const ORIGEN = 25;
const ANCHO_CATALOGO = 6 * PASO;   // situación + 4 opciones + una columna de aire
const POR_FILA = 6;                // escenas y lugares por fila
export const CATALOGOS = ['provisional', 'escalera', 'etapas', 'momentos', 'restoranes', 'plantilla'];
const PANTALLAS = ['Portada', 'Inicio', 'Prólogo', 'Ronda', 'Resultado', 'Semana', 'Fin', 'Créditos', 'Situaciones', 'Por tipo', 'Por etapa', 'Plantillas', 'Fragmentos', 'Palabras del oficio', 'Escenas', 'Lugares', 'Retratos'];

const pos = (col: number, fila: number) => `${ORIGEN + col * PASO},${ORIGEN + fila * PASO}`;

/** Nombre de pasaje → "x,y". Los pasajes que no caben en ninguna familia quedan sin posición. */
export function posiciones(pasajes: Pasaje[]): Map<string, string> {
  const m = new Map<string, string>();
  const nombres = new Set(pasajes.map((p) => p.nombre));
  PANTALLAS.filter((n) => nombres.has(n)).forEach((n, i) => m.set(n, pos(i, 0)));
  // El glosario de estilos cuelga bajo «Palabras del oficio».
  if (nombres.has('Estilos de música') && m.has('Palabras del oficio')) m.set('Estilos de música', pos(PANTALLAS.indexOf('Palabras del oficio'), 1));
  const esPlantilla = (p: Pasaje) => p.etiquetas.includes('plantilla');
  // Situaciones por catálogo, con sus opciones a la derecha.
  CATALOGOS.forEach((cat, c) => {
    const col0 = (c * ANCHO_CATALOGO) / PASO;
    const sits = pasajes.filter((p) => (cat === 'plantilla' ? esPlantilla(p) && !p.nombre.includes('/') : p.etiquetas.includes('situacion') && p.etiquetas.includes(cat)));
    sits.forEach((s, fila) => {
      m.set(s.nombre, pos(col0, fila + 2));
      pasajes.filter((o) => o.nombre.startsWith(`${s.nombre}/`)).forEach((o, k) => m.set(o.nombre, pos(col0 + 1 + k, fila + 2)));
    });
  });
  // Los fragmentos, en una columna después de las plantillas.
  const colFragmentos = (CATALOGOS.length * ANCHO_CATALOGO) / PASO;
  pasajes.filter((p) => p.etiquetas.includes('fragmento')).forEach((p, i) => m.set(p.nombre, pos(colFragmentos, i + 2)));
  // Escenas por tipo, a la derecha; los lugares debajo.
  const colEscenas = colFragmentos + 2;
  let fila = 2;
  const porGrupo = (familia: string) => {
    const lista = pasajes.filter((p) => p.etiquetas.includes(familia));
    const grupos = [...new Set(lista.map((p) => p.etiquetas.find((e) => e !== familia) ?? ''))];
    for (const g of grupos) {
      const del = lista.filter((p) => (p.etiquetas.find((e) => e !== familia) ?? '') === g);
      del.forEach((p, i) => m.set(p.nombre, pos(colEscenas + (i % POR_FILA), fila + Math.floor(i / POR_FILA))));
      fila += Math.ceil(del.length / POR_FILA) + 1;
    }
  };
  porGrupo('escena');
  fila += 1;
  porGrupo('lugar');
  return m;
}
