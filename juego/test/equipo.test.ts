// DISENO_SETUP.md: tu setup. Capacidades en vez de marcas, tener vs usar, dominio, textos con tu equipo,
// pedir prestado, comprar y vender, averías y el patrón de compras.
import { describe, expect, it } from 'vitest';
import { cargarPerfil } from '../config/perfil.ts';
import { mundoPorDefecto, RUTA_PERFIL_EJEMPLO } from '../motor/cargar.ts';
import { opcionesDeAtasco, empezarCancion } from '../motor/crear.ts';
import {
  averias, bonoEquipo, capacidades, comprar, conPrestado, conTuEquipo, enUso, equipoDelAnio, equipoInicial, precioVenta, usarEquipo, vender,
} from '../motor/equipo.ts';
import { prepararEstudio } from '../motor/estudio.ts';
import { nivelDe } from '../motor/horas.ts';
import { jugar, JugadaInvalida, nuevaPartida, PAUSA } from '../motor/partida.ts';
import type { Estado, Mundo, OpcionPreparada } from '../motor/tipos.ts';
import { tocaCierreDeMes } from '../motor/calendario.ts';
import { mundo, perfilEjemplo } from './ayuda.ts';

const m = mundoPorDefecto();
const r = m.reglas;
const nueva = (semilla = 'equipo', mm: Mundo = m): Estado => structuredClone(nuevaPartida(perfilEjemplo(), semilla, mm));
const ids = (e: Estado) => e.equipo.tengo.map((x) => x.id);

describe('capacidades en vez de marcas', () => {
  it('el setup sale del perfil: cada equipo trae las capacidades de su tipo, o las de su ficha técnica', () => {
    const e = nueva();
    expect(e.equipo.tengo.map((x) => x.tipo)).toEqual(['sampler', 'sintetizador', 'controlador', 'software']);
    expect(e.equipo.tengo[0]!.capacidades).toEqual(['samplear', 'secuenciar', 'en_vivo']);
    const p = cargarPerfil(RUTA_PERFIL_EJEMPLO);
    p.musica.instrumentos = [{ nombre: 'Mi K.O.', tipo: 'otro', ficha: 'ep133' }];
    const eq = equipoInicial(p, m.equipos);
    expect(eq.tengo[0]).toMatchObject({ apodo: 'K.O. II', capacidades: ['samplear', 'secuenciar', 'en_vivo'], ficha: 'ep133' });
  });

  it('el sonido suma por capacidad de producción cubierta (con tope) y por dominio medio', () => {
    const e = nueva(); // sampler + sinte + controlador + DAW: producir, grabar, mezclar = 3 × 0,25
    expect(bonoEquipo(e, r)).toBeCloseTo(0.75);
    for (const id of ids(e)) e.equipo.dominio[id] = 4;
    expect(bonoEquipo(e, r)).toBeCloseTo(0.75 + 4 * r.derivadas.equipoPorDominio);
    expect(nivelDe(e, 'sonido', r)).toBeCloseTo(5 + 0.75 + 0.2);
  });

  it('los textos nombran tu equipo: {secuenciar} → "tu Sampler de bolsillo"; sin equipo, "algo para armar ritmos"', () => {
    const e = nueva();
    expect(conTuEquipo('Tocas sobre pistas de {secuenciar}', e)).toBe('Tocas sobre pistas de tu Sampler de bolsillo');
    expect(conTuEquipo('Grabas con {grabar} y sales con {cuerdas}', e)).toBe('Grabas con tu Software de producción y sales con algo para tocar cuerdas');
  });
});

describe('tener no es usar (§2b)', () => {
  it('sin elegir, usas todo; con plan.equipo, solo esos, y las capacidades cambian', () => {
    const e = nueva();
    expect(enUso(e)).toHaveLength(4);
    e.plan = { ...e.plan, equipo: [ids(e)[0]!] };
    expect(enUso(e).map((x) => x.tipo)).toEqual(['sampler']);
    expect(capacidades(e).has('grabar')).toBe(false);
    expect(bonoEquipo(e, r)).toBeCloseTo(0.25);
  });

  it('con un solo equipo lo dominas rápido; con todos, cada uno avanza lento (foco contra amplitud)', () => {
    const uno = nueva();
    uno.plan = { ...uno.plan, equipo: [ids(uno)[0]!] };
    const todos = nueva();
    usarEquipo(uno, 40, r);
    usarEquipo(todos, 40, r);
    expect(uno.equipo.dominio[ids(uno)[0]!]).toBeGreaterThan(todos.equipo.dominio[ids(todos)[0]!]! * 3);
    expect(Object.values(todos.equipo.dominio).every((d) => d > 0)).toBe(true);
  });

  it('lo que no usas pierde dominio de a poco', () => {
    const e = nueva();
    const [a, b] = ids(e) as [string, string];
    e.equipo.dominio[b] = 3;
    e.equipo.tengo[1]!.ultimoUso = 1;
    e.plan = { ...e.plan, equipo: [a] };
    e.ronda = 1 + r.equipo.dominio.olvidoTrasSemanas;
    usarEquipo(e, 10, r);
    expect(e.equipo.dominio[b]).toBeCloseTo(3 - r.equipo.dominio.olvidoPorSemana);
  });

  it('un equipo averiado no cuenta como en uso', () => {
    const e = nueva();
    e.equipo.tengo[0]!.averiado = true;
    expect(enUso(e)).toHaveLength(3);
    expect(capacidades(e).has('samplear')).toBe(false);
  });
});

describe('lo que pide equipo (§3)', () => {
  const op = (pide: OpcionPreparada['pide'], texto = 'Tocas sobre pistas de {secuenciar}'): OpcionPreparada =>
    ({ id: 'x', texto, prob: 60, costo: {}, exito: {}, fracaso: {}, origen: 'situacion', ...(pide ? { pide } : {}) });

  it('si usas lo que pide, la opción queda igual (con tu equipo en el texto)', () => {
    const e = nueva();
    const o = conPrestado(op('secuenciar'), e, r);
    expect(o).toMatchObject({ prob: 60, texto: 'Tocas sobre pistas de tu Sampler de bolsillo' });
    expect(o.prestado).toBeUndefined();
  });

  it('si no, la pides prestada: menos probabilidad y más horas', () => {
    const e = nueva();
    e.plan = { ...e.plan, equipo: [ids(e)[1]!] }; // solo el sinte
    const o = conPrestado(op('secuenciar'), e, r);
    expect(o).toMatchObject({ prob: 60 + r.equipo.prestado.prob, horas: r.equipo.prestado.horas, prestado: true });
    expect(o.texto).toMatch(/^Pides prestado algo para armar ritmos y tocas sobre pistas de algo para armar ritmos$/);
  });

  it('en una partida, las situaciones con EP-133 fijo pasaron a pedir una capacidad', () => {
    const conPide = m.catalogo.situaciones.flatMap((s) => s.opciones).filter((o) => o.pide);
    expect(conPide.length).toBeGreaterThanOrEqual(4);
    expect(m.catalogo.situaciones.flatMap((s) => s.opciones).some((o) => o.texto.includes('EP-133'))).toBe(false);
  });

  it('el mazo no ofrece cartas cuya técnica no puedes hacer con tu equipo', () => {
    const e = nueva();
    e.plan = { ...e.plan, equipo: [ids(e)[1]!] }; // solo el sinte: nada que samplee ni mezcle
    const can = empezarCancion(e, r);
    can.atascada = r.crear.atascoVeces;
    const prohibidas = new Set(m.mazo!.filter((c) => c.pide && !['sintetizar', 'en_vivo'].includes(c.pide)).map((c) => c.id));
    for (let i = 0; i < 40; i++) {
      const ee = structuredClone(e);
      ee.semilla = `mazo/${i}`; ee.flujos = {};
      const carta = opcionesDeAtasco(ee, r, m.mazo).find((o) => o.crear?.via === 'carta');
      expect(carta && prohibidas.has(carta.crear!.carta!)).toBeFalsy();
    }
  });

  it('las tareas reales que piden equipo no salen si no lo usas; las de cuerdas piden cuerdas', () => {
    const e = nueva();
    e.plan = { ...e.plan, practica: { produccion: 2, cuerdas: 2 }, modos: {}, equipo: [ids(e)[1]!] };
    for (let i = 0; i < 30; i++) {
      e.semilla = `tarea/${i}`; e.flujos = {};
      prepararEstudio(e, m.aprender, r);
      const t = m.aprender!.tareas.find((x) => x.id === e.estudio.tarea);
      if (t?.pide) expect(['sintetizar', 'en_vivo']).toContain(t.pide);
    }
    expect(m.aprender!.tareas.filter((t) => t.habilidad === 'cuerdas').every((t) => t.pide === 'cuerdas')).toBe(true);
  });
});

describe('comprar y vender (§4)', () => {
  it('comprar cuesta pesos, suma capacidades, y las primeras semanas rinde menos (curva)', () => {
    const e = nueva();
    const antes = e.finanzas.pesos;
    const mic = m.equipos!.catalogo.find((x) => x.id === 'microfono')!;
    comprar(e, ['microfono'], m.equipos, r);
    expect(e.finanzas.pesos).toBe(antes - mic.precioNuevo);
    expect(e.equipo.tengo.at(-1)).toMatchObject({ catalogo: 'microfono', comprado: e.ronda, capacidades: ['grabar'] });
    const rinde = usarEquipo(e, 50, r);
    expect(rinde).toBeCloseTo(50 - (50 / 5) * r.equipo.curva);
  });

  it('luna de miel: el equipo nuevo trae una semilla al cierre de cada uno de los primeros dos meses, y después no', () => {
    const e = nueva(); // semana 1: diciembre; los meses cierran en las semanas 4, 8 y 12
    comprar(e, ['ukelele'], m.equipos, r);
    const antes = e.crear.vasija.length;
    expect(r.equipo.lunaDeMielMeses).toBe(2);
    usarEquipo(e, 10, r); // una semana cualquiera no trae semilla
    expect(tocaCierreDeMes(e.ronda, r)).toBe(false);
    expect(e.crear.vasija.length).toBe(antes);
    e.ronda = 4; usarEquipo(e, 10, r); // cierre del primer mes
    expect(e.crear.vasija.length).toBe(antes + 1);
    expect(e.crear.vasija.at(-1)!.origen).toContain('recién llegado');
    e.ronda = 8; usarEquipo(e, 10, r); // cierre del segundo mes
    expect(e.crear.vasija.length).toBe(antes + 2);
    e.ronda = 12; usarEquipo(e, 10, r); // el tercero ya no
    expect(e.crear.vasija.length).toBe(antes + 2);
  });

  it('sin plata no compras; un equipo que no existe tampoco', () => {
    const e = nueva();
    e.finanzas.pesos = 1000;
    expect(() => comprar(e, ['monitores'], m.equipos, r)).toThrow(/No te alcanza/);
    expect(() => comprar(e, ['nave'], m.equipos, r)).toThrow(/No existe/);
    expect(() => jugar(e, { opcion: PAUSA, inversion: 0, comprar: ['monitores'] }, m)).toThrow(JugadaInvalida);
  });

  it('vender da el precio usado, quita el equipo y deja una semilla; el software no se vende', () => {
    const e = nueva();
    const sinte = e.equipo.tengo[1]!;
    const antes = e.finanzas.pesos;
    vender(e, [sinte.id], m.equipos, r);
    expect(e.finanzas.pesos).toBe(antes + m.equipos!.catalogo.find((x) => x.tipo === 'sintetizador')!.precioUsado);
    expect(ids(e)).not.toContain(sinte.id);
    expect(e.crear.vasija.at(-1)!.origen).toContain(sinte.apodo);
    expect(precioVenta(e.equipo.tengo.find((x) => x.tipo === 'software')!, m.equipos)).toBe(0);
  });

  it('comprar dos veces en el año queda como patrón en "Tu año en la vida"', () => {
    const e = nueva();
    comprar(e, ['ukelele', 'audifonos'], m.equipos, r);
    const frases = equipoDelAnio(e, 1, r);
    expect(frases[0]).toMatch(/compraste 2 equipos .* ¿Compras en vez de terminar\?/);
  });

  it('lo que lleva un año sin uso aparece en diciembre', () => {
    const e = nueva();
    e.equipo.tengo[1]!.ultimoUso = 1;
    e.ronda = 1 + r.equipo.sinUsarSemanas;
    expect(equipoDelAnio(e, e.ronda - 51, r)[0]).toMatch(/lleva un año sin uso/);
  });
});

describe('averías (§4)', () => {
  it('con avería segura, un equipo deja de contar; se repara solo cuando te alcanza', () => {
    const siempre = mundo((x) => { x.equipo.averia.prob = 100; }).reglas;
    const e = nueva();
    averias(e, m.equipos, siempre);
    const roto = e.equipo.tengo.find((x) => x.averiado)!;
    expect(roto).toBeDefined();
    expect(roto.tipo).not.toBe('software');
    expect(e.registro.eventos.at(-1)!.id).toBe('averia');
    e.finanzas.pesos = 0;
    averias(e, m.equipos, mundo((x) => { x.equipo.averia.prob = 0; }).reglas);
    expect(roto.averiado).toBe(true);
    e.finanzas.pesos = 10_000_000;
    averias(e, m.equipos, mundo((x) => { x.equipo.averia.prob = 0; }).reglas);
    expect(roto.averiado).toBe(false);
    expect(e.registro.eventos.at(-1)!.id).toBe('reparado');
  });

  it('sin avería no pasa nada y la tirada queda registrada en su flujo', () => {
    const e = nueva();
    averias(e, m.equipos, mundo((x) => { x.equipo.averia.prob = 0; }).reglas);
    expect(e.equipo.tengo.every((x) => !x.averiado)).toBe(true);
    expect(e.registro.tiradas.at(-1)!.etiqueta).toContain('avería');
    expect(e.flujos.equipo).toBeDefined();
  });
});

describe('cuerdas y determinismo', () => {
  it('"cuerdas" es una habilidad que se practica por horas', () => {
    let e = nuevaPartida(perfilEjemplo(), 'cuerdas', m);
    e = jugar(e, { opcion: PAUSA, inversion: 0, plan: { ...e.plan, practica: { cuerdas: 3 }, modos: {} } }, m);
    expect(e.habilidades.cuerdas).toBeGreaterThan(0);
  });

  it('una partida con compras y ventas sigue siendo determinista', () => {
    const mm = mundo(); // toda semana trae situación: así la pausa (con compra o venta) vale cada semana
    const jugarN = () => {
      let e = nuevaPartida(perfilEjemplo(), 'det-equipo', mm);
      e = jugar(e, { opcion: PAUSA, inversion: 0, comprar: ['ukelele'] }, mm);
      for (let i = 0; i < 5; i++) e = jugar(e, { opcion: PAUSA, inversion: 0 }, mm);
      e = jugar(e, { opcion: PAUSA, inversion: 0, vender: [e.equipo.tengo[1]!.id] }, mm);
      return e;
    };
    expect(jugarN().equipo).toEqual(jugarN().equipo);
    expect(jugarN().finanzas.pesos).toBe(jugarN().finanzas.pesos);
  });
});
