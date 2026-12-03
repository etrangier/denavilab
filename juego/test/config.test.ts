import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { derivarValoresIniciales, mesesDeColchon, zPerfil } from '../config/perfil.ts';
import { reglasPorDefecto } from '../config/reglas.ts';
import { zApoyo, zOpcion } from '../datos/esquema.ts';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { perfilEjemplo } from './ayuda.ts';

describe('configuración', () => {
  it('reglas.json coincide con los valores por defecto del esquema', () => {
    const json = JSON.parse(readFileSync(new URL('../config/reglas.json', import.meta.url), 'utf8'));
    expect(json).toEqual(reglasPorDefecto());
  });

  it('la dificultad por defecto es suave: racha −3, dos usos de la cuerda, apoyo cada 2 rondas', () => {
    const r = reglasPorDefecto();
    expect(r.dificultad).toBe('suave');
    expect(r.dificultades.suave).toEqual({ penalizacionRacha: -3, usosCuerda: 2, apoyoCadaRondas: 2 });
    expect(r.dificultades.realista).toEqual({ penalizacionRacha: -5, usosCuerda: 1, apoyoCadaRondas: 3 });
  });

  it('el catálogo, las redes y el perfil de ejemplo son válidos', () => {
    const m = mundoPorDefecto();
    expect(m.catalogo.situaciones.length).toBeGreaterThan(0);
    for (const s of m.catalogo.situaciones) expect(s.opciones).toHaveLength(4);
    expect(() => perfilEjemplo()).not.toThrow();
  });

  it('una opción no puede bajar la motivación en su fracaso (eso lo hace el motor)', () => {
    const r = zOpcion.safeParse({ id: 'a', texto: 'a', prob: 50, fracaso: { motivacion: -1 } });
    expect(r.success).toBe(false);
  });

  it('un recurso de apoyo siempre cuesta algo', () => {
    expect(zApoyo.safeParse({ id: 'a', texto: 'a', prob: 50, costo: {}, exito: { caja: 1 } }).success).toBe(false);
    expect(zApoyo.safeParse({ id: 'a', texto: 'a', prob: 50, costo: { caja: -1 }, exito: { salud: 1 } }).success).toBe(true);
  });
});

describe('perfil: la persona se define antes de jugar', () => {
  it('un perfil incompleto se rechaza', () => {
    expect(zPerfil.safeParse({ persona: { edad: 42 } }).success).toBe(false);
  });

  it('el perfil de ejemplo deriva los valores iniciales esperados', () => {
    const p = perfilEjemplo();
    expect(mesesDeColchon(p)).toBeCloseTo(-5_000_000 / 1_000_000);
    expect(derivarValoresIniciales(p)).toEqual({
      caja: 3, trabajo: 6, salud: 5, motivacion: 7, vinculos: 5,
      reputacion: 0, credibilidad: 3, contactos: 2,
    });
  });

  it('otra persona parte distinto: sin deuda, contrato indefinido, más oyentes', () => {
    const p = structuredClone(perfilEjemplo());
    p.finanzas.deuda = 0;
    p.finanzas.ahorros = 5_000_000;
    p.trabajo.tipoContrato = 'indefinido';
    p.musica.publicaciones[0]!.oyentesMensuales = 1500;
    const v = derivarValoresIniciales(p);
    expect(v.caja).toBe(6);
    expect(v.trabajo).toBe(7);
    expect(v.reputacion).toBe(3);
  });

  it('sin ingreso la caja parte baja', () => {
    const p = structuredClone(perfilEjemplo());
    p.trabajo.ingresoMensual = 0;
    p.trabajo.tipoContrato = 'sin_trabajo';
    const v = derivarValoresIniciales(p);
    expect(v.caja).toBe(2);
    expect(v.trabajo).toBe(2);
  });
});
