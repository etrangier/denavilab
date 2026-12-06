// DISENO_CREAR.md, parte D: el Cuaderno de Rubin y la Biblioteca del músico.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { areasRecorridas, hechosDelAnio, reflexionDelAnio, tocarArea } from '../motor/crear.ts';
import { cargarBiblioteca } from '../datos/esquema.ts';
import { nuevaPartida } from '../motor/partida.ts';
import type { Estado } from '../motor/tipos.ts';
import { mundo, perfilEjemplo } from './ayuda.ts';

const m = mundo();
const rubin = m.rubin!;
const nueva = (s = 'cuaderno'): Estado => structuredClone(nuevaPartida(perfilEjemplo(), s, m));

describe('el Cuaderno de Rubin', () => {
  it('rubin.json trae las 78 áreas en orden, con página de la edición en español y paráfrasis de 40 palabras o menos', () => {
    expect(rubin.map((a) => a.n)).toEqual(Array.from({ length: 78 }, (_, i) => i + 1));
    expect(rubin.every((a) => a.idea.split(/\s+/).length <= 40 && a.pagina >= 15 && a.pagina <= 413)).toBe(true);
    expect(rubin.find((a) => a.n === 28)).toMatchObject({ titulo: 'Semillas', pagina: 155 });
  });

  it('las mecánicas marcan áreas en tu Cuaderno, una vez, con la primera ronda en que las viviste', () => {
    const b = nueva();
    tocarArea(b, 28);
    b.ronda = 9;
    tocarArea(b, 28);
    expect(b.crear.cuaderno).toEqual({ 28: 1 });
    expect(areasRecorridas(b)).toBe(1);
  });

  it('en diciembre llega una reflexión que calza con tu año, citada con área y página', () => {
    const b = nueva();
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'vinculo', id: 'pelea', texto: '' });
    expect(hechosDelAnio(b, 0).has('peleas')).toBe(true);
    reflexionDelAnio(b, 0, rubin);
    const ev = b.registro.eventos.at(-1)!;
    const n = Number(/^rubin_(\d+)$/.exec(ev.id)![1]);
    const a = rubin.find((x) => x.n === n)!;
    expect(ev.texto).toBe(`Del Cuaderno, R${n} «${a.titulo}» (Rubin, El acto de crear, p. ${a.pagina}): ${a.idea} ${a.pregunta}`);
    expect(a.cuando.some((c) => hechosDelAnio(b, 0).has(c))).toBe(true);
    expect(n in b.crear.cuaderno).toBe(true);
  });

  it('prefiere áreas que todavía no recorriste', () => {
    let nuevas = 0;
    for (let i = 0; i < 40; i++) {
      const b = nueva(`pref/${i}`);
      for (const a of rubin) if (a.cuando.includes('siempre') && a.n % 2 === 0) b.crear.cuaderno[a.n] = 0;
      reflexionDelAnio(b, 0, rubin.filter((a) => a.cuando.includes('siempre')));
      const n = Number(/^rubin_(\d+)$/.exec(b.registro.eventos.at(-1)!.id)![1]);
      if (n % 2 === 1) nuevas++;
    }
    expect(nuevas).toBeGreaterThan(30);
  });

  it('tus citas textuales quedan fuera del repo (config/citas.local.json en .gitignore)', () => {
    expect(readFileSync(new URL('../.gitignore', import.meta.url), 'utf8')).toContain('config/citas.local.json');
  });
});

describe('la Biblioteca del músico', () => {
  it('cada obra trae autor, año, título, edición, enlace y qué toma el juego', () => {
    const obras = cargarBiblioteca(new URL('../datos/crear/biblioteca.json', import.meta.url));
    expect(obras.length).toBeGreaterThanOrEqual(10);
    expect(obras[0]).toMatchObject({ autor: 'Rick Rubin', anio: 2023 });
  });
});
