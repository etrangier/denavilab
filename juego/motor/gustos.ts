// Tus gustos desde DenaviLab (DISENO_GUSTOS.md): las maquetas que haces en el taller
// suben la afinidad de su género y hacen más probables las situaciones de ese estilo.
// Puro: la consola lee los archivos y pasa las maquetas nuevas en la jugada.
import type { Reglas } from '../config/reglas.ts';
import { buscarEstilo, tocarEstilo } from './direccion.ts';
import type { Estado, Gustos, Maqueta } from './tipos.ts';

export function gustosIniciales(): Gustos {
  return { vistas: [], generos: {}, bandas: {} };
}

/** Las maquetas que la partida todavía no contó. */
export function maquetasNuevas(e: Pick<Estado, 'gustos'>, maquetas: Maqueta[]): Maqueta[] {
  const vistas = new Set(e.gustos.vistas);
  return maquetas.filter((x) => !vistas.has(x.id));
}

/** Cuenta las maquetas nuevas: suben la afinidad de su género hasta el tope, y quedan anotadas. */
export function contarMaquetas(b: Estado, maquetas: Maqueta[], r: Reglas): void {
  const g = r.gustos;
  const nuevas = maquetasNuevas(b, maquetas);
  for (const x of nuevas) {
    b.gustos.vistas.push(x.id);
    b.gustos.generos[x.genero] = (b.gustos.generos[x.genero] ?? 0) + 1;
    if (x.banda) b.gustos.bandas[x.banda] = (b.gustos.bandas[x.banda] ?? 0) + 1;
    const antes = buscarEstilo(b.direccion, x.genero)?.afinidad ?? 0;
    if (antes < g.tope) tocarEstilo(b, x.genero, Math.min(g.porMaqueta, g.tope - antes), r);
  }
  if (nuevas.length) {
    const generos = [...new Set(nuevas.map((x) => x.genero))].join(', ');
    b.registro.eventos.push({
      ronda: b.ronda, tipo: 'musica', id: 'maquetas',
      texto: `${nuevas.length === 1 ? 'Una maqueta nueva' : `${nuevas.length} maquetas nuevas`} en DenaviLab (${generos}): se nota en tu sonido.`,
    });
  }
}

/** Tu parte de un género entre todas tus maquetas (0 a 1). */
export function parteDe(e: Pick<Estado, 'gustos'>, estilo: string): number {
  const total = Object.values(e.gustos.generos).reduce((a, n) => a + n, 0);
  if (total === 0) return 0;
  const k = estilo.trim().toLowerCase();
  const n = Object.entries(e.gustos.generos).filter(([x]) => x.trim().toLowerCase() === k).reduce((a, [, c]) => a + c, 0);
  return n / total;
}

/** Peso de una situación según tus gustos: las de un estilo que usas salen más. */
export function pesoConGustos(peso: number, estilo: string | undefined, e: Pick<Estado, 'gustos'>, r: Reglas): number {
  if (!estilo) return peso;
  return peso * (1 + r.gustos.pesoSituacion * parteDe(e, estilo));
}

export type ResumenGustos = {
  maquetas: number;
  generos: [string, number][];
  bandas: [string, number][];
  bpm: number | null;
  menor: number | null;
};

/** Resumen para mostrar: géneros y bandas más usados, tempo típico y cuánto escribes en menor. */
export function resumenDeGustos(maquetas: Maqueta[]): ResumenGustos {
  const contar = (xs: string[]) => {
    const c: Record<string, number> = {};
    for (const x of xs) if (x) c[x] = (c[x] ?? 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const bpms = maquetas.map((x) => x.bpm).filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b);
  return {
    maquetas: maquetas.length,
    generos: contar(maquetas.map((x) => x.genero)),
    bandas: contar(maquetas.map((x) => x.banda)),
    bpm: bpms.length ? bpms[Math.floor(bpms.length / 2)]! : null,
    menor: maquetas.length ? Math.round((100 * maquetas.filter((x) => x.modo === 'menor').length) / maquetas.length) : null,
  };
}
