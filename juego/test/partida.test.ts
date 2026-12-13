import { describe, expect, it } from 'vitest';
import { JugadaInvalida, jugar, nuevaPartida, PAUSA, probabilidadMostrada, reconstruir } from '../motor/partida.ts';
import { gastoMensual } from '../motor/finanzas.ts';
import type { Estado, Jugada, Mundo, OpcionPreparada } from '../motor/tipos.ts';
import { avanzarHasta, congelar, dadosFijos, estadoCon, mundo, opcion, perfilEjemplo } from './ayuda.ts';

const SIN_RIESGO = 100; // un dado de riesgo que nunca dispara el evento

/** Estado con una situación de prueba cuyas opciones controlamos. */
function conOpciones(m: Mundo, opciones: OpcionPreparada[], vars = {}, extra: Partial<Estado> = {}): Estado {
  return estadoCon(m, vars, {
    situacion: { id: 'prueba', persona: { nombre: 'Prueba', rol: 'test' }, texto: 'Situación de prueba', opciones },
    ...extra,
  });
}

function con(dados: number[]): Mundo {
  return { ...mundo(), d100: dadosFijos(dados) };
}

const elegir = (id: string, inversion = 0): Jugada => ({ opcion: id, inversion });

describe('resolver una opción', () => {
  it('éxito: aplica los efectos de éxito y corta la racha', () => {
    const m = con([40, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', prob: 50, exito: { reputacion: 1 } })], { reputacion: 0 }, { fracasosSeguidos: 3 });
    const d = jugar(e, elegir('a'), m);
    expect(d.vars.reputacion).toBe(1);
    expect(d.fracasosSeguidos).toBe(0);
  });

  it('éxito grande: duplica lo bueno del éxito y suma los efectos extra', () => {
    const m = con([5, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', exito: { reputacion: 1 } })], { reputacion: 0, motivacion: 5 });
    const d = jugar(e, elegir('a'), m);
    expect(d.vars.reputacion).toBe(2);
    expect(d.vars.motivacion).toBe(5 + (m.reglas.exitoGrandeExtra.motivacion ?? 0));
  });

  it('el costo se paga aunque salga bien (en pesos: un punto de caja = medio mes de gasto)', () => {
    const m = con([40, SIN_RIESGO, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', costo: { caja: -1 }, exito: { reputacion: 1 } })], { caja: 5 });
    const conCosto = jugar(e, elegir('a'), m);
    const sinCosto = jugar(e, elegir(PAUSA), m);
    expect(sinCosto.finanzas.pesos - conCosto.finanzas.pesos).toBe(Math.round(gastoMensual(e.finanzas) * 0.5));
  });

  it('fracaso normal: aplica el fracaso y no baja la motivación', () => {
    const m = con([60, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', fracaso: { contactos: -1 } })], { contactos: 3, motivacion: 5 });
    const d = jugar(e, elegir('a'), m);
    expect(d.vars.contactos).toBe(2);
    expect(d.vars.motivacion).toBe(5);
    expect(d.fracasosSeguidos).toBe(1);
  });

  it('segundo fracaso seguido: motivación −1', () => {
    const m = con([60, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a' })], { motivacion: 5 }, { fracasosSeguidos: 1 });
    expect(jugar(e, elegir('a'), m).vars.motivacion).toBe(4);
  });

  it('fracaso grande: motivación −2, reputación −1 y credibilidad −1, sin sumar el −1 de la racha', () => {
    const m = con([95, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a' })], { motivacion: 5, credibilidad: 5, reputacion: 5 }, { fracasosSeguidos: 1 });
    const d = jugar(e, elegir('a'), m);
    expect(d.vars.motivacion).toBe(3);
    expect(d.vars.reputacion).toBe(4);
    expect(d.vars.credibilidad).toBe(4);
  });

  it('la racha resta a la probabilidad y queda registrada como modificador', () => {
    const m = con([48, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', prob: 50 })], {}, { fracasosSeguidos: 2 });
    const d = jugar(e, elegir('a'), m);
    const t = d.registro.tiradas.find((x) => x.tipo === 'opcion')!;
    expect(t.tipo === 'opcion' && t.umbral).toBe(47);
    expect(t.tipo === 'opcion' && t.resultado).toBe('fracaso'); // 48 > 47
  });

  it('la pausa no tira dado de decisión ni rompe la racha', () => {
    const m = con([SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a' })], {}, { fracasosSeguidos: 2 });
    const d = jugar(e, elegir(PAUSA), m);
    expect(d.fracasosSeguidos).toBe(2);
    expect(d.registro.tiradas.filter((x) => x.tipo === 'opcion' && x.ronda === 1)).toHaveLength(0);
  });

  it('inversión personal: cuesta 5% del sueldo por punto, es gasto musical del mes y suma 10', () => {
    const m = con([55, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', prob: 50 })], { caja: 5 }, { ronda: 4 }); // la semana 4 cierra el mes
    expect(probabilidadMostrada(e, e.situacion!.opciones[0]!, 1, m)).toBe(60);
    const d = jugar(e, elegir('a', 1), m);
    expect(d.registro.pesos.find((x) => x.concepto.startsWith('Inversión'))?.monto).toBe(-e.finanzas.sueldo * 0.05);
    expect(d.finanzas.historial.at(-1)!.gastoMusical).toBe(e.finanzas.sueldo * 0.05);
    const t = d.registro.tiradas.find((x) => x.tipo === 'opcion')!;
    expect(t.tipo === 'opcion' && t.resultado).toBe('exito');
  });

  it('no se puede invertir más de lo permitido', () => {
    const m = con([50, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a' })]);
    e.finanzas.pesos = e.finanzas.sueldo * 0.05 * 1.5;
    expect(() => jugar(e, elegir('a', 2), m)).toThrow(JugadaInvalida);
  });

  it('la habilidad del perfil modifica la probabilidad', () => {
    const m = mundo();
    const e = conOpciones(m, [opcion({ id: 'a', prob: 50, habilidad: 'produccion' })]);
    expect(probabilidadMostrada(e, e.situacion!.opciones[0]!, 0, m)).toBe(54); // producción 6 → +4 (R1)
  });
});

describe('evento de riesgo', () => {
  it('si el dado cae bajo la probabilidad, golpea a una variable y queda registrado', () => {
    const m = con([40, 5]);
    const e = conOpciones(m, [opcion({ id: 'a' })]);
    const d = jugar(e, elegir('a'), m);
    const t = d.registro.tiradas.find((x) => x.tipo === 'riesgo')!;
    expect(t.tipo === 'riesgo' && t.resultado).toBe('evento');
    expect(d.registro.cambios.some((c) => c.causa.startsWith('Evento de riesgo'))).toBe(true);
  });

  it('con dos críticas en rojo la probabilidad sube a 20%', () => {
    const m = con([40, 19]);
    const e = conOpciones(m, [opcion({ id: 'a' })], { caja: 2, salud: 2 });
    const d = jugar(e, elegir('a'), m);
    const t = d.registro.tiradas.find((x) => x.tipo === 'riesgo')!;
    expect(t.tipo === 'riesgo' && t.umbral).toBe(20);
    expect(t.tipo === 'riesgo' && t.resultado).toBe('evento');
  });
});

describe('red de seguridad y Game Over', () => {
  it('tras quedar en la cuerda, la semana siguiente trae una recuperación de 55% o más', () => {
    // Caja 1 (en sobregiro) y un golpe que pasa el límite: la cuerda la deja en 1 y
    // el exceso se vuelve un crédito de emergencia. En la semana 2 no caen el arriendo ni el sueldo.
    const m = con([60, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', fracaso: { caja: -3 } })], { caja: 1 }, { ronda: 2 });
    const d = jugar(e, elegir('a'), m);
    expect(d.cuerda.usos.caja).toBe(1);
    expect(d.finanzas.deudas.some((x) => x.nombre === 'Crédito de emergencia')).toBe(true);
    expect(d.fin).toBeNull();
    const rec = d.situacion!.opciones.find((o) => o.origen === 'recuperacion');
    expect(rec?.id).toBe('recuperar_caja');
    expect(rec!.prob).toBeGreaterThanOrEqual(55);
  });

  it('el recurso de apoyo aparece cuando corresponde y no se repite antes de 26 semanas', () => {
    const m = con([40, SIN_RIESGO, 40, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', exito: {} })], { motivacion: 2, salud: 2 });
    const d = jugar(e, elegir('a'), m);
    const apoyo = d.situacion!.opciones.find((o) => o.origen === 'apoyo');
    expect(apoyo).toBeDefined();
    const d2 = jugar(d, elegir(apoyo!.id), m);
    expect(d2.apoyo.ultimaRonda).toBe(2);
    expect(d2.situacion?.opciones.some((o) => o.origen === 'apoyo') ?? false).toBe(false);
  });

  it('Game Over cuando una crítica llega a 0 sin red', () => {
    const m = con([60, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', fracaso: { salud: -1 } })], { salud: 1 }, {
      cuerda: { usos: { salud: 2 }, activas: [], recuperacionPendiente: [] },
    });
    const d = jugar(e, elegir('a'), m);
    expect(d.fin?.tipo).toBe('game_over');
    expect(d.fin?.tipo === 'game_over' && d.fin.variable).toBe('salud');
    expect(() => jugar(d, elegir('a'), m)).toThrow(JugadaInvalida);
  });
});

describe('meta: vivir de la música', () => {
  it('se logra tras 12 meses seguidos cubriendo el costo de vida, medidos al cierre de mes, y la partida sigue', () => {
    // La semana 52 cierra noviembre de 2027 (el mes 12) y trae la renovación: un dado más (50 = renovado).
    const m: Mundo = { ...mundo(), metaCubre: () => true, d100: dadosFijos([...Array(52).fill(SIN_RIESGO), 50, SIN_RIESGO, SIN_RIESGO]) };
    let e = nuevaPartida(perfilEjemplo(), 'meta', m);
    e = avanzarHasta(e, 49, m); // 11 meses cubiertos (hasta octubre)
    expect(e.meta.mesesCubiertos).toBe(11);
    expect(e.meta.lograda).toBe(false);
    e = avanzarHasta(e, 52, m);
    expect(e.meta.lograda).toBe(false); // la semana 52 todavía no se jugó
    e = jugar(e, elegir(PAUSA), m);
    expect(e.fin).toBeNull();
    expect(e.meta.lograda).toBe(true);
    expect(e.meta.rondaLograda).toBe(52);
    e = jugar(e, elegir(PAUSA), m);
    expect(e.ronda).toBe(54);
  });

  it('un mes sin cubrir gasta el mes de gracia del año; el segundo reinicia la cuenta', () => {
    let n = 0;
    const m: Mundo = { ...mundo(), metaCubre: () => (n++ % 3) !== 2, d100: dadosFijos(Array(30).fill(SIN_RIESGO)) };
    let e = nuevaPartida(perfilEjemplo(), 'meta2', m);
    e = avanzarHasta(e, 13, m); // diciembre y enero cubiertos, febrero no (cierra en la semana 12)
    expect(e.meta.mesesCubiertos).toBe(2);
    expect(e.meta.graciaUsada).toBe(12);
    expect(e.registro.eventos.some((x) => x.id === 'mes_de_gracia' && x.ronda === 12)).toBe(true);
    e = avanzarHasta(e, 27, m); // marzo y abril cubiertos, mayo no (cierra en la semana 26): ya no hay gracia
    expect(e.meta.mesesCubiertos).toBe(0);
    expect(e.meta.graciaUsada).toBe(12);
    expect(e.meta.lograda).toBe(false);
  });
});

describe('auditable y reproducible', () => {
  it('jugar no modifica el estado anterior', () => {
    const m = mundo();
    const e = congelar(nuevaPartida(perfilEjemplo(), 'inmutable', m));
    expect(() => jugar(e, elegir(e.situacion!.opciones[0]!.id), m)).not.toThrow();
  });

  it('la misma semilla y las mismas jugadas reconstruyen la partida idéntica', () => {
    const m = mundo();
    let e = nuevaPartida(perfilEjemplo(), 'reproducible', m);
    for (let i = 0; i < 20 && !e.fin; i++) {
      const ops = e.situacion!.opciones;
      e = jugar(e, i % 5 === 4 ? elegir(PAUSA) : elegir(ops[i % ops.length]!.id), m);
    }
    expect(reconstruir(perfilEjemplo(), 'reproducible', e.jugadas, m)).toEqual(e);
  });

  it('cada tirada guarda umbral base, modificadores, dado y resultado; cada cambio, su causa', () => {
    const m = mundo();
    let e = nuevaPartida(perfilEjemplo(), 'registro', m);
    for (let i = 0; i < 8 && !e.fin; i++) e = jugar(e, elegir(e.situacion!.opciones[0]!.id), m);
    for (const t of e.registro.tiradas) {
      if (t.tipo === 'opcion') {
        expect(t).toHaveProperty('umbralBase');
        expect(Array.isArray(t.modificadores)).toBe(true);
        expect(t.dado).toBeGreaterThanOrEqual(1);
      }
    }
    for (const c of e.registro.cambios) expect(c.causa.length).toBeGreaterThan(0);
  });
});

describe('escenarios según la etapa', () => {
  it('al partir desconocido no aparecen ofertas grandes (telonero, radio)', () => {
    const m = mundo();
    const vistas = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const e = nuevaPartida(perfilEjemplo(), `inicio-${i}`, m);
      vistas.add(e.situacion!.id);
    }
    expect(vistas.has('telonero')).toBe(false);
    expect(vistas.has('radio')).toBe(false);
    expect(vistas.has('microfono_abierto')).toBe(true);
  });

  it('la inversión no puede, sumada al costo, dejarte en sobregiro', () => {
    const m = con([50, SIN_RIESGO]);
    const e = conOpciones(m, [opcion({ id: 'a', costoPesos: 100_000 })]);
    e.finanzas.pesos = 100_000 + e.finanzas.sueldo * 0.05 * 1.5;
    expect(() => jugar(e, elegir('a', 2), m)).toThrow(JugadaInvalida);
    expect(() => jugar(e, elegir('a', 1), m)).not.toThrow();
  });
});
