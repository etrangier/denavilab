// Azar con semilla, sin estado oculto: cada tirada recibe el estado del generador
// y devuelve uno nuevo. Con la misma semilla sale siempre la misma secuencia.
// Generador: sfc32 (rápido, 128 bits de estado). Semilla: hash cyrb128 del texto.

export type EstadoAzar = readonly [number, number, number, number];

/** Convierte cualquier texto en los 128 bits iniciales del generador. */
export function semillaDesdeTexto(texto: string): EstadoAzar {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < texto.length; i++) {
    const k = texto.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  let estado: EstadoAzar = [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
  // Calentar el generador para alejarse de la semilla.
  for (let i = 0; i < 15; i++) estado = siguiente(estado).estado;
  return estado;
}

/** Un número entero de 32 bits sin signo y el nuevo estado. */
export function siguiente(e: EstadoAzar): { valor: number; estado: EstadoAzar } {
  let [a, b, c, d] = e;
  a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
  const t = (a + b) | 0;
  a = b ^ (b >>> 9);
  b = (c + (c << 3)) | 0;
  c = (c << 21) | (c >>> 11);
  d = (d + 1) | 0;
  const r = (t + d) | 0;
  c = (c + r) | 0;
  return { valor: r >>> 0, estado: [a >>> 0, b >>> 0, c >>> 0, d >>> 0] };
}

/** Entero uniforme entre 1 y `caras`, ambos incluidos (sin sesgo de módulo). */
export function tirarDado(e: EstadoAzar, caras: number): { valor: number; estado: EstadoAzar } {
  const limite = Math.floor(0x100000000 / caras) * caras;
  let estado = e;
  for (;;) {
    const s = siguiente(estado);
    estado = s.estado;
    if (s.valor < limite) return { valor: (s.valor % caras) + 1, estado };
  }
}

export function d100(e: EstadoAzar): { valor: number; estado: EstadoAzar } {
  return tirarDado(e, 100);
}

/** Elige un índice con probabilidad proporcional a su peso. */
export function elegirPonderado(
  e: EstadoAzar,
  pesos: readonly number[],
): { indice: number; estado: EstadoAzar } {
  const total = pesos.reduce((s, p) => s + Math.max(0, p), 0);
  if (total <= 0) throw new Error('elegirPonderado: no hay pesos positivos');
  const s = siguiente(e);
  let objetivo = (s.valor / 0x100000000) * total;
  for (let i = 0; i < pesos.length; i++) {
    objetivo -= Math.max(0, pesos[i] ?? 0);
    if (objetivo < 0) return { indice: i, estado: s.estado };
  }
  return { indice: pesos.length - 1, estado: s.estado };
}

// ── Azar por subsistema ─────────────────────────────────────────────────────
// Cada subsistema nuevo tira de su propio flujo, derivado de la semilla de la partida.
// Así, una regla que agrega tiradas en un subsistema no corre las tiradas del resto,
// y las comparaciones antes/después con las mismas semillas quedan pareadas.

type ConFlujos = { semilla: string; flujos: Record<string, EstadoAzar> };

function estadoDe(b: ConFlujos, nombre: string): EstadoAzar {
  return b.flujos[nombre] ?? semillaDesdeTexto(`${b.semilla}/flujo/${nombre}`);
}

/** d100 en el flujo de un subsistema. */
export function d100En(b: ConFlujos, nombre: string): number {
  const t = d100(estadoDe(b, nombre));
  b.flujos[nombre] = t.estado;
  return t.valor;
}

/** Dado de `caras` en el flujo de un subsistema. */
export function dadoEn(b: ConFlujos, nombre: string, caras: number): number {
  const t = tirarDado(estadoDe(b, nombre), caras);
  b.flujos[nombre] = t.estado;
  return t.valor;
}

/** Elección ponderada en el flujo de un subsistema. */
export function elegirEn(b: ConFlujos, nombre: string, pesos: readonly number[]): number {
  const t = elegirPonderado(estadoDe(b, nombre), pesos);
  b.flujos[nombre] = t.estado;
  return t.indice;
}
