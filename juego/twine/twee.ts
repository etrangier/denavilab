// Lector mínimo de Twee 3: ":: Nombre [etiquetas] {meta}" y su texto. Lo usan el compilador y los importadores.
export type Pasaje = { nombre: string; etiquetas: string[]; texto: string; meta?: Record<string, unknown> };
export function leerTwee(contenido: string): Pasaje[] {
  const pasajes: Pasaje[] = [];
  for (const bloque of contenido.split(/^(?=:: )/m)) {
    if (!bloque.startsWith(':: ')) continue;
    const salto = bloque.indexOf('\n');
    const cabecera = (salto < 0 ? bloque : bloque.slice(0, salto)).slice(3);
    const texto = salto < 0 ? '' : bloque.slice(salto + 1).replace(/\n+$/, '');
    const m = /^(.*?)(?:\s*\[([^\]]*)\])?(?:\s*(\{.*\}))?\s*$/.exec(cabecera)!;
    const meta = m[3] ? (JSON.parse(m[3]) as Record<string, unknown>) : undefined;
    pasajes.push({ nombre: m[1]!.trim(), etiquetas: m[2] ? m[2].split(/\s+/).filter(Boolean) : [], texto, ...(meta ? { meta } : {}) });
  }
  return pasajes;
}
