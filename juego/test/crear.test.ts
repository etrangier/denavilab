// DISENO_CREAR.md, parte A: la canción con fases (Rubin, El acto de crear, R28–R37).
import { describe, expect, it } from 'vitest';
import { publicar } from '../motor/carrera.ts';
import {
  alResolverCrear, cajon, crearDelAnio, empezarCancion, envejecerVasija, guardarSemilla, juntarSemillas, opcionesDeAtasco,
  producirCanciones, rasgoCreativo,
} from '../motor/crear.ts';
import { jugar, nuevaPartida, PAUSA } from '../motor/partida.ts';
import type { Estado, Mundo } from '../motor/tipos.ts';
import { mundo, perfilEjemplo } from './ayuda.ts';

const m0 = mundo();
const r = m0.reglas;
const siempre = mundo((x) => { x.crear.experimentar.base = 1000; }).reglas;
const nunca = mundo((x) => { x.crear.experimentar.base = -1000; }).reglas;
const nueva = (semilla = 'crear', m: Mundo = m0): Estado => structuredClone(nuevaPartida(perfilEjemplo(), semilla, m));
const H = r.crear.fases;

describe('la vasija de semillas (R5, R9, R10, R14)', () => {
  it('cada mes llega una semilla por vivir, una cada 10 h de escucha (las semanas del mes), una por moverte y una por lo vivido', () => {
    const b = nueva();
    b.plan = { ...b.plan, escucha: { horas: 3, estilo: 'Ambient' }, habitos: ['movimiento'] };
    b.mesEnCurso.semanas = 4;
    juntarSemillas(b, 'Synth pop', r);
    const origenes = b.crear.vasija.map((s) => s.origen);
    expect(origenes.filter((x) => x === 'algo que escuchaste')).toHaveLength(Math.floor((3 * 4) / r.crear.horasEscuchaPorSemilla));
    expect(b.crear.restoEscucha).toBe((3 * 4) % r.crear.horasEscuchaPorSemilla); // lo que sobra espera al mes siguiente
    expect(origenes).toContain('algo que te pasó');
    expect(origenes).toContain('una caminata');
    expect(b.crear.vasija.find((s) => s.origen === 'lo que viviste')!.estilo).toBe('Synth pop');
    expect(b.crear.vasija.every((s) => s.energia >= 1 && s.energia <= 10)).toBe(true);
    expect(b.crear.cuaderno).toMatchObject({ 9: 1, 10: 1, 13: 1, 14: 1 });
  });

  it('la vasija tiene un tope: al llenarse se va la idea con menos energía', () => {
    const b = nueva();
    for (let i = 0; i < r.crear.vasijaMax + 3; i++) guardarSemilla(b, 'x', 'Ambient', r);
    expect(b.crear.vasija).toHaveLength(r.crear.vasijaMax);
  });

  it('cada diciembre, una idea guardada 52 semanas o más pierde energía (R36)', () => {
    const b = nueva();
    b.crear.vasija = [{ id: 1, origen: 'x', estilo: 'x', energia: 6, ronda: 1 }, { id: 2, origen: 'y', estilo: 'y', energia: 6, ronda: 4 }];
    b.ronda = 53;
    envejecerVasija(b, r);
    expect(b.crear.vasija.map((s) => s.energia)).toEqual([6 - r.crear.energiaOlvido, 6]);
  });
});

describe('la canción en cuatro fases (R28, R29, R31, R35)', () => {
  it('se empieza con la semilla de más energía; sin semillas, con lo que tengas a mano (energía 3)', () => {
    const b = nueva();
    b.crear.vasija = [{ id: 1, origen: 'a', estilo: 'Ambient', energia: 4, ronda: 1 }, { id: 2, origen: 'b', estilo: 'Indie', energia: 8, ronda: 1 }];
    const c = empezarCancion(b, r);
    expect(c).toMatchObject({ estilo: 'Indie', energia: 8, fase: 'experimentacion', horas: 0 });
    expect(b.crear.vasija.map((s) => s.id)).toEqual([1]);
    b.crear.vasija = [];
    expect(empezarCancion(b, r).energia).toBe(r.crear.energiaSinSemilla);
  });

  it('con experimentación que sale, 40 horas terminan una canción: queda nombrada, con estilo y energía, lista para publicar', () => {
    const b = nueva();
    const antes = b.cantidades.cancionesTerminadas;
    expect(producirCanciones(b, H.experimentacion + H.construccion + H.finalizacion, siempre)).toBe(1);
    expect(b.cantidades.cancionesTerminadas).toBe(antes + 1);
    expect(b.crear.terminadas).toHaveLength(1);
    expect(b.crear.porPublicar[0]!.nombre).toBe(b.crear.terminadas[0]!.nombre);
    expect(b.crear.canciones).toHaveLength(0);
    expect(b.registro.eventos.filter((x) => x.tipo === 'cancion').map((x) => x.id)).toEqual(['empezada', 'terminada']);
  });

  it('las horas que no alcanzan quedan en la fase, y siguen la semana siguiente', () => {
    const b = nueva();
    producirCanciones(b, 20, siempre);
    expect(b.crear.canciones[0]).toMatchObject({ fase: 'construccion', horas: 20 - H.experimentacion });
  });

  it('si la experimentación falla, se pierde la mitad de esas horas y el intento queda como semilla (R51)', () => {
    const b = nueva();
    producirCanciones(b, H.experimentacion, nunca);
    const c = b.crear.canciones[0]!;
    expect(c).toMatchObject({ fase: 'experimentacion', horas: H.experimentacion * (1 - r.crear.fracasoPierde), atascada: 1 });
    expect(b.crear.vasija.some((s) => s.origen.startsWith('un intento fallido'))).toBe(true);
  });

  it('dos fracasos seguidos: la canción queda en un loop, deja de recibir horas y aparece la opción de insistir o soltar', () => {
    const b = nueva();
    producirCanciones(b, H.experimentacion, nunca);
    b.ronda++;
    producirCanciones(b, H.experimentacion, nunca);
    const atascada = b.crear.canciones.find((x) => x.atascada >= 2)!;
    expect(atascada).toBeDefined();
    expect(b.registro.eventos.some((x) => x.id === 'atascada')).toBe(true);
    expect(opcionesDeAtasco(b, r).map((o) => o.crear!.via ?? o.crear!.accion)).toEqual(['cancion', 'ti', 'soltar']);
    b.ronda++;
    producirCanciones(b, 5, siempre);
    expect(atascada.ultima).toBeLessThan(b.ronda); // las horas fueron a otra canción
  });

  it('insistir y que salga la destraba; soltarla devuelve sus ideas a la vasija', () => {
    const b = nueva();
    const c = empezarCancion(b, r);
    c.atascada = 2;
    const ops = opcionesDeAtasco(b, r);
    const insistir = ops[0];
    const soltar = ops.at(-1);
    alResolverCrear(b, insistir!, true, r);
    expect(c).toMatchObject({ fase: 'construccion', atascada: 0 });
    c.atascada = 2;
    alResolverCrear(b, soltar!, true, r);
    expect(b.crear.canciones).toHaveLength(0);
    expect(b.crear.vasija.at(-1)!.origen).toContain(c.nombre);
  });

  it('una canción atascada que nadie mira en 39 semanas termina en el cajón', () => {
    const b = nueva();
    const c = empezarCancion(b, r);
    c.atascada = 2;
    c.ultima = b.ronda;
    b.ronda += r.crear.cajonSemanas;
    cajon(b, r);
    expect(b.crear.canciones).toHaveLength(0);
    expect(b.registro.eventos.at(-1)!.texto).toContain('cajón');
  });

  it('R32 Impulso: si la trabajaste la semana anterior, las horas rinden 10% más', () => {
    const b = nueva();
    producirCanciones(b, H.experimentacion + 5, siempre); // construcción con 5 h
    b.ronda++;
    producirCanciones(b, 5, siempre);
    expect(b.crear.canciones[0]!.horas).toBeCloseTo(5 + 5 * (1 + r.crear.impulso), 4);
  });

  it('en promedio, las canciones cuestan lo mismo que antes (40 h ±10%)', () => {
    let canciones = 0;
    for (let i = 0; i < 60; i++) {
      const b = nueva(`promedio/${i}`);
      for (let k = 0; k < 10; k++) { canciones += producirCanciones(b, 52, r); juntarSemillas(b, null, r); b.ronda++; }
    }
    const horasPorCancion = (60 * 10 * 52) / canciones;
    expect(horasPorCancion).toBeGreaterThan(40 * 0.9);
    expect(horasPorCancion).toBeLessThan(40 * 1.1);
  });
});

describe('publicar y tu año', () => {
  it('la energía de la canción mueve sus oyentes (R67); las que no tienen registro valen 5', () => {
    const b = nueva();
    b.plan = { ...b.plan, publicar: 1 };
    b.cantidades.cancionesTerminadas = 1;
    b.crear.porPublicar = [{ nombre: 'A', estilo: 'x', energia: 10, ronda: 1 }];
    const antes = b.cantidades.oyentes;
    publicar(b, r);
    const sin = nueva();
    sin.plan = { ...sin.plan, publicar: 1 };
    sin.cantidades.cancionesTerminadas = 1;
    const antesSin = sin.cantidades.oyentes;
    publicar(sin, r);
    expect(b.cantidades.oyentes - antes).toBeGreaterThan(sin.cantidades.oyentes - antesSin);
    expect(b.crear.porPublicar).toHaveLength(0);
  });

  it('R37: experimentador si empiezas mucho más de lo que terminas; finalizador si terminas lo que empiezas', () => {
    const b = nueva();
    for (let i = 0; i < 4; i++) b.registro.eventos.push({ ronda: b.ronda, tipo: 'cancion', id: 'empezada', texto: '' });
    expect(rasgoCreativo(b, r)).toBe('experimentador');
    for (let i = 0; i < 4; i++) b.registro.eventos.push({ ronda: b.ronda, tipo: 'cancion', id: 'terminada', texto: '' });
    expect(rasgoCreativo(b, r)).toBe('finalizador');
  });

  it('"Tu año en la vida" cuenta lo que empezaste, lo que terminaste y la canción de más energía', () => {
    const b = nueva();
    producirCanciones(b, 40, siempre);
    const frases = crearDelAnio(b, 0, r);
    expect(frases[0]).toMatch(/Empezaste 1 canción y terminaste 1; la de más energía fue «.+» \(\d+\)\./);
  });

  it('una partida entera sigue siendo determinista con canciones', () => {
    const jugarN = () => { let e = nuevaPartida(perfilEjemplo(), 'det', m0); for (let i = 0; i < 8; i++) e = jugar(e, { opcion: PAUSA, inversion: 0 }, m0); return e; };
    expect(jugarN().crear).toEqual(jugarN().crear);
  });
});
