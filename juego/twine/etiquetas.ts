// Etiquetas que ordenan la historia en la app de Twine (pedido del dueño, 2026-12-07: «estructurar el Twine en colores y
// escenas tipo para facilitar la edición de textos»). Son navegación: colorean y filtran cajas en el grafo. Las reglas
// siguen en el JSON y los importadores no las leen.
//
// - Familia (con color en StoryData → tag-colors): situacion (verde), opcion (azul), escena (morado), lugar (amarillo),
//   hub (naranjo), plantilla (rojo), fragmento (naranjo, como los hubs: Twine solo trae seis colores).
// - Catálogo: provisional, escalera, etapas, momentos, restoranes (el nombre del archivo JSON).
// - Etapa en que puede salir una situación: etapa-maquetas, etapa-escena-local, etapa-circuito, etapa-media-jornada,
//   etapa-vivir; «toda-etapa» si sale en todas.
// - Escena tipo: tipo-<corto> según el grupo de la escena que acompaña a la situación (y en la escena misma).
export const COLORES: Record<string, string> = {
  situacion: 'green', opcion: 'blue', escena: 'purple', lugar: 'yellow', hub: 'orange', plantilla: 'red',
  fragmento: 'orange', // Twine 2.6 trae seis colores y están tomados: comparte el de los hubs y se filtra por la etiqueta
};

/** Grupo de arte/escenas.json → etiqueta corta. */
export const TIPOS: Record<string, string> = {
  'Pantalla': 'pantalla', 'Tocar y practicar': 'practicar', 'Aprender de verdad': 'aprender', 'Crear': 'crear',
  'Convocatorias y escenario': 'convocatorias', 'Plata y horas': 'plata', 'Relaciones': 'relaciones',
  'Salud y descanso': 'salud', 'Sampledelia': 'sampledelia', 'Tocar en vivo: público y lugares': 'en-vivo',
};
export const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const tipoDe = (grupo: string) => `tipo-${TIPOS[grupo] ?? slug(grupo)}`;

export const ETAPAS = ['maquetas', 'escena-local', 'circuito', 'media-jornada', 'vivir'] as const;
/** Etiquetas de etapa de una situación: una por etapa en que puede salir, o «toda-etapa». */
export function etiquetasEtapa(s: { etapaMin?: number; etapaMax?: number }): string[] {
  const min = s.etapaMin ?? 0, max = Math.min(s.etapaMax ?? 99, ETAPAS.length - 1);
  if (min === 0 && max === ETAPAS.length - 1) return ['toda-etapa'];
  return ETAPAS.slice(min, max + 1).map((e) => `etapa-${e}`);
}
