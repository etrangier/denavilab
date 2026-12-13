import { describe, expect, it } from 'vitest';
import { rondaConFecha } from '../motor/calendario.ts';
import {
  avanzarNivel, costoClases, descanso, efectosDeHabitos, efectosDelMes, efectosDelTiempo, frutosDeLaSemana,
  horasParaSubir, nivelDe, olvidarHabilidades, practicar, riesgoDeInvierno, tiempoLibre,
} from '../motor/horas.ts';
import { JugadaInvalida, jugar, nuevaPartida, PAUSA, probabilidadMostrada } from '../motor/partida.ts';
import type { Estado, Plan } from '../motor/tipos.ts';
import { estadoCon, mundo, opcion, perfilEjemplo } from './ayuda.ts';

const m = mundo();
const r = m.reglas;
const nueva = (): Estado => structuredClone(nuevaPartida(perfilEjemplo(), 'horas', m));

describe('la semana tiene 168 horas', () => {
  it('tiempo libre = 168 − sueño − trabajo − horas fijas', () => {
    const e = nueva();
    expect(tiempoLibre(e, r)).toBe(168 - 7 * 7 - 44 - 25);
  });

  it('con poco descanso promedio en el mes, la salud baja 1 al cierre de mes', () => {
    const b = nueva();
    b.plan = { ...b.plan, cuidar: [] }; // sin descanso compartido (test/vinculos.test.ts)
    b.plan = { ...b.plan, produccion: tiempoLibre(b, r) - 10 - b.plan.vinculos - 6 };
    expect(descanso(b, r)).toBeCloseTo(10);
    const s = b.vars.salud;
    for (let i = 0; i < 4; i++) efectosDelTiempo(b, r); // las semanas del mes
    expect(b.vars.salud).toBe(s); // 10 h de descanso no sacan nada del sueño
    expect(b.mesEnCurso).toEqual({ semanas: 4, descanso: 40, deficit: 0 });
    efectosDelMes(b, r);
    expect(b.vars.salud).toBe(s - 1); // promedio 10 < 14
    expect(b.mesEnCurso).toEqual({ semanas: 0, descanso: 0, deficit: 0 });
  });

  it('si el plan pasa tu tiempo libre, las horas salen del sueño: al cerrar el mes, salud −1 cada 5 horas de promedio', () => {
    const b = nueva();
    b.plan = { ...b.plan, produccion: b.plan.produccion + descanso(b, r) + 11 };
    const s = b.vars.salud;
    for (let i = 0; i < 4; i++) efectosDelTiempo(b, r);
    expect(b.vars.salud).toBe(s);
    expect(b.mesEnCurso.deficit).toBeCloseTo(44);
    efectosDelMes(b, r);
    // −2 por las 11 h de promedio y −1 por el descanso bajo el mínimo.
    expect(b.vars.salud).toBe(s - 3);
  });

  it('las horas de una opción caen enteras en su semana', () => {
    const b = nueva();
    const d = descanso(b, r);
    b.finanzas.semana.horasOpcion = 26;
    expect(descanso(b, r)).toBeCloseTo(d - 26);
  });

  it('sin red de personas, al cierre de mes: menos de 4 horas para tu gente, vínculos −1; 10 o más, +1 hasta 7', () => {
    const b = nueva();
    b.personas = [];
    b.plan = { ...b.plan, vinculos: 2 };
    const v = b.vars.vinculos;
    efectosDelMes(b, r);
    expect(b.vars.vinculos).toBe(v - 1);
    b.plan = { ...b.plan, vinculos: 12 };
    efectosDelMes(b, r);
    expect(b.vars.vinculos).toBe(v);
  });
});

describe('habilidades por horas', () => {
  it('del nivel n al n+1 cuesta 30 × n horas; del 0 al 1, 15', () => {
    expect(horasParaSubir(0, 1, r)).toBe(15);
    expect(horasParaSubir(2, 1, r)).toBe(60);
    expect(horasParaSubir(4.3, 1, r)).toBe(120);
  });

  it('con profesor, 30% menos; a tu pinta, el doble', () => {
    expect(horasParaSubir(2, r.aprendizaje.factor.profesor, r)).toBeCloseTo(42);
    expect(horasParaSubir(2, r.aprendizaje.factor.pinta, r)).toBe(120);
  });

  it('las horas cruzan niveles y la curva se hace más lenta', () => {
    expect(avanzarNivel(0, 15 + 30, 1, r)).toBe(2);
    expect(avanzarNivel(2, 30, 1, r)).toBe(2.5);
  });

  it('practicar en el plan sube la habilidad al cierre de la semana', () => {
    const b = nueva();
    b.plan = { ...b.plan, practica: { teclado: 2 }, modos: { teclado: 'metodo' } };
    practicar(b, r);
    // 2 horas con método desde 2: 2 / 60 de nivel.
    expect(b.habilidades.teclado).toBeCloseTo(2 + 2 / 60, 3);
  });

  it('producir enseña producción y mezcla, a la mitad', () => {
    const b = nueva();
    const antes = b.habilidades.mezcla;
    b.plan = { ...b.plan, produccion: 2 };
    practicar(b, r);
    expect(b.habilidades.mezcla).toBeCloseTo(antes + 1 / horasParaSubir(antes, 2, r), 4);
  });

  it('olvido lento: tras 52 semanas sin práctica baja 0,034 al cierre de cada mes, sin bajar del entero alcanzado', () => {
    const b = nueva();
    b.habilidades.teoria = 3.5;
    b.aprendizaje.piso.teoria = 3;
    b.aprendizaje.ultimaPractica.teoria = 1;
    b.ronda = 52;
    olvidarHabilidades(b, r);
    expect(b.habilidades.teoria).toBe(3.5); // todavía no pasó un año
    b.ronda = 53;
    olvidarHabilidades(b, r);
    expect(b.habilidades.teoria).toBeCloseTo(3.5 - r.aprendizaje.olvidoPorMes, 4);
    practicar(b, r); // practicar nunca baja
    expect(b.habilidades.teoria).toBeCloseTo(3.5 - r.aprendizaje.olvidoPorMes, 4);
    b.habilidades.teoria = 3.02;
    olvidarHabilidades(b, r);
    expect(b.habilidades.teoria).toBe(3);
  });

  it('el profesor cuesta una clase al mes por habilidad que practicas', () => {
    const plan: Plan = { ...nueva().plan, practica: { teclado: 2, canto: 0 }, modos: { teclado: 'profesor', canto: 'profesor' } };
    expect(costoClases(plan, r)).toBe(r.aprendizaje.claseMensual);
  });

  it('la difusión trae oyentes si tienes algo publicado, acumulando las horas semana a semana (las canciones van por fases: test/crear.test.ts)', () => {
    const b = nueva();
    b.plan = { ...b.plan, produccion: 4, difusion: 2 };
    const antes = b.cantidades.oyentes;
    for (let i = 0; i < 4; i++) frutosDeLaSemana(b, r);
    expect(b.cantidades.oyentes - antes).toBe(0); // 8 horas: todavía no llega a 10
    frutosDeLaSemana(b, r);
    expect(b.cantidades.cancionesTerminadas).toBe(0);
    expect(b.cantidades.oyentes - antes).toBe(Math.floor((5 * 2) / r.horas.horasPorOyente));
  });
});

describe('hábitos y salud', () => {
  it('3 hábitos durante 2 meses seguidos: salud +1 al cierre de mes', () => {
    const b = nueva();
    b.plan = { ...b.plan, habitos: ['sueno', 'movimiento', 'alimentacion'] };
    const s = b.vars.salud;
    efectosDeHabitos(b, r);
    expect(b.vars.salud).toBe(s);
    efectosDeHabitos(b, r);
    expect(b.vars.salud).toBe(s + 1);
  });

  it('con uno o ninguno, salud −1 cada mes', () => {
    const b = nueva();
    b.habitos.meses = {};
    b.plan = { ...b.plan, habitos: ['sueno'] };
    const s = b.vars.salud;
    efectosDeHabitos(b, r);
    expect(b.vars.salud).toBe(s - 1);
  });

  it('dejar un hábito que llevabas baja la salud de inmediato', () => {
    const b = nueva(); // trae sueño y alimentación desde antes
    b.plan = { ...b.plan, habitos: ['sueno', 'movimiento'] };
    const s = b.vars.salud;
    efectosDeHabitos(b, r);
    expect(b.vars.salud).toBe(s - 1);
    expect(b.registro.cambios.at(-1)!.causa).toMatch(/Comer bien/);
  });

  it('en invierno, sin moverte, el riesgo de la semana sube 5', () => {
    const e = nueva();
    const julio = rondaConFecha(2027, 7, 5, r); // una semana de julio de 2027
    const abril = rondaConFecha(2027, 4, 5, r);
    expect(riesgoDeInvierno({ ...e, ronda: julio }, r)).toBe(5);
    expect(riesgoDeInvierno({ ...e, ronda: julio, plan: { ...e.plan, habitos: ['movimiento'] } }, r)).toBe(0);
    expect(riesgoDeInvierno({ ...e, ronda: abril }, r)).toBe(0);
  });
});

describe('sonido y voz', () => {
  it('sonido = promedio de producción y mezcla + equipo', () => {
    const e = nueva(); // producción 6, mezcla 4; el equipo cubre producir, grabar y mezclar (3 × 0,25), dominio 0
    expect(nivelDe(e, 'sonido', r)).toBeCloseTo(5 + 0.75);
  });

  it('voz = la mejor entre tu canto y la del colaborador vocal', () => {
    const e = nueva(); // canto 0, colaborador de voz con interés bajo
    expect(nivelDe(e, 'voz', r)).toBe(r.derivadas.vozColaborador.bajo);
  });

  it('una opción que pide sonido usa el nivel derivado', () => {
    const e = estadoCon(m, {}, {
      situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [opcion({ id: 'a', prob: 50, habilidad: 'sonido' })] },
    });
    expect(probabilidadMostrada(e, e.situacion!.opciones[0]!, 0, m)).toBe(50); // sonido 5,75 → 5 → +0
  });
});

describe('el plan semanal', () => {
  it('un plan con horas negativas se rechaza', () => {
    const e = nueva();
    expect(() => jugar(e, { opcion: PAUSA, inversion: 0, plan: { ...e.plan, produccion: -1 } }, m)).toThrow(JugadaInvalida);
  });
});
