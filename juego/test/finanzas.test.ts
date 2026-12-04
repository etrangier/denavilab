import { describe, expect, it } from 'vitest';
import {
  cajaDerivada, cuotaFrancesa, deudaDelPerfil, gastoMensual, liquidarTrimestre, metaCubrePorDefecto,
  streamingTrimestre, tasaImplicita,
} from '../motor/finanzas.ts';
import { jugar, nuevaPartida, PAUSA, reconstruir } from '../motor/partida.ts';
import type { Estado, Mundo, Plan } from '../motor/tipos.ts';
import { dadosFijos, estadoCon, mundo, opcion, perfilEjemplo } from './ayuda.ts';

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
    liquidarTrimestre(b, r);
    // Tres meses: el saldo baja menos que 3 cuotas, porque parte se fue en interés.
    expect(b.finanzas.deudas[0]!.saldo).toBeLessThan(saldo - 3 * (d.cuota - interes) + 3 * interes);
    expect(b.finanzas.deudas[0]!.saldo).toBeGreaterThan(saldo - 3 * d.cuota);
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

describe('el libro del trimestre', () => {
  it('sueldo × 3 − arriendo × 3 − gastos × 3 − cuotas × 3, con cada concepto registrado', () => {
    const b = nuevaPartida(perfilEjemplo(), 'libro', m0);
    const f = b.finanzas;
    const antes = f.pesos;
    liquidarTrimestre(b, r);
    const cuotas = 3 * f.deudas[0]!.cuota;
    expect(f.pesos - antes).toBe(3 * (f.sueldo - f.arriendo - f.otros) - cuotas);
    const conceptos = b.registro.pesos.map((x) => x.concepto);
    expect(conceptos).toEqual(expect.arrayContaining(['Sueldo', 'Arriendo', 'Gastos básicos', 'Cuota: Deuda']));
  });

  it('el sobregiro cobra interés', () => {
    const b = nuevaPartida(perfilEjemplo(), 'sobregiro', m0);
    b.finanzas.sueldo = 0;
    b.finanzas.empleo = 'cesante';
    b.finanzas.pesos = -100_000;
    liquidarTrimestre(b, r);
    expect(b.registro.pesos.some((x) => x.concepto === 'Interés del sobregiro')).toBe(true);
  });

  it('un trimestre con excedente deja flujo +1', () => {
    const m = con([SIN_RIESGO]);
    const d = jugar(conOpciones(m), pausa(), m);
    expect(d.finanzas.flujo).toBe(1);
  });

  it('cada ronda queda en el historial: ingreso y gasto musical, saldo y deuda', () => {
    const m = con([SIN_RIESGO]);
    const d = jugar(conOpciones(m), pausa(), m);
    expect(d.finanzas.historial.at(-1)).toMatchObject({ ronda: 1, ingresoMusical: expect.any(Number), saldo: d.finanzas.pesos });
  });
});

describe('trabajo: cesantía, búsqueda, media jornada y renuncia', () => {
  it('la cesantía paga una parte del sueldo durante 2 rondas y después nada', () => {
    const m = con(Array(6).fill(SIN_RIESGO));
    let e = conOpciones(m);
    e.finanzas = { ...e.finanzas, empleo: 'cesante', cesantiaRondas: 2, pesos: 5_000_000 };
    const cesantia = (x: Estado) => x.registro.pesos.filter((a) => a.concepto === 'Ingreso de cesantía' && a.ronda === x.ronda - 1).length;
    e = jugar(e, pausa(), m); expect(cesantia(e)).toBe(1);
    e = jugar(e, pausa(), m); expect(cesantia(e)).toBe(1);
    e = jugar(e, pausa(), m); expect(cesantia(e)).toBe(0);
  });

  it('buscar trabajo: si sale bien, vuelve el sueldo', () => {
    const m = con([SIN_RIESGO, 20, SIN_RIESGO]);
    let e = conOpciones(m);
    e.finanzas = { ...e.finanzas, empleo: 'cesante', pesos: 5_000_000 };
    e = jugar(e, pausa(), m);
    const buscar = e.situacion!.opciones.find((o) => o.id === 'buscar_trabajo')!;
    expect(buscar).toBeDefined();
    e = jugar(e, { opcion: buscar.id, inversion: 0 }, m);
    expect(e.finanzas.empleo).toBe('empleado');
  });

  it('media jornada: mitad del sueldo, mitad de las horas de trabajo y trabajo −1', () => {
    const m = con([SIN_RIESGO]);
    const e = conOpciones(m);
    const d = jugar(e, pausa({ ...e.plan, jornada: 'media' }), m);
    expect(d.registro.pesos.find((x) => x.concepto === 'Sueldo (media jornada)')!.monto).toBe(3 * e.finanzas.sueldo / 2);
    expect(d.vars.trabajo).toBe(e.vars.trabajo - 1);
  });

  it('renunciar: sin sueldo y sin renovación de contrato', () => {
    const m = con([SIN_RIESGO]);
    const e = conOpciones(m, { ronda: 4 });
    const d = jugar(e, pausa({ ...e.plan, jornada: 'renuncia' }), m);
    expect(d.finanzas.empleo).toBe('renunciado');
    expect(d.registro.pesos.some((x) => x.concepto.startsWith('Sueldo'))).toBe(false);
    expect(d.registro.tiradas.some((x) => x.tipo === 'renovacion')).toBe(false);
  });

  it('"Sin red": trabajo en 0 no es Game Over si la música cubre tu gasto', () => {
    const m: Mundo = { ...con([60, SIN_RIESGO]), metaCubre: () => true };
    const e = estadoCon(m, { trabajo: 1 }, {
      cuerda: { usos: { trabajo: 2 }, activas: [], recuperacionPendiente: [] },
      situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [opcion({ id: 'a', fracaso: { trabajo: -1 } })] },
    });
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(d.vars.trabajo).toBe(0);
    expect(d.fin).toBeNull();
  });
});

describe('ingresos musicales y meta', () => {
  it('el streaming con pocos oyentes da casi nada', () => {
    expect(streamingTrimestre(3, r)).toBeLessThan(1000);
    expect(streamingTrimestre(10_000, r)).toBeGreaterThan(100_000);
  });

  it('una opción con ingreso suma ingreso musical si sale bien; su costo en pesos es gasto musical', () => {
    const m = con([40, SIN_RIESGO]);
    const e = estadoCon(m, {}, {
      situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [opcion({ id: 'a', costoPesos: 30_000, ingreso: 80_000 })] },
    });
    const h = jugar(e, { opcion: 'a', inversion: 0 }, m).finanzas.historial.at(-1)!;
    expect(h.ingresoMusical).toBeGreaterThanOrEqual(80_000);
    expect(h.gastoMusical).toBe(30_000);
  });

  it('la meta se cumple cuando el neto musical del trimestre cubre el gasto de esos meses', () => {
    const e = nuevaPartida(perfilEjemplo(), 'meta', m0);
    const g = gastoMensual(e.finanzas);
    const h = { ronda: 1, ingresoMusical: 0, gastoMusical: 0, gastoMensual: g, gastoTrimestre: 3 * g, saldo: 0, deuda: 0 };
    expect(metaCubrePorDefecto({ ...e, finanzas: { ...e.finanzas, historial: [{ ...h, neto: 3 * g }] } })).toBe(true);
    expect(metaCubrePorDefecto({ ...e, finanzas: { ...e.finanzas, historial: [{ ...h, neto: 3 * g - 1 }] } })).toBe(false);
  });

  it('hito de ingreso: el neto musical llega al 25% del gasto', () => {
    const m = con([40, SIN_RIESGO]);
    const e = estadoCon(m, {}, {
      situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [opcion({ id: 'a', ingreso: 1_000_000 })] },
    });
    expect(jugar(e, { opcion: 'a', inversion: 0 }, m).hitos.ingreso_25).toBe(1);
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
