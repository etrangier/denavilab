// DISENO_SETUP.md §2c: las fichas técnicas de los equipos llevan fuente y estado; nada se inventa.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const zDato = z.object({ dato: z.string(), valor: z.string(), fuente: z.string().min(1), estado: z.enum(['verificado', 'sin_verificar', 'conflicto']) });
const zFichaEquipo = z.object({
  id: z.string(), nombre: z.string(),
  tipo: z.enum(['sampler', 'sintetizador', 'teclado', 'controlador', 'cuerdas', 'bateria', 'consola', 'software', 'otro']),
  capacidades: z.array(z.enum(['samplear', 'secuenciar', 'sintetizar', 'teclas', 'cuerdas', 'grabar', 'mezclar', 'monitorear', 'en_vivo'])).min(1),
  datos: z.array(zDato).min(1),
  documentacion: z.array(z.object({ titulo: z.string(), url: z.string(), oficial: z.boolean() })),
});
const zFichas = z.object({ _nota: z.string(), consultado: z.string(), equipos: z.array(zFichaEquipo).min(1) });

describe('las fichas técnicas de los equipos', () => {
  const fichas = zFichas.parse(JSON.parse(readFileSync(new URL('../datos/equipos/fichas.json', import.meta.url), 'utf8')));

  it('cada dato tiene fuente y estado, y los ids no se repiten', () => {
    expect(new Set(fichas.equipos.map((e) => e.id)).size).toBe(fichas.equipos.length);
  });

  it('lo verificado tiene una fuente concreta (URL o archivo del repo); lo sin verificar lo dice', () => {
    for (const e of fichas.equipos) for (const d of e.datos) {
      if (d.estado === 'verificado') expect(d.fuente, `${e.id}: ${d.dato}`).toMatch(/^(https?:\/\/|\.\.\/|teoría musical)/);
      if (d.fuente === '—') expect(d.estado).toBe('sin_verificar');
    }
  });

  it('el setup del dueño está completo (8 equipos) más el SP-404MKII del catálogo (DISENO_SETUP §8)', () => {
    expect(fichas.equipos.map((e) => e.id).sort()).toEqual(['bajo', 'donner_b1', 'donner_d1', 'ep133', 'logic11', 'mpk_mini_plus', 'sp404mk2', 'sp404sx', 'ukelele', 'xenyx']);
  });
});
