// DISENO_PERSONAS_INICIATIVA.md: te escriben, postergaciones, posturas, patrones y gente nueva.
import { describe, expect, it } from 'vitest';
import { semillaDesdeTexto } from '../motor/azar.ts';
import { jugar, nuevaPartida, PAUSA, probabilidadMostrada } from '../motor/partida.ts';
import { buscarPersona, genteNueva, opcionesDeCuidado, patronesDelAnio, teEscriben } from '../motor/vinculos.ts';
import type { Estado, Mundo, OpcionPreparada, Persona } from '../motor/tipos.ts';
import { dadosFijos, mundo, opcion, perfilEjemplo } from './ayuda.ts';

// Perfil de ejemplo: Carla 7 (confianza 9), Schair 5 (8), Brian 6 (6), Jonathan 3 (3).
const SIN_RIESGO = 100;
const m0 = mundo();
const r = m0.reglas;
const con = (dados: number[]): Mundo => ({ ...mundo(), d100: dadosFijos(dados) });
const p = (e: Estado, id: string): Persona => buscarPersona(e, id)!;
function nueva(): Estado {
  const e = structuredClone(nuevaPartida(perfilEjemplo(), 'iniciativa', m0));
  e.plan = { ...e.plan, cuidar: [] };
  e.ronda = 10;
  for (const x of e.personas) x.ultimoContacto = 10;
  return e;
}
const conOpciones = (e: Estado, opciones: OpcionPreparada[]): Estado => ({ ...e, situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones } });
const otra = opcion({ id: 'otra', texto: 'Mezclar el tema', prob: 50 });

describe('parte A: te escriben primero', () => {
  const sinVerte = (e: Estado, id: string): void => {
    e.ronda = 40;
    for (const x of e.personas) x.ultimoContacto = 40;
    p(e, id).ultimoContacto = 40 - r.vinculos.iniciativa.sinVerSemanas;
  };

  it('solo quien está abierta, con vínculo 5 o más y sin verte 26 semanas; 15% + 5% por punto sobre 5', () => {
    const e = nueva();
    sinVerte(e, 'hermana'); // Carla, vínculo 7: la única candidata
    teEscriben(e, r);
    const t = e.registro.tiradas.at(-1)!;
    expect(t.tipo === 'iniciativa' && t.umbral).toBe(15 + 5 * 2);
    expect(t.tipo === 'iniciativa' && t.etiqueta).toContain('Carla');
  });

  it('sin candidatas no hay tirada (vínculo bajo o te vieron hace poco)', () => {
    const e = nueva();
    p(e, 'ignacio').ultimoContacto = 2; // vínculo 3
    const antes = e.registro.tiradas.length;
    teEscriben(e, r);
    expect(e.registro.tiradas.length).toBe(antes);
  });

  it('el tope es 40%', () => {
    const e = nueva();
    sinVerte(e, 'hermana');
    p(e, 'hermana').vinculo = 10;
    teEscriben(e, r);
    const t = e.registro.tiradas.at(-1)!;
    expect(t.tipo === 'iniciativa' && t.umbral).toBe(40);
  });

  it('como máximo una persona te escribe por mes: tras la tirada, el resto del mes no hay otra', () => {
    const e = nueva();
    sinVerte(e, 'hermana');
    p(e, 'matias').ultimoContacto = 40 - r.vinculos.iniciativa.sinVerSemanas;
    teEscriben(e, r);
    expect(e.crecimiento.ultimoMensaje).toBe(40);
    for (const x of e.personas) x.espera = null;
    const antes = e.registro.tiradas.length;
    e.ronda = 41; // la semana 41 sigue en septiembre de 2027, como la 40
    teEscriben(e, r);
    expect(e.registro.tiradas.length).toBe(antes);
    e.ronda = 44; // octubre: otro mes, otra tirada
    teEscriben(e, r);
    expect(e.registro.tiradas.length).toBe(antes + 1);
  });

  it('si te escribe, aparece la opción de responder: 2 horas y +10 porque te buscó primero', () => {
    const e = nueva();
    p(e, 'hermana').espera = { tipo: 'mensaje', texto: 'Carla te escribió', desde: 10 };
    const [o] = opcionesDeCuidado(e, r);
    expect(o!.cuidado).toBe('responder');
    expect(o!.horas).toBe(2);
    expect(probabilidadMostrada(e, o!, 0, m0)).toBe(r.vinculos.iniciativa.responder.prob + 10);
  });

  it('responder sube el vínculo y deja de esperar', () => {
    const m = con([20, SIN_RIESGO]);
    const e = nueva();
    p(e, 'hermana').espera = { tipo: 'mensaje', texto: 'Carla te escribió', desde: 10 };
    const o = opcionesDeCuidado(e, r)[0]!;
    const d = jugar(conOpciones(e, [o, otra]), { opcion: o.id, inversion: 0 }, m);
    expect(p(d, 'hermana').vinculo).toBe(8);
    expect(p(d, 'hermana').espera).toBeNull();
  });

  it('tras 2 mensajes sin respuesta deja de escribirte, hasta que la busques', () => {
    const m = con([90, SIN_RIESGO, 90, SIN_RIESGO]);
    let e = nueva();
    for (let i = 0; i < 2; i++) {
      p(e, 'hermana').espera = { tipo: 'mensaje', texto: 'Carla te escribió', desde: e.ronda };
      e = jugar(conOpciones(e, [opcionesDeCuidado(e, r)[0]!, otra]), { opcion: 'otra', inversion: 0 }, m);
    }
    expect(p(e, 'hermana').sinResponder).toBe(2);
    expect(e.registro.eventos.some((x) => x.id === 'dejo_de_escribir')).toBe(true);
    const f = structuredClone(e);
    for (const x of f.personas) x.ultimoContacto = 0;
    f.personas = f.personas.filter((x) => x.id === 'hermana');
    const antes = f.registro.tiradas.length;
    for (let i = 0; i < 20; i++) {
      f.azar = semillaDesdeTexto(`s${i}`);
      teEscriben(f, r);
    }
    expect(f.registro.tiradas.length).toBe(antes);
  });
});

describe('parte B: las postergaciones cuentan', () => {
  const esperando = (): Estado => {
    const e = nueva();
    p(e, 'hermana').espera = { tipo: 'invitacion', texto: 'La cena con Carla', desde: 1 };
    return e;
  };
  it('si alguien te esperaba y eliges otra cosa, suma una postergación y −5 a sus opciones', () => {
    const m = con([90, SIN_RIESGO]);
    const e = esperando();
    const d = jugar(conOpciones(e, [opcionesDeCuidado(e, r)[0]!, otra]), { opcion: 'otra', inversion: 0 }, m);
    expect(p(d, 'hermana').postergaciones).toBe(1);
    const o = opcionesDeCuidado(d, r)[0]!;
    expect(o.cuidado).toBe('invitacion');
    expect(probabilidadMostrada(d, o, 0, m0)).toBe(r.vinculos.invitacion.prob - 5);
  });

  it('la pausa también posterga', () => {
    const e = esperando();
    const d = jugar(conOpciones(e, [opcionesDeCuidado(e, r)[0]!, otra]), { opcion: PAUSA, inversion: 0 }, con([SIN_RIESGO]));
    expect(p(d, 'hermana').postergaciones).toBe(1);
  });

  it('el descuento llega hasta −20, y cada 3 postergaciones el vínculo baja −1', () => {
    const e = esperando();
    let d = e;
    for (let i = 0; i < 6; i++) {
      d = jugar(conOpciones(d, [opcionesDeCuidado(d, r)[0]!, otra]), { opcion: 'otra', inversion: 0 }, con([20, SIN_RIESGO, 50, 50, 50])); // sin racha
      for (const x of d.personas) x.ultimoContacto = d.ronda;
    }
    expect(p(d, 'hermana').postergaciones).toBe(6);
    expect(p(d, 'hermana').vinculo).toBeLessThanOrEqual(7 - 2 + 0.5); // −2 por postergar (el cuidado del plan está apagado)
    expect(probabilidadMostrada(d, opcionesDeCuidado(d, r)[0]!, 0, m0)).toBe(r.vinculos.invitacion.prob - 20);
  });

  it('retomar, visitar o reparar no cuentan: ahí te toca buscar a ti', () => {
    const e = nueva();
    p(e, 'amigo_concepcion').estado = 'pausa';
    const o = opcionesDeCuidado(e, r)[0]!;
    expect(o.cuidado).toBe('retomar');
    const d = jugar(conOpciones(e, [o, otra]), { opcion: 'otra', inversion: 0 }, con([90, SIN_RIESGO]));
    expect(p(d, 'amigo_concepcion').postergaciones).toBe(0);
  });

  it('cuando por fin vas, el contador vuelve a 0 y la invitación se cumple (cuesta pesos)', () => {
    const e = esperando();
    p(e, 'hermana').postergaciones = 2;
    const o = opcionesDeCuidado(e, r)[0]!;
    const d = jugar(conOpciones(e, [o, otra]), { opcion: o.id, inversion: 0 }, con([20, SIN_RIESGO]));
    expect(p(d, 'hermana').postergaciones).toBe(0);
    expect(p(d, 'hermana').espera).toBeNull();
    expect(d.registro.pesos.some((a) => a.concepto.startsWith('Invitación') && a.monto === -r.vinculos.invitacion.costoPesos)).toBe(true);
  });
});

describe('parte C: reparar sin justificarte', () => {
  const conPelea = (): Estado => {
    const e = nueva();
    p(e, 'matias').pelea = { ronda: 9, evitada: 0 };
    return e;
  };
  it('la conversación difícil viene en dos posturas: +15 y −15', () => {
    const e = conPelea();
    const [a, b] = opcionesDeCuidado(e, r);
    expect([a!.postura, b!.postura]).toEqual(['sin_justificar', 'razones']);
    expect(probabilidadMostrada(e, a!, 0, m0) - probabilidadMostrada(e, b!, 0, m0)).toBe(30);
  });

  it('explicando tus razones, si sale mal la pelea sigue abierta', () => {
    const e = conPelea();
    const razones = opcionesDeCuidado(e, r)[1]!;
    const d = jugar(conOpciones(e, [razones]), { opcion: razones.id, inversion: 0 }, con([90, SIN_RIESGO]));
    expect(p(d, 'matias').pelea).not.toBeNull();
    const sin = opcionesDeCuidado(e, r)[0]!;
    const d2 = jugar(conOpciones(e, [sin]), { opcion: sin.id, inversion: 0 }, con([90, SIN_RIESGO]));
    expect(p(d2, 'matias').pelea).toBeNull();
  });

  it('una reparación que falla explicando tus razones espera el doble para volver a intentarse', () => {
    const e = nueva();
    Object.assign(p(e, 'ignacio'), { estado: 'cerrado', vinculo: 1 });
    const razones = opcionesDeCuidado(e, r).find((o) => o.postura === 'razones')!;
    const d = jugar(conOpciones(e, [razones]), { opcion: razones.id, inversion: 0 }, con([95, SIN_RIESGO]));
    expect(p(d, 'ignacio').reparacionDesde).toBe(10 + 2 * r.vinculos.reparacion.cadaSemanas);
  });
});

describe('parte D: tus patrones, devueltos como relato', () => {
  it('evitación: 3 postergaciones en el año, con lo que elegiste', () => {
    const e = nueva();
    for (const k of [7, 8, 9]) p(e, 'hermana').historia.push({ ronda: k, texto: `Postergaste a Carla: elegiste «Mezclar el tema ${k}»` });
    const [f] = patronesDelAnio(e, 7, r);
    expect(f).toContain('hiciste esperar a Carla 3 veces');
    expect(f).toContain('«Mezclar el tema 7»');
  });

  it('corregir o controlar: un gran fracaso con alguien de vínculo 7 o más', () => {
    const e = nueva();
    const o = opcion({ id: 'colab', persona: 'hermana' });
    const d = jugar(conOpciones(e, [o]), { opcion: 'colab', inversion: 0 }, con([95, SIN_RIESGO]));
    expect(d.registro.eventos.some((x) => x.id === 'patron_controlar')).toBe(true);
    expect(patronesDelAnio(d, 7, r).join(' ')).toContain('corregir o controlar');
  });

  it('romper el patrón: ir después de 3 postergaciones deja una entrada en el diario', () => {
    const e = nueva();
    p(e, 'hermana').espera = { tipo: 'invitacion', texto: 'La cena con Carla', desde: 1 };
    p(e, 'hermana').postergaciones = 3;
    const o = opcionesDeCuidado(e, r)[0]!;
    const d = jugar(conOpciones(e, [o]), { opcion: o.id, inversion: 0 }, con([90, SIN_RIESGO]));
    expect(d.crecimiento.diario.some((x) => x.texto.includes('después de hacerla esperar 3 veces'))).toBe(true);
  });
});

describe('parte E: tu red crece con personas', () => {
  const sit = (nombre: string, institucion = false) => ({ id: 's', persona: { nombre, rol: 'curadora', ...(institucion ? { institucion } : {}) }, texto: 't', opciones: [] });
  it('si te va bien con alguien del catálogo, entra a tu red con vínculo 3', () => {
    const e = nueva();
    genteNueva(e, sit('Francisca Soto'), r);
    expect(p(e, 'francisca_soto')).toMatchObject({ nombre: 'Francisca Soto', vinculo: 3, confianza: 3, estado: 'abierto' });
  });

  it('una institución no entra, ni quien ya está', () => {
    const e = nueva();
    genteNueva(e, sit('Sello Faro Negro', true), r);
    genteNueva(e, sit('Carla'), r);
    expect(e.personas).toHaveLength(4);
  });

  it('con 20 personas, entra solo si alguien en pausa deja su lugar', () => {
    const e = nueva();
    for (let i = 0; i < 16; i++) genteNueva(e, sit(`Persona ${i}`), r);
    expect(e.personas).toHaveLength(20);
    genteNueva(e, sit('Otra más'), r);
    expect(e.personas).toHaveLength(20);
    expect(buscarPersona(e, 'otra_mas')).toBeUndefined();
    p(e, 'persona_3').estado = 'pausa';
    genteNueva(e, sit('Otra más'), r);
    expect(buscarPersona(e, 'otra_mas')).toBeDefined();
    expect(buscarPersona(e, 'persona_3')).toBeUndefined();
  });

  it('al salir bien una opción de la situación, la persona entra', () => {
    const e = nueva();
    const d = jugar({ ...conOpciones(e, [opcion({ id: 'a' })]), situacion: { ...sit('Gabriel Leiva'), opciones: [opcion({ id: 'a' })] } }, { opcion: 'a', inversion: 0 }, con([20, SIN_RIESGO]));
    expect(buscarPersona(d, 'gabriel_leiva')).toBeDefined();
  });
});
