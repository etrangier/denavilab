// Políticas del simulador que el contenido necesita para medirse (DISENO_PUBLICO.md §13f).
import { describe, expect, it } from 'vitest';
import { POLITICAS } from '../sim/simular.ts';
import { prepararRonda } from '../motor/partida.ts';
import { estadoCon, mundo } from './ayuda.ts';

describe('cuida_nuevos', () => {
  it('cuida primero a la gente que conoció jugando, hasta el máximo, con horas para cada una', () => {
    const m = mundo();
    const pol = POLITICAS.find((x) => x.nombre === 'cuida_nuevos')!;
    const base = estadoCon(m);
    const molde = base.personas[0]!;
    const nuevas = ['hugo', 'francisca', 'valentina', 'rodrigo'].map((id, i) => ({
      ...molde, id, nombre: id, origen: 'la partida' as const, vinculo: 3 + i * 0.5, estado: 'abierto' as const,
    }));
    const e = prepararRonda({ ...base, personas: [...base.personas, ...nuevas] }, m);
    const j = pol.elegir(e, m);
    const max = m.reglas.vinculos.maxCuidar;
    expect(j.plan?.cuidar).toHaveLength(max);
    expect(j.plan?.cuidar).toEqual(['rodrigo', 'valentina', 'francisca'].slice(0, max));
    expect(j.plan?.vinculos).toBeGreaterThanOrEqual(m.reglas.vinculos.horasPorPersona * max);
  });

  it('sin gente nueva cuida a la de siempre, como cuida_su_gente', () => {
    const m = mundo();
    const pol = POLITICAS.find((x) => x.nombre === 'cuida_nuevos')!;
    const e = prepararRonda(estadoCon(m), m);
    const j = pol.elegir(e, m);
    const ids = e.personas.filter((p) => p.estado === 'abierto').map((p) => p.id);
    for (const id of j.plan!.cuidar) expect(ids).toContain(id);
  });
});
