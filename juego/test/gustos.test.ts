// DISENO_GUSTOS.md: tus maquetas de DenaviLab suben la afinidad de su género y orientan las situaciones.
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { leerMaquetas, maquetaDe } from '../datos/denavilab.ts';
import { buscarEstilo } from '../motor/direccion.ts';
import { contarMaquetas, maquetasNuevas, parteDe, pesoConGustos, resumenDeGustos } from '../motor/gustos.ts';
import { jugar, nuevaPartida, PAUSA } from '../motor/partida.ts';
import type { Maqueta } from '../motor/tipos.ts';
import { mundo, perfilEjemplo } from './ayuda.ts';

const m = mundo();
const r = m.reglas;
const denavi = (genre: string, band: string, mode = 'm', extra: object = {}) => JSON.stringify({
  formato: 1, app: 'DenaviLAB', guardado: '2026-12-01T10:00:00.000Z', por: 'rolando', titulo: 'Secreto',
  musica: { genre, band, animo: 'Melancólico', bpm: 86, key: { tonic: 9, mode } },
  letra: { titulo: 'Secreto', texto: 'no debe leerse' }, ...extra,
});
const maq = (id: string, genero: string, banda = ''): Maqueta => ({ id, guardado: id, genero, banda, bpm: 90, modo: 'menor' });

describe('leer DenaviLab', () => {
  it('de un .denavi toma solo la música (género, banda, tempo, modo, ánimo), nunca la letra ni el título', () => {
    const x = maquetaDe(denavi('Trip hop', 'Portishead'), 'a.denavi')!;
    expect(x).toEqual({ id: 'a.denavi@2026-12-01T10:00:00.000Z', guardado: '2026-12-01T10:00:00.000Z', genero: 'Trip hop', banda: 'Portishead', bpm: 86, modo: 'menor', animo: 'Melancólico' });
    expect(JSON.stringify(x)).not.toContain('Secreto');
  });

  it('un archivo que no es de DenaviLab o no es JSON se ignora', () => {
    expect(maquetaDe('{"app":"Otra","musica":{"genre":"x"}}', 'b.denavi')).toBeNull();
    expect(maquetaDe('no es json', 'c.denavi')).toBeNull();
  });

  it('lee las carpetas y un nivel de subcarpetas, ordenadas por fecha, y cuenta las que no pudo leer', () => {
    const dir = mkdtempSync(join(tmpdir(), 'denavi-'));
    writeFileSync(join(dir, 'uno.denavi'), denavi('Synth pop', 'Pet Shop Boys', 'M', { guardado: '2026-12-02T00:00:00.000Z' }));
    mkdirSync(join(dir, 'sub'));
    writeFileSync(join(dir, 'sub', 'dos.denavi'), denavi('Trip hop', 'Portishead'));
    writeFileSync(join(dir, 'roto.denavi'), '{');
    writeFileSync(join(dir, 'otra.txt'), 'nada');
    const { maquetas, ignoradas } = leerMaquetas([dir]);
    expect(maquetas.map((x) => x.genero)).toEqual(['Trip hop', 'Synth pop']);
    expect(maquetas[1]!.modo).toBe('mayor');
    expect(ignoradas).toBe(1);
    expect(leerMaquetas([join(dir, 'no-existe')]).maquetas).toEqual([]);
  });
});

describe('tus gustos en la partida', () => {
  it('cada maqueta nueva sube la afinidad de su género; un género nuevo entra en exploración', () => {
    const e = structuredClone(nuevaPartida(perfilEjemplo(), 'gustos', m));
    const antes = buscarEstilo(e.direccion, 'Synth pop')!.afinidad;
    contarMaquetas(e, [maq('1', 'Synth pop', 'Pet Shop Boys'), maq('2', 'Trip hop', 'Portishead')], r);
    expect(buscarEstilo(e.direccion, 'Synth pop')!.afinidad).toBeCloseTo(Math.min(r.gustos.tope, antes + r.gustos.porMaqueta), 4);
    expect(buscarEstilo(e.direccion, 'Trip hop')).toMatchObject({ tuyo: false });
    expect(e.gustos).toMatchObject({ vistas: ['1', '2'], generos: { 'Synth pop': 1, 'Trip hop': 1 }, bandas: { 'Pet Shop Boys': 1, Portishead: 1 } });
    expect(e.registro.eventos.at(-1)!.id).toBe('maquetas');
  });

  it('la misma maqueta no se cuenta dos veces', () => {
    const e = structuredClone(nuevaPartida(perfilEjemplo(), 'gustos', m));
    contarMaquetas(e, [maq('1', 'Trip hop')], r);
    const af = buscarEstilo(e.direccion, 'Trip hop')!.afinidad;
    expect(maquetasNuevas(e, [maq('1', 'Trip hop')])).toEqual([]);
    contarMaquetas(e, [maq('1', 'Trip hop')], r);
    expect(buscarEstilo(e.direccion, 'Trip hop')!.afinidad).toBe(af);
    expect(e.gustos.generos['Trip hop']).toBe(1);
  });

  it('las maquetas no suben un estilo más allá del tope', () => {
    const e = structuredClone(nuevaPartida(perfilEjemplo(), 'gustos', m));
    contarMaquetas(e, Array.from({ length: 60 }, (_, i) => maq(String(i), 'Trip hop')), r);
    expect(buscarEstilo(e.direccion, 'Trip hop')!.afinidad).toBe(r.gustos.tope);
  });

  it('las situaciones de un estilo que usas salen más, en proporción a tu parte de ese género', () => {
    const e = structuredClone(nuevaPartida(perfilEjemplo(), 'gustos', m));
    expect(pesoConGustos(4, 'Ambient', e, r)).toBe(4);
    contarMaquetas(e, [maq('1', 'Ambient'), maq('2', 'Ambient'), maq('3', 'Trip hop'), maq('4', 'Trip hop')], r);
    expect(parteDe(e, 'ambient')).toBe(0.5);
    expect(pesoConGustos(4, 'Ambient', e, r)).toBe(4 * (1 + r.gustos.pesoSituacion * 0.5));
    expect(pesoConGustos(4, undefined, e, r)).toBe(4);
  });

  it('las maquetas viajan en la jugada: misma semilla y mismas jugadas, misma partida', () => {
    const j = { opcion: PAUSA, inversion: 0, maquetas: [maq('1', 'Trip hop', 'Portishead')] };
    const a = jugar(nuevaPartida(perfilEjemplo(), 'gustos', m), j, m);
    const b = jugar(nuevaPartida(perfilEjemplo(), 'gustos', m), j, m);
    expect(a).toEqual(b);
    expect(a.gustos.generos).toEqual({ 'Trip hop': 1 });
  });

  it('el resumen muestra géneros y bandas más usados, el tempo típico y cuánto escribes en menor', () => {
    const g = resumenDeGustos([maq('1', 'Trip hop', 'Portishead'), maq('2', 'Trip hop', 'Massive Attack'), { ...maq('3', 'Synth pop'), modo: 'mayor', bpm: 120 }]);
    expect(g.generos).toEqual([['Trip hop', 2], ['Synth pop', 1]]);
    expect(g.bpm).toBe(90);
    expect(g.menor).toBe(67);
  });
});
