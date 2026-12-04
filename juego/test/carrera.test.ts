import { describe, expect, it } from 'vitest';
import {
  cobrarFuentes, modificadoresDeFormula, olvidoDeOyentes, oyentesPorCancion, publicar, puntosAudiencia,
  puntosCatalogo, revisarConvenio,
} from '../motor/carrera.ts';
import { descanso } from '../motor/horas.ts';
import { jugar, nuevaPartida, PAUSA } from '../motor/partida.ts';
import type { Estado, Mundo, OpcionPreparada } from '../motor/tipos.ts';
import { dadosFijos, estadoCon, mundo, opcion, perfilEjemplo } from './ayuda.ts';

const SIN_RIESGO = 100;
const m0 = mundo();
const r = m0.reglas;
const nueva = (): Estado => structuredClone(nuevaPartida(perfilEjemplo(), 'carrera', m0));
const con = (dados: number[]): Mundo => ({ ...mundo(), d100: dadosFijos(dados) });
function conOpciones(m: Mundo, opciones: OpcionPreparada[], extra: Partial<Estado> = {}): Estado {
  return estadoCon(m, {}, { situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones }, ...extra });
}
const pausa = { opcion: PAUSA, inversion: 0 };

describe('publicar', () => {
  it('pasa canciones de terminadas a publicadas, sin dado, y trae oyentes según sonido y difusión', () => {
    const b = nueva();
    b.cantidades.cancionesTerminadas = 2;
    b.plan = { ...b.plan, publicar: 1 };
    const antes = b.cantidades.oyentes;
    expect(publicar(b, r)).toBe(1);
    expect(b.cantidades.cancionesTerminadas).toBe(1);
    expect(b.cantidades.cancionesPublicadas).toBe(5);
    expect(b.cantidades.oyentes - antes).toBe(Math.round(oyentesPorCancion(b, r)));
    expect(b.carrera.ultimaPublicacion).toBe(1);
  });

  it('no se publica más de lo terminado', () => {
    const b = nueva();
    b.plan = { ...b.plan, publicar: 3 };
    expect(publicar(b, r)).toBe(0);
  });

  it('una playlist o un sello multiplican los oyentes de la próxima publicación, una vez', () => {
    const b = nueva();
    b.cantidades.cancionesTerminadas = 2;
    b.plan = { ...b.plan, publicar: 1 };
    b.carrera.multiplicador = 5;
    const antes = b.cantidades.oyentes;
    publicar(b, r);
    expect(b.cantidades.oyentes - antes).toBe(Math.round(oyentesPorCancion(b, r) * 5));
    expect(b.carrera.multiplicador).toBe(1);
  });

  it('publicar cuesta 2 horas por canción en la semana del trimestre', () => {
    const b = nueva();
    const d = descanso(b, r);
    b.plan = { ...b.plan, publicar: 1 };
    expect(descanso(b, r)).toBeCloseTo(d - 2 / 13);
  });
});

describe('oyentes que bajan', () => {
  it('tras 2 rondas sin publicar, −10% por ronda, con piso del 30% del máximo', () => {
    const b = nueva();
    b.cantidades.oyentes = 100;
    b.carrera.oyentesMax = 100;
    b.ronda = 2;
    olvidoDeOyentes(b, r);
    expect(b.cantidades.oyentes).toBe(90);
    b.cantidades.oyentes = 31;
    olvidoDeOyentes(b, r);
    expect(b.cantidades.oyentes).toBe(30);
  });

  it('si publicaste hace poco, no bajan', () => {
    const b = nueva();
    b.cantidades.oyentes = 100;
    b.carrera.ultimaPublicacion = 1;
    b.ronda = 2;
    olvidoDeOyentes(b, r);
    expect(b.cantidades.oyentes).toBe(100);
  });
});

describe('fuentes de ingreso', () => {
  it('una opción que sale bien abre una fuente; paga cada mes y usa horas de la semana', () => {
    const m = con([40, SIN_RIESGO, SIN_RIESGO]);
    const fuente = { id: 'alumnos', nombre: 'Alumnos particulares', pesosMes: 100_000, horasSemana: 3 };
    const e = conOpciones(m, [opcion({ id: 'a', fuente })]);
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(d.carrera.fuentes.map((f) => f.id)).toEqual(['alumnos']);
    expect(d.registro.pesos.find((x) => x.concepto === 'Alumnos particulares')!.monto).toBe(300_000);
    expect(d.finanzas.historial.at(-1)!.ingresoMusical).toBeGreaterThanOrEqual(300_000);
    expect(descanso(d, r)).toBeCloseTo(descanso({ ...d, carrera: { ...d.carrera, fuentes: [] } }, r) - 3);
  });

  it('una fuente con duración termina', () => {
    const b = nueva();
    b.carrera.fuentes = [{ id: 'x', nombre: 'Encargo', pesosMes: 1, horasSemana: 1, desde: 1, restantes: 1 }];
    cobrarFuentes(b, r);
    expect(b.carrera.fuentes).toHaveLength(0);
  });

  it('si no das abasto con tus horas, pierdes una fuente', () => {
    const m = con([SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a' })]);
    e.carrera.fuentes = [{ id: 'x', nombre: 'Residencia', pesosMes: 1, horasSemana: 200, desde: 1, restantes: null }];
    const d = jugar(e, pausa, m);
    expect(d.carrera.fuentes).toHaveLength(0);
    expect(d.registro.eventos.some((x) => x.id === 'fuente_perdida')).toBe(true);
  });

  it('se puede soltar una fuente desde el plan', () => {
    const m = con([SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a' })]);
    e.carrera.fuentes = [{ id: 'x', nombre: 'Residencia', pesosMes: 1, horasSemana: 1, desde: 1, restantes: null }];
    const d = jugar(e, { ...pausa, plan: { ...e.plan, soltar: ['x'] } }, m);
    expect(d.carrera.fuentes).toHaveLength(0);
    expect(d.plan.soltar).toEqual([]);
  });

  it('con un evento de riesgo, 25% de perder una fuente', () => {
    const m = con([40, 5, 1, 20]);
    const e = conOpciones(m, [opcion({ id: 'a' })]);
    e.carrera.fuentes = [{ id: 'x', nombre: 'Residencia', pesosMes: 1, horasSemana: 1, desde: 1, restantes: null }];
    expect(jugar(e, { opcion: 'a', inversion: 0 }, m).carrera.fuentes).toHaveLength(0);
  });
});

describe('resultados diferidos', () => {
  it('el dado se tira después, con la probabilidad del momento en que elegiste', () => {
    const m = con([SIN_RIESGO, SIN_RIESGO, 30, SIN_RIESGO]);
    const o = opcion({ id: 'sello', prob: 50, diferido: { rondas: 1 }, exito: { contactos: 1 }, hitos: { alElegir: [], exito: ['lanzamiento_con_sello'] } });
    let e = conOpciones(m, [o]);
    e = jugar(e, { opcion: 'sello', inversion: 0 }, m);
    expect(e.registro.tiradas.some((t) => t.tipo === 'opcion' && t.ronda === 1)).toBe(false);
    expect(e.carrera.pendientes).toHaveLength(1);
    e = jugar(e, pausa, m);
    const t = e.registro.tiradas.find((x) => x.tipo === 'diferido')!;
    expect(t.tipo === 'diferido' && t.umbral).toBe(50);
    expect(e.hitos.lanzamiento_con_sello).toBe(2);
    expect(e.carrera.pendientes).toHaveLength(0);
  });
});

describe('Fondo de la Música', () => {
  it('fórmula: 30% + 3% por punto de catálogo sobre 5 + 2% por punto de contactos sobre 4, menos lo incumplido', () => {
    const e = nueva();
    e.cantidades.cancionesPublicadas = 21; // 7 puntos
    e.vars.contactos = 6;
    e.carrera.penalizacionFondo = -10;
    const mods = modificadoresDeFormula(e, { formula: 'fondo' }, r);
    expect(mods.map((x) => x.valor)).toEqual([6, 4, -10]);
  });

  it('ganarlo firma un convenio; cumplir un hito paga honorarios', () => {
    // Con el perfil de ejemplo la probabilidad es baja (14%): un 5 es éxito grande.
    const m = con([SIN_RIESGO, SIN_RIESGO, 5, 30, SIN_RIESGO]);
    const o = opcion({ id: 'postular', prob: 30, diferido: { rondas: 1 }, especial: 'fondo', formula: 'fondo', hitos: { alElegir: ['postular_fondo'], exito: ['fondo_ganado'] } });
    let e = conOpciones(m, [o]);
    e = jugar(e, { opcion: 'postular', inversion: 0 }, m);
    e = jugar(e, pausa, m);
    expect(e.hitos.fondo_ganado).toBe(2);
    expect(e.carrera.convenio).not.toBeNull();
    const hito = e.situacion!.opciones.find((x) => x.id === 'convenio_hito')!;
    expect(hito).toBeDefined();
    e = jugar(e, { opcion: hito.id, inversion: 0 }, m);
    expect(e.carrera.convenio!.cumplidos).toBe(1);
    expect(e.registro.pesos.some((x) => x.concepto.startsWith('Ingreso: Cumples el hito 1') && x.monto === hito.ingreso)).toBe(true);
  });

  it('un hito vencido: primero una prórroga; si vuelve a vencer, reputación −1 y −10% para el futuro', () => {
    const b = nueva();
    b.carrera.convenio = { monto: 1, hitos: 2, cumplidos: 0, plazo: 1, prorroga: false, honorarioPorHito: 1 };
    b.vars.reputacion = 3;
    revisarConvenio(b, r);
    expect(b.carrera.convenio!.prorroga).toBe(true);
    b.ronda = b.carrera.convenio!.plazo;
    revisarConvenio(b, r);
    expect(b.carrera.convenio).toBeNull();
    expect(b.vars.reputacion).toBe(2);
    expect(b.carrera.penalizacionFondo).toBe(-10);
  });

  it('si se cierra la ventana del Fondo sin postular, el juego avisa', () => {
    const m = con([SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a' })], { ronda: 3, etapa: 1 }); // jun–ago 2027
    const d = jugar(e, pausa, m);
    expect(d.registro.eventos.some((x) => x.id === 'ventana_fondo')).toBe(true);
  });
});

describe('playlist "Sur Sintético"', () => {
  it('fórmula: 40% + 3% por punto de audiencia sobre 4 + 3% por punto de catálogo sobre 6', () => {
    const e = nueva();
    e.cantidades.oyentes = 1000; // 6 puntos
    e.cantidades.cancionesPublicadas = 12; // 4 puntos
    expect(modificadoresDeFormula(e, { formula: 'playlist' }, r).map((x) => x.valor)).toEqual([6, -6]);
  });

  it('audiencia y catálogo se traducen a puntos por tramos', () => {
    expect(puntosAudiencia(3, r)).toBe(0);
    expect(puntosAudiencia(10, r)).toBe(2);
    expect(puntosAudiencia(10_000, r)).toBe(8);
    expect(puntosCatalogo(5, r)).toBe(1);
    expect(puntosCatalogo(60, r)).toBe(10);
  });
});
