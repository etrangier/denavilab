// El camino del sampler (DISENO_SAMPLER_EN_VIVO.md, aprobado por el dueño el 2026-12-13): cómo tocas el set (toque),
// una opción que propone tu semana, vender desde el relato, la llave camino_del_sampler y las cinco situaciones nuevas.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { comprar, modificadoresDeToque } from '../motor/equipo.ts';
import { cumpleCondiciones, jugar, marcarHito, modificadoresDe, prepararRonda } from '../motor/partida.ts';
import { POLITICAS } from '../sim/simular.ts';
import type { OpcionPreparada } from '../motor/tipos.ts';
import { dadosFijos, estadoCon, mundo } from './ayuda.ts';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const m = mundoPorDefecto();
const c = m.reglas.enVivo.toque;
const vivo = (toque: OpcionPreparada['toque']): OpcionPreparada => ({ id: 'set', texto: 'Un set', prob: 50, costo: {}, exito: {}, fracaso: {}, pide: 'en_vivo', toque, origen: 'situacion' });

function conDominio(d: number, habilidades: Partial<Record<'mezcla' | 'directo', number>> = {}) {
  const e = estadoCon(m, { caja: 6 });
  for (const x of e.equipo.tengo.filter((x) => x.capacidades.includes('en_vivo'))) e.equipo.dominio[x.id] = d;
  e.habilidades = { ...e.habilidades, mezcla: 0, directo: 0, ...habilidades };
  return e;
}
/** Un mundo con una sola situación del catálogo y un estado listo para jugarla. */
function solo(id: string, preparar: (e: ReturnType<typeof estadoCon>) => void = () => {}) {
  const m2 = mundo();
  const s = { ...m2, catalogo: { ...m2.catalogo, situaciones: m2.catalogo.situaciones.filter((x) => x.id === id) } };
  let e = estadoCon(s, { caja: 6, motivacion: 6, contactos: 3 });
  preparar(e);
  e = prepararRonda(e, s);
  expect(e.situacion!.id).toBe(id);
  return { e, s };
}

describe('cómo tocas el set (§3b)', () => {
  it('tal cual, o sin toque, no mueve nada; solo pesa en opciones que piden en_vivo', () => {
    expect(modificadoresDeToque(conDominio(0), vivo('tal_cual'), m.reglas)).toEqual([]);
    expect(modificadoresDeToque(conDominio(0), vivo(undefined), m.reglas)).toEqual([]);
    expect(modificadoresDeToque(conDominio(0), { ...vivo('combinar'), pide: undefined }, m.reglas)).toEqual([]);
  });

  it('efectos encima: sin conocer el sampler (dominio bajo 2) castiga −10; con oficio de mezcla 2 o más suma +5', () => {
    expect(modificadoresDeToque(conDominio(1), vivo('efectos'), m.reglas)).toEqual([{ causa: expect.stringMatching(/^Todavía no le sacas los efectos a tu /), valor: c.efectos.castigo }]);
    expect(modificadoresDeToque(conDominio(2), vivo('efectos'), m.reglas)).toEqual([]);
    expect(modificadoresDeToque(conDominio(2, { mezcla: 2 }), vivo('efectos'), m.reglas)).toEqual([{ causa: 'Sabes de mezcla: los efectos suman', valor: c.efectos.bono }]);
  });

  it('combinar dos ritmos: pide dominio 4 (si no, −15); con oficio de directo 3 o más suma +5', () => {
    expect(modificadoresDeToque(conDominio(3.9, { directo: 5 }), vivo('combinar'), m.reglas)).toEqual([{ causa: 'Combinar pide más manos de las que tienes', valor: c.combinar.castigo }]);
    expect(modificadoresDeToque(conDominio(4), vivo('combinar'), m.reglas)).toEqual([]);
    expect(modificadoresDeToque(conDominio(4, { directo: 3 }), vivo('combinar'), m.reglas)).toEqual([{ causa: 'Sabes tocar en vivo: combinar suma', valor: c.combinar.bono }]);
  });

  it('el SX usado saca los efectos desde dominio 1 (toque.efectosDesde del catálogo); el K.O. II, desde 2', () => {
    const e = conDominio(1.5);
    expect(modificadoresDeToque(e, vivo('efectos'), m.reglas).map((x) => x.valor)).toEqual([c.efectos.castigo]);
    e.finanzas.pesos = 1_000_000;
    comprar(e, ['sp404sx'], m.equipos, m.reglas);
    const sx = e.equipo.tengo.find((x) => x.catalogo === 'sp404sx')!;
    expect(sx.toque).toEqual({ efectosDesde: 1 });
    e.plan = { ...e.plan, equipo: [sx.id] };
    e.equipo.dominio[sx.id] = 1.5;
    expect(modificadoresDeToque(e, vivo('efectos'), m.reglas)).toEqual([]);
  });

  it('con equipo prestado no conoces nada: castiga; y entra en los modificadores visibles de la partida', () => {
    const e = conDominio(8);
    expect(modificadoresDeToque(e, { ...vivo('combinar'), prestado: true }, m.reglas).map((x) => x.valor)).toEqual([c.combinar.castigo]);
    expect(modificadoresDe(e, vivo('combinar'), 0, m).some((x) => /^Combinar pide/.test(x.causa))).toBe(false);
    expect(modificadoresDe(conDominio(1), vivo('combinar'), 0, m).some((x) => /^Combinar pide/.test(x.causa))).toBe(true);
  });

  it('combinar que sale bien mueve la dirección más veces que una opción común (direccionVeces)', () => {
    const juega = (veces: number) => {
      const m2 = mundo((r) => { r.enVivo.toque.combinar.direccionVeces = veces; });
      const s = { ...m2, catalogo: { ...m2.catalogo, situaciones: m2.catalogo.situaciones.filter((x) => x.id === 'la_noche_en_el_cafe') }, d100: dadosFijos([5, 5, 5, 5, 5, 5, 5, 5]) };
      let e = estadoCon(s, { caja: 6, motivacion: 6 });
      e.carrera.fuentes.push({ id: 'cafe', nombre: 'Café', pesosMes: 40000, horasSemana: 2, desde: 1, restantes: null });
      for (const q of e.equipo.tengo) e.equipo.dominio[q.id] = 8;
      e = prepararRonda(e, s);
      expect(e.situacion!.id).toBe('la_noche_en_el_cafe');
      const d = jugar(e, { opcion: 'combinar', inversion: 0 }, s);
      return d.direccion.estilos.find((x) => x.nombre === 'Deep house')!.afinidad;
    };
    expect(juega(2)).toBeGreaterThan(juega(1));
    expect(juega(3)).toBeGreaterThan(juega(2));
  });
});

describe('una opción propone tu semana (§3a)', () => {
  it('elegir el camino deja produccion 6 y directo 2 en el plan, con la marca de dónde salió; el resto del plan sigue', () => {
    const { e, s } = solo('el_camino_del_sampler');
    const d = jugar(e, { opcion: 'camino', inversion: 0 }, s);
    expect(d.plan.produccion).toBe(6);
    expect(d.plan.practica.directo).toBe(2);
    expect(d.plan.vinculos).toBe(e.plan.vinculos);
    expect(d.plan.propuesto).toEqual({ ronda: e.ronda, texto: expect.stringMatching(/^Decides que este es tu camino/) });
    expect(d.registro.eventos.some((x) => x.id === 'semana_propuesta')).toBe(true);
    expect('camino_del_sampler' in d.hitos).toBe(true);
  });

  it('«probarlo un tiempo» solo pone las dos horas de ensayo y no abre la llave', () => {
    const { e, s } = solo('el_camino_del_sampler');
    const d = jugar(e, { opcion: 'probar', inversion: 0 }, s);
    expect(d.plan.practica.directo).toBe(2);
    expect(d.plan.produccion).toBe(e.plan.produccion);
    expect('camino_del_sampler' in d.hitos).toBe(false);
  });

  it('el plan propuesto sigue siendo válido para la jugada siguiente (zPlan acepta `propuesto`)', () => {
    const { e, s } = solo('el_camino_del_sampler');
    let d = jugar(e, { opcion: 'camino', inversion: 0 }, s);
    d = prepararRonda(d, s);
    expect(() => jugar(d, { opcion: d.situacion!.opciones[0]!.id, inversion: 0, plan: d.plan }, s)).not.toThrow();
  });
});

describe('la llave camino_del_sampler (§5)', () => {
  it('no suma reputación ni cuenta para ninguna etapa', () => {
    const e = estadoCon(m, { reputacion: 3 });
    marcarHito(e, 'camino_del_sampler', m.reglas);
    expect(e.vars.reputacion).toBe(3);
    expect(m.reglas.etapas.some((et) => et.hitos.includes('camino_del_sampler'))).toBe(false);
    marcarHito(e, 'colaborador', m.reglas);
    expect(e.vars.reputacion).toBe(3 + m.reglas.reputacionPorHito);
  });

  it('las situaciones del camino la piden; «dos máquinas» pide además el K.O. II (por ficha) y el SX (por catálogo)', () => {
    const sit = (id: string) => m.catalogo.situaciones.find((s) => s.id === id)!;
    const e = estadoCon(m, { contactos: 3 });
    expect(cumpleCondiciones(sit('beats_para_el_cafe'), e, m.reglas)).toBe(false);
    marcarHito(e, 'camino_del_sampler', m.reglas);
    expect(cumpleCondiciones(sit('beats_para_el_cafe'), e, m.reglas)).toBe(true);
    expect(cumpleCondiciones(sit('el_que_pregunta'), e, m.reglas)).toBe(true);
    expect(cumpleCondiciones(sit('dos_maquinas'), e, m.reglas)).toBe(false);
    e.equipo.tengo.find((x) => x.tipo === 'sampler')!.ficha = 'ep133'; // el perfil de ejemplo no trae ficha; el arquetipo del prototipo sí
    expect(cumpleCondiciones(sit('dos_maquinas'), e, m.reglas)).toBe(false);
    e.finanzas.pesos = 1_000_000;
    comprar(e, ['sp404sx'], m.equipos, m.reglas);
    expect(cumpleCondiciones(sit('dos_maquinas'), e, m.reglas)).toBe(true);
  });
});

describe('vender desde el relato (§4.5)', () => {
  it('«te quedas con el K.O. II y vendes el SX» saca el SX, cobra el precio usado y deja el K.O. II', () => {
    const { e, s } = solo('dos_maquinas', (x) => {
      x.finanzas.pesos = 1_000_000;
      x.equipo.tengo.find((q) => q.tipo === 'sampler')!.ficha = 'ep133';
      comprar(x, ['sp404sx'], s0.equipos, s0.reglas);
      marcarHito(x, 'camino_del_sampler', s0.reglas);
    });
    const d = jugar(e, { opcion: 'vender_sx', inversion: 0 }, s);
    expect(d.equipo.tengo.some((x) => x.catalogo === 'sp404sx')).toBe(false);
    expect(d.equipo.tengo.some((x) => x.ficha === 'ep133')).toBe(true);
    // Cobra el precio usado del catálogo (en la caja entran aparte el arriendo y los gastos de la primera semana del mes).
    const sx = s0.equipos!.catalogo.find((x) => x.id === 'sp404sx')!;
    const venta = d.registro.pesos.find((x) => x.ronda === e.ronda && /^Venta:/.test(x.concepto))!;
    expect(venta).toBeDefined();
    expect(venta.monto).toBe(sx.precioUsado);
    expect(d.equipo.ventas).toHaveLength(1);
  });
});
const s0 = m;

describe('el catálogo del camino (§4) y el simulador (§7)', () => {
  it('cinco situaciones nuevas en restoranes.json, con nota, escena dibujada y toque donde corresponde', () => {
    const cat = JSON.parse(readFileSync(`${RAIZ}datos/situaciones/restoranes.json`, 'utf8')).situaciones as { id: string; nota?: string; escena: string; opciones: { id: string; toque?: string; pide?: string; semana?: object; vende?: string }[] }[];
    const escenas = new Set((JSON.parse(readFileSync(`${RAIZ}arte/escenas.json`, 'utf8')).escenas as { id: string }[]).map((x) => x.id));
    const nuevas = ['el_camino_del_sampler', 'beats_para_el_cafe', 'la_noche_en_el_cafe', 'el_que_pregunta', 'dos_maquinas'];
    for (const id of nuevas) {
      const s = cat.find((x) => x.id === id)!;
      expect(s, id).toBeTruthy();
      expect(s.nota, id).toBeTruthy();
      expect(escenas.has(s.escena), `${id} → ${s.escena}`).toBe(true);
    }
    const noche = cat.find((x) => x.id === 'la_noche_en_el_cafe')!;
    expect(noche.opciones.map((o) => o.toque)).toEqual(['tal_cual', 'efectos', 'combinar', 'tal_cual']);
    for (const s of cat) for (const o of s.opciones) if (o.toque) expect(o.pide, `${s.id}/${o.id}`).toBe('en_vivo');
    expect(cat.find((x) => x.id === 'el_camino_del_sampler')!.opciones.filter((o) => o.semana)).toHaveLength(3);
    expect(cat.find((x) => x.id === 'dos_maquinas')!.opciones.find((o) => o.vende)!.vende).toBe('sp404sx');
  });

  it('la política sampler_sx existe y elige el SX al decidir el camino', () => {
    const p = POLITICAS.find((x) => x.nombre === 'sampler_sx')!;
    expect(p).toBeTruthy();
    const { e, s } = solo('el_camino_del_sampler', (x) => { x.finanzas.pesos = 1_000_000; });
    expect(p.elegir(e, s).opcion).toBe('camino_sx');
  });
});
