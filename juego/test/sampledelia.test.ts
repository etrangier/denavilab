// DISENO_SAMPLEDELIA.md: buscar discos, capturar sonidos, chopear y el reclamo por un sample comercial.
import { describe, expect, it } from 'vitest';
import { empezarCancion } from '../motor/crear.ts';
import { publicar } from '../motor/carrera.ts';
import { jugar, nuevaPartida, PAUSA, prepararRonda } from '../motor/partida.ts';
import { alResolverSampledelia, opcionesDeReclamo, reclamoAlPublicar, reclamosIgnorados, salirPorSonidos } from '../motor/sampledelia.ts';
import { pesosDesafio, prepararEstudio } from '../motor/estudio.ts';
import type { Estado, Mundo } from '../motor/tipos.ts';
import { mundo, perfilEjemplo } from './ayuda.ts';

const m0 = mundo();
const r = m0.reglas;
const nueva = (semilla = 'sampledelia', m: Mundo = m0): Estado => structuredClone(nuevaPartida(perfilEjemplo(), semilla, m));
const lugar = (id: string) => m0.lugares!.find((l) => l.id === id)!;

describe('la caja de discos (§3A)', () => {
  it('salir a una tienda cuesta pesos y horas, y deja discos en la caja y semillas con fuente y riesgo', () => {
    const b = nueva();
    b.plan.buscar = 'tienda_vinilos';
    const pesos = b.finanzas.pesos;
    salirPorSonidos(b, m0);
    const l = lugar('tienda_vinilos');
    expect(pesos - b.finanzas.pesos).toBe(l.pesos);
    expect(b.finanzas.semana.horasOpcion).toBe(l.horas);
    expect(b.sampledelia.caja).toHaveLength(l.discos!);
    const discos = b.crear.vasija.filter((s) => s.fuente === 'disco');
    expect(discos).toHaveLength(l.discos!);
    expect(discos.every((s) => s.riesgo === true && l.estilos.includes(s.estilo))).toBe(true);
    expect(b.registro.eventos.some((x) => x.id === 'discos')).toBe(true);
  });

  it('una caja regalada no cuesta nada y sus discos no traen riesgo', () => {
    const b = nueva();
    b.plan.buscar = 'caja_regalada';
    const pesos = b.finanzas.pesos;
    salirPorSonidos(b, m0);
    expect(b.finanzas.pesos).toBe(pesos);
    expect(b.sampledelia.caja.every((d) => !d.comercial)).toBe(true);
    expect(b.crear.vasija.filter((s) => s.fuente === 'disco').every((s) => !s.riesgo)).toBe(true);
  });

  it('los discos de tu gente piden a alguien cercano; prestados, suman energía y no traen riesgo', () => {
    const sin = nueva();
    sin.personas = sin.personas.map((p) => ({ ...p, vinculo: 3 }));
    sin.plan.buscar = 'tu_gente';
    salirPorSonidos(sin, m0);
    expect(sin.sampledelia.caja).toHaveLength(0);
    expect(sin.registro.eventos.some((x) => x.id === 'sin_a_quien')).toBe(true);

    const con = nueva();
    con.personas = con.personas.map((p) => ({ ...p, estado: 'abierto' as const, vinculo: 9 }));
    con.plan.buscar = 'tu_gente';
    salirPorSonidos(con, m0);
    const s = con.crear.vasija.find((x) => x.fuente === 'prestado')!;
    expect(s).toBeDefined();
    expect(s.riesgo).toBeUndefined();
    expect(con.sampledelia.caja[0]!.prestado).toBe(true);
  });

  it('un plan con un lugar que no existe se rechaza', () => {
    const e = prepararRonda(nueva(), m0);
    expect(() => jugar(e, { opcion: PAUSA, inversion: 0, plan: { ...e.plan, buscar: 'marte' } }, m0)).toThrow(/buscar discos/);
  });
});

describe('capturas de campo (§3B)', () => {
  it('grabar afuera no cuesta pesos, deja una semilla con fuente captura y sube la afinidad con sus estilos', () => {
    const b = nueva();
    b.plan.grabar = 'costanera';
    const pesos = b.finanzas.pesos;
    const antes = b.direccion.estilos.find((x) => x.nombre === 'Ambient')?.afinidad ?? 0;
    salirPorSonidos(b, m0);
    expect(b.finanzas.pesos).toBe(pesos);
    expect(b.finanzas.semana.horasOpcion).toBe(lugar('costanera').horas);
    expect(b.crear.vasija.some((s) => s.fuente === 'captura')).toBe(true);
    expect(b.sampledelia.capturas).toBe(1);
    expect(b.direccion.estilos.find((x) => x.nombre === 'Ambient')!.afinidad).toBeGreaterThan(antes);
    expect(b.crear.cuaderno[10]).toBe(b.ronda);
  });
});

describe('la mezcla de mundos (§4)', () => {
  it('una canción que junta un sample con otra fuente queda marcada como mezcla y lleva el riesgo del disco', () => {
    const b = nueva();
    b.crear.vasija = [
      { id: 1, origen: 'un disco', estilo: 'Cumbia', energia: 8, ronda: 1, fuente: 'disco', riesgo: true },
      { id: 2, origen: 'una captura', estilo: 'Ambient', energia: 5, ronda: 1, fuente: 'captura' },
      { id: 3, origen: 'algo que te pasó', estilo: 'Indie', energia: 4, ronda: 1 },
    ];
    b.sampledelia.caja.push({ id: 1, semilla: 1, nombre: 'cumbia (1978)', estilo: 'Cumbia', energia: 8, ronda: 1, comercial: true, prestado: false, usado: false });
    const can = empezarCancion(b, r);
    expect(can.mezcla).toBe(true);
    expect(can.riesgo).toBe(true);
    expect(b.crear.vasija).toHaveLength(1);
    expect(b.sampledelia.caja[0]!.usado).toBe(true);
  });

  it('dos semillas propias no son mezcla', () => {
    const b = nueva();
    b.crear.vasija = [
      { id: 1, origen: 'a', estilo: 'Indie', energia: 6, ronda: 1 },
      { id: 2, origen: 'b', estilo: 'Indie', energia: 5, ronda: 1 },
    ];
    const can = empezarCancion(b, r);
    expect(can.mezcla).toBeUndefined();
    expect(b.crear.vasija).toHaveLength(1);
  });
});

describe('el reclamo por un sample comercial (§3A, consecuencia diferida)', () => {
  const conReclamo = () => {
    const b = nueva('reclamo', mundo((x) => { x.sampledelia.reclamo.base = 100; }));
    reclamoAlPublicar(b, [{ nombre: 'Viento roto', estilo: 'Cumbia', energia: 7, ronda: 1, riesgo: true }], mundo((x) => { x.sampledelia.reclamo.base = 100; }).reglas);
    return b;
  };

  it('solo las canciones con sample comercial pueden traer reclamo, y llega semanas después (26: medio año)', () => {
    const b = conReclamo();
    expect(b.sampledelia.reclamos).toHaveLength(1);
    expect(r.sampledelia.reclamo.semanas).toBe(26);
    expect(b.sampledelia.reclamos[0]!.ronda).toBe(b.ronda + r.sampledelia.reclamo.semanas);
    const limpio = nueva();
    reclamoAlPublicar(limpio, [{ nombre: 'Propia', estilo: 'Indie', energia: 7, ronda: 1 }], mundo((x) => { x.sampledelia.reclamo.base = 100; }).reglas);
    expect(limpio.sampledelia.reclamos).toHaveLength(0);
  });

  it('cuando vence aparecen tres opciones: bajar, negociar y reemplazar', () => {
    const b = conReclamo();
    expect(opcionesDeReclamo(b, r)).toHaveLength(0);
    b.ronda += r.sampledelia.reclamo.semanas - 1;
    expect(opcionesDeReclamo(b, r)).toHaveLength(0);
    b.ronda += 1;
    const ops = opcionesDeReclamo(b, r);
    expect(ops.map((o) => o.sampledelia!.accion)).toEqual(['bajar', 'negociar', 'reemplazar']);
    expect(ops[1]!.costoPesos).toBe(r.sampledelia.reclamo.negociarPesos);
    expect(ops[2]!.horas).toBe(r.sampledelia.reclamo.reemplazarHoras);
    expect(b.registro.eventos.some((x) => x.id === 'reclamo')).toBe(true);
  });

  it('bajar la canción pierde oyentes; negociar con éxito la salva; fallar al reemplazar termina bajándola', () => {
    const base = conReclamo();
    base.ronda += r.sampledelia.reclamo.semanas;
    base.cantidades.oyentes = 1000;
    const ops = opcionesDeReclamo(base, r);

    const baja = structuredClone(base);
    alResolverSampledelia(baja, ops[0]!, true, r);
    expect(baja.cantidades.oyentes).toBe(1000 - Math.round(1000 * r.sampledelia.reclamo.bajarOyentes));
    expect(baja.sampledelia.reclamos[0]!.resuelto).toBe(true);

    const paga = structuredClone(base);
    alResolverSampledelia(paga, ops[1]!, true, r);
    expect(paga.cantidades.oyentes).toBe(1000);
    expect(paga.registro.eventos.some((x) => x.id === 'sample_pagado')).toBe(true);

    const falla = structuredClone(base);
    alResolverSampledelia(falla, ops[2]!, false, r);
    expect(falla.cantidades.oyentes).toBeLessThan(1000);
    expect(falla.crear.cuaderno[42]).toBeDefined();
  });

  it('un reclamo ignorado otras 26 semanas desde que llegó se resuelve solo: la canción se baja y pierdes credibilidad', () => {
    const b = conReclamo();
    b.cantidades.oyentes = 500;
    const cred = b.vars.credibilidad;
    const llega = b.sampledelia.reclamos[0]!.ronda;
    b.ronda = llega + r.sampledelia.reclamo.semanas - 1;
    reclamosIgnorados(b, r);
    expect(b.sampledelia.reclamos[0]!.resuelto).toBe(false);
    b.ronda += 1;
    reclamosIgnorados(b, r);
    expect(b.sampledelia.reclamos[0]!.resuelto).toBe(true);
    expect(b.cantidades.oyentes).toBeLessThan(500);
    expect(b.vars.credibilidad).toBe(cred - 1);
  });

  it('al publicar, la canción terminada conserva su riesgo y puede programar el reclamo', () => {
    const m = mundo((x) => { x.sampledelia.reclamo.base = 100; });
    const b = nueva('pub', m);
    b.crear.terminadas.push({ nombre: 'Con sample', estilo: 'Cumbia', energia: 6, ronda: 1, riesgo: true });
    b.crear.porPublicar.push({ nombre: 'Con sample', estilo: 'Cumbia', energia: 6, ronda: 1, riesgo: true });
    b.cantidades.cancionesTerminadas = 1;
    b.plan.publicar = 1;
    publicar(b, m.reglas);
    expect(b.sampledelia.reclamos).toHaveLength(1);
  });
});

describe('aprender a chopear (§3C)', () => {
  it('practicar producción con método abre los desafíos de sampleo, con notación Do-Re-Mi', () => {
    const b = nueva();
    b.plan.practica = { produccion: 2 };
    b.plan.modos = { produccion: 'metodo' };
    const pesos = pesosDesafio(b, m0.aprender!.preguntas, r);
    const sampleo = m0.aprender!.preguntas.map((q, i) => [q, pesos[i]!] as const).filter(([q]) => q.tema === 'sampleo' && q.nivel === 1);
    expect(sampleo.length).toBeGreaterThan(0);
    expect(sampleo.every(([, w]) => w > 0)).toBe(true);
    const todas = m0.aprender!.preguntas.filter((q) => q.tema === 'sampleo');
    expect(todas.length).toBeGreaterThanOrEqual(6);
    expect(todas.some((q) => /Do|Re|Mi/.test(q.pregunta + q.explica))).toBe(true);
    for (const q of todas) expect(q.pregunta + q.opciones.join(' ')).not.toMatch(/\b[CDEFGAB]\b(?![a-záéíóú])/);
  });

  it('las tareas de chopeo piden samplear y se proponen al practicar producción', () => {
    const b = nueva();
    b.plan.practica = { produccion: 2 };
    const tareas = m0.aprender!.tareas.filter((t) => t.id.startsWith('chop') || t.id === 'captura');
    expect(tareas.length).toBeGreaterThanOrEqual(4);
    expect(tareas.every((t) => t.pide === 'samplear' && t.habilidad === 'produccion')).toBe(true);
    prepararEstudio(b, m0.aprender, r);
    expect(b.estudio.tarea).not.toBeNull();
  });
});

describe('los lugares (datos/sampledelia/lugares.json)', () => {
  it('hay lugares para buscar y para grabar, todos con horas y estilos; los de buscar dicen cuántos discos traen', () => {
    const ls = m0.lugares!;
    expect(ls.filter((l) => l.tipo === 'buscar').length).toBeGreaterThanOrEqual(3);
    expect(ls.filter((l) => l.tipo === 'grabar').length).toBeGreaterThanOrEqual(3);
    for (const l of ls) {
      expect(l.horas).toBeGreaterThan(0);
      expect(l.estilos.length).toBeGreaterThan(0);
      if (l.tipo === 'buscar') expect(l.discos).toBeGreaterThan(0);
      if (l.tipo === 'grabar') expect(l.pesos).toBe(0);
    }
  });
});
