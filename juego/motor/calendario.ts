// Fechas reales de cada ronda: la ronda 1 empieza en diciembre de 2026 (configurable).
import { MESES_CORTOS, type Reglas } from '../config/reglas.ts';

export type Periodo = { anio: number; mes: number; meses: number[]; texto: string };

/** Año y mes (1–12) en que empieza una ronda. */
export function inicioDeRonda(ronda: number, r: Reglas): { anio: number; mes: number } {
  const c = r.calendario;
  const total = (c.mesInicio - 1) + (ronda - 1) * c.mesesPorRonda;
  return { anio: c.anioInicio + Math.floor(total / 12), mes: (total % 12) + 1 };
}

export function periodoDeRonda(ronda: number, r: Reglas): Periodo {
  const ini = inicioDeRonda(ronda, r);
  const meses: number[] = [];
  for (let i = 0; i < r.calendario.mesesPorRonda; i++) meses.push(((ini.mes - 1 + i) % 12) + 1);
  const ultimoMes = meses[meses.length - 1]!;
  const anioFin = ultimoMes < ini.mes ? ini.anio + 1 : ini.anio;
  const nombre = (m: number) => MESES_CORTOS[m - 1];
  const texto = anioFin === ini.anio
    ? `${nombre(ini.mes)}–${nombre(ultimoMes)} ${ini.anio}`
    : `${nombre(ini.mes)} ${ini.anio} – ${nombre(ultimoMes)} ${anioFin}`;
  return { anio: ini.anio, mes: ini.mes, meses, texto };
}

/** ¿Al cierre de esta ronda se juega la renovación? (cuando la ronda siguiente empieza en el mes de renovación) */
export function tocaRenovacion(ronda: number, r: Reglas): boolean {
  return inicioDeRonda(ronda + 1, r).mes === r.renovacion.mes;
}

/**
 * Tu edad al empezar una ronda. El perfil da la edad al comenzar la partida;
 * los cumpleaños caen en `mesCumpleanos` (o, si no se dice, cada 12 meses desde el inicio).
 */
export function edadEnRonda(edadInicial: number, ronda: number, r: Reglas, mesCumpleanos?: number): number {
  const c = r.calendario;
  const inicio = c.anioInicio * 12 + (c.mesInicio - 1);
  const ahora = inicio + (ronda - 1) * c.mesesPorRonda;
  const mc = (mesCumpleanos ?? c.mesInicio) - 1;
  let primero = inicio + 1;
  while (primero % 12 !== mc) primero++;
  return edadInicial + (ahora >= primero ? Math.floor((ahora - primero) / 12) + 1 : 0);
}
