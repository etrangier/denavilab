import { describe, expect, it } from 'vitest';
import { mundoPorDefecto, unirCatalogos } from '../motor/cargar.ts';

const m = mundoPorDefecto();
const s = (id: string) => m.catalogo.situaciones.find((x) => x.id === id)!;

describe('catálogo con escalera', () => {
  it('une la base y la escalera, y rechaza ids repetidos', () => {
    expect(m.catalogo.situaciones.length).toBeGreaterThanOrEqual(30);
    expect(() => unirCatalogos([m.catalogo, m.catalogo])).toThrow(/repetida/);
  });

  it('cada etapa, de Maquetas a Media jornada, tiene situaciones propias', () => {
    for (let etapa = 0; etapa <= 3; etapa++) {
      const propias = m.catalogo.situaciones.filter((x) => x.etapaMin === etapa);
      expect(propias.length, `etapa ${etapa}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('el Fondo abre en mayo–junio, se resuelve 2 rondas después y usa su fórmula', () => {
    const f = s('fondo_musica');
    expect(f.meses).toEqual(m.reglas.carrera.fondo.ventana);
    const postular = f.opciones.filter((o) => o.especial === 'fondo');
    expect(postular.length).toBeGreaterThan(0);
    for (const o of postular) {
      expect(o.formula).toBe('fondo');
      expect(o.diferido?.rondas).toBe(2);
    }
  });

  it('hay fuentes de ingreso y opciones que pagan en pesos', () => {
    const opciones = m.catalogo.situaciones.flatMap((x) => x.opciones);
    expect(opciones.filter((o) => o.fuente).length).toBeGreaterThanOrEqual(6);
    expect(opciones.filter((o) => o.ingreso).length).toBeGreaterThanOrEqual(10);
    expect(opciones.some((o) => o.formula === 'playlist' && o.multiplicaOyentes)).toBe(true);
  });
});
