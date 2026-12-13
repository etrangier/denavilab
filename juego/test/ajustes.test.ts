// DISENO_AJUSTES_REGLAS.md: gran éxito, gran fracaso, impulso y olvido de la escena.
import { describe, expect, it } from 'vitest';
import { mesesEntre } from '../motor/calendario.ts';
import { olvidoDeReputacion } from '../motor/carrera.ts';
import { esDeCarrera, jugar, PAUSA } from '../motor/partida.ts';
import { aplicarCambio } from '../motor/reglas.ts';
import type { Estado, Mundo, OpcionPreparada } from '../motor/tipos.ts';
import { dadosFijos, estadoCon, mundo, opcion } from './ayuda.ts';

const SIN_RIESGO = 100;
const m0 = mundo();
const r = m0.reglas;
const con = (dados: number[]): Mundo => ({ ...mundo(), d100: dadosFijos(dados) });
function conOpciones(m: Mundo, opciones: OpcionPreparada[], vars = {}, extra: Partial<Estado> = {}): Estado {
  const e = estadoCon(m, vars, { situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones }, ...extra });
  e.plan = { ...e.plan, cuidar: [] };
  return e;
}
const elegir = (id: string) => ({ opcion: id, inversion: 0 });

describe('parte A: el gran éxito trae una recompensa extra', () => {
  it('duplica los efectos positivos, no los costos ni lo negativo', () => {
    const m = con([3, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', costo: { salud: -1 }, exito: { motivacion: 1, salud: -1 } })], { motivacion: 4, salud: 6 });
    const d = jugar(e, elegir('a'), m);
    expect(d.vars.motivacion).toBe(4 + 1 + 1 + 2); // éxito, el doble y el extra
    expect(d.vars.salud).toBe(4); // costo −1 y éxito −1, una sola vez
  });

  it('duplica el ingreso', () => {
    const conIngreso = opcion({ id: 'a', ingreso: 100000 });
    const normal = jugar(conOpciones(con([40, SIN_RIESGO]), [conIngreso]), elegir('a'), con([40, SIN_RIESGO]));
    const grande = jugar(conOpciones(con([3, SIN_RIESGO]), [conIngreso]), elegir('a'), con([3, SIN_RIESGO]));
    const ingreso = (x: Estado) => x.registro.pesos.filter((a) => a.concepto.includes('Opción de prueba') && a.monto > 0).reduce((s, a) => s + a.monto, 0);
    expect(ingreso(normal)).toBe(100000);
    expect(ingreso(grande)).toBe(200000);
  });

  it('en una opción de carrera suma reputación +2', () => {
    const m = con([3, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', exito: { contactos: 1 } })], { reputacion: 4, contactos: 3 });
    const d = jugar(e, elegir('a'), m);
    expect(d.vars.contactos).toBe(5);
    expect(d.vars.reputacion).toBe(6);
  });

  it('qué cuenta como carrera', () => {
    expect(esDeCarrera(opcion({ exito: { credibilidad: 1 } }))).toBe(true);
    expect(esDeCarrera(opcion({ formula: 'playlist' }))).toBe(true);
    expect(esDeCarrera(opcion({ fuente: { id: 'f', nombre: 'F', pesosMes: 1, horasSemana: 1 } }))).toBe(true);
    expect(esDeCarrera(opcion({ exito: { motivacion: 1 } }))).toBe(false);
  });

  it('si la opción trae su propio éxito grande, manda ese', () => {
    const m = con([3, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', exito: { contactos: 1 }, exitoGrande: { salud: 1 } })], { reputacion: 4, contactos: 3, salud: 5, motivacion: 5 });
    const d = jugar(e, elegir('a'), m);
    expect(d.vars.contactos).toBe(4);
    expect(d.vars.salud).toBe(6);
    expect(d.vars.reputacion).toBe(4);
    expect(d.vars.motivacion).toBe(5);
  });
});

describe('parte C: impulso sobre el tope', () => {
  it('lo que sube sobre 10 se guarda como impulso, con tope 3', () => {
    const m = con([SIN_RIESGO]);
    let e = estadoCon(m, { motivacion: 10 });
    e = jugar(e, { opcion: PAUSA, inversion: 0 }, m);
    expect(e.vars.motivacion).toBe(10);
    expect(e.impulso.motivacion).toBe(1);
    const b = structuredClone(e);
    aplicarCambio(b, 'motivacion', 5, 'prueba', r);
    expect(b.impulso.motivacion).toBe(3);
    expect(b.registro.cambios.at(-1)!.causa).toContain('impulso');
  });

  it('cuando la motivación baja, el impulso se gasta primero', () => {
    const b = estadoCon(m0, { motivacion: 10 }, { impulso: { motivacion: 2 } });
    aplicarCambio(b, 'motivacion', -3, 'golpe', r);
    expect(b.vars.motivacion).toBe(9);
    expect(b.impulso.motivacion).toBe(0);
  });

  it('las otras variables no guardan impulso', () => {
    const b = estadoCon(m0, { salud: 10 });
    aplicarCambio(b, 'salud', 2, 'prueba', r);
    expect(b.impulso.salud).toBeUndefined();
  });
});

describe('parte D: la escena te olvida si dejas de publicar', () => {
  /** Publicaste por última vez en la semana 1; la ronda es la primera semana del mes que cae `meses` meses después. */
  const sinPublicar = (meses: number, reputacion: number): Estado => {
    const b = estadoCon(m0, { reputacion });
    let ronda = 1;
    while (mesesEntre(1, ronda, r) < meses) ronda++;
    expect(mesesEntre(1, ronda, r)).toBe(meses);
    b.ronda = ronda;
    b.carrera = { ...b.carrera, ultimaPublicacion: 1 };
    return b;
  };
  it('a los 24 meses sin publicar baja −1, y otra vez cada 12', () => {
    expect(r.olvidoReputacion).toMatchObject({ mesesSinPublicar: 24, cadaMeses: 12 });
    for (const [meses, baja] of [[23, 0], [24, 1], [25, 0], [36, 1], [48, 1]] as const) {
      const b = sinPublicar(meses, 8);
      olvidoDeReputacion(b, r);
      expect(8 - b.vars.reputacion, `${meses} meses`).toBe(baja);
    }
  });

  it('avisa un mes antes', () => {
    const b = sinPublicar(23, 8);
    olvidoDeReputacion(b, r);
    expect(b.registro.eventos.some((x) => x.tipo === 'aviso' && x.id === 'olvido_cerca')).toBe(true);
  });

  it('nunca baja de 3 por olvido', () => {
    const b = sinPublicar(24, 3);
    olvidoDeReputacion(b, r);
    expect(b.vars.reputacion).toBe(3);
    const c = sinPublicar(24, 3.5);
    olvidoDeReputacion(c, r);
    expect(c.vars.reputacion).toBe(3);
  });
});
