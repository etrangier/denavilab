// Las reglas del motor como funciones pequeñas y puras, para probarlas una por una.
import { esCritica, VARIABLES, type Efectos, type Reglas, type VarId } from '../config/reglas.ts';
import { cajaEnPesos } from './finanzas.ts';
import { vinculoPorEfecto } from './vinculos.ts';
import type { Estado, Modificador, Resultado } from './tipos.ts';

export function reglasDeDificultad(r: Reglas) {
  return r.dificultades[r.dificultad];
}

// ── Dado ────────────────────────────────────────────────────────────────────

/** Umbral efectivo: base + modificadores, limitado al rango en que el dado decide de verdad. */
export function calcularUmbral(base: number, mods: readonly Modificador[], r: Reglas): number {
  const suma = base + mods.reduce((s, m) => s + m.valor, 0);
  return Math.min(r.dado.umbralMax, Math.max(r.dado.umbralMin, suma));
}

/** 1–10 siempre es éxito grande; 91–100 siempre es fracaso grande; entremedio decide el umbral. */
export function clasificarTirada(dado: number, umbral: number, r: Reglas): Resultado {
  if (dado <= r.dado.exitoGrandeHasta) return 'exito_grande';
  if (dado >= r.dado.fracasoGrandeDesde) return 'fracaso_grande';
  return dado <= umbral ? 'exito' : 'fracaso';
}

export function esExito(res: Resultado): boolean {
  return res === 'exito' || res === 'exito_grande';
}

// ── Modificadores ───────────────────────────────────────────────────────────

export function rachaActiva(fracasosSeguidos: number, r: Reglas): boolean {
  return fracasosSeguidos >= r.racha.fracasosParaActivar;
}

/** Para el dado cuenta la parte entera del nivel (teclado 4,7 juega como 4). */
export function modificadorHabilidad(nivel: number, r: Reglas): number {
  return Math.round((Math.floor(nivel) - r.habilidad.nivelMedio) * r.habilidad.porNivel);
}

export function modificadorInversion(puntos: number, r: Reglas): number {
  return puntos * r.inversion.porPunto;
}

// ── Motivación tras un fracaso (compromiso total) ──────────────────────────

/**
 * Cuánto baja la motivación por el fracaso, según el motor.
 * `seguidos` es el número de fracasos seguidos contando este.
 */
export function motivacionPorFracaso(res: Resultado, seguidos: number, r: Reglas): number {
  if (res === 'fracaso_grande') return 0; // el fracaso grande trae su propio −2 y no suma el −1
  if (res === 'fracaso' && seguidos >= r.compromiso.desdeFracasoSeguido) {
    return r.compromiso.motivacionPorFracasoSeguido;
  }
  return 0;
}

// ── Alertas y riesgo ────────────────────────────────────────────────────────

export type Alerta = 'roja' | 'amarilla' | null;

export function alerta(valor: number, r: Reglas): Alerta {
  if (valor <= r.alertas.roja) return 'roja';
  if (valor <= r.alertas.amarilla) return 'amarilla';
  return null;
}

export function criticasEnRojo(vars: Record<VarId, number>, r: Reglas): VarId[] {
  return VARIABLES.filter((v) => esCritica(r, v) && alerta(vars[v], r) === 'roja');
}

export function probabilidadRiesgo(vars: Record<VarId, number>, r: Reglas): number {
  return Math.min(r.riesgo.tope, r.riesgo.base + r.riesgo.porCriticaRoja * criticasEnRojo(vars, r).length);
}

/** La probabilidad por semana con situación que, repetida `repartirEn` veces, da la probabilidad `p` (en %). */
export function repartirRiesgo(p: number, r: Reglas): number {
  return Math.round(100 * (1 - (1 - p / 100) ** (1 / r.riesgo.repartirEn)));
}

// ── Recurso de apoyo ────────────────────────────────────────────────────────

export function apoyoDisponible(e: Pick<Estado, 'vars' | 'cuerda' | 'fracasosSeguidos' | 'apoyo' | 'ronda'>, r: Reglas): boolean {
  const motivo =
    criticasEnRojo(e.vars, r).length >= r.apoyo.minCriticasRojas ||
    e.cuerda.activas.length > 0 ||
    e.fracasosSeguidos >= r.apoyo.fracasosSeguidos;
  if (!motivo) return false;
  const cada = reglasDeDificultad(r).apoyoCadaSemanas;
  return e.apoyo.ultimaRonda === null || e.ronda - e.apoyo.ultimaRonda >= cada;
}

// ── Aplicar cambios con la red de seguridad ("en la cuerda") ────────────────

/**
 * Aplica efectos sobre una copia de trabajo del estado (`b`, ya clonada por el
 * llamador). Registra cada cambio con su causa y aplica la regla de la cuerda.
 */
export function aplicarEfectos(b: Estado, efectos: Efectos, causa: string, r: Reglas, persona?: string): void {
  for (const v of VARIABLES) {
    const delta = efectos[v];
    if (delta === undefined || delta === 0) continue;
    // La caja sale de los pesos: un efecto de caja se paga o se cobra en pesos.
    if (v === 'caja') cajaEnPesos(b, delta, causa, r);
    // Con red de personas, "vínculos" se deriva: el efecto cae sobre una persona.
    else if (v === 'vinculos' && b.personas.length > 0) vinculoPorEfecto(b, delta, causa, r, persona);
    else aplicarCambio(b, v, delta, causa, r);
  }
}

export function aplicarCambio(b: Estado, v: VarId, delta: number, causa: string, r: Reglas): void {
  const antes = b.vars[v];
  let causaFinal = causa;
  // Impulso (DISENO_AJUSTES_REGLAS.md, parte C): lo que sube sobre el tope se guarda; se gasta primero al bajar.
  if (r.impulso.variables.includes(v)) {
    const imp = b.impulso[v] ?? 0;
    if (delta > 0 && antes + delta > r.escala.max) {
      const nuevo = Math.min(r.impulso.tope, imp + (antes + delta - Math.max(antes, r.escala.max)));
      if (nuevo > imp) { b.impulso[v] = nuevo; causaFinal = `${causa} · +${nuevo - imp} de impulso (${nuevo})`; }
    } else if (delta < 0 && imp > 0) {
      const usa = Math.min(imp, -delta);
      b.impulso[v] = imp - usa;
      delta += usa;
      causaFinal = `${causa} · el impulso absorbió ${usa} (queda ${imp - usa})`;
    }
  }
  let despues = Math.min(r.escala.max, Math.max(r.escala.min, antes + delta));
  let rescatada = false;
  const usosMax = reglasDeDificultad(r).usosCuerda;
  const usos = b.cuerda.usos[v] ?? 0;
  if (
    esCritica(r, v) && delta < 0 && despues <= r.escala.min &&
    antes <= r.cuerda.umbralPrevio && usos < usosMax
  ) {
    despues = r.cuerda.quedaEn;
    b.cuerda.usos[v] = usos + 1;
    if (!b.cuerda.activas.includes(v)) b.cuerda.activas.push(v);
    if (!b.cuerda.recuperacionPendiente.includes(v)) b.cuerda.recuperacionPendiente.push(v);
    causaFinal = `${causa} · en la cuerda (uso ${usos + 1} de ${usosMax})`;
    rescatada = true;
  }
  if (despues >= r.cuerda.salidaEn) b.cuerda.activas = b.cuerda.activas.filter((x) => x !== v);
  if (despues === antes && !rescatada && causaFinal === causa) return;
  b.vars[v] = despues;
  b.registro.cambios.push({ ronda: b.ronda, variable: v, antes, despues, causa: causaFinal });
}

/** La primera variable crítica en 0, si la hay. */
export function variableEnCero(vars: Record<VarId, number>, r: Reglas): VarId | null {
  return VARIABLES.find((v) => esCritica(r, v) && vars[v] <= r.escala.min) ?? null;
}
