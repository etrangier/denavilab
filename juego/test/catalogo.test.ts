import { describe, expect, it } from 'vitest';
import { mundoPorDefecto, unirCatalogos } from '../motor/cargar.ts';

const m = mundoPorDefecto();
const s = (id: string) => m.catalogo.situaciones.find((x) => x.id === id)!;

describe('catálogo con escalera', () => {
  it('une la base y la escalera, y rechaza ids repetidos', () => {
    expect(m.catalogo.situaciones.length).toBeGreaterThanOrEqual(28); // el Fondo y el taller del instituto pasaron a convocatorias
    expect(() => unirCatalogos([m.catalogo, m.catalogo])).toThrow(/repetida/);
  });

  it('cada etapa, de Maquetas a Media jornada, tiene situaciones propias', () => {
    for (let etapa = 0; etapa <= 3; etapa++) {
      const propias = m.catalogo.situaciones.filter((x) => x.etapaMin === etapa);
      expect(propias.length, `etapa ${etapa}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('el Fondo y el concurso del instituto son convocatorias, no situaciones del sorteo', () => {
    expect(m.catalogo.situaciones.some((x) => x.id === 'fondo_musica' || x.id === 'taller_instituto')).toBe(false);
    const f = m.reglas.convocatorias.lista.find((x) => x.id === 'fondo')!;
    expect(f.ventana).toEqual({ abre: '05-01', cierra: '06-30' });
    expect(f.resultadoEn).toBe(26); // semanas
    expect(f.formula).toBe('fondo');
    expect(f.convenio).toBe(true);
  });

  it('hay fuentes de ingreso y opciones que pagan en pesos', () => {
    const opciones = m.catalogo.situaciones.flatMap((x) => x.opciones);
    expect(opciones.filter((o) => o.fuente).length).toBeGreaterThanOrEqual(6);
    expect(opciones.filter((o) => o.ingreso).length).toBeGreaterThanOrEqual(10);
    expect(opciones.some((o) => o.formula === 'playlist' && o.multiplicaOyentes)).toBe(true);
  });
});
