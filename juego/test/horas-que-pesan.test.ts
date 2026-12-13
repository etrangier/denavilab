// DISENO_HORAS_QUE_PESAN.md: que las horas que repartes cambien dónde terminas. Un test por regla.
import { describe, expect, it } from 'vitest';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { proyectarPlan } from '../motor/horas.ts';
import { avanzarEtapas, jugar, probabilidadMostrada } from '../motor/partida.ts';
import type { Estado, Mundo, OpcionPreparada } from '../motor/tipos.ts';
import { dadosFijos, estadoCon, mundo, opcion } from './ayuda.ts';

const SIN_RIESGO = 100;
const con = (dados: number[]): Mundo => ({ ...mundo(), d100: dadosFijos(dados) });
function conOpciones(m: Mundo, opciones: OpcionPreparada[], vars = {}, extra: Partial<Estado> = {}): Estado {
  const e = estadoCon(m, vars, { situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones }, ...extra });
  e.plan = { ...e.plan, cuidar: [] };
  return e;
}
const conNivel = (e: Estado, h: 'produccion' | 'difusion' | 'directo', n: number): Estado => ({ ...e, habilidades: { ...e.habilidades, [h]: n } });
const elegir = (id: string) => ({ opcion: id, inversion: 0 });

describe('R1: la habilidad pesa el doble', () => {
  it('nivel 7 suma 8 al umbral y nivel 3 resta 8', () => {
    const m = mundo();
    const e = conOpciones(m, [opcion({ id: 'a', prob: 50, habilidad: 'difusion' })]);
    expect(probabilidadMostrada(conNivel(e, 'difusion', 7), e.situacion!.opciones[0]!, 0, m)).toBe(58);
    expect(probabilidadMostrada(conNivel(e, 'difusion', 3), e.situacion!.opciones[0]!, 0, m)).toBe(42);
  });
});

describe('R2: toda opción del catálogo declara su oficio', () => {
  it('cada opción trae habilidad: una aptitud o null a propósito', () => {
    const m = mundoPorDefecto();
    const sinDeclarar = m.catalogo.situaciones.flatMap((s) => s.opciones.filter((o) => !Object.hasOwn(o, 'habilidad')).map((o) => `${s.id}/${o.id}`));
    expect(sinDeclarar).toEqual([]);
    const conOficio = m.catalogo.situaciones.flatMap((s) => s.opciones).filter((o) => o.habilidad).length;
    expect(conOficio).toBe(247); // 75 hasta la fase 1 + 23 + 24 + 23 + 24 de las tandas 1 a 4 + 47 de los momentos (con el primer trimestre del SX) + 31 de los restoranes (con el camino del sampler); 107 + 48 + 17 quedan en null a propósito
  });
});

describe('R3: la etapa siguiente pide oficio', () => {
  const hitosDeMaquetas = { primer_tema_publicado: 1, primera_vez_en_vivo: 1, oyentes_10: 1 };
  it('con los hitos pero sin aptitud en 4 no avanza y avisa; con una aptitud en 4 avanza', () => {
    const m = mundo();
    const r = m.reglas;
    const base = estadoCon(m, {}, { hitos: hitosDeMaquetas, etapa: 0 });
    const sin = structuredClone({ ...base, habilidades: { ...base.habilidades, produccion: 3, mezcla: 3, directo: 2, difusion: 2, canto: 1 } });
    avanzarEtapas(sin, r);
    expect(sin.etapa).toBe(0);
    expect(sin.registro.eventos.some((x) => x.id === 'oficio_1')).toBe(true);
    const conOficio = structuredClone({ ...sin, habilidades: { ...sin.habilidades, directo: 4 } });
    avanzarEtapas(conOficio, r);
    expect(conOficio.etapa).toBe(1);
  });
});

describe('R4: fallar preparado no es fallar improvisando', () => {
  it('con dado 95 y nivel 7 solo cae la motivación; con nivel 6 también credibilidad y reputación', () => {
    const o = opcion({ id: 'a', prob: 50, habilidad: 'directo' });
    const jugarCon = (nivel: number) => {
      const m = con([95, SIN_RIESGO]);
      const e = conNivel(conOpciones(m, [o], { motivacion: 6, credibilidad: 5, reputacion: 5 }), 'directo', nivel);
      return jugar(e, elegir('a'), m);
    };
    const preparado = jugarCon(7);
    expect(preparado.vars.motivacion).toBeLessThan(6);
    expect(preparado.vars.credibilidad).toBe(5);
    expect(preparado.vars.reputacion).toBe(5);
    const improvisado = jugarCon(6);
    expect(improvisado.vars.credibilidad).toBe(4);
    expect(improvisado.vars.reputacion).toBe(4);
  });
});

describe('R5: el plan muestra lo que va a mover', () => {
  it('la proyección a una semana coincide con las habilidades tras cerrar la semana con ese plan', () => {
    const m = con([SIN_RIESGO, SIN_RIESGO, SIN_RIESGO, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', prob: 50 })]);
    const plan = { ...e.plan, produccion: 6, difusion: 3, practica: { teclado: 2 as number }, modos: { teclado: 'metodo' as const } };
    const proyeccion = proyectarPlan(e, plan, m.reglas, 1);
    expect(proyeccion.produccion).toBeGreaterThan(e.habilidades.produccion);
    const d = jugar(e, { opcion: 'a', inversion: 0, plan }, m);
    for (const h of ['produccion', 'mezcla', 'difusion', 'teclado'] as const) expect(d.habilidades[h]).toBeCloseTo(proyeccion[h], 3);
  });
});
