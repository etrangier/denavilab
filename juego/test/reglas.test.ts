import { describe, expect, it } from 'vitest';
import { inversionMaxima } from '../motor/finanzas.ts';
import {
  alerta, aplicarCambio, apoyoDisponible, calcularUmbral, clasificarTirada, criticasEnRojo,
  modificadorHabilidad, motivacionPorFracaso, probabilidadRiesgo, rachaActiva,
} from '../motor/reglas.ts';
import { estadoCon, mundo, reglas } from './ayuda.ts';

const r = reglas();

describe('d100', () => {
  it('el umbral suma los modificadores y se limita a 10–90', () => {
    expect(calcularUmbral(50, [{ causa: 'a', valor: -3 }, { causa: 'b', valor: 10 }], r)).toBe(57);
    expect(calcularUmbral(95, [], r)).toBe(90);
    expect(calcularUmbral(5, [], r)).toBe(10);
  });

  it('éxito si el dado es menor o igual al umbral', () => {
    expect(clasificarTirada(50, 50, r)).toBe('exito');
    expect(clasificarTirada(51, 50, r)).toBe('fracaso');
  });

  it('1–10 siempre es éxito grande y 91–100 siempre es fracaso grande', () => {
    expect(clasificarTirada(1, 10, r)).toBe('exito_grande');
    expect(clasificarTirada(10, 10, r)).toBe('exito_grande');
    expect(clasificarTirada(11, 90, r)).toBe('exito');
    expect(clasificarTirada(90, 90, r)).toBe('exito');
    expect(clasificarTirada(91, 90, r)).toBe('fracaso_grande');
    expect(clasificarTirada(100, 90, r)).toBe('fracaso_grande');
  });
});

describe('racha y compromiso total', () => {
  it('la racha se activa con dos fracasos seguidos', () => {
    expect(rachaActiva(1, r)).toBe(false);
    expect(rachaActiva(2, r)).toBe(true);
  });

  it('un fracaso normal no baja la motivación; el segundo seguido baja 1', () => {
    expect(motivacionPorFracaso('fracaso', 1, r)).toBe(0);
    expect(motivacionPorFracaso('fracaso', 2, r)).toBe(-1);
    expect(motivacionPorFracaso('fracaso', 3, r)).toBe(-1);
  });

  it('el fracaso grande no suma el −1 de la racha', () => {
    expect(motivacionPorFracaso('fracaso_grande', 2, r)).toBe(0);
  });
});

describe('modificadores', () => {
  it('habilidad: 4 puntos por nivel sobre o bajo 5 (DISENO_HORAS_QUE_PESAN R1)', () => {
    expect(modificadorHabilidad(5, r)).toBe(0);
    expect(modificadorHabilidad(8, r)).toBe(12);
    expect(modificadorHabilidad(2, r)).toBe(-12);
  });

  it('inversión: hasta 3 puntos de 5% del sueldo cada uno, sin quedar en sobregiro', () => {
    const m = mundo();
    const e = estadoCon(m);
    const punto = e.finanzas.sueldo * 0.05;
    const o = { costo: {} };
    expect(inversionMaxima({ finanzas: { ...e.finanzas, pesos: 10 * punto } }, o, r)).toBe(3);
    expect(inversionMaxima({ finanzas: { ...e.finanzas, pesos: 2 * punto } }, o, r)).toBe(2);
    expect(inversionMaxima({ finanzas: { ...e.finanzas, pesos: punto - 1 } }, o, r)).toBe(0);
    expect(inversionMaxima({ finanzas: { ...e.finanzas, pesos: 3 * punto } }, { costoPesos: punto, costo: {} }, r)).toBe(2);
  });

  it('para el dado cuenta la parte entera de la habilidad', () => {
    expect(modificadorHabilidad(4.7, r)).toBe(-4);
  });
});

describe('alertas y evento de riesgo', () => {
  it('amarilla en 3 o menos, roja en 2 o menos', () => {
    expect(alerta(4, r)).toBeNull();
    expect(alerta(3, r)).toBe('amarilla');
    expect(alerta(2, r)).toBe('roja');
    expect(alerta(0, r)).toBe('roja');
  });

  it('riesgo: 10% + 5% por crítica en rojo, con tope de 25%', () => {
    const m = mundo();
    expect(probabilidadRiesgo(estadoCon(m, { caja: 5, salud: 5 }).vars, r)).toBe(10);
    expect(probabilidadRiesgo(estadoCon(m, { caja: 2, salud: 5 }).vars, r)).toBe(15);
    expect(probabilidadRiesgo(estadoCon(m, { caja: 2, salud: 1, trabajo: 2 }).vars, r)).toBe(25);
    expect(probabilidadRiesgo(estadoCon(m, { caja: 2, salud: 1, trabajo: 2, motivacion: 1 }).vars, r)).toBe(25);
  });

  it('las no críticas en rojo no suben el riesgo', () => {
    const m = mundo();
    expect(criticasEnRojo(estadoCon(m, { vinculos: 0, reputacion: 0 }).vars, r)).toEqual([]);
  });
});

describe('en la cuerda', () => {
  it('una crítica en 2 o menos no llega a 0 de un golpe: queda en 1', () => {
    const b = estadoCon(mundo(), { caja: 2 });
    aplicarCambio(b, 'caja', -3, 'golpe', r);
    expect(b.vars.caja).toBe(1);
    expect(b.cuerda.usos.caja).toBe(1);
    expect(b.cuerda.activas).toContain('caja');
    expect(b.cuerda.recuperacionPendiente).toContain('caja');
    expect(b.registro.cambios.at(-1)!.causa).toMatch(/en la cuerda/);
  });

  it('en suave hay dos usos por variable; el tercero llega a 0', () => {
    const b = estadoCon(mundo(), { salud: 1 });
    aplicarCambio(b, 'salud', -1, 'golpe 1', r);
    aplicarCambio(b, 'salud', -1, 'golpe 2', r);
    expect(b.vars.salud).toBe(1);
    expect(b.cuerda.usos.salud).toBe(2);
    aplicarCambio(b, 'salud', -1, 'golpe 3', r);
    expect(b.vars.salud).toBe(0);
  });

  it('en realista hay un solo uso', () => {
    const rr = reglas((x) => { x.dificultad = 'realista'; });
    const b = estadoCon(mundo(), { salud: 1 });
    aplicarCambio(b, 'salud', -1, 'golpe 1', rr);
    aplicarCambio(b, 'salud', -1, 'golpe 2', rr);
    expect(b.vars.salud).toBe(0);
  });

  it('si estaba en 3 o más, la red no aplica (regla tal como está escrita)', () => {
    const b = estadoCon(mundo(), { caja: 3 });
    aplicarCambio(b, 'caja', -3, 'golpe', r);
    expect(b.vars.caja).toBe(0);
  });

  it('las variables no críticas no tienen red', () => {
    const b = estadoCon(mundo(), { vinculos: 1 });
    aplicarCambio(b, 'vinculos', -1, 'golpe', r);
    expect(b.vars.vinculos).toBe(0);
  });

  it('sale de la cuerda al volver a 3 o más', () => {
    const b = estadoCon(mundo(), { caja: 2 });
    aplicarCambio(b, 'caja', -2, 'golpe', r);
    aplicarCambio(b, 'caja', 2, 'alivio', r);
    expect(b.vars.caja).toBe(3);
    expect(b.cuerda.activas).not.toContain('caja');
  });

  it('cada cambio queda registrado con su causa', () => {
    const b = estadoCon(mundo(), { vinculos: 5 });
    aplicarCambio(b, 'vinculos', 2, 'un asado', r);
    expect(b.registro.cambios.at(-1)).toEqual({ ronda: 1, variable: 'vinculos', antes: 5, despues: 7, causa: 'un asado' });
  });
});

describe('recurso de apoyo', () => {
  const base = { fracasosSeguidos: 0, cuerda: { usos: {}, activas: [], recuperacionPendiente: [] }, apoyo: { ultimaRonda: null }, ronda: 5 };

  it('aparece con 2 críticas en rojo, una en la cuerda o 3 fracasos seguidos', () => {
    const m = mundo();
    const vars = estadoCon(m).vars;
    expect(apoyoDisponible({ ...base, vars }, r)).toBe(false);
    expect(apoyoDisponible({ ...base, vars: { ...vars, caja: 2, salud: 2 } }, r)).toBe(true);
    expect(apoyoDisponible({ ...base, vars, cuerda: { usos: {}, activas: ['caja'], recuperacionPendiente: [] } }, r)).toBe(true);
    expect(apoyoDisponible({ ...base, vars, fracasosSeguidos: 3 }, r)).toBe(true);
  });

  it('en suave, como máximo uno cada 26 semanas', () => {
    const vars = { ...estadoCon(mundo()).vars, caja: 2, salud: 2 };
    expect(apoyoDisponible({ ...base, vars, ronda: 30, apoyo: { ultimaRonda: 5 } }, r)).toBe(false);
    expect(apoyoDisponible({ ...base, vars, ronda: 30, apoyo: { ultimaRonda: 4 } }, r)).toBe(true);
  });
});
