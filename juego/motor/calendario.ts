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
