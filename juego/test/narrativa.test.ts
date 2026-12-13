import { describe, expect, it } from 'vitest';
import { inicioDeRonda, periodoDeRonda, tocaCierreDeMes, tocaRenovacion } from '../motor/calendario.ts';
import { cerrarPartida, jugar, nuevaPartida, PAUSA } from '../motor/partida.ts';
import type { Estado, Mundo, OpcionPreparada } from '../motor/tipos.ts';
import { dadosFijos, estadoCon, mundo, opcion, perfilEjemplo } from './ayuda.ts';

const SIN_RIESGO = 100;
const r = mundo().reglas;

function conOpciones(m: Mundo, opciones: OpcionPreparada[], vars = {}, extra: Partial<Estado> = {}): Estado {
  return estadoCon(m, vars, {
    situacion: { id: 'prueba', persona: { nombre: 'Prueba', rol: 'test' }, texto: 'Situación de prueba', opciones },
    ...extra,
  });
}

describe('calendario', () => {
  it('la ronda 1 es la semana del lunes 7 de diciembre de 2026; cada ronda, el lunes siguiente', () => {
    expect(inicioDeRonda(1, r)).toEqual({ anio: 2026, mes: 12, dia: 7 });
    expect(periodoDeRonda(1, r).texto).toBe('semana del 7 de diciembre de 2026');
    expect(periodoDeRonda(2, r).texto).toBe('semana del 14 de diciembre de 2026');
    expect(periodoDeRonda(13, r).texto).toBe('semana del 1 de marzo de 2027');
  });

  it('las semanas 1 a 4 son diciembre y la 4 cierra el mes; la 53 es la primera de diciembre de 2027', () => {
    for (const n of [1, 2, 3]) expect(tocaCierreDeMes(n, r), `semana ${n}`).toBe(false);
    expect(tocaCierreDeMes(4, r)).toBe(true);
    expect(inicioDeRonda(5, r)).toEqual({ anio: 2027, mes: 1, dia: 4 });
    expect(inicioDeRonda(53, r)).toEqual({ anio: 2027, mes: 12, dia: 6 });
    // El trimestre 16 de la partida a mano (sep–nov 2030) empieza en la semana 13 × 15 + 1.
    expect(inicioDeRonda(196, r)).toMatchObject({ anio: 2030, mes: 9 });
  });

  it('la renovación se tira al cierre de la última semana antes de diciembre', () => {
    expect(tocaRenovacion(1, r)).toBe(false);
    expect(tocaRenovacion(4, r)).toBe(false);
    expect(tocaRenovacion(51, r)).toBe(false);
    expect(tocaRenovacion(52, r)).toBe(true);
    expect(tocaRenovacion(53, r)).toBe(false);
    expect(tocaRenovacion(104, r)).toBe(true);
  });
});

describe('renovación anual del contrato', () => {
  it('base 90%, modificada por trabajo y salud; si sale bien, trabajo +1', () => {
    const m = { ...mundo(), d100: dadosFijos([SIN_RIESGO, 50]) };
    const e = conOpciones(m, [opcion({ id: 'a' })], { trabajo: 6, salud: 5 }, { ronda: 52 });
    const d = jugar(e, { opcion: PAUSA, inversion: 0 }, m);
    const t = d.registro.tiradas.find((x) => x.tipo === 'renovacion')!;
    expect(t.tipo === 'renovacion' && t.umbral).toBe(90); // 90 + 2, limitado a 90
    expect(d.vars.trabajo).toBe(7);
    expect(d.registro.eventos.some((x) => x.id === 'renovado')).toBe(true);
  });

  it('si no te renuevan: trabajo −5, el sueldo se corta y hay cesantía por 6 meses, sin Game Over inmediato', () => {
    const m = { ...mundo(), d100: dadosFijos([SIN_RIESGO, 95]) };
    const e = conOpciones(m, [opcion({ id: 'a' })], { trabajo: 7 }, { ronda: 52 });
    const d = jugar(e, { opcion: PAUSA, inversion: 0 }, m);
    expect(d.vars.trabajo).toBe(2);
    expect(d.finanzas.empleo).toBe('cesante');
    expect(d.finanzas.cesantiaMeses).toBe(m.reglas.empleo.cesantiaMeses);
    expect(d.fin).toBeNull();
  });

  it('no aplica a contratos indefinidos', () => {
    const m = { ...mundo(), d100: dadosFijos([SIN_RIESGO]) };
    const e = conOpciones(m, [opcion({ id: 'a' })], {}, { ronda: 52 });
    e.perfil = { ...e.perfil, trabajo: { ...e.perfil.trabajo, tipoContrato: 'indefinido' } };
    const d = jugar(e, { opcion: PAUSA, inversion: 0 }, m);
    expect(d.registro.tiradas.some((x) => x.tipo === 'renovacion')).toBe(false);
  });
});

describe('hitos y reputación', () => {
  it('la reputación sube solo con hitos, y cada hito cuenta una vez', () => {
    const m = { ...mundo(), d100: dadosFijos([40, SIN_RIESGO, 40, SIN_RIESGO]) };
    const o = opcion({ id: 'a', hitos: { alElegir: [], exito: ['primera_vez_en_vivo'] } });
    const e = conOpciones(m, [o], { reputacion: 0 });
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(d.vars.reputacion).toBe(1);
    expect(d.hitos.primera_vez_en_vivo).toBe(1);
    const d2 = jugar({ ...d, situacion: e.situacion }, { opcion: 'a', inversion: 0 }, m);
    expect(d2.vars.reputacion).toBe(1);
  });

  it('un hito "al elegir" se marca aunque la opción fracase', () => {
    const m = { ...mundo(), d100: dadosFijos([80, SIN_RIESGO]) };
    const o = opcion({ id: 'a', hitos: { alElegir: ['postular_fondo'], exito: ['fondo_ganado'] } });
    const d = jugar(conOpciones(m, [o]), { opcion: 'a', inversion: 0 }, m);
    expect('postular_fondo' in d.hitos).toBe(true);
    expect('fondo_ganado' in d.hitos).toBe(false);
  });

  it('los hitos de umbral se cumplen solos al sumar oyentes', () => {
    const m = { ...mundo(), d100: dadosFijos([40, SIN_RIESGO]) };
    const o = opcion({ id: 'a', cantidades: { oyentes: 10 } });
    const d = jugar(conOpciones(m, [o]), { opcion: 'a', inversion: 0 }, m);
    expect(d.cantidades.oyentes).toBeGreaterThanOrEqual(10);
    expect('oyentes_10' in d.hitos).toBe(true);
  });

  it('lo que el perfil ya trae cuenta como hito, sin sumar reputación', () => {
    const e = nuevaPartida(perfilEjemplo(), 'perfil', mundo());
    expect(e.hitos.primer_tema_publicado).toBe(0);
    expect(e.vars.reputacion).toBe(0);
    expect(e.cantidades.cancionesPublicadas).toBe(4);
  });
});

describe('etapas', () => {
  it('se parte en Maquetas', () => {
    expect(nuevaPartida(perfilEjemplo(), 'etapa', mundo()).etapa).toBe(0);
  });

  it('con 3 hitos de Maquetas se pasa a Escena local', () => {
    const m = { ...mundo(), d100: dadosFijos([40, SIN_RIESGO]) };
    const o = opcion({ id: 'a', hitos: { alElegir: [], exito: ['primera_vez_en_vivo', 'critica_externa'] } });
    // El perfil de ejemplo ya trae "primer tema publicado".
    const d = jugar(conOpciones(m, [o]), { opcion: 'a', inversion: 0 }, m);
    expect(d.etapa).toBe(1);
    expect(d.registro.eventos.some((x) => x.tipo === 'etapa')).toBe(true);
  });

  it('al partir no aparecen situaciones de etapas posteriores', () => {
    const m = mundo();
    for (let i = 0; i < 100; i++) {
      const s = nuevaPartida(perfilEjemplo(), `etapa-${i}`, m).situacion!;
      const def = m.catalogo.situaciones.find((x) => x.id === s.id)!;
      expect(def.etapaMin).toBe(0);
    }
  });

  it('una situación con ventana de meses solo aparece en esos meses', () => {
    const base = mundo();
    const unica = { ...base.catalogo.situaciones[0]!, id: 'fondo_julio', meses: [7], repetible: true };
    const otra = { ...base.catalogo.situaciones[1]!, repetible: true };
    const m: Mundo = { ...base, catalogo: { ...base.catalogo, situaciones: [unica, otra] } };
    const e = nuevaPartida(perfilEjemplo(), 'ventana', m); // ronda 1: diciembre
    expect(e.situacion!.id).not.toBe('fondo_julio');
  });
});

describe('finales', () => {
  it('cerrar la partida con motivación y salud sanas es "Músico de fin de semana"', () => {
    const e = estadoCon(mundo(), { motivacion: 7, salud: 6 });
    const d = cerrarPartida(e, mundo());
    expect(d.fin?.tipo).toBe('cierre');
    expect(d.fin?.final).toBe('Músico de fin de semana');
  });

  it('cerrar con la salud baja tiene otro nombre', () => {
    const d = cerrarPartida(estadoCon(mundo(), { motivacion: 7, salud: 3 }), mundo());
    expect(d.fin?.final).toBe('Te bajaste a tiempo');
  });

  // Finales nombrados de DISENO_PUBLICO.md §13a: el primero de la lista que se cumple.
  it('cerrar desde Media jornada es "A medio camino", aunque no vivas de la música', () => {
    const d = cerrarPartida(estadoCon(mundo(), { motivacion: 2, salud: 2 }, { etapa: 3 }), mundo());
    expect(d.fin?.final).toBe('A medio camino');
    expect(d.fin?.texto).toMatch(/jornada/);
  });

  it('cerrar sano con cinco canciones publicadas es "Un disco en la mano"', () => {
    const e = estadoCon(mundo(), { motivacion: 7, salud: 6 });
    e.cantidades = { ...e.cantidades, cancionesPublicadas: 5 };
    expect(cerrarPartida(e, mundo()).fin?.final).toBe('Un disco en la mano');
  });

  it('cerrar sano sin publicar nada es "Lo que quedó en el cajón"; con la salud baja sigue siendo "Te bajaste a tiempo"', () => {
    const e = estadoCon(mundo(), { motivacion: 7, salud: 6 });
    e.cantidades = { ...e.cantidades, cancionesPublicadas: 0 };
    expect(cerrarPartida(e, mundo()).fin?.final).toBe('Lo que quedó en el cajón');
    const f = estadoCon(mundo(), { motivacion: 7, salud: 3 });
    f.cantidades = { ...f.cantidades, cancionesPublicadas: 0 };
    expect(cerrarPartida(f, mundo()).fin?.final).toBe('Te bajaste a tiempo');
  });

  it('la meta lograda manda sobre todo lo demás, y la lista de cierres termina en uno sin condiciones', () => {
    const e = estadoCon(mundo(), { motivacion: 1, salud: 1 });
    e.meta = { ...e.meta, lograda: true, rondaLograda: 8 };
    expect(cerrarPartida(e, mundo()).fin?.final).toBe('Vivir de la música');
    const cierres = mundo().reglas.finales.cierres;
    expect(cierres).toHaveLength(6);
    expect(cierres[cierres.length - 1]!.cuando).toEqual({});
  });

  it('el Game Over por motivación se llama "Quemado"', () => {
    const m = { ...mundo(), d100: dadosFijos([95, SIN_RIESGO]) };
    const e = conOpciones(m, [opcion({ id: 'a' })], { motivacion: 2 }, {
      cuerda: { usos: { motivacion: 2 }, activas: [], recuperacionPendiente: [] },
    });
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(d.fin?.final).toBe('Quemado');
  });
});

describe('epílogo', () => {
  it('cuenta las semanas jugadas y lista los hitos, sin inventar', async () => {
    const { epilogo } = await import('../motor/epilogo.ts');
    const m = { ...mundo(), d100: dadosFijos([SIN_RIESGO, SIN_RIESGO]) };
    let e = nuevaPartida(perfilEjemplo(), 'epilogo', m);
    e = jugar(e, { opcion: PAUSA, inversion: 0 }, m);
    e = jugar(e, { opcion: PAUSA, inversion: 0 }, m);
    const texto = epilogo(cerrarPartida(e, m), m).join('\n');
    expect(texto).toContain('Jugaste 2 semanas: de la semana del 7 de diciembre de 2026 a la semana del 14 de diciembre de 2026.');
    expect(texto).toContain('Primer tema publicado — ya lo traías');
    expect(texto).toContain('Para pensar:');
  });
});

describe('después de no renovar', () => {
  it('la semana siguiente, primera de diciembre, ofrece buscar trabajo', () => {
    const m = { ...mundo(), d100: dadosFijos([SIN_RIESGO, 95]) };
    const e = conOpciones(m, [opcion({ id: 'a' })], { trabajo: 7 }, { ronda: 52 });
    const d = jugar(e, { opcion: PAUSA, inversion: 0 }, m);
    expect(d.situacion!.opciones.some((o) => o.id === 'buscar_trabajo')).toBe(true);
  });
});

describe('edad y dirección musical', () => {
  it('la edad avanza con el calendario: un año cada 12 meses, en el mes del cumpleaños', async () => {
    const { edadEnRonda } = await import('../motor/calendario.ts');
    expect(edadEnRonda(38, 1, r)).toBe(38);
    expect(edadEnRonda(38, 52, r)).toBe(38);
    expect(edadEnRonda(38, 53, r)).toBe(39); // dic 2027
    expect(edadEnRonda(38, 12, r, 3)).toBe(38);
    expect(edadEnRonda(38, 13, r, 3)).toBe(39); // cumple en marzo: semana del 1 de marzo de 2027
  });

  it('la dirección musical parte de tus estilos (el primero pesa más) y de lo que exploras', () => {
    const p = structuredClone(perfilEjemplo());
    p.musica.explorando = ['French touch'];
    p.musica.direccion = 'Synth pop con voz';
    const e = nuevaPartida(p, 'direccion', mundo());
    expect(e.direccion.estilos[0]).toEqual({ nombre: p.musica.estilos[0], afinidad: 8, desde: 0, ultima: 0, tuyo: true });
    expect(e.direccion.estilos.at(-1)).toEqual({ nombre: 'French touch', afinidad: 3, desde: 0, ultima: 0, tuyo: false });
    expect(e.direccion.rumbo).toBe('Synth pop con voz');
    expect(e.direccion.historial).toHaveLength(1);
  });
});
