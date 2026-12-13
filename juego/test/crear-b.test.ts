// DISENO_CREAR.md, parte B: lo que traba y lo que destraba.
// Pressfield (la resistencia), Rubin R16 (las dos dudas), R18 (distracción), R21/R22/R38 (el mazo), R47/R59 (desconectar).
import { describe, expect, it } from 'vitest';
import { publicar } from '../motor/carrera.ts';
import { cargarMazo } from '../datos/esquema.ts';
import { alResolverCrear, distraccion, empezarCancion, opcionesDeAtasco, producirCanciones, resistencia } from '../motor/crear.ts';
import { nuevaPartida } from '../motor/partida.ts';
import type { Estado, Mundo } from '../motor/tipos.ts';
import { mundo, perfilEjemplo } from './ayuda.ts';

const m0 = mundo();
const r = m0.reglas;
const mazo = cargarMazo(new URL('../datos/crear/mazo.json', import.meta.url));
const conReglas = (f: (x: Mundo['reglas']) => void) => mundo((x) => f(x as Mundo['reglas'])).reglas;
const nueva = (semilla = 'crear-b'): Estado => structuredClone(nuevaPartida(perfilEjemplo(), semilla, m0));
const atascar = (b: Estado) => { const c = empezarCancion(b, r); c.atascada = r.crear.atascoVeces; return c; };

describe('la resistencia (Pressfield)', () => {
  it('cuando gana, te comes una parte de las horas de producción y queda anotado', () => {
    const siempre = conReglas((x) => { x.crear.resistencia.base = 1000; });
    const b = nueva();
    expect(resistencia(b, 40, siempre)).toBe(40 * (1 - r.crear.resistencia.pierde));
    expect(b.crear.resistencia.ultima).toEqual({ plan: 40, cumplidas: 30 });
    expect(b.registro.eventos.at(-1)!.id).toBe('resistencia');
  });

  it('cumplir 8 semanas seguidas te vuelve profesional, y la resistencia baja', () => {
    const nunca = conReglas((x) => { x.crear.resistencia.base = -1000; });
    const b = nueva();
    for (let i = 0; i < r.crear.resistencia.semanasProfesional; i++) {
      expect(b.crear.resistencia.profesional).toBe(false);
      expect(resistencia(b, 20, nunca)).toBe(20);
    }
    expect(b.crear.resistencia.profesional).toBe(true);
    expect(b.registro.eventos.some((x) => x.id === 'profesional')).toBe(true);
  });

  it('es suave: en promedio se lleva entre 5% y 10% de las horas', () => {
    let plan = 0; let cumplidas = 0;
    for (let i = 0; i < 400; i++) { const b = nueva(`res/${i}`); plan += 40; cumplidas += resistencia(b, 40, r); }
    const perdida = 1 - cumplidas / plan;
    expect(perdida).toBeGreaterThan(0.04);
    expect(perdida).toBeLessThan(0.1);
  });

  it('sin horas de producción no hay resistencia ni tirada', () => {
    const b = nueva();
    const antes = b.registro.tiradas.length;
    expect(resistencia(b, 0, r)).toBe(0);
    expect(b.registro.tiradas.length).toBe(antes);
  });
});

describe('las dos dudas y el mazo (R16, R21, R38)', () => {
  it('dudar de la canción da más probabilidad que dudar de ti', () => {
    const b = nueva();
    atascar(b);
    const [cancion, ti] = opcionesDeAtasco(b, r);
    expect(cancion!.prob).toBe(r.crear.insistir + r.crear.dudas.cancion);
    expect(ti!.prob).toBe(r.crear.insistir + r.crear.dudas.ti);
    expect(ti!.fracaso.motivacion).toBe(r.crear.dudas.motivacionTi);
  });

  it('con mazo aparece una carta; si sale, la canción gana su energía y aprendes la técnica', () => {
    const b = nueva();
    const can = atascar(b);
    const ops = opcionesDeAtasco(b, r, mazo);
    expect(ops.map((o) => o.crear!.via ?? 'soltar')).toEqual(['cancion', 'ti', 'carta', 'soltar']);
    const o = ops[2]!;
    const carta = mazo.find((x) => x.id === o.crear!.carta)!;
    expect(o.prob).toBe(Math.max(0, Math.min(100, r.crear.insistir + carta.mod)));
    const energia = can.energia;
    alResolverCrear(b, o, true, r, mazo);
    expect(can).toMatchObject({ fase: 'construccion', atascada: 0, energia: Math.max(1, Math.min(10, energia + carta.energia)) });
    expect(b.crear.cartas).toEqual([carta.id]);
    expect(b.registro.eventos.at(-1)!.texto).toContain(carta.tecnica);
    expect(b.crear.cuaderno).toMatchObject({ 21: b.ronda, 38: b.ronda });
  });

  it('el mazo tiene ~40 cartas propias, cada una con su técnica', () => {
    expect(mazo.length).toBeGreaterThanOrEqual(35);
    expect(new Set(mazo.map((x) => x.id)).size).toBe(mazo.length);
    expect(mazo.every((x) => x.tecnica.length > 30)).toBe(true);
  });

  it('las cartas que no has usado salen más', () => {
    let nuevas = 0;
    for (let i = 0; i < 100; i++) {
      const b = nueva(`mazo/${i}`);
      atascar(b);
      b.crear.cartas = mazo.slice(0, mazo.length / 2).map((x) => x.id);
      const id = opcionesDeAtasco(b, r, mazo)[2]!.crear!.carta!;
      if (!b.crear.cartas.includes(id)) nuevas++;
    }
    expect(nuevas).toBeGreaterThan(70); // 4 a 1: se espera 80%
  });
});

describe('la pausa que destraba (R18)', () => {
  it('una pausa con una canción atascada puede destrabarla', () => {
    const b = nueva();
    const can = atascar(b);
    distraccion(b, conReglas((x) => { x.crear.distraccion = 100; }));
    expect(can).toMatchObject({ fase: 'construccion', atascada: 0 });
    expect(b.crear.cuaderno[18]).toBe(b.ronda);
  });

  it('sin canciones atascadas no tira', () => {
    const b = nueva();
    const antes = b.registro.tiradas.length;
    distraccion(b, r);
    expect(b.registro.tiradas.length).toBe(antes);
  });
});

describe('desconectar: para ti o para el algoritmo (R47, R59)', () => {
  const terminar = (para?: 'ti' | 'algoritmo') => {
    let suma = 0;
    const siempre = conReglas((x) => { x.crear.experimentar.base = 1000; });
    for (let i = 0; i < 60; i++) {
      const b = nueva(`para/${i}`);
      if (para) b.plan = { ...b.plan, para };
      producirCanciones(b, 40, siempre);
      suma += b.crear.terminadas[0]!.energia;
    }
    return suma / 60;
  };

  it('para ti, las canciones terminan con más energía; para el algoritmo, con menos', () => {
    const neutra = terminar();
    expect(terminar('ti')).toBeGreaterThan(neutra);
    expect(terminar('algoritmo')).toBeLessThan(neutra);
  });

  it('para el algoritmo, publicar trae más oyentes', () => {
    const oyentes = (para?: 'algoritmo') => {
      const b = nueva();
      b.plan = { ...b.plan, publicar: 1, ...(para ? { para } : {}) };
      b.cantidades.cancionesTerminadas = 1;
      const antes = b.cantidades.oyentes;
      publicar(b, r);
      return b.cantidades.oyentes - antes;
    };
    expect(oyentes('algoritmo')).toBeGreaterThan(oyentes());
  });
});
