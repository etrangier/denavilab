import { describe, expect, it } from 'vitest';
import {
  cobrarFuentes, modificadoresDeFormula, olvidoDeOyentes, oyentesPorCancion, publicar, puntosAudiencia,
  puntosCatalogo, revisarConvenio,
} from '../motor/carrera.ts';
import { descanso } from '../motor/horas.ts';
import { jugar, nuevaPartida, PAUSA } from '../motor/partida.ts';
import type { Estado, Mundo, OpcionPreparada } from '../motor/tipos.ts';
import { avanzarHasta, dadosFijos, estadoCon, mundo, opcion, perfilEjemplo } from './ayuda.ts';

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

  it('publicar cuesta 2 horas por canción, enteras en la semana en que publicas', () => {
    const b = nueva();
    b.cantidades.cancionesTerminadas = 1;
    b.plan = { ...b.plan, publicar: 1 };
    const d = descanso(b, r);
    publicar(b, r);
    expect(b.finanzas.semana.horasOpcion).toBe(2);
    expect(descanso(b, r)).toBeCloseTo(d - 2);
  });
});

describe('oyentes que bajan', () => {
  it('tras 6 meses sin publicar, −3,5% por mes, con piso del 30% del máximo', () => {
    const b = nueva();
    b.cantidades.oyentes = 100;
    b.carrera.oyentesMax = 100;
    b.ronda = 26; // cierre de mayo de 2027: 5 meses desde el inicio, todavía no
    olvidoDeOyentes(b, r);
    expect(b.cantidades.oyentes).toBe(100);
    b.ronda = 30; // cierre de junio: 6 meses
    olvidoDeOyentes(b, r);
    expect(b.cantidades.oyentes).toBe(96);
    b.cantidades.oyentes = 31;
    olvidoDeOyentes(b, r);
    expect(b.cantidades.oyentes).toBe(30);
  });

  it('si publicaste hace poco, no bajan', () => {
    const b = nueva();
    b.cantidades.oyentes = 100;
    b.carrera.ultimaPublicacion = 13; // marzo de 2027
    b.ronda = 30; // junio: 3 meses
    olvidoDeOyentes(b, r);
    expect(b.cantidades.oyentes).toBe(100);
  });
});

describe('fuentes de ingreso', () => {
  it('una opción que sale bien abre una fuente; paga al cierre de cada mes y usa horas de la semana', () => {
    // Dados: la opción, el riesgo de la semana 1 y el riesgo de las pausas de las semanas 2 a 4.
    const m = con([40, SIN_RIESGO, SIN_RIESGO, SIN_RIESGO, SIN_RIESGO]);
    const fuente = { id: 'alumnos', nombre: 'Alumnos particulares', pesosMes: 100_000, horasSemana: 3 };
    const e = conOpciones(m, [opcion({ id: 'a', fuente })]);
    let d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(d.carrera.fuentes.map((f) => f.id)).toEqual(['alumnos']);
    expect(d.registro.pesos.find((x) => x.concepto === 'Alumnos particulares')).toBeUndefined(); // todavía no cierra el mes
    expect(descanso(d, r)).toBeCloseTo(descanso({ ...d, carrera: { ...d.carrera, fuentes: [] } }, r) - 3);
    d = avanzarHasta(d, 5, m); // la semana 4 cierra diciembre
    expect(d.registro.pesos.filter((x) => x.concepto === 'Alumnos particulares').map((x) => x.monto)).toEqual([100_000]);
    expect(d.finanzas.historial.at(-1)!.ingresoMusical).toBeGreaterThanOrEqual(100_000);
  });

  it('una fuente con duración termina', () => {
    const b = nueva();
    b.carrera.fuentes = [{ id: 'x', nombre: 'Encargo', pesosMes: 1, horasSemana: 1, desde: 1, restantes: 1 }];
    cobrarFuentes(b, r);
    expect(b.carrera.fuentes).toHaveLength(0);
  });

  it('si no das abasto con tus horas, al cierre del mes pierdes una fuente', () => {
    const m = con([SIN_RIESGO, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a' })], { ronda: 3 });
    // Un poco más de lo que te queda libre: descanso negativo, sin tumbar la salud.
    const horas = Math.ceil(descanso(e, r)) + 1;
    e.carrera.fuentes = [{ id: 'x', nombre: 'Residencia', pesosMes: 1, horasSemana: horas, desde: 1, restantes: null }];
    let d = jugar(e, pausa, m); // semana 3: no cierra el mes
    expect(d.carrera.fuentes).toHaveLength(1);
    d = jugar(d, pausa, m); // semana 4: cierre de diciembre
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
    const o = opcion({ id: 'sello', prob: 50, diferido: { semanas: 1 }, exito: { contactos: 1 }, hitos: { alElegir: [], exito: ['lanzamiento_con_sello'] } });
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
    const o = opcion({ id: 'postular', prob: 30, diferido: { semanas: 1 }, especial: 'fondo', formula: 'fondo', hitos: { alElegir: ['postular_fondo'], exito: ['fondo_ganado'] } });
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
