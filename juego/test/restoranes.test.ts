// El circuito de los restoranes (DISENO_RESTORANES.md, aprobado por el dueño el 2026-12-07): la preparación cuenta en
// vivo, las condiciones por hito y por fuente, el parlante que amplifica, y las siete situaciones del catálogo.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { comprar, modificadoresDePreparacion } from '../motor/equipo.ts';
import { cumpleCondiciones, jugar, modificadoresDe, prepararRonda } from '../motor/partida.ts';
import { POLITICAS } from '../sim/simular.ts';
import type { OpcionPreparada } from '../motor/tipos.ts';
import { mesesEntre, rondaConFecha, rondaDelMes } from '../motor/calendario.ts';
import { estadoCon, mundo } from './ayuda.ts';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const m = mundoPorDefecto();
type S = { id: string; escena: string; persona: { nombre: string; id?: string; institucion?: boolean }; condiciones?: object[]; opciones: { id: string; pide?: string; sonido?: string; fuente?: { id: string }; estilo?: string; compra?: string; suelta?: string[] }[] };
const restoranes = JSON.parse(readFileSync(`${RAIZ}datos/situaciones/restoranes.json`, 'utf8')).situaciones as S[];
const escenas = JSON.parse(readFileSync(`${RAIZ}arte/escenas.json`, 'utf8')).escenas as { id: string }[];
const enVivo: OpcionPreparada = { id: 'set', texto: 'Un set', prob: 50, costo: {}, exito: {}, fracaso: {}, pide: 'en_vivo', origen: 'situacion' };
const c = m.reglas.enVivo.preparacion;

/** Un estado con el sampler del perfil como único equipo en vivo, con un dominio dado. */
function conDominio(d: number) {
  const e = estadoCon(m, { caja: 6 });
  const vivo = e.equipo.tengo.filter((x) => x.capacidades.includes('en_vivo'));
  expect(vivo.length).toBeGreaterThan(0);
  for (const x of vivo) e.equipo.dominio[x.id] = d;
  return e;
}

describe('la preparación cuenta en vivo (§3)', () => {
  it('dominio 3 o más del equipo con en_vivo: +5, y nombra el equipo', () => {
    const mods = modificadoresDePreparacion(conDominio(4), enVivo, m.reglas);
    expect(mods).toEqual([{ causa: expect.stringMatching(/^Conoces bien tu .+ \(4 de 10\)$/), valor: c.bonoDominio }]);
    expect(modificadoresDePreparacion(conDominio(2.9), enVivo, m.reglas)).toEqual([]);
  });

  it('dominio 6 o más: +10 en vez de +5', () => {
    expect(modificadoresDePreparacion(conDominio(6), enVivo, m.reglas).map((x) => x.valor)).toEqual([c.bonoDominioAlto]);
  });

  it('practicas directo 2 h o más a la semana: +5', () => {
    const e = conDominio(0);
    e.plan = { ...e.plan, practica: { ...e.plan.practica, directo: 2 } };
    expect(modificadoresDePreparacion(e, enVivo, m.reglas)).toEqual([{ causa: 'Ensayas cada semana', valor: c.bonoEnsayo }]);
    e.plan = { ...e.plan, practica: { ...e.plan.practica, directo: 1 } };
    expect(modificadoresDePreparacion(e, enVivo, m.reglas)).toEqual([]);
  });

  it('un equipo que lleva menos de su curva contigo: −10, y no suma dominio', () => {
    const e = conDominio(0);
    e.finanzas.pesos = 5_000_000;
    comprar(e, ['sp404'], m.equipos, m.reglas);
    const nuevo = e.equipo.tengo.find((x) => x.catalogo === 'sp404')!;
    e.plan = { ...e.plan, equipo: [nuevo.id] };
    e.equipo.dominio[nuevo.id] = 7;
    expect(modificadoresDePreparacion(e, enVivo, m.reglas)).toEqual([{ causa: expect.stringMatching(/^Todavía no conoces tu /), valor: c.castigoCurva }]);
    e.ronda += nuevo.aprendizaje!.semanas;
    expect(modificadoresDePreparacion(e, enVivo, m.reglas).map((x) => x.valor)).toEqual([c.bonoDominioAlto]);
  });

  it('las bonificaciones suman con tope +15; el castigo de la curva y el del sonido quedan fuera del tope', () => {
    const e = conDominio(8);
    e.plan = { ...e.plan, practica: { ...e.plan.practica, directo: 3 } };
    const mods = modificadoresDePreparacion(e, enVivo, m.reglas);
    expect(mods.reduce((s, x) => s + x.valor, 0)).toBe(c.tope);
    expect(c.bonoDominioAlto + c.bonoEnsayo).toBe(c.tope);
    const r2 = structuredClone(m.reglas); r2.enVivo.preparacion.tope = 12;
    expect(modificadoresDePreparacion(e, enVivo, r2).reduce((s, x) => s + x.valor, 0)).toBe(12);
  });

  it('con equipo prestado no hay bonificación de dominio (el ensayo sí cuenta)', () => {
    const e = conDominio(8);
    e.plan = { ...e.plan, practica: { ...e.plan.practica, directo: 2 } };
    expect(modificadoresDePreparacion(e, { ...enVivo, prestado: true }, m.reglas)).toEqual([{ causa: 'Ensayas cada semana', valor: c.bonoEnsayo }]);
  });

  it('solo pesa en opciones que piden en_vivo, y entra en los modificadores visibles de la partida', () => {
    const e = conDominio(8);
    expect(modificadoresDePreparacion(e, { ...enVivo, pide: 'secuenciar' }, m.reglas)).toEqual([]);
    expect(modificadoresDePreparacion(e, { ...enVivo, pide: undefined }, m.reglas)).toEqual([]);
    expect(modificadoresDe(e, enVivo, 0, m).some((x) => /^Conoces bien tu /.test(x.causa))).toBe(true);
  });

  it('el sonido del local resta −10 mientras nada tuyo amplifique; con el parlante portátil, no', () => {
    const e = conDominio(0);
    const local = { ...enVivo, sonido: 'local' as const };
    expect(modificadoresDePreparacion(e, local, m.reglas)).toEqual([{ causa: 'El sonido del local zumba', valor: c.sinAmplificar }]);
    e.finanzas.pesos = 1_000_000;
    comprar(e, ['parlante_portatil'], m.equipos, m.reglas);
    expect(e.equipo.tengo.at(-1)!.capacidades).toEqual(['amplificar']);
    expect(modificadoresDePreparacion(e, local, m.reglas)).toEqual([]);
  });
});

describe('condiciones por hito y por fuente (§5)', () => {
  const sit = (id: string) => m.catalogo.situaciones.find((s) => s.id === id)!;

  it('una situación puede pedir un hito logrado: el café aparece solo después de la primera vez en vivo', () => {
    const e = estadoCon(m, { caja: 6 });
    e.etapa = 0;
    expect(cumpleCondiciones(sit('cafe_de_la_tarde'), e, m.reglas)).toBe(false);
    e.hitos = { ...e.hitos, primera_vez_en_vivo: 1 };
    expect(cumpleCondiciones(sit('cafe_de_la_tarde'), e, m.reglas)).toBe(true);
  });

  it('y una fuente activa, con un mínimo de meses abierta: el restorán cambia de dueño a los 9', () => {
    const e = estadoCon(m, { caja: 6 });
    e.etapa = 1;
    expect(cumpleCondiciones(sit('la_mochila_y_la_micro'), e, m.reglas)).toBe(false);
    e.carrera.fuentes.push({ id: 'restoran', nombre: 'Restorán', pesosMes: 80000, horasSemana: 3, meses: 12, desde: e.ronda, restantes: 12 });
    expect(cumpleCondiciones(sit('la_mochila_y_la_micro'), e, m.reglas)).toBe(true);
    expect(cumpleCondiciones(sit('el_local_cambia_de_dueno'), e, m.reglas)).toBe(false);
    e.ronda = rondaConFecha(2027, 8, 30, m.reglas); // todavía agosto: ocho meses después de abrirla
    expect(mesesEntre(1, e.ronda, m.reglas)).toBe(8);
    expect(cumpleCondiciones(sit('el_local_cambia_de_dueno'), e, m.reglas)).toBe(false);
    e.ronda = rondaConFecha(2027, 9, 6, m.reglas); // septiembre: nueve meses
    expect(mesesEntre(1, e.ronda, m.reglas)).toBe(9);
    expect(cumpleCondiciones(sit('el_local_cambia_de_dueno'), e, m.reglas)).toBe(true);
  });

  it('una opción con `suelta` cierra la fuente al elegirla, pase lo que pase', () => {
    const m2 = mundo();
    const solo = { ...m2, catalogo: { ...m2.catalogo, situaciones: m2.catalogo.situaciones.filter((s) => s.id === 'el_local_cambia_de_dueno') } };
    let e = estadoCon(solo, { caja: 6 });
    e.etapa = 1;
    e.ronda = rondaConFecha(2027, 9, 6, solo.reglas); // nueve meses después de abrir el restorán en la semana 1
    e.carrera.fuentes.push({ id: 'restoran', nombre: 'Restorán', pesosMes: 80000, horasSemana: 3, meses: 12, desde: 1, restantes: 12 });
    e = prepararRonda(e, solo);
    expect(e.situacion!.id).toBe('el_local_cambia_de_dueno');
    e = jugar(e, { opcion: 'te_vas', inversion: 0 }, solo);
    expect(e.carrera.fuentes.some((f) => f.id === 'restoran')).toBe(false);
    expect(e.registro.eventos.some((x) => x.id === 'fuente_soltada')).toBe(true);
  });
});

describe('los primeros meses sin historia previa (DISENO_PUBLICO.md §4d)', () => {
  const sit = (id: string) => m.catalogo.situaciones.find((s) => s.id === id)!;

  it('una condición de mes con min (y max) se evalúa contra el mes de la partida (1 = diciembre de 2026)', () => {
    const e = estadoCon(m, { caja: 6 });
    const s = { ...sit('vecino_ruido'), condiciones: [{ mes: true as const, min: 3, max: 5 }] };
    e.ronda = rondaDelMes(1, 1, m.reglas); expect(cumpleCondiciones(s, e, m.reglas)).toBe(false); // enero: mes 2
    e.ronda = rondaDelMes(1, 2, m.reglas); expect(cumpleCondiciones(s, e, m.reglas)).toBe(true); // febrero: mes 3
    e.ronda = rondaDelMes(1, 4, m.reglas); expect(cumpleCondiciones(s, e, m.reglas)).toBe(true); // abril: mes 5
    e.ronda = rondaDelMes(1, 5, m.reglas); expect(cumpleCondiciones(s, e, m.reglas)).toBe(false); // mayo: mes 6
  });

  it('una condición de semana con min (y max) se evalúa contra la ronda', () => {
    const e = estadoCon(m, { caja: 6 });
    const s = { ...sit('vecino_ruido'), condiciones: [{ semana: true as const, min: 3, max: 5 }] };
    e.ronda = 2; expect(cumpleCondiciones(s, e, m.reglas)).toBe(false);
    e.ronda = 3; expect(cumpleCondiciones(s, e, m.reglas)).toBe(true);
    e.ronda = 6; expect(cumpleCondiciones(s, e, m.reglas)).toBe(false);
  });

  it('lo que presupone música tuya afuera pide el primer tema publicado; las entradas al circuito no dicen «otra vez» ni te invitan', () => {
    const e = estadoCon(m, { caja: 6, motivacion: 6 });
    delete e.hitos.primer_tema_publicado; // el perfil de ejemplo trae publicaciones; el arquetipo del prototipo parte sin nada
    for (const id of ['productor_opinion', 'video_emprendimiento', 'comentario_lejano', 'playlist_pagada']) expect(cumpleCondiciones(sit(id), e, m.reglas), id).toBe(false);
    e.hitos.primer_tema_publicado = 1;
    for (const id of ['productor_opinion', 'video_emprendimiento', 'comentario_lejano', 'playlist_pagada']) expect(cumpleCondiciones(sit(id), e, m.reglas), id).toBe(true);
    expect(sit('micro_abierto_con_el_sampler').texto).not.toMatch(/otra vez/);
    expect(sit('el_camino_del_sampler').texto).not.toMatch(/avísame/);
    expect(sit('el_camino_del_sampler').texto).toMatch(/No le dijiste nada todavía/);
  });
});

describe('el catálogo de los restoranes (§4, §6)', () => {
  it('doce situaciones (siete del circuito y cinco del camino del sampler), en el motor y en Twine, cada una con escena dibujada', () => {
    expect(restoranes.map((s) => s.id)).toEqual(['micro_abierto_con_el_sampler', 'cafe_de_la_tarde', 'restoran_de_la_costanera', 'la_mochila_y_la_micro',
      'invertir_en_el_circuito', 'temporada_de_verano', 'el_local_cambia_de_dueno',
      'el_camino_del_sampler', 'beats_para_el_cafe', 'la_noche_en_el_cafe', 'el_que_pregunta', 'dos_maquinas']);
    expect(m.catalogo.situaciones.filter((s) => restoranes.some((x) => x.id === s.id))).toHaveLength(12);
    expect(readFileSync(`${RAIZ}twine/motor-web/entrada.ts`, 'utf8')).toContain('restoranes.json');
    const ids = new Set(escenas.map((e) => e.id));
    for (const s of restoranes) expect(ids.has(s.escena), s.id).toBe(true);
    // Las tres escenas nuevas (restorán, terraza de verano, café de Daniela) y las reutilizadas (micro abierto, la micro).
    // Más las del camino del sampler (DISENO_SAMPLER_EN_VIVO.md §6): la alfombra (82), componer (47), alguien que se acerca (62) y la nueva 92.
    expect(new Set(restoranes.map((s) => s.escena))).toEqual(new Set(['escena_55', 'escena_91', 'escena_89', 'escena_18', 'escena_90', 'escena_82', 'escena_47', 'escena_62', 'escena_92']));
    for (const n of ['escena_89', 'escena_90', 'escena_91', 'escena_92']) expect(existsSync(`${RAIZ}arte/bocetos/vinetas/tanda3/${n}.gif`), n).toBe(true);
  });

  it('las personas con nombre llevan id y entran a la red (Daniela, Molly); el resto son lugares', () => {
    for (const s of restoranes) if (!s.persona.institucion) { expect(s.persona.id, s.id).toBeTruthy(); expect(s.persona.nombre.split(' ')).toHaveLength(1); }
    expect(restoranes.find((s) => s.id === 'cafe_de_la_tarde')!.persona).toMatchObject({ nombre: 'Daniela', id: 'daniela' });
    const retratos = JSON.parse(readFileSync(`${RAIZ}arte/retratos.json`, 'utf8')).retratos as { id: string; imagen: string; personas: string[] }[];
    const d = retratos.find((r) => r.id === 'daniela')!;
    expect(d.personas).toEqual(['Daniela']);
    expect(existsSync(`${RAIZ}${d.imagen}`)).toBe(true);
    expect(existsSync(`${RAIZ}arte/bocetos/sprite/daniela-001.png`)).toBe(true);
  });

  it('los sets piden en_vivo, los del restorán suenan con el equipo del local, y los estilos son los del circuito (con Deep house)', () => {
    const sets = restoranes.flatMap((s) => s.opciones).filter((o) => o.pide === 'en_vivo');
    expect(sets.length).toBeGreaterThanOrEqual(14);
    for (const s of restoranes) for (const o of s.opciones) if (o.sonido) expect(o.pide, `${s.id}/${o.id}`).toBe('en_vivo');
    expect(restoranes.find((s) => s.id === 'restoran_de_la_costanera')!.opciones.every((o) => o.sonido === 'local')).toBe(true);
    expect(restoranes.find((s) => s.id === 'temporada_de_verano')!.opciones.some((o) => o.sonido)).toBe(false); // con tu parlante
    const estilos = new Set(sets.map((o) => o.estilo));
    expect([...estilos].sort()).toEqual(['Ambient', 'Cumbia', 'Deep house', 'House', 'Lo-fi']);
    expect(m.reglas.direccion.estilosSugeridos).toContain('Deep house');
  });

  it('las fuentes: café 40.000 (2 h), restorán 80.000 (3 h, 12 meses), verano 200.000 (8 h, 3 meses) o 100.000 (4 h); el verano pide el parlante', () => {
    const fuentes = restoranes.flatMap((s) => s.opciones).flatMap((o) => (o.fuente ? [o.fuente as { id: string; pesosMes: number; horasSemana: number; meses?: number }] : []));
    expect(fuentes.find((f) => f.id === 'cafe')).toMatchObject({ pesosMes: 40000, horasSemana: 2 });
    expect(fuentes.filter((f) => f.id === 'restoran').map((f) => f.pesosMes).sort()).toEqual([120000, 80000, 80000]);
    expect(fuentes.filter((f) => f.id === 'restoran').every((f) => f.horasSemana === 3 && f.meses === 12)).toBe(true);
    expect(fuentes.filter((f) => f.id === 'verano').map((f) => [f.pesosMes, f.horasSemana, f.meses])).toEqual([[200000, 8, 3], [100000, 4, 3]]);
    expect(restoranes.find((s) => s.id === 'temporada_de_verano')!.condiciones).toEqual([{ equipo: 'parlante_portatil' }, { fuente: 'restoran' }]);
    const parlante = m.equipos!.catalogo.find((x) => x.id === 'parlante_portatil')!;
    expect(parlante).toMatchObject({ capacidades: ['amplificar'], precioNuevo: 250000, precioUsado: 150000 });
    const invertir = restoranes.find((s) => s.id === 'invertir_en_el_circuito')!;
    expect(invertir.opciones.filter((o) => o.compra === 'parlante_portatil')).toHaveLength(2);
  });

  it('el micro abierto con el sampler da el hito primera_vez_en_vivo; el verano con otros, colaborador; irse suelta el restorán', () => {
    const hitos = (id: string) => restoranes.find((s) => s.id === id)!.opciones.flatMap((o) => (o as { hitos?: { exito?: string[] } }).hitos?.exito ?? []);
    expect(hitos('micro_abierto_con_el_sampler')).toContain('primera_vez_en_vivo');
    expect(hitos('temporada_de_verano')).toContain('colaborador');
    // La oferta sale solo en diciembre y enero: sus tres meses de pago no pasan de marzo.
    expect((restoranes.find((s) => s.id === 'temporada_de_verano') as unknown as { meses: number[] }).meses).toEqual([12, 1]);
    expect(restoranes.find((s) => s.id === 'el_local_cambia_de_dueno')!.opciones.find((o) => o.id === 'te_vas')!.suelta).toEqual(['restoran']);
  });

  it('la política `restoranes` del simulador ensaya directo 2 h y toma el circuito', () => {
    const pol = POLITICAS.find((p) => p.nombre === 'restoranes')!;
    const m2 = mundo();
    const solo = { ...m2, catalogo: { ...m2.catalogo, situaciones: m2.catalogo.situaciones.filter((s) => s.id === 'micro_abierto_con_el_sampler') } };
    const e = prepararRonda(estadoCon(solo, { caja: 6 }), solo);
    const j = pol.elegir(e, solo);
    expect(j.plan?.practica.directo).toBeGreaterThanOrEqual(2);
    expect(e.situacion!.opciones.find((o) => o.id === j.opcion)?.pide).toBe('en_vivo');
  });
});
