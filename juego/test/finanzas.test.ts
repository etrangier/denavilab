import { describe, expect, it } from 'vitest';
import {
  cajaDerivada, cuotaFrancesa, deudaDelPerfil, gastoMensual, liquidarSemana, metaCubrePorDefecto,
  streamingMensual, tasaImplicita,
} from '../motor/finanzas.ts';
import { jugar, nuevaPartida, PAUSA, reconstruir } from '../motor/partida.ts';
import type { Estado, Mundo, Plan } from '../motor/tipos.ts';
import { avanzarHasta, dadosFijos, estadoCon, mundo, opcion, perfilEjemplo } from './ayuda.ts';

const SIN_RIESGO = 100;
const m0 = mundo();
const r = m0.reglas;

function con(dados: number[]): Mundo {
  return { ...mundo(), d100: dadosFijos(dados) };
}

function conOpciones(m: Mundo, extra: Partial<Estado> = {}, vars = {}): Estado {
  return estadoCon(m, vars, {
    situacion: { id: 'prueba', persona: { nombre: 'Prueba', rol: 'test' }, texto: 'Prueba', opciones: [opcion({ id: 'a' })] },
    ...extra,
  });
}

const pausa = (plan?: Plan) => ({ opcion: PAUSA, inversion: 0, ...(plan ? { plan } : {}) });

describe('caja derivada de los pesos', () => {
  const f = nuevaPartida(perfilEjemplo(), 'caja', m0).finanzas;
  const g = gastoMensual(f);
  const caja = (meses: number, flujo = 0) => cajaDerivada({ ...f, pesos: Math.round(meses * g), flujo }, r);

  it('por tramos de meses de colchón', () => {
    expect(caja(0.25)).toBe(2);
    expect(caja(0.75)).toBe(3);
    expect(caja(1.5)).toBe(4);
    expect(caja(4)).toBe(6);
    expect(caja(18)).toBe(8);
    expect(caja(30)).toBe(9);
  });

  it('el flujo suma o resta 1, sin bajar de 1', () => {
    expect(caja(1.5, 1)).toBe(5);
    expect(caja(1.5, -1)).toBe(3);
    expect(caja(-0.1, -1)).toBe(1);
  });

  it('en sobregiro es 1; pasado el límite del sobregiro es 0', () => {
    expect(cajaDerivada({ ...f, pesos: -1, flujo: 0 }, r)).toBe(1);
    expect(cajaDerivada({ ...f, pesos: -f.limiteSobregiro - 1, flujo: 1 }, r)).toBe(0);
  });

  it('el perfil de ejemplo parte con caja 3: poco ahorro, pero le sobra plata cada mes', () => {
    expect(nuevaPartida(perfilEjemplo(), 'ini', m0).vars.caja).toBe(3);
  });
});

describe('deuda', () => {
  it('la tasa se calcula desde saldo, cuota y cuotas restantes', () => {
    const t = tasaImplicita(5_000_000, 200_000, 36)!;
    expect(cuotaFrancesa(5_000_000, t, 36)).toBeGreaterThanOrEqual(199_990);
    expect(cuotaFrancesa(5_000_000, t, 36)).toBeLessThanOrEqual(200_010);
    const d = deudaDelPerfil(perfilEjemplo(), r)[0]!;
    expect(d.tasaSinVerificar).toBe(false);
  });

  it('sin tasa ni plazo se usa una tasa de juego, marcada sin verificar', () => {
    const p = structuredClone(perfilEjemplo());
    delete p.finanzas.cuotasRestantes;
    const d = deudaDelPerfil(p, r)[0]!;
    expect(d.tasaMensual).toBe(r.finanzas.tasaDeudaPorDefecto);
    expect(d.tasaSinVerificar).toBe(true);
  });

  it('cada cuota paga primero el interés y el resto baja el saldo', () => {
    const b = nuevaPartida(perfilEjemplo(), 'cuota', m0);
    const d = b.finanzas.deudas[0]!;
    const saldo = d.saldo;
    const interes = Math.round(saldo * d.tasaMensual);
    b.finanzas.deudas = [{ ...d }];
    liquidarSemana(b, r); // la semana 1 es la primera del mes: cae la cuota
    // Un mes: el saldo baja la cuota menos el interés.
    expect(b.finanzas.deudas[0]!.saldo).toBe(saldo - (d.cuota - interes));
    expect(b.finanzas.deudas[0]!.saldo).toBeGreaterThan(saldo - d.cuota);
  });

  it('al pagar la última cuota: hito "Libre de la deuda", sin reputación, y la cuota sale del gasto', () => {
    const m = con([SIN_RIESGO]);
    const e = conOpciones(m);
    e.finanzas.deudas = [{ ...e.finanzas.deudas[0]!, saldo: 100_000 }];
    const d = jugar(e, pausa(), m);
    expect(d.hitos.libre_de_deuda).toBe(1);
    expect(d.vars.reputacion).toBe(e.vars.reputacion);
    expect(gastoMensual(d.finanzas)).toBe(d.finanzas.arriendo + d.finanzas.otros);
  });
});

describe('el libro del mes', () => {
  it('en las cuatro semanas de diciembre: sueldo − arriendo − gastos − cuota, con cada concepto en su semana', () => {
    const b = nuevaPartida(perfilEjemplo(), 'libro', m0);
    const f = b.finanzas;
    const antes = f.pesos;
    const cuota = f.deudas[0]!.cuota;
    for (b.ronda = 1; b.ronda <= 4; b.ronda++) liquidarSemana(b, r);
    // La primera semana trae además el sueldo de noviembre, ya ganado.
    expect(f.pesos - antes).toBe(2 * f.sueldo - f.arriendo - f.otros - cuota);
    const semanaDe = (c: string) => b.registro.pesos.filter((x) => x.concepto === c).map((x) => x.ronda);
    expect(semanaDe('Arriendo')).toEqual([1]);
    expect(semanaDe('Gastos básicos')).toEqual([1]);
    expect(semanaDe('Cuota: Deuda')).toEqual([1]);
    expect(semanaDe('Sueldo del mes anterior')).toEqual([1]);
    expect(semanaDe('Sueldo')).toEqual([4]);
  });

  it('el sobregiro cobra interés al cierre de mes', () => {
    const b = nuevaPartida(perfilEjemplo(), 'sobregiro', m0);
    b.finanzas.sueldo = 0;
    b.finanzas.empleo = 'cesante';
    b.finanzas.pesos = -100_000;
    b.ronda = 3;
    liquidarSemana(b, r);
    expect(b.registro.pesos.some((x) => x.concepto === 'Interés del sobregiro')).toBe(false);
    b.ronda = 4;
    liquidarSemana(b, r);
    expect(b.registro.pesos.some((x) => x.concepto === 'Interés del sobregiro')).toBe(true);
  });

  it('un mes con excedente deja flujo +1 al cierre de mes', () => {
    const m = con([SIN_RIESGO, SIN_RIESGO]);
    const e = conOpciones(m, { ronda: 3 });
    e.finanzas = { ...e.finanzas, flujo: 0, mes: { ...e.finanzas.mes, pesosInicio: e.finanzas.pesos } };
    const d = jugar(e, pausa(), m); // la semana 3 no cierra el mes
    expect(d.finanzas.flujo).toBe(0);
    const d2 = jugar(d, pausa(), m); // la 4 sí: entra el sueldo
    expect(d2.finanzas.flujo).toBe(1);
  });

  it('cada mes queda en el historial: ingreso y gasto musical, saldo y deuda', () => {
    const m = con([SIN_RIESGO, SIN_RIESGO]);
    const d = jugar(conOpciones(m, { ronda: 3 }), pausa(), m);
    expect(d.finanzas.historial).toHaveLength(0);
    const d2 = jugar(d, pausa(), m);
    expect(d2.finanzas.historial).toHaveLength(1);
    expect(d2.finanzas.historial.at(-1)).toMatchObject({ ronda: 4, ingresoMusical: expect.any(Number), gastoMes: gastoMensual(d2.finanzas), saldo: d2.finanzas.pesos });
  });
});

describe('trabajo: cesantía, búsqueda, media jornada y renuncia', () => {
  it('la cesantía paga una parte del sueldo al cierre de cada mes, durante 2 meses, y después nada', () => {
    const m = con(Array(12).fill(SIN_RIESGO));
    let e = conOpciones(m, { ronda: 4 }); // la semana 4 cierra diciembre
    e.finanzas = { ...e.finanzas, empleo: 'cesante', cesantiaMeses: 2, pesos: 5_000_000 };
    const cesantia = (x: Estado) => x.registro.pesos.filter((a) => a.concepto === 'Ingreso de cesantía' && a.ronda === x.ronda - 1).length;
    e = jugar(e, pausa(), m); expect(cesantia(e)).toBe(1);
    e = avanzarHasta(e, 8, m); expect(cesantia(e)).toBe(0); // las semanas de enero no pagan nada
    e = jugar(e, pausa(), m); expect(cesantia(e)).toBe(1); // cierre de enero
    e = avanzarHasta(e, 13, m); expect(cesantia(e)).toBe(0); // el cierre de febrero ya no paga
    expect(e.registro.pesos.filter((a) => a.concepto === 'Ingreso de cesantía')).toHaveLength(2);
  });

  it('buscar trabajo aparece la primera semana del mes: si sale bien, vuelve el sueldo', () => {
    const m = con([SIN_RIESGO, 20, SIN_RIESGO]);
    let e = conOpciones(m, { ronda: 4 });
    e.finanzas = { ...e.finanzas, empleo: 'cesante', pesos: 5_000_000 };
    e = jugar(e, pausa(), m); // la semana 5 es la primera de enero
    const buscar = e.situacion!.opciones.find((o) => o.id === 'buscar_trabajo')!;
    expect(buscar).toBeDefined();
    e = jugar(e, { opcion: buscar.id, inversion: 0 }, m);
    expect(e.finanzas.empleo).toBe('empleado');
  });

  it('media jornada: mitad del sueldo al cierre de mes, mitad de las horas de trabajo y trabajo −1', () => {
    const m = con([SIN_RIESGO]);
    const e = conOpciones(m, { ronda: 4 });
    const d = jugar(e, pausa({ ...e.plan, jornada: 'media' }), m);
    expect(d.registro.pesos.find((x) => x.concepto === 'Sueldo (media jornada)')!.monto).toBe(Math.round(e.finanzas.sueldo / 2));
    expect(d.vars.trabajo).toBe(e.vars.trabajo - 1);
  });

  it('renunciar: sin sueldo y sin renovación de contrato', () => {
    const m = con([SIN_RIESGO]);
    const e = conOpciones(m, { ronda: 52 }); // la semana 52 cierra noviembre de 2027: tocaría la renovación
    const d = jugar(e, pausa({ ...e.plan, jornada: 'renuncia' }), m);
    expect(d.finanzas.empleo).toBe('renunciado');
    expect(d.registro.pesos.some((x) => x.concepto.startsWith('Sueldo'))).toBe(false);
    expect(d.registro.tiradas.some((x) => x.tipo === 'renovacion')).toBe(false);
  });

  it('"Sin red": trabajo en 0 no es Game Over si la música cubre tu gasto al cierre de mes', () => {
    const m: Mundo = { ...con([60, SIN_RIESGO]), metaCubre: () => true };
    const e = estadoCon(m, { trabajo: 1 }, {
      ronda: 4,
      cuerda: { usos: { trabajo: 2 }, activas: [], recuperacionPendiente: [] },
      situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [opcion({ id: 'a', fracaso: { trabajo: -1 } })] },
    });
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(d.vars.trabajo).toBe(0);
    expect(d.fin).toBeNull();
  });
});

describe('ingresos musicales y meta', () => {
  it('el streaming mensual con pocos oyentes da casi nada', () => {
    expect(streamingMensual(3, r)).toBeLessThan(1000);
    expect(streamingMensual(10_000, r)).toBeGreaterThan(100_000);
  });

  it('una opción con ingreso suma ingreso musical del mes si sale bien; su costo en pesos es gasto musical', () => {
    const m = con([40, SIN_RIESGO]);
    const e = estadoCon(m, {}, {
      ronda: 4,
      situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [opcion({ id: 'a', costoPesos: 30_000, ingreso: 80_000 })] },
    });
    const h = jugar(e, { opcion: 'a', inversion: 0 }, m).finanzas.historial.at(-1)!;
    expect(h.ingresoMusical).toBeGreaterThanOrEqual(80_000);
    expect(h.gastoMusical).toBe(30_000);
  });

  it('la meta se cumple cuando el neto musical del mes que cierra cubre el gasto de ese mes', () => {
    const e = nuevaPartida(perfilEjemplo(), 'meta', m0);
    const g = gastoMensual(e.finanzas);
    const h = { ronda: e.ronda, ingresoMusical: 0, gastoMusical: 0, gastoMensual: g, gastoMes: g, saldo: 0, deuda: 0 };
    expect(metaCubrePorDefecto({ ...e, finanzas: { ...e.finanzas, historial: [{ ...h, neto: g }] } })).toBe(true);
    expect(metaCubrePorDefecto({ ...e, finanzas: { ...e.finanzas, historial: [{ ...h, neto: g - 1 }] } })).toBe(false);
    // Un asiento de otro mes no cuenta.
    expect(metaCubrePorDefecto({ ...e, finanzas: { ...e.finanzas, historial: [{ ...h, ronda: e.ronda - 4, neto: g }] } })).toBe(false);
  });

  it('hito de ingreso: el neto musical de los últimos 3 meses llega al 25% del gasto de esos meses', () => {
    const m = con([40, SIN_RIESGO]);
    const e = estadoCon(m, {}, {
      ronda: 12, // cierra febrero: el tercer mes de la partida
      situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [opcion({ id: 'a', ingreso: 1_000_000 })] },
    });
    const g = gastoMensual(e.finanzas);
    const flojo = { ingresoMusical: 0, gastoMusical: 0, neto: 0, gastoMensual: g, gastoMes: g, saldo: e.finanzas.pesos, deuda: 0 };
    e.finanzas.historial = [{ ...flojo, ronda: 4 }, { ...flojo, ronda: 8 }];
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(d.hitos.ingreso_25).toBe(12); // 1.000.000 ≥ 25% de 3 × gasto mensual
    // Con dos meses de historial no alcanza a medirse.
    const corto = { ...e, finanzas: { ...e.finanzas, historial: [{ ...flojo, ronda: 8 }] } };
    expect(jugar(corto, { opcion: 'a', inversion: 0 }, con([40, SIN_RIESGO])).hitos.ingreso_25).toBeUndefined();
  });
});

describe('reproducible con plan', () => {
  it('las jugadas guardan el plan y la partida se reconstruye igual', () => {
    const m = mundo();
    let e = nuevaPartida(perfilEjemplo(), 'plan', m);
    const plan: Plan = { ...e.plan, practica: { teclado: 3 }, habitos: ['sueno', 'movimiento', 'alimentacion'], modos: { teclado: 'metodo' } };
    e = jugar(e, { opcion: e.situacion!.opciones[0]!.id, inversion: 0, plan }, m);
    for (let i = 0; i < 6 && !e.fin; i++) e = jugar(e, pausa(), m);
    expect(e.plan.practica.teclado).toBe(3);
    expect(reconstruir(perfilEjemplo(), 'plan', e.jugadas, m)).toEqual(e);
  });
});
