import { describe, expect, it } from 'vitest';
import { evolucionar } from '../motor/direccion.ts';
import { semillaDesdeTexto } from '../motor/azar.ts';
import { jugar, nuevaPartida, PAUSA, prepararRonda, probabilidadMostrada } from '../motor/partida.ts';
import {
  buscarPersona, cerrarAnioVida, descansoConTuGente, modificadoresDeRed, probRedTeCuida, cierreDeVinculos, cumpleCondicionPersona, diarioDelCierre, factorAfinidad,
  fracasoGrandeCon, opcionDeCuidado, personaDeApoyo, vinculosDerivados,
} from '../motor/vinculos.ts';
import type { Estado, Mundo, OpcionPreparada, Persona } from '../motor/tipos.ts';
import { dadosFijos, estadoCon, mundo, opcion, perfilEjemplo } from './ayuda.ts';

// Perfil de ejemplo: Carla 7 (confianza 9), Tomás 5 (8), Matías 6 (6), Ignacio 3 (3).
const SIN_RIESGO = 100;
const m0 = mundo();
const r = m0.reglas;
const nueva = (): Estado => structuredClone(nuevaPartida(perfilEjemplo(), 'vinculos', m0));
const con = (dados: number[]): Mundo => ({ ...mundo(), d100: dadosFijos(dados) });
const p = (e: Estado, id: string): Persona => buscarPersona(e, id)!;
// Sin cuidar a nadie en el plan, para ver solo el efecto de la opción.
function conOpciones(m: Mundo, opciones: OpcionPreparada[], extra: Partial<Estado> = {}): Estado {
  const e = estadoCon(m, {}, { situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones }, ...extra });
  e.plan = { ...e.plan, cuidar: [] };
  return e;
}
const pausa = { opcion: PAUSA, inversion: 0 };

describe('personas con vínculo y confianza', () => {
  it('sin confianza en el perfil, es igual al vínculo y queda sin verificar', () => {
    const perfil = perfilEjemplo();
    delete perfil.personas[0]!.confianza;
    const e = nuevaPartida(perfil, 'x', m0);
    expect(p(e, 'hermana').confianza).toBe(7);
    expect(p(e, 'hermana').sinVerificar).toContain('confianza');
  });

  it('"vínculos" es el promedio de tus 3 vínculos abiertos más altos', () => {
    const e = nueva();
    expect(vinculosDerivados(e, r)).toBe(6); // 7, 6, 5
    expect(e.vars.vinculos).toBe(6);
    p(e, 'hermana').estado = 'pausa';
    expect(vinculosDerivados(e, r)).toBe(5); // 6, 5, 3 → 4,67
  });

  it('por defecto cuidas a tus 3 personas abiertas más cercanas', () => {
    expect(nueva().plan.cuidar).toEqual(['hermana', 'matias', 'amigo_concepcion']);
  });
});

describe('cuidar y descuidar', () => {
  it('con 2 horas a la semana o más por persona cuidada, +0,17 al cierre del mes', () => {
    const b = nueva();
    b.plan = { ...b.plan, vinculos: 6 };
    cierreDeVinculos(b, r);
    expect(p(b, 'hermana').vinculo).toBe(7 + r.vinculos.subePorCuidado);
    expect(p(b, 'ignacio').vinculo).toBe(3);
  });

  it('con menos de 2 horas por persona, no sube', () => {
    const b = nueva();
    b.plan = { ...b.plan, vinculos: 3 };
    cierreDeVinculos(b, r);
    expect(p(b, 'hermana').vinculo).toBe(7);
  });

  it('sin contacto en 52 semanas, −0,085 por mes, sin bajar de la mitad de la confianza', () => {
    const b = nueva();
    b.plan = { ...b.plan, cuidar: [] };
    b.ronda = r.vinculos.olvidoTrasSemanas; // el último contacto fue en la semana 0
    cierreDeVinculos(b, r);
    expect(p(b, 'hermana').vinculo).toBe(Math.round((7 - r.vinculos.olvido) * 100) / 100);
    p(b, 'amigo_concepcion').vinculo = 4.05; // confianza 8 → piso 4
    cierreDeVinculos(b, r);
    expect(p(b, 'amigo_concepcion').vinculo).toBe(4);
  });

  it('tras 104 semanas en silencio, la relación queda en pausa (no es ruptura) y no baja más', () => {
    const b = nueva();
    b.plan = { ...b.plan, cuidar: [] };
    b.ronda = r.vinculos.pausaTrasSemanas;
    cierreDeVinculos(b, r);
    expect(p(b, 'ignacio').estado).toBe('pausa');
    const v = p(b, 'ignacio').vinculo;
    b.ronda = r.vinculos.pausaTrasSemanas + 8;
    cierreDeVinculos(b, r);
    expect(p(b, 'ignacio').vinculo).toBe(v);
  });

  it('la confianza sube +1 por cada 12 meses con el vínculo en 6 o más', () => {
    const b = nueva();
    b.plan = { ...b.plan, cuidar: ['matias'] };
    for (let i = 1; i < r.vinculos.confianza.mesesPorPunto; i++) { b.ronda = 4 * i; cierreDeVinculos(b, r); }
    expect(p(b, 'matias').confianza).toBe(6);
    b.ronda = 4 * r.vinculos.confianza.mesesPorPunto;
    cierreDeVinculos(b, r);
    expect(p(b, 'matias').confianza).toBe(7);
  });
});

describe('opciones con alguien de tu red', () => {
  it('un efecto de "vínculos" sin persona: lo bueno va a quien cuidas con vínculo más bajo; lo malo, a tu más cercana', () => {
    const m = con([40, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', exito: { vinculos: 1 } }), opcion({ id: 'b', costo: { vinculos: -1 } })]);
    e.plan = { ...e.plan, cuidar: ['hermana', 'amigo_concepcion'], vinculos: 0 };
    expect(p(jugar(e, { opcion: 'a', inversion: 0 }, m), 'amigo_concepcion').vinculo).toBe(6);
    expect(p(jugar(e, { opcion: 'b', inversion: 0 }, con([40, SIN_RIESGO])), 'hermana').vinculo).toBe(6);
  });

  it('su vínculo modifica la probabilidad: (vínculo − 5) × 1', () => {
    const e = nueva();
    const o: OpcionPreparada = { ...opcion({ id: 'a', prob: 50 }), persona: 'ignacio', origen: 'situacion' };
    expect(probabilidadMostrada(e, o, 0, m0)).toBe(48);
  });

  it('una situación del catálogo con esa persona marca sus opciones', () => {
    const mm = mundo();
    const s = mm.catalogo.situaciones.find((x) => x.id === 'video_emprendimiento')!;
    const m2 = { ...mm, catalogo: { ...mm.catalogo, situaciones: [s] } };
    const e = nuevaPartida(perfilEjemplo(), 'x', m2);
    expect(e.situacion!.opciones[0]!.persona).toBe('matias');
  });

  it('si sale bien, +0,5; un efecto sobre "vínculos" cae sobre esa persona', () => {
    const m = con([40, SIN_RIESGO]);
    const e = conOpciones(m, [{ ...opcion({ id: 'a', exito: { vinculos: 1 } }), persona: 'matias' } as OpcionPreparada]);
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(p(d, 'matias').vinculo).toBe(7.5);
  });

  it('un fracaso grande es una pelea: vínculo −2; con confianza 5 o más, la confianza aguanta', () => {
    const m = con([95, SIN_RIESGO]);
    const e = conOpciones(m, [{ ...opcion({ id: 'a' }), persona: 'matias' } as OpcionPreparada]);
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(p(d, 'matias').vinculo).toBe(4);
    expect(p(d, 'matias').confianza).toBe(6);
    expect(p(d, 'matias').pelea).not.toBeNull();
    expect(d.situacion!.opciones.some((o) => o.id === 'cuidado_conversacion_matias')).toBe(true);
  });

  it('con confianza bajo 5, la pelea también le quita confianza', () => {
    const m = con([95, SIN_RIESGO]);
    const e = conOpciones(m, [{ ...opcion({ id: 'a' }), persona: 'ignacio' } as OpcionPreparada]);
    p(e, 'ignacio').vinculo = 5; // con menos vínculo no hay pelea
    expect(p(jugar(e, { opcion: 'a', inversion: 0 }, m), 'ignacio').confianza).toBe(2);
  });

  it('con vínculo bajo 5, un gran fracaso no es pelea: la relación se enfría (−1)', () => {
    const m = con([95, SIN_RIESGO]);
    const e = conOpciones(m, [{ ...opcion({ id: 'a' }), persona: 'ignacio' } as OpcionPreparada]);
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    expect(p(d, 'ignacio').pelea).toBeNull();
    expect(p(d, 'ignacio').vinculo).toBe(2);
  });
});

describe('rupturas y reparaciones', () => {
  function conPelea(): Estado {
    const b = nueva();
    p(b, 'matias').pelea = { ronda: 1, evitada: 0 };
    b.ronda = 2;
    return b;
  }

  it('evitar la conversación difícil 2 meses es una ruptura: cerrada, confianza −2, motivación −1', () => {
    const b = conPelea();
    const mot = b.vars.motivacion;
    cierreDeVinculos(b, r);
    expect(p(b, 'matias').estado).toBe('abierto');
    b.ronda = 3;
    cierreDeVinculos(b, r);
    expect(p(b, 'matias').estado).toBe('cerrado');
    expect(p(b, 'matias').confianza).toBe(4);
    expect(b.vars.motivacion).toBe(mot - 1);
  });

  it('una persona cerrada no aparece en el catálogo ni cumple condiciones', () => {
    const e = nueva();
    p(e, 'ignacio').estado = 'cerrado';
    expect(cumpleCondicionPersona(e, { persona: 'ignacio', min: 0 })).toBe(false);
    const mm = mundo();
    const s = mm.catalogo.situaciones.find((x) => x.id === 'video_emprendimiento')!;
    const m2 = { ...mm, catalogo: { ...mm.catalogo, situaciones: [s, { ...s, id: 'otra', persona: { nombre: 'Otra', rol: 'x' } }] } };
    p(e, 'matias').estado = 'cerrado';
    for (let i = 0; i < 10; i++) expect(prepararRonda({ ...e, azar: semillaDesdeTexto(`c${i}`) }, m2).situacion!.id).toBe('otra');
  });

  it('conversación difícil: 40% + 4% por punto de confianza (+15 sin justificarte); cuenta para el diario aunque salga mal', () => {
    const m = con([90, SIN_RIESGO]);
    const e = conPelea();
    const o = opcionDeCuidado(e, r)!;
    expect(o.cuidado).toBe('conversacion');
    expect(probabilidadMostrada(e, o, 0, m)).toBe(64 + 15);
    const d = jugar({ ...e, situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [o] } }, { opcion: o.id, inversion: 0 }, m);
    expect(p(d, 'matias').pelea).toBeNull();
    expect(d.crecimiento.diario.map((x) => x.tipo)).toEqual(['procesar']);
  });

  it('reparar: 25% + 4% por confianza (+15 sin justificarte); si sale bien, abierta con vínculo 3', () => {
    const m = con([10, SIN_RIESGO]);
    const e = nueva();
    Object.assign(p(e, 'ignacio'), { estado: 'cerrado', vinculo: 1 });
    const o = opcionDeCuidado(e, r)!;
    expect(o.cuidado).toBe('reparacion');
    expect(probabilidadMostrada(e, o, 0, m)).toBe(37 + 15);
    const d = jugar({ ...e, situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [o] } }, { opcion: o.id, inversion: 0 }, m);
    expect(p(d, 'ignacio').estado).toBe('abierto');
    expect(p(d, 'ignacio').vinculo).toBe(3);
  });

  it('retomar a alguien en pausa: 50% + 3% por confianza', () => {
    const e = nueva();
    p(e, 'amigo_concepcion').estado = 'pausa';
    const o = opcionDeCuidado(e, r)!;
    expect(o.cuidado).toBe('retomar');
    expect(probabilidadMostrada(e, o, 0, m0)).toBe(74);
  });
});

describe('opciones de cuidado y apoyo', () => {
  it('visita: a quien no ves hace 52 semanas; cuesta pesos y horas, y sube el vínculo', () => {
    const m = con([30, SIN_RIESGO]);
    const e = nueva();
    e.ronda = r.vinculos.visita.sinVerTrasSemanas + 1;
    e.plan = { ...e.plan, cuidar: ['hermana'] };
    p(e, 'hermana').ultimoContacto = e.ronda;
    const o = opcionDeCuidado(e, r)!;
    expect(o.cuidado).toBe('visita');
    const d = jugar({ ...e, situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [o] } }, { opcion: o.id, inversion: 0 }, m);
    expect(d.registro.pesos.some((x) => x.monto === -r.vinculos.visita.costoPesos)).toBe(true);
    expect(buscarPersona(d, o.persona)!.vinculo).toBeGreaterThan(buscarPersona(e, o.persona)!.vinculo);
  });

  it('el apoyo es de alguien: abierta con vínculo 6 o más, con su nombre y +2% por punto sobre 5', () => {
    const e = nueva();
    expect(personaDeApoyo(e, r)!.id).toBe('hermana');
    const m = mundo();
    const ap = m.redes.apoyo.find((x) => x.id === 'prestamo_familia')!;
    const e2 = estadoCon(m, { salud: 1, motivacion: 1 });
    const op = prepararRonda(e2, { ...m, redes: { ...m.redes, apoyo: [ap] } }).situacion!.opciones.find((o) => o.origen === 'apoyo')!;
    expect(op.texto).toBe('Le pides plata prestada a Carla');
    expect(probabilidadMostrada(e2, op, 0, m)).toBe(ap.prob + 4);
  });

  it('sin nadie cercano, el apoyo que es de alguien no aparece', () => {
    const e = nueva();
    for (const x of e.personas) x.vinculo = 4;
    expect(personaDeApoyo(e, r)).toBeUndefined();
  });

  it('pedir ayuda va al diario; volver a pedirle sin cuidarla entremedio le baja el vínculo', () => {
    const m = con([40, SIN_RIESGO]);
    const o: OpcionPreparada = { ...opcion({ id: 'apoyo_x', costo: { caja: -1 } }), persona: 'hermana', origen: 'apoyo' };
    const e = conOpciones(m, [o]);
    p(e, 'hermana').ultimaAyuda = 0;
    p(e, 'hermana').ultimoContacto = 0;
    e.plan = { ...e.plan, cuidar: [] };
    const d = jugar(e, { opcion: 'apoyo_x', inversion: 0 }, m);
    expect(d.crecimiento.diario.some((x) => x.tipo === 'ayuda')).toBe(true);
    expect(p(d, 'hermana').vinculo).toBe(6);
  });

  it('cena de gratitud: con quien te ayudó en el último año', () => {
    const e = nueva();
    p(e, 'hermana').ultimaAyuda = 1;
    p(e, 'hermana').ultimoContacto = 1;
    e.ronda = 2;
    for (const x of e.personas) x.ultimoContacto = 2;
    expect(opcionDeCuidado(e, r)!.cuidado).toBe('cena');
  });
});

describe('diario de crecimiento personal', () => {
  it('cada 3 entradas, el fracaso grande cuesta 1 de motivación menos (hasta 0)', () => {
    const e = nueva();
    expect(fracasoGrandeCon(e, r).motivacion).toBe(-2);
    e.crecimiento.diario = Array.from({ length: 3 }, () => ({ ronda: 1, tipo: 'ayuda' as const, texto: '' }));
    expect(fracasoGrandeCon(e, r).motivacion).toBe(-1);
    e.crecimiento.diario.push(...e.crecimiento.diario, ...e.crecimiento.diario);
    expect(fracasoGrandeCon(e, r).motivacion).toBe(0);
  });

  it('12 meses con 3 hábitos o más, y 12 meses descansando 20 horas o más, son entradas', () => {
    const b = nueva();
    b.plan = { ...b.plan, habitos: ['sueno', 'movimiento', 'alimentacion'] };
    for (let i = 0; i < r.vinculos.diario.habitosMeses - 1; i++) diarioDelCierre(b, 25, r);
    expect(b.crecimiento.diario).toHaveLength(0);
    diarioDelCierre(b, 25, r);
    expect(b.crecimiento.diario.map((x) => x.tipo).sort()).toEqual(['calma', 'habitos']);
  });

  it('la semana en que procesas una ruptura o reparación, tus canciones cuentan doble para tu música', () => {
    const b = nueva();
    b.crecimiento.procesado = b.ronda;
    expect(factorAfinidad(b, r)).toBe(2);
    evolucionar(b, 1, r, factorAfinidad(b, r));
    expect(b.direccion.estilos[0]!.afinidad).toBe(9);
  });

  it('cada diciembre (semana 52, la que renueva), una línea de "Tu año en la vida"', () => {
    const b = nueva();
    b.ronda = 52;
    cerrarAnioVida(b, r);
    expect(b.registro.eventos.find((x) => x.id === 'anio_vida')!.texto).toMatch(/Tu gente más cercana: Carla y Brian/);
  });
});

describe('sin red de personas', () => {
  it('"vínculos" sigue siendo una sola variable y no hay opciones de cuidado', () => {
    const perfil = perfilEjemplo();
    perfil.personas = [];
    const e = nuevaPartida(perfil, 'x', m0);
    expect(e.vars.vinculos).toBe(perfil.vinculosIniciales);
    expect(opcionDeCuidado(e, r)).toBeNull();
    expect(jugar(e, pausa, m0).personas).toEqual([]);
  });
});

describe('descanso compartido, red y soledad (DISENO_DESCANSO_COMPARTIDO.md)', () => {
  it('A: las horas con quienes cuidas (vínculo 5 o más, sin pelea) descansan la mitad', () => {
    const b = nueva(); // 6 h para Carla 7, Matías 6 y Tomás 5: 2 h cada una
    expect(descansoConTuGente(b, r)).toBe(3);
    p(b, 'matias').pelea = { ronda: 1, evitada: 0 };
    p(b, 'amigo_concepcion').vinculo = 4;
    expect(descansoConTuGente(b, r)).toBe(1);
    b.plan = { ...b.plan, cuidar: [] };
    expect(descansoConTuGente(b, r)).toBe(0);
  });

  it('B: con 2 o más cercanas, un imprevisto de salud se evita con 30% + 10% por cercana sobre 2', () => {
    const e = nueva();
    expect(probRedTeCuida(e, r)).toBe(0); // solo Carla está cercana
    p(e, 'matias').vinculo = 7;
    expect(probRedTeCuida(e, r)).toBe(30);
    p(e, 'amigo_concepcion').vinculo = 8;
    p(e, 'ignacio').vinculo = 9;
    expect(probRedTeCuida(e, r)).toBe(50);
  });

  it('B: si te cuidan, el imprevisto no te quita salud y queda quién fue', () => {
    // 40: opción; 5: hay imprevisto (solo de salud); 20: tu gente te cuida.
    const m = { ...mundo((rr) => { rr.riesgo.blancos = rr.riesgo.blancos.filter((x) => x.variable === 'salud'); }), d100: dadosFijos([40, 5, 20]) };
    const e = conOpciones(m, [opcion({ id: 'a' })]);
    p(e, 'matias').vinculo = 7;
    e.plan = { ...e.plan, cuidar: ['hermana', 'matias'], vinculos: 4 };
    const s = e.vars.salud;
    const d = jugar(e, { opcion: 'a', inversion: 0 }, m);
    const t = d.registro.tiradas.find((x) => x.tipo === 'red')!;
    expect(t.tipo === 'red' && t.resultado).toBe('exito');
    expect(d.registro.cambios.some((c) => c.variable === 'salud' && c.causa.startsWith('Evento de riesgo'))).toBe(false);
    expect(d.vars.salud).toBeGreaterThanOrEqual(s);
    expect(d.registro.eventos.some((x) => x.id === 'te_cuidaron')).toBe(true);
  });

  it('B: recuperar salud o motivación suma +3% por cercana, hasta +9%', () => {
    const e = nueva();
    const o = { id: 'recuperar_salud', origen: 'recuperacion' as const };
    expect(modificadoresDeRed(e, o, r)).toEqual([{ causa: 'Tu gente cercana (1)', valor: 3 }]);
    for (const x of e.personas) x.vinculo = 9;
    expect(modificadoresDeRed(e, o, r)[0]!.valor).toBe(9);
    expect(modificadoresDeRed(e, { id: 'recuperar_caja', origen: 'recuperacion' }, r)).toEqual([]);
  });

  it('C: sin nadie cerca, aviso a los 11 meses y motivación −1 cada 12', () => {
    const b = nueva();
    b.plan = { ...b.plan, cuidar: [] };
    p(b, 'hermana').vinculo = 6;
    const mot = b.vars.motivacion;
    const meses = r.vinculos.soledad.meses;
    for (let i = 1; i < meses - 1; i++) { b.ronda = 4 * i; cierreDeVinculos(b, r); }
    expect(b.registro.eventos.some((x) => x.id === 'aviso_soledad')).toBe(false);
    b.ronda = 4 * (meses - 1);
    cierreDeVinculos(b, r);
    expect(b.registro.eventos.some((x) => x.id === 'aviso_soledad')).toBe(true);
    expect(b.vars.motivacion).toBe(mot);
    b.ronda = 4 * meses;
    cierreDeVinculos(b, r);
    expect(b.vars.motivacion).toBe(mot - 1);
  });
});
