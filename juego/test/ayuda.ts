import { cargarPerfil, type Perfil } from '../config/perfil.ts';
import { reglasPorDefecto, type Reglas, type VarId } from '../config/reglas.ts';
import { mundoPorDefecto, RUTA_PERFIL_EJEMPLO } from '../motor/cargar.ts';
import { pesosParaCaja, sincronizarCaja } from '../motor/finanzas.ts';
import { jugar, nuevaPartida, PAUSA, SEGUIR } from '../motor/partida.ts';
import type { Estado, Jugada, Mundo, OpcionPreparada } from '../motor/tipos.ts';

export function perfilEjemplo(): Perfil {
  return cargarPerfil(RUTA_PERFIL_EJEMPLO);
}

/**
 * El mundo de las pruebas: igual al del juego, salvo que toda semana trae una situación (DISENO_SEMANAS.md),
 * para que las pruebas de cada mecánica jueguen opciones sin topar con semanas de rutina. Las pruebas de las
 * semanas de rutina bajan `semanas.probSituacion` ellas mismas.
 */
export function mundo(cambios: (r: Reglas) => void = () => {}): Mundo {
  const m = mundoPorDefecto();
  const r = structuredClone(m.reglas);
  siempreHaySituacion(r);
  cambios(r);
  return { ...m, reglas: r };
}

export function reglas(cambios: (r: Reglas) => void = () => {}): Reglas {
  const r = reglasPorDefecto();
  siempreHaySituacion(r);
  cambios(r);
  return r;
}

export function siempreHaySituacion(r: Reglas): void {
  r.semanas.probSituacion = 100;
  r.semanas.tope = 100;
  // Las pruebas de riesgo hablan de la probabilidad sin repartir; la repartición tiene su propia prueba.
  r.riesgo.repartirEn = 1;
}

/** Juega la semana: «seguir» si es de rutina, la jugada dada si trae situación. */
export function jugarOSeguir(e: Estado, j: Jugada, m: Mundo): Estado {
  return jugar(e, e.situacion === null ? { opcion: SEGUIR, inversion: 0, ...(j.plan ? { plan: j.plan } : {}) } : j, m);
}

/** Juega semanas de rutina (o con la jugada dada) hasta que la ronda sea `ronda`. */
export function avanzarHasta(e: Estado, ronda: number, m: Mundo, j: Jugada = { opcion: PAUSA, inversion: 0 }): Estado {
  while (!e.fin && e.ronda < ronda) e = jugarOSeguir(e, j, m);
  return e;
}

/**
 * Un estado de prueba con valores elegidos a mano. Si se pide una caja, los
 * pesos se ajustan para que la caja derivada sea esa (con flujo 0).
 */
export function estadoCon(m: Mundo, vars: Partial<Record<VarId, number>> = {}, extra: Partial<Estado> = {}): Estado {
  const e = nuevaPartida(perfilEjemplo(), 'prueba', m);
  const d: Estado = { ...e, vars: { ...e.vars, ...vars }, ...extra };
  if (vars.caja !== undefined) {
    d.finanzas = { ...d.finanzas, flujo: 0 };
    d.finanzas.pesos = pesosParaCaja(vars.caja, d.finanzas, m.reglas);
    d.finanzas.mes = { ...d.finanzas.mes, pesosInicio: d.finanzas.pesos };
  }
  return d;
}

/** Ajusta la caja a los pesos, como hace el motor. */
export function sincronizar(e: Estado, m: Mundo): Estado {
  const b = structuredClone(e);
  sincronizarCaja(b, 'prueba', m.reglas);
  return b;
}

export function opcion(parcial: Partial<OpcionPreparada> = {}): OpcionPreparada {
  return { id: 'x', texto: 'Opción de prueba', prob: 50, costo: {}, exito: {}, fracaso: {}, origen: 'situacion', ...parcial };
}

/** Congela un objeto en profundidad: si el motor lo modifica, falla. */
export function congelar<T>(o: T): T {
  if (o && typeof o === 'object') {
    Object.freeze(o);
    for (const v of Object.values(o)) congelar(v);
  }
  return o;
}

/** Un d100 que devuelve los valores dados, en orden (para fijar resultados). */
export function dadosFijos(valores: number[]): NonNullable<Mundo['d100']> {
  const cola = [...valores];
  return (e) => {
    const v = cola.shift();
    if (v === undefined) throw new Error('Se acabaron los dados fijos');
    return { valor: v, estado: e };
  };
}
