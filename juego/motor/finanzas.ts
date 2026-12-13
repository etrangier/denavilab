// Finanzas (H4): el libro de pesos, la deuda y la caja derivada.
// La caja ya no se mueve a mano: sale de cuántos meses de gasto cubren tus pesos,
// más el flujo del último mes. Todo movimiento queda en el registro con su causa.
// Cada peso cae en su semana (DISENO_SEMANAS.md §3): el sueldo la última del mes, el arriendo,
// los gastos fijos y las cuotas la primera; el flujo, el streaming y el historial se cierran por mes.
import type { Perfil } from '../config/perfil.ts';
import type { Reglas } from '../config/reglas.ts';
import { primeraSemanaDelMes, tocaCierreDeMes } from './calendario.ts';
import { aplicarCambio } from './reglas.ts';
import type { Deuda, Estado, Finanzas } from './tipos.ts';

// ── Deuda ───────────────────────────────────────────────────────────────────

/** Cuota de un crédito francés: saldo, tasa mensual y número de cuotas. */
export function cuotaFrancesa(saldo: number, tasa: number, n: number): number {
  if (n <= 0) return saldo;
  if (tasa === 0) return Math.ceil(saldo / n);
  return Math.ceil((saldo * tasa) / (1 - (1 + tasa) ** -n));
}

/** La tasa mensual que hace que `n` cuotas de `cuota` paguen `saldo` (bisección). Null si no hay tasa posible. */
export function tasaImplicita(saldo: number, cuota: number, n: number): number | null {
  if (cuota * n < saldo) return null;
  let lo = 0, hi = 0.2;
  if (cuotaFrancesa(saldo, hi, n) < cuota) return null;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (cuotaFrancesa(saldo, mid, n) > cuota) hi = mid; else lo = mid;
  }
  return Math.round(((lo + hi) / 2) * 1e5) / 1e5;
}

/** Arma la deuda del perfil con lo que haya: tasa real, tasa calculada o tasa de juego. */
export function deudaDelPerfil(p: Perfil, r: Reglas): Deuda[] {
  const f = p.finanzas;
  if (f.deuda <= 0) return [];
  let tasa = f.tasaMensual ?? null;
  let sinVerificar = false;
  if (tasa === null && f.cuotaMensual && f.cuotasRestantes) tasa = tasaImplicita(f.deuda, f.cuotaMensual, f.cuotasRestantes);
  if (tasa === null) { tasa = r.finanzas.tasaDeudaPorDefecto; sinVerificar = true; }
  const cuota = f.cuotaMensual ?? cuotaFrancesa(f.deuda, tasa, f.cuotasRestantes ?? r.finanzas.plazoPorDefecto);
  return [{ id: 'deuda', nombre: 'Deuda', saldo: f.deuda, cuota, tasaMensual: tasa, tasaSinVerificar: sinVerificar }];
}

export function deudaTotal(f: Finanzas): number {
  return f.deudas.reduce((s, d) => s + d.saldo, 0);
}

// ── Sueldo y gasto ──────────────────────────────────────────────────────────

/** Gasto mensual fijo de hoy: arriendo, otros gastos y cuotas vigentes. */
export function gastoMensual(f: Finanzas): number {
  return f.arriendo + f.otros + f.deudas.filter((d) => d.saldo > 0).reduce((s, d) => s + d.cuota, 0);
}

/** Sueldo que entra este mes, según el empleo y la jornada. */
export function sueldoEfectivo(e: Pick<Estado, 'finanzas' | 'plan'>): number {
  const f = e.finanzas;
  if (f.empleo !== 'empleado') return 0;
  return e.plan.jornada === 'media' ? Math.round(f.sueldo / 2) : f.sueldo;
}

/** Un punto de caja en pesos (para los efectos antiguos del catálogo y el riesgo). */
export function pesosPorPuntoCaja(f: Finanzas, r: Reglas): number {
  return Math.round(gastoMensual(f) * r.finanzas.mesesPorPuntoCaja);
}

// ── Caja derivada ───────────────────────────────────────────────────────────

export function cajaDerivada(f: Finanzas, r: Reglas): number {
  if (f.pesos < -f.limiteSobregiro) return 0;
  let base: number;
  if (f.pesos < 0) base = r.finanzas.cajaEnSobregiro;
  else {
    const g = gastoMensual(f);
    const meses = g > 0 ? f.pesos / g : Infinity;
    base = r.finanzas.cajaSobreTramos;
    for (const t of r.finanzas.cajaPorColchon) if (meses < t.hastaMeses) { base = t.caja; break; }
  }
  return Math.min(r.escala.max, Math.max(1, base + f.flujo));
}

/**
 * Pesos que dan una caja dada con el flujo actual (para pruebas y para importar
 * una partida jugada a mano). El valor queda al medio del tramo.
 */
export function pesosParaCaja(caja: number, f: Finanzas, r: Reglas): number {
  if (caja <= 0) return -f.limiteSobregiro - 1;
  const g = gastoMensual(f) || 1;
  const objetivo = caja - f.flujo;
  if (objetivo <= r.finanzas.cajaEnSobregiro) return -Math.floor(f.limiteSobregiro / 2);
  const tramos = r.finanzas.cajaPorColchon;
  for (let i = 0; i < tramos.length; i++) {
    if (tramos[i]!.caja >= objetivo) {
      const desde = i === 0 ? 0 : tramos[i - 1]!.hastaMeses;
      return Math.round(g * (desde + tramos[i]!.hastaMeses) / 2);
    }
  }
  return Math.round(g * tramos.at(-1)!.hastaMeses * 1.5);
}

/**
 * Pone la caja al día con los pesos. Si la caja llegaría a 0 y la cuerda la
 * rescata, el exceso del sobregiro pasa a un crédito de emergencia: así los
 * pesos y la caja siguen diciendo lo mismo.
 */
export function sincronizarCaja(b: Estado, causa: string, r: Reglas): void {
  const f = b.finanzas;
  const objetivo = cajaDerivada(f, r);
  aplicarCambio(b, 'caja', objetivo - b.vars.caja, causa, r);
  if (b.vars.caja > objetivo && objetivo === 0) {
    const monto = -f.limiteSobregiro - f.pesos;
    const n = r.finanzas.plazoCreditoEmergencia;
    f.deudas.push({
      id: `emergencia_${b.ronda}`, nombre: 'Crédito de emergencia', saldo: monto,
      cuota: cuotaFrancesa(monto, r.finanzas.tasaSobregiro, n), tasaMensual: r.finanzas.tasaSobregiro, tasaSinVerificar: true,
    });
    moverPesos(b, monto, 'El banco pasa tu sobregiro a un crédito de emergencia');
    b.vars.caja = cajaDerivada(f, r) || 1;
  }
}

// ── Movimientos ─────────────────────────────────────────────────────────────

export function moverPesos(b: Estado, monto: number, concepto: string): void {
  if (monto === 0) return;
  b.finanzas.pesos += monto;
  b.registro.pesos.push({ ronda: b.ronda, concepto, monto });
}

/** Un efecto antiguo de caja (±puntos) se paga o se cobra en pesos. */
export function cajaEnPesos(b: Estado, puntos: number, causa: string, r: Reglas): void {
  moverPesos(b, puntos * pesosPorPuntoCaja(b.finanzas, r), causa);
  sincronizarCaja(b, causa, r);
}

/** Gasto musical del mes (opciones, inversión, clases). */
export function gastarEnMusica(b: Estado, monto: number, concepto: string, r: Reglas): void {
  if (monto <= 0) return;
  b.finanzas.mes.gastoMusical += monto;
  moverPesos(b, -monto, concepto);
  sincronizarCaja(b, concepto, r);
}

/** Ingreso musical del mes (entradas, cachés, fondos, streaming). */
export function ingresarDeMusica(b: Estado, monto: number, concepto: string, r: Reglas): void {
  if (monto <= 0) return;
  b.finanzas.mes.ingresoMusical += monto;
  moverPesos(b, monto, concepto);
  sincronizarCaja(b, concepto, r);
}

// ── Inversión personal ──────────────────────────────────────────────────────

export function pesosPorPuntoInversion(b: Pick<Estado, 'finanzas'>, r: Reglas): number {
  return Math.round(b.finanzas.sueldo * r.inversion.fraccionSueldoPorPunto) || Math.round(gastoMensual(b.finanzas) * r.inversion.fraccionSueldoPorPunto);
}

/** Lo que una opción cobra en pesos antes del dado (precio más efectos de caja). */
export function costoEnPesos(b: Pick<Estado, 'finanzas'>, o: { costoPesos?: number; costo: { caja?: number } }, r: Reglas): number {
  return (o.costoPesos ?? 0) - Math.min(0, o.costo.caja ?? 0) * pesosPorPuntoCaja(b.finanzas, r);
}

/** Puntos de inversión posibles sin quedar en sobregiro, contando lo que la opción ya cobra. */
export function inversionMaxima(b: Pick<Estado, 'finanzas'>, o: { costoPesos?: number; costo: { caja?: number } }, r: Reglas): number {
  const valor = pesosPorPuntoInversion(b, r);
  if (valor <= 0) return 0;
  const disponible = b.finanzas.pesos - costoEnPesos(b, o, r);
  return Math.max(0, Math.min(r.inversion.maximo, Math.floor(disponible / valor)));
}

// ── Estado inicial ──────────────────────────────────────────────────────────

export function finanzasIniciales(p: Perfil, r: Reglas): Finanzas {
  const sueldo = p.trabajo.tipoContrato === 'sin_trabajo' ? 0 : p.trabajo.ingresoMensual;
  const f: Finanzas = {
    pesos: p.finanzas.ahorros,
    sueldo,
    empleo: sueldo > 0 ? 'empleado' : 'cesante',
    cesantiaMeses: 0,
    arriendo: p.finanzas.vivienda === 'arriendo' ? (p.finanzas.arriendo ?? 0) : 0,
    otros: p.finanzas.otrosGastosMensuales ?? 0,
    deudas: deudaDelPerfil(p, r),
    limiteSobregiro: Math.round(p.trabajo.ingresoMensual * r.finanzas.limiteSobregiroSueldos),
    flujo: 0,
    mes: { pesosInicio: p.finanzas.ahorros, ingresoMusical: 0, gastoMusical: 0 },
    semana: { horasOpcion: 0 },
    horasPorVenir: [],
    historial: [],
  };
  // El flujo inicial sale de tu mes típico: ¿te sobra o te falta?
  const margen = sueldo - gastoMensual(f);
  f.flujo = margen > 0 ? r.finanzas.flujo : margen < 0 ? -r.finanzas.flujo : 0;
  return f;
}

// ── Liquidación de la semana ────────────────────────────────────────────────

/**
 * Lo que cae en esta semana del mes: el sueldo (o la cesantía) la última semana, el arriendo, los
 * gastos fijos y las cuotas con su interés la primera, y el interés del sobregiro al cierre de mes.
 * Devuelve las deudas que se terminaron de pagar.
 */
export function liquidarSemana(b: Estado, r: Reglas): Deuda[] {
  const f = b.finanzas;
  const pagadas: Deuda[] = [];
  const anotar = (c: string, m: number) => { if (m !== 0) { f.pesos += m; b.registro.pesos.push({ ronda: b.ronda, concepto: c, monto: m }); } };
  // El sueldo llega al final del mes, así que la partida parte con el de noviembre ya en la cuenta
  // (DISENO_SEMANAS.md §3): sin él, el primer arriendo deja en sobregiro a quien tiene trabajo.
  if (b.ronda === 1) {
    const anterior = sueldoEfectivo(b);
    anotar('Sueldo del mes anterior', anterior);
    f.mes.pesosInicio += anterior;
  }
  if (primeraSemanaDelMes(b.ronda, r)) {
    if (f.arriendo) anotar('Arriendo', -f.arriendo);
    if (f.otros) anotar('Gastos básicos', -f.otros);
    for (const d of f.deudas) {
      if (d.saldo <= 0) continue;
      const interes = Math.round(d.saldo * d.tasaMensual);
      const pago = Math.min(d.cuota, d.saldo + interes);
      d.saldo = d.saldo + interes - pago;
      anotar(`Cuota: ${d.nombre}`, -pago);
      if (d.saldo <= 0) pagadas.push(d);
    }
    f.deudas = f.deudas.filter((d) => d.saldo > 0);
  }
  if (tocaCierreDeMes(b.ronda, r)) {
    const sueldo = sueldoEfectivo(b);
    if (sueldo > 0) anotar(b.plan.jornada === 'media' ? 'Sueldo (media jornada)' : 'Sueldo', sueldo);
    if (f.empleo === 'cesante' && f.cesantiaMeses > 0) {
      anotar('Ingreso de cesantía', Math.round(f.sueldo * r.empleo.cesantiaFraccion));
      f.cesantiaMeses -= 1;
    }
    if (f.pesos < 0) anotar('Interés del sobregiro', -Math.round(-f.pesos * r.finanzas.tasaSobregiro));
  }
  return pagadas;
}

/** Flujo del mes: +1 si te dejó excedente, −1 si te dejó en déficit. */
export function flujoDelMes(f: Finanzas, r: Reglas): number {
  const d = f.pesos - f.mes.pesosInicio;
  return d > 0 ? r.finanzas.flujo : d < 0 ? -r.finanzas.flujo : 0;
}

// ── Ingresos musicales y meta ───────────────────────────────────────────────

/** Streaming del mes en pesos (cifras sin_verificar). */
export function streamingMensual(oyentes: number, r: Reglas): number {
  const i = r.ingresos;
  return Math.round(oyentes * i.reproduccionesPorOyenteMes * i.usdPorReproduccion * i.clpPorUsd);
}

/** La meta: el ingreso musical neto del mes que acaba de cerrarse cubre el gasto de ese mes. */
export function metaCubrePorDefecto(e: Estado): boolean {
  const h = e.finanzas.historial.at(-1);
  if (!h || h.ronda !== e.ronda) return false;
  return h.neto >= h.gastoMes;
}
