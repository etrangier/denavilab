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

/** Las líneas de comentario de un pasaje (`/* … *\/` enteras en una línea): el juego no las muestra y el editor local no las toca. */
export function esComentario(linea: string): boolean {
  const t = linea.trim();
  return t.startsWith('/*') && t.endsWith('*/');
}

/** El texto de un pasaje sin sus líneas de comentario (lo que el juego muestra y lo que el editor local deja cambiar). */
export function sinComentarios(texto: string): string {
  return texto.split('\n').filter((l) => !esComentario(l)).join('\n').trim();
}

/** Cambia el texto visible de un pasaje y deja cada comentario donde estaba: antes de la misma línea de texto que antes
 * (la nota y la escena arriba, «50% de éxito» tras la primera línea de una opción, el enlace al final). */
export function conTextoNuevo(original: string, nuevo: string): string {
  const comentarios: [number, string, number][] = [];   // [cuántas líneas de texto van antes, el comentario, líneas en blanco antes]
  let n = 0, blancos = 0;
  for (const l of original.split('\n')) {
    if (esComentario(l)) { comentarios.push([n, l, blancos]); blancos = 0; }
    else if (l.trim()) { n++; blancos = 0; }
    else blancos++;
  }
  const lineas = nuevo.replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n');
  const total = lineas.filter((l) => l.trim()).length;
  const salida: string[] = [];
  let vistas = 0;
  const pendientes = comentarios.map(([k, l, b]): [number, string, number] => [k === n ? Infinity : k, l, b]);   // lo que iba al final sigue al final
  const vaciar = (hasta: number) => {
    while (pendientes.length && Math.min(pendientes[0]![0], total) <= hasta) {
      const [, linea, b] = pendientes.shift()!;
      for (let k = 0; k < b; k++) salida.push('');
      salida.push(linea);
    }
  };
  vaciar(0);
  for (const l of lineas) {
    salida.push(l);
    if (l.trim()) { vistas++; vaciar(vistas); }
  }
  vaciar(Infinity);
  return salida.join('\n');
}


/** Reemplaza el texto visible del pasaje `nombre` dentro de un archivo .twee; null si el pasaje no está. */
export function reemplazarPasaje(contenido: string, nombre: string, nuevo: string): string | null {
  const bloques = contenido.split(/^(?=:: )/m);
  let hallado = false;
  const salida = bloques.map((b) => {
    if (!b.startsWith(':: ')) return b;
    const salto = b.indexOf('\n');
    const cabecera = (salto < 0 ? b : b.slice(0, salto)).slice(3);
    const m = /^(.*?)(?:\s*\[([^\]]*)\])?(?:\s*(\{.*\}))?\s*$/.exec(cabecera)!;
    if (m[1]!.trim() !== nombre) return b;
    hallado = true;
    const cuerpo = salto < 0 ? '' : b.slice(salto + 1);
    const cola = /\n*$/.exec(cuerpo)![0];
    return b.slice(0, salto + 1) + conTextoNuevo(cuerpo.replace(/\n+$/, ''), nuevo) + (cola || '\n');
  });
  return hallado ? salida.join('') : null;
}
