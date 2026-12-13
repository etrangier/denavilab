// DISENO_CONVOCATORIAS.md: convocatorias con calendario y carta, la fórmula del instituto,
// postular con margen, tus patrones y lo que dejas pasar.
import { describe, expect, it } from 'vitest';
import { cobrarFuentes, abrirFuente } from '../motor/carrera.ts';
import { cargaSemanal } from '../motor/horas.ts';
import {
  abrirConvocatorias, cartaAlCuidar, cartaObtenida, cerrarConvocatorias, convocatoriaDe, modificadoresDeConvocatoria,
  oportunidadesDelAnio, opcionesDeConvocatorias, quienDaLaCarta, quienLaManda, revisarOfertas,
} from '../motor/convocatorias.ts';
import { d100, semillaDesdeTexto } from '../motor/azar.ts';
import { rondaConFecha } from '../motor/calendario.ts';
import { jugar, nuevaPartida, PAUSA, prepararRonda, probabilidadMostrada } from '../motor/partida.ts';
import { buscarPersona } from '../motor/vinculos.ts';
import type { Estado, Mundo, OpcionPreparada } from '../motor/tipos.ts';
import { dadosFijos, mundo, opcion, perfilEjemplo } from './ayuda.ts';

// Perfil de ejemplo: Carla 7 (confianza 9), Tomás 5 (8), Matías 6 (6), Ignacio 3 (3).
const SIN_RIESGO = 100;
const m0 = mundo();
const r = m0.reglas;
const con = (dados: number[], cambios?: Parameters<typeof mundo>[0]): Mundo => ({ ...mundo(cambios), d100: dadosFijos(dados) });
const pausa = { opcion: PAUSA, inversion: 0 };

/**
 * Semanas del Fondo 2027 (ventana 01-05 a 30-06, anuncio 8 semanas antes): se anuncia en la 13 (1 de marzo),
 * abre en la 21 (la del 1 de mayo) y cierra en la 30 (la del 30 de junio). El instituto (01-08 a 30-09): abre 34, cierra 43.
 */
const ANUNCIO = 13, ABRE = 21, CIERRA = 30;
function nueva(ronda = ANUNCIO): Estado {
  const e = structuredClone(nuevaPartida(perfilEjemplo(), 'convocatorias', m0));
  e.ronda = ronda;
  e.etapa = 1;
  e.vars.credibilidad = 5;
  e.carrera.convocatorias = [];
  for (const p of e.personas) p.ultimoContacto = ronda;
  return e;
}
const conOpciones = (e: Estado, opciones: OpcionPreparada[]): Estado => ({ ...e, situacion: { id: 'p', persona: { nombre: 'P', rol: 't', institucion: true }, texto: 'p', opciones } });
const pasos = (e: Estado) => opcionesDeConvocatorias(e, r);

describe('parte A: convocatorias con calendario y requisitos', () => {
  it('ocho semanas antes de la ventana se anuncia, y solo se puede pedir la carta', () => {
    const e = nueva(ANUNCIO);
    abrirConvocatorias(e, r);
    const c = convocatoriaDe(e, 'fondo')!;
    expect(c).toMatchObject({ anuncio: ANUNCIO, abre: ABRE, cierra: CIERRA });
    expect(rondaConFecha(2027, 5, 1, r)).toBe(ABRE);
    expect(rondaConFecha(2027, 6, 30, r)).toBe(CIERRA);
    // La semana que contiene el 1 de mayo empieza el 26 de abril: el aviso nombra el mes de ese lunes.
    expect(e.registro.eventos.at(-1)!.texto).toMatch(/En mayo abre el Fondo de la Música: cierra el 30 de junio de 2027/);
    const antes = nueva(ANUNCIO - 1);
    abrirConvocatorias(antes, r);
    expect(convocatoriaDe(antes, 'fondo')).toBeUndefined();
    expect(pasos(e).map((o) => o.convocatoria!.paso)).toEqual(['carta']);
  });

  it('si la partida llega con la ventana ya abierta, se abre esa misma semana', () => {
    const e = nueva(ABRE + 4);
    abrirConvocatorias(e, r);
    expect(convocatoriaDe(e, 'fondo')).toMatchObject({ anuncio: ABRE + 4, abre: ABRE, cierra: CIERRA });
    expect(e.registro.eventos.at(-1)!.texto).toMatch(/Está abierta la postulación al Fondo de la Música: cierra el 30 de junio de 2027/);
  });

  it('no se abre sin las condiciones: etapa, credibilidad, convenio vigente o (el instituto) sin empleo', () => {
    const baja = nueva(); baja.etapa = 0; abrirConvocatorias(baja, r);
    const sinCred = nueva(); sinCred.vars.credibilidad = 2; abrirConvocatorias(sinCred, r);
    const conConvenio = nueva();
    conConvenio.carrera.convenio = { monto: 1, hitos: 2, cumplidos: 0, plazo: 40, prorroga: false, honorarioPorHito: 1 };
    abrirConvocatorias(conConvenio, r);
    for (const e of [baja, sinCred, conConvenio]) expect(convocatoriaDe(e, 'fondo')).toBeUndefined();
    const inst = nueva(35); inst.etapa = 2; inst.finanzas.empleo = 'cesante';
    abrirConvocatorias(inst, r);
    expect(convocatoriaDe(inst, 'instituto')).toBeUndefined();
  });

  it('en la ventana: sin carta, la carta y postular (avisando que será inadmisible); con carta, postular solo o con ayuda', () => {
    const e = nueva(ABRE + 4);
    abrirConvocatorias(e, r);
    const sin = pasos(e);
    expect(sin.map((o) => o.id)).toEqual(['conv_fondo_carta', 'conv_fondo_postular']);
    expect(sin[1]!.texto).toContain('sin la carta: será inadmisible');
    convocatoriaDe(e, 'fondo')!.carta = { persona: 'hermana', nombre: 'Carla', aliado: true, ronda: ANUNCIO };
    expect(pasos(e).map((o) => o.id)).toEqual(['conv_fondo_postular', 'conv_fondo_ayuda']);
  });

  it('la carta: la pide a quien tiene más vínculo (3 o más), con 50% + 5% por punto de vínculo + su confianza', () => {
    const e = nueva();
    abrirConvocatorias(e, r);
    const carta = pasos(e)[0]!;
    expect(carta.persona).toBe('hermana'); // Carla, vínculo 7
    const mods = modificadoresDeConvocatoria(e, carta, r);
    expect(mods.map((x) => x.valor)).toEqual([35, 9]);
    // El vínculo no se cuenta dos veces: no aparece el modificador general de la persona.
    expect(probabilidadMostrada(e, carta, 0, m0)).toBe(Math.min(r.dado.umbralMax ?? 95, 50 + 35 + 9));
  });

  it('sin nadie con vínculo 3 o más, la carta se pide a una institución (40%)', () => {
    const e = nueva();
    for (const p of e.personas) p.vinculo = 2;
    expect(quienDaLaCarta(e, r)).toBeUndefined();
    abrirConvocatorias(e, r);
    expect(pasos(e)[0]).toMatchObject({ prob: 40 });
    expect(pasos(e)[0]!.persona).toBeUndefined();
  });

  it('si la carta sale bien, queda guardada (de un aliado si el vínculo es 7 o más) y cuenta como verla', () => {
    const e = nueva();
    abrirConvocatorias(e, r);
    const d = jugar(conOpciones(e, pasos(e)), { opcion: 'conv_fondo_carta', inversion: 0 }, con([5, SIN_RIESGO]));
    expect(convocatoriaDe(d, 'fondo')!.carta).toMatchObject({ persona: 'hermana', aliado: true, ronda: ANUNCIO });
    expect(buscarPersona(d, 'hermana')!.ultimoContacto).toBe(ANUNCIO);
    expect(d.registro.eventos.some((x) => x.id === 'carta')).toBe(true);
  });

  it('si pedir la carta sale muy mal, no alcanzó a mandártela: no es pelea ni baja el vínculo', () => {
    const e = nueva();
    e.plan.cuidar = []; // que no llegue sola al cierre
    abrirConvocatorias(e, r);
    const antes = buscarPersona(e, 'hermana')!.vinculo;
    const d = jugar(conOpciones(e, pasos(e)), { opcion: 'conv_fondo_carta', inversion: 0 }, con([95, SIN_RIESGO]));
    const p = buscarPersona(d, 'hermana')!;
    expect(convocatoriaDe(d, 'fondo')!.carta).toBeNull();
    expect(p.pelea).toBeNull();
    expect(p.vinculo).toBeGreaterThanOrEqual(antes); // el cuidado del plan puede subirlo; la carta no lo baja
  });

  it('si cuidas en tu semana a alguien con vínculo 3 o más, la carta llega sola al cierre del mes, con el mismo dado de pedirla', () => {
    // Busca una semilla en que el dado salga bajo el umbral (Carla: 50 + 35 + 9, tope 90) y otra en que no.
    // La tirada sale del flujo 'convocatorias' de la partida (azar por subsistema).
    const conSemilla = (txt: string) => { const e = nueva(); e.plan.cuidar = ['hermana']; e.semilla = txt; e.flujos = {}; abrirConvocatorias(e, r); return e; };
    let si: Estado | undefined, no: Estado | undefined;
    for (let i = 0; i < 50 && (!si || !no); i++) {
      const e = conSemilla(`carta/${i}`);
      if (d100(semillaDesdeTexto(`carta/${i}/flujo/convocatorias`)).valor <= 90) si ??= e; else no ??= e;
    }
    cartaAlCuidar(si!, r);
    expect(convocatoriaDe(si!, 'fondo')!.carta).toMatchObject({ persona: 'hermana', aliado: true, ronda: ANUNCIO });
    expect(si!.registro.eventos.at(-1)!.id).toBe('carta_cuidado');
    expect(si!.registro.tiradas.at(-1)!.etiqueta).toBe('carta al cuidar a Carla (90%)');
    cartaAlCuidar(no!, r);
    expect(convocatoriaDe(no!, 'fondo')!.carta).toBeNull();
    expect(no!.registro.tiradas.at(-1)!.etiqueta).toMatch(/carta al cuidar/);
  });

  it('la carta no llega sola si no cuidas a nadie con vínculo 3 o más, o si la regla está apagada', () => {
    const e = nueva(); e.plan.cuidar = ['ignacio']; abrirConvocatorias(e, r);
    buscarPersona(e, 'ignacio')!.vinculo = 2.5;
    expect(quienLaManda(e, r)).toBeUndefined();
    const tiradas = e.registro.tiradas.length;
    cartaAlCuidar(e, r);
    expect(e.registro.tiradas.length).toBe(tiradas);
    const apagada = nueva(); apagada.plan.cuidar = ['hermana'];
    expect(quienLaManda(apagada, mundo((x) => { x.convocatorias.carta.alCuidar = false; }).reglas)).toBeUndefined();
  });

  it('postular sin la carta es inadmisible: se gastan las horas, no hay dado ni resultado pendiente', () => {
    const e = nueva(ABRE + 4);
    abrirConvocatorias(e, r);
    const antes = e.registro.tiradas.filter((t) => t.tipo === 'opcion').length;
    const d = jugar(conOpciones(e, pasos(e)), { opcion: 'conv_fondo_postular', inversion: 0 }, con([SIN_RIESGO]));
    expect(d.registro.tiradas.filter((t) => t.tipo === 'opcion').length).toBe(antes);
    expect(d.carrera.pendientes).toHaveLength(0);
    expect(d.registro.eventos.some((x) => x.id === 'inadmisible')).toBe(true);
    expect('postular_fondo' in d.hitos).toBe(false);
    // Ya postulaste (aunque inadmisible): no hay más pasos este año.
    expect(pasos(d).filter((o) => o.convocatoria!.id === 'fondo')).toHaveLength(0);
  });

  it('postular con la carta deja el resultado pendiente 26 semanas después, con la fórmula del Fondo', () => {
    const e = nueva(ABRE + 4);
    abrirConvocatorias(e, r);
    convocatoriaDe(e, 'fondo')!.carta = { persona: 'hermana', nombre: 'Carla', aliado: true, ronda: ANUNCIO };
    const d = jugar(conOpciones(e, pasos(e)), { opcion: 'conv_fondo_postular', inversion: 0 }, con([SIN_RIESGO]));
    expect(d.carrera.pendientes).toHaveLength(1);
    expect(d.carrera.pendientes[0]).toMatchObject({ ronda: ABRE + 4 + 26, desde: ABRE + 4 });
    expect(d.carrera.postulaciones).toEqual([ABRE + 4]);
    // Queda en la lista (para no anunciarse dos veces este año), pero ya no tiene pasos.
    expect(convocatoriaDe(d, 'fondo')).toMatchObject({ postulacion: ABRE + 4, inadmisible: false });
    expect(pasos(d).filter((o) => o.convocatoria!.id === 'fondo')).toHaveLength(0);
  });

  it('si la ventana se cierra sin postulación válida: se anota, cuenta como ventana perdida y queda en lo que dejaste pasar', () => {
    const m = mundo((x) => { x.convocatorias.complementaria = 0; });
    const e = nueva(CIERRA);
    e.carrera.convocatorias = [{ id: 'fondo', anio: 2027, anuncio: ANUNCIO, abre: ABRE, cierra: CIERRA, carta: null, postulacion: null, inadmisible: false, complementaria: false }];
    cerrarConvocatorias(e, m.reglas, 'Mezclar el tema');
    expect(e.carrera.convocatorias).toHaveLength(0);
    expect(e.carrera.ventanasPerdidas).toBe(1);
    expect(e.carrera.dejadas[0]).toMatchObject({ texto: 'El Fondo de la Música', valor: 900_000, elegiste: 'Mezclar el tema' });
    expect(e.registro.eventos.some((x) => x.id === 'ventana_cerrada')).toBe(true);
  });

  it('ventana complementaria: con 30%, se abre 4 semanas más y la carta sigue valiendo', () => {
    const m = mundo((x) => { x.convocatorias.complementaria = 100; });
    const e = nueva(CIERRA);
    e.carrera.convocatorias = [{ id: 'fondo', anio: 2027, anuncio: ANUNCIO, abre: ABRE, cierra: CIERRA, carta: { nombre: 'Carla', aliado: true, ronda: ANUNCIO }, postulacion: null, inadmisible: false, complementaria: false }];
    cerrarConvocatorias(e, m.reglas, 'x');
    expect(convocatoriaDe(e, 'fondo')).toMatchObject({ abre: CIERRA + 1, cierra: CIERRA + 4, complementaria: true, carta: { nombre: 'Carla' } });
    expect(e.carrera.ventanasPerdidas).toBe(0);
    expect(e.registro.eventos.at(-1)!.texto).toContain('solo por 4 semanas');
    // La complementaria se pierde una sola vez: no hay una segunda.
    e.ronda = CIERRA + 4;
    cerrarConvocatorias(e, m.reglas, 'x');
    expect(e.carrera.convocatorias).toHaveLength(0);
    expect(e.carrera.ventanasPerdidas).toBe(1);
  });
});

describe('parte B: la fórmula del instituto', () => {
  it('50% + 3% por punto de reputación sobre 6 + 5% si la carta es de un aliado', () => {
    const e = nueva(35); // agosto de 2027: ventana del instituto (abre 34, cierra 43)
    e.etapa = 2;
    e.vars.reputacion = 10;
    abrirConvocatorias(e, r);
    const c = convocatoriaDe(e, 'instituto')!;
    expect(c).toMatchObject({ abre: rondaConFecha(2027, 8, 1, r), cierra: rondaConFecha(2027, 9, 30, r) });
    expect(c).toMatchObject({ abre: 34, cierra: 43 });
    c.carta = { persona: 'hermana', nombre: 'Carla', aliado: true, ronda: 35 };
    e.ronda = 43; // la última semana, sin margen, para medir solo la fórmula
    const postular = pasos(e).find((o) => o.convocatoria!.id === 'instituto')!;
    expect(postular.prob).toBe(50);
    expect(probabilidadMostrada(e, postular, 0, m0)).toBe(50 + 12 + 5);
    c.carta.aliado = false;
    expect(probabilidadMostrada(e, postular, 0, m0)).toBe(50 + 12);
  });

  it('el taller ganado parte en marzo: antes no paga ni ocupa horas', () => {
    const e = nueva(44); // octubre de 2027
    const d = r.convocatorias.lista.find((x) => x.id === 'instituto')!;
    abrirFuente(e, d.fuente!, r);
    const f = e.carrera.fuentes[0]!;
    expect(f.inicio).toBe(66); // la primera semana que empieza en marzo de 2028
    expect(f.restantes).toBe(6); // meses
    const pesos = e.finanzas.pesos;
    e.ronda = 52; // cierre de noviembre
    const carga = cargaSemanal(e, r);
    cobrarFuentes(e, r);
    expect(e.finanzas.pesos).toBe(pesos);
    expect(f.restantes).toBe(6);
    e.ronda = 66;
    expect(cargaSemanal(e, r)).toBe(carga + 4);
    cobrarFuentes(e, r);
    expect(e.finanzas.pesos).toBe(pesos + 250_000);
    expect(f.restantes).toBe(5);
  });
});

describe('parte C: avisar a tiempo y empezar por lo incómodo', () => {
  it('postular antes de las últimas 4 semanas de la ventana suma +5; en esas semanas o en la complementaria, no', () => {
    const e = nueva(ABRE + 4);
    abrirConvocatorias(e, r);
    convocatoriaDe(e, 'fondo')!.carta = { nombre: 'Carla', aliado: true, ronda: ANUNCIO };
    const o = pasos(e).find((x) => x.id === 'conv_fondo_postular')!;
    expect(modificadoresDeConvocatoria(e, o, r)).toEqual([{ causa: 'Postulas con margen', valor: 5 }]);
    e.ronda = CIERRA - 4;
    expect(modificadoresDeConvocatoria(e, o, r)).toEqual([{ causa: 'Postulas con margen', valor: 5 }]);
    e.ronda = CIERRA - 3;
    expect(modificadoresDeConvocatoria(e, o, r)).toEqual([]);
    e.ronda = ABRE + 4;
    convocatoriaDe(e, 'fondo')!.complementaria = true;
    expect(modificadoresDeConvocatoria(e, o, r)).toEqual([]);
  });

  it('postular con margen después de haber perdido una ventana deja una entrada en el diario', () => {
    const e = nueva(ABRE + 4);
    e.carrera.ventanasPerdidas = 2;
    abrirConvocatorias(e, r);
    convocatoriaDe(e, 'fondo')!.carta = { nombre: 'Carla', aliado: true, ronda: ANUNCIO };
    const d = jugar(conOpciones(e, pasos(e)), { opcion: 'conv_fondo_postular', inversion: 0 }, con([SIN_RIESGO]));
    expect(d.crecimiento.diario.at(-1)).toMatchObject({ tipo: 'a_tiempo' });
    expect(d.crecimiento.diario.at(-1)!.texto).toContain('2 ventanas');
  });

  it('en tu año: la carta antes del texto, y la ventana a medio camino', () => {
    const m = mundo((x) => { x.convocatorias.complementaria = 0; });
    const e = nueva();
    abrirConvocatorias(e, r);
    const carta = pasos(e)[0]!;
    cartaObtenida(e, carta, r);
    e.ronda = CIERRA;
    cerrarConvocatorias(e, m.reglas, 'una pausa');
    const frases = oportunidadesDelAnio(e, ANUNCIO - 1);
    expect(frases.some((x) => x.startsWith('Empezaste por lo incómodo: Carla') && x.endsWith('antes de escribir una línea.'))).toBe(true);
    expect(frases.some((x) => x.includes('Tenías la carta de Carla') && x.includes('dejaste cerrar la ventana'))).toBe(true);
  });
});

describe('parte D: lo que dejas pasar se ve', () => {
  const oferta = opcion({ id: 'residencia', texto: 'Postulas como residente', prob: 55, fuente: { id: 'res', nombre: 'Residencia', pesosMes: 80_000, horasSemana: 2, meses: 12 } });
  const sit = (e: Estado, institucion = false): Estado => ({
    ...e, situacion: { id: 'ciclo', persona: { nombre: 'Rocío', rol: 'programa un ciclo', institucion }, texto: 't', opciones: [oferta, opcion({ id: 'otra', texto: 'Mezclar el tema', origen: 'cuidado' })] },
  });

  it('si eliges otra cosa, la oferta de una persona queda anotada con su probabilidad y valor, y no vuelve en 52 semanas', () => {
    const e = sit(nueva());
    revisarOfertas(e, 'otra', () => 55, r);
    expect(e.carrera.dejadas[0]).toMatchObject({ prob: 55, valor: 80_000 * 12, elegiste: 'Mezclar el tema' });
    expect(e.carrera.dejadas[0]!.texto).toBe('Rocío: postulas como residente');
    expect(e.carrera.ofertasEnPausa.ciclo).toBe(ANUNCIO + 52);
  });

  it('si eliges la oferta, o es una institución, no cuenta', () => {
    const a = sit(nueva());
    revisarOfertas(a, 'residencia', () => 55, r);
    const b = sit(nueva(), true);
    revisarOfertas(b, 'otra', () => 55, r);
    expect(a.carrera.dejadas).toHaveLength(0);
    expect(b.carrera.dejadas).toHaveLength(0);
  });

  it('una oferta en pausa no sale en el sorteo', () => {
    const base = mundo();
    const s = { ...base.catalogo.situaciones[0]!, id: 'solo_esta', repetible: true, meses: [], condiciones: [], etapaMin: 0 };
    const otra = { ...base.catalogo.situaciones[1]!, id: 'la_otra', repetible: true, meses: [], condiciones: [], etapaMin: 0 };
    const m: Mundo = { ...base, catalogo: { ...base.catalogo, situaciones: [s, otra] } };
    for (let i = 0; i < 5; i++) {
      const e = nueva();
      e.carrera.ofertasEnPausa = { solo_esta: ANUNCIO + 52 };
      expect(prepararRonda(e, m).situacion!.id).toBe('la_otra');
    }
  });

  it('"Tu año en la vida" suma lo que dejaste pasar y su valor esperado', () => {
    const e = nueva(44);
    e.carrera.dejadas = [
      { ronda: CIERRA, texto: 'El Fondo de la Música', prob: 40, valor: 900_000, elegiste: 'Mezclar el tema' },
      { ronda: 40, texto: 'Rocío: postulas como residente', prob: 50, valor: 960_000, elegiste: 'una pausa' },
    ];
    const [frase] = oportunidadesDelAnio(e, ANUNCIO);
    expect(frase).toContain('Dejaste pasar 2 oportunidades, con un valor esperado de ~$840.000');
    expect(frase).toContain('Elegiste: «Mezclar el tema», «una pausa».');
  });

  it('una partida entera sigue siendo determinista con convocatorias', () => {
    const jugarTodo = () => {
      let e = nuevaPartida(perfilEjemplo(), 'det-conv', m0);
      for (let i = 0; i < 12 && !e.fin; i++) e = jugar(e, pausa, m0);
      return e;
    };
    expect(jugarTodo()).toEqual(jugarTodo());
  });
});
