// Fechas reales de cada ronda (DISENO_SEMANAS.md §4): una ronda es una semana. La ronda 1 empieza
// el lunes de `calendario.fechaInicio` (7 de diciembre de 2026, configurable); cada ronda, el lunes siguiente.
import type { Reglas } from '../config/reglas.ts';

export const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] as const;

export type Periodo = {
  anio: number;
  /** Mes (1–12) del lunes de la semana. */
  mes: number;
  dia: number;
  /** Los meses que toca la semana: el de su lunes (y, si la semana cruza, el siguiente). */
  meses: number[];
  /** «semana del 7 de diciembre de 2026». */
  texto: string;
  /** «7 de diciembre de 2026». */
  fecha: string;
};

const DIA_MS = 24 * 60 * 60 * 1000;

function fechaInicio(r: Reglas): Date {
  const [a, m, d] = r.calendario.fechaInicio.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m - 1, d));
}

/** La fecha (UTC) del lunes con que empieza una ronda. */
export function fechaDeRonda(ronda: number, r: Reglas): Date {
  return new Date(fechaInicio(r).getTime() + (ronda - 1) * 7 * DIA_MS);
}

/** Año, mes (1–12) y día en que empieza una ronda. */
export function inicioDeRonda(ronda: number, r: Reglas): { anio: number; mes: number; dia: number } {
  const f = fechaDeRonda(ronda, r);
  return { anio: f.getUTCFullYear(), mes: f.getUTCMonth() + 1, dia: f.getUTCDate() };
}

/** Mes absoluto (año × 12 + mes − 1) del lunes de una ronda: para contar meses entre dos rondas. */
export function mesAbsoluto(ronda: number, r: Reglas): number {
  const i = inicioDeRonda(ronda, r);
  return i.anio * 12 + i.mes - 1;
}

/** Meses calendario entre dos rondas (por el mes de su lunes). */
export function mesesEntre(desde: number, hasta: number, r: Reglas): number {
  return mesAbsoluto(hasta, r) - mesAbsoluto(desde, r);
}

export function periodoDeRonda(ronda: number, r: Reglas): Periodo {
  const ini = inicioDeRonda(ronda, r);
  const fin = inicioDeRonda(ronda + 1, r);
  const meses = fin.mes === ini.mes ? [ini.mes] : [ini.mes, fin.mes];
  const fecha = `${ini.dia} de ${MESES_LARGOS[ini.mes - 1]} de ${ini.anio}`;
  return { anio: ini.anio, mes: ini.mes, dia: ini.dia, meses, texto: `semana del ${fecha}`, fecha };
}

/** ¿Es la primera semana de un mes? (su lunes cae en otro mes que el lunes anterior, o es la ronda 1) */
export function primeraSemanaDelMes(ronda: number, r: Reglas): boolean {
  return ronda === 1 || inicioDeRonda(ronda - 1, r).mes !== inicioDeRonda(ronda, r).mes;
}

/** ¿Al cierre de esta semana se cierra el mes? (la semana siguiente empieza en otro mes) */
export function tocaCierreDeMes(ronda: number, r: Reglas): boolean {
  return inicioDeRonda(ronda + 1, r).mes !== inicioDeRonda(ronda, r).mes;
}

/** ¿Al cierre de esta semana se cierra el año? */
export function tocaCierreDeAnio(ronda: number, r: Reglas): boolean {
  return inicioDeRonda(ronda + 1, r).anio !== inicioDeRonda(ronda, r).anio;
}

/** ¿Al cierre de esta semana se juega la renovación? (la semana siguiente empieza en el mes de renovación) */
export function tocaRenovacion(ronda: number, r: Reglas): boolean {
  return tocaCierreDeMes(ronda, r) && inicioDeRonda(ronda + 1, r).mes === r.renovacion.mes;
}

/** Semanas que ya corrieron del mes al que pertenece esta ronda, contándola (4 o 5 al cierre de mes). */
export function semanasDelMes(ronda: number, r: Reglas): number {
  let n = 1;
  while (ronda - n >= 1 && inicioDeRonda(ronda - n, r).mes === inicioDeRonda(ronda, r).mes) n++;
  return n;
}

/** La primera ronda, desde `desde`, cuyo lunes cae en ese mes (1–12). */
export function rondaDelMes(desde: number, mes: number, r: Reglas): number {
  let n = desde;
  while (inicioDeRonda(n, r).mes !== mes && n < desde + 53) n++;
  return n;
}

/** La primera ronda cuyo lunes cae en esa fecha o después. */
export function rondaDesdeFecha(anio: number, mes: number, dia: number, r: Reglas): number {
  const objetivo = Date.UTC(anio, mes - 1, dia);
  const dias = Math.ceil((objetivo - fechaInicio(r).getTime()) / DIA_MS);
  return Math.max(1, Math.ceil(dias / 7) + 1);
}

/** La ronda cuya semana (lunes a domingo) contiene esa fecha. */
export function rondaConFecha(anio: number, mes: number, dia: number, r: Reglas): number {
  const objetivo = Date.UTC(anio, mes - 1, dia);
  const dias = Math.floor((objetivo - fechaInicio(r).getTime()) / DIA_MS);
  return Math.max(1, Math.floor(dias / 7) + 1);
}

/** La ronda que corresponde al primer lunes de un año de la partida (1 = el año de la ronda 1). */
export function primeraRondaDelAnio(anio: number, r: Reglas): number {
  if (anio <= inicioDeRonda(1, r).anio) return 1;
  return rondaDesdeFecha(anio, 1, 1, r);
}

/**
 * Tu edad al empezar una ronda. El perfil da la edad al comenzar la partida;
 * los cumpleaños caen en `mesCumpleanos` (o, si no se dice, cada 12 meses desde el inicio).
 */
export function edadEnRonda(edadInicial: number, ronda: number, r: Reglas, mesCumpleanos?: number): number {
  const inicio = mesAbsoluto(1, r);
  const ahora = mesAbsoluto(ronda, r);
  const mc = (mesCumpleanos ?? inicioDeRonda(1, r).mes) - 1;
  let primero = inicio + 1;
  while (primero % 12 !== mc) primero++;
  return edadInicial + (ahora >= primero ? Math.floor((ahora - primero) / 12) + 1 : 0);
}
