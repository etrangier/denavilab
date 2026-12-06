import { describe, expect, it } from 'vitest';
import { d100, d100En, elegirPonderado, semillaDesdeTexto, tirarDado } from '../motor/azar.ts';

describe('azar con semilla', () => {
  it('la misma semilla da la misma secuencia', () => {
    const tirar = (s: string) => {
      let e = semillaDesdeTexto(s);
      const v: number[] = [];
      for (let i = 0; i < 50; i++) { const t = d100(e); v.push(t.valor); e = t.estado; }
      return v;
    };
    expect(tirar('porvenir')).toEqual(tirar('porvenir'));
    expect(tirar('porvenir')).not.toEqual(tirar('concepcion'));
  });

  it('no modifica el estado que recibe', () => {
    const e = Object.freeze(semillaDesdeTexto('x'));
    expect(() => d100(e)).not.toThrow();
  });

  it('el d100 da valores entre 1 y 100, parejos', () => {
    let e = semillaDesdeTexto('uniforme');
    const decenas = new Array(10).fill(0);
    const n = 100_000;
    for (let i = 0; i < n; i++) {
      const t = d100(e); e = t.estado;
      expect(t.valor).toBeGreaterThanOrEqual(1);
      expect(t.valor).toBeLessThanOrEqual(100);
      decenas[Math.floor((t.valor - 1) / 10)]++;
    }
    for (const c of decenas) expect(Math.abs(c / n - 0.1)).toBeLessThan(0.01);
  });

  it('un dado de 6 caras cubre del 1 al 6', () => {
    let e = semillaDesdeTexto('d6');
    const vistos = new Set<number>();
    for (let i = 0; i < 200; i++) { const t = tirarDado(e, 6); vistos.add(t.valor); e = t.estado; }
    expect([...vistos].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('la elección ponderada respeta los pesos', () => {
    let e = semillaDesdeTexto('pesos');
    const cuenta = [0, 0, 0];
    const n = 30_000;
    for (let i = 0; i < n; i++) { const t = elegirPonderado(e, [1, 2, 7]); cuenta[t.indice]!++; e = t.estado; }
    expect(cuenta[0]! / n).toBeCloseTo(0.1, 1);
    expect(cuenta[1]! / n).toBeCloseTo(0.2, 1);
    expect(cuenta[2]! / n).toBeCloseTo(0.7, 1);
  });
});

describe('azar por subsistema', () => {
  it('cada flujo sale de la semilla y su nombre, y tirar en uno no mueve el azar principal ni otro flujo', () => {
    const azar = semillaDesdeTexto('x');
    const b = { semilla: 'x', azar, flujos: {} as Record<string, ReturnType<typeof semillaDesdeTexto>> };
    const primera = d100En(b, 'crear');
    expect(primera).toBe(d100(semillaDesdeTexto('x/flujo/crear')).valor);
    d100En(b, 'crear');
    expect(b.azar).toBe(azar);
    expect(d100En(b, 'aprender')).toBe(d100(semillaDesdeTexto('x/flujo/aprender')).valor);
  });
});
