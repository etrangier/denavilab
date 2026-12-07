// Fragmentos de texto (DISENO_FRAGMENTOS.md, aprobado por el dueño el 2026-12-07): trozos con nombre que se escriben
// una vez (datos/fragmentos.json, editables en Twine) y se citan con {frag:nombre} desde situaciones, opciones,
// consecuencias y escenas. Se pegan al mostrar, igual que {secuenciar} con tu equipo; el JSON guarda la cita, no el
// texto, así que corregir el fragmento corrige todos los lugares que lo citan. Puro: sin estado ni azar.
export type Fragmento = { id: string; texto: string; nota?: string };

export const CITA = /\{frag:([a-z0-9_]+)\}/g;
/** Lo que se ve si una cita no tiene fragmento: visible a propósito, para que no pase desapercibido. */
export const falta = (id: string) => `⟨falta ${id}⟩`;

/** Ids citados en un texto. */
export const citas = (texto: string): string[] => [...texto.matchAll(CITA)].map((m) => m[1]!);

/**
 * Pega los fragmentos citados. `buscar` devuelve el texto de un fragmento o undefined (el catálogo del mundo, o en
 * Twine el pasaje `frag_<id>` si existe). Si la cita va en medio de una frase (después de algo que no es punto ni salto),
 * baja la primera letra del fragmento; al principio o tras un punto, se pega tal cual. No anida: un fragmento que cite
 * otro queda con la cita visible.
 */
export function conFragmentos(texto: string, buscar: (id: string) => string | undefined): string {
  if (!texto.includes('{frag:')) return texto;
  return texto.replace(CITA, (_todo, id: string, pos: number) => {
    const f = buscar(id);
    if (f === undefined) return falta(id);
    const antes = texto.slice(0, pos).trimEnd();
    const enMedio = antes.length > 0 && !/[.!?:…»")\]]$/.test(antes);
    return enMedio ? f.charAt(0).toLowerCase() + f.slice(1) : f;
  });
}

/** El buscador de un catálogo de fragmentos. */
export const buscadorDe = (fragmentos: Fragmento[] | undefined) => {
  const m = new Map((fragmentos ?? []).map((f) => [f.id, f.texto]));
  return (id: string) => m.get(id);
};
