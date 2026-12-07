// Momentos: escuchar, crear y descansar (pedido del dueño, 2026-12-07): situaciones que reutilizan las escenas ya
// dibujadas, tiempo para escuchar música que mueve la dirección musical, y la dirección y «Tu gente» visibles en Twine.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { cumpleCondiciones, jugar, prepararRonda } from '../motor/partida.ts';
import { estadoCon, mundo } from './ayuda.ts';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const m = mundoPorDefecto();
type S = { id: string; escena: string; persona: { nombre: string; id?: string; institucion?: boolean }; opciones: { estilo?: string; habilidad?: string | null }[] };
const momentos = JSON.parse(readFileSync(`${RAIZ}datos/situaciones/momentos.json`, 'utf8')).situaciones as S[];
const escenas = JSON.parse(readFileSync(`${RAIZ}arte/escenas.json`, 'utf8')).escenas as { id: string }[];

describe('momentos: escuchar, crear y descansar', () => {
  it('entran al catálogo del motor y al del juego en Twine', () => {
    expect(momentos.length).toBeGreaterThanOrEqual(20);
    expect(m.catalogo.situaciones.filter((s) => momentos.some((x) => x.id === s.id))).toHaveLength(momentos.length);
    expect(readFileSync(`${RAIZ}twine/motor-web/entrada.ts`, 'utf8')).toContain('momentos.json');
  });

  it('reutilizan escenas ya dibujadas: cada una tiene escena existente, y las escenas se repiten entre situaciones', () => {
    const ids = new Set(escenas.map((e) => e.id));
    for (const s of momentos) expect(ids.has(s.escena), s.id).toBe(true);
    const usos = new Map<string, number>();
    for (const s of m.catalogo.situaciones) if (s.escena) usos.set(s.escena, (usos.get(s.escena) ?? 0) + 1);
    expect([...usos.values()].filter((n) => n >= 2).length).toBeGreaterThanOrEqual(15);
  });

  it('escuchar música mueve la dirección musical: muchas opciones con estilo, en estilos distintos', () => {
    const conEstilo = momentos.flatMap((s) => s.opciones).filter((o) => o.estilo);
    expect(conEstilo.length).toBeGreaterThanOrEqual(25);
    expect(new Set(conEstilo.map((o) => o.estilo)).size).toBeGreaterThanOrEqual(8);
    // Toda opción declara su oficio (DISENO_HORAS_QUE_PESAN.md R2).
    for (const s of momentos) for (const o of s.opciones) expect('habilidad' in o, `${s.id}`).toBe(true);
  });

  it('las personas con nombre son de la red del protagonista o entran a ella (llevan id), solo nombre de pila', () => {
    for (const s of momentos) {
      if (s.persona.institucion) continue;
      expect(s.persona.id, s.id).toBeTruthy();
      expect(s.persona.nombre.split(' ')).toHaveLength(1);
    }
  });

  it('Twine muestra la dirección musical, «Tu gente» y deja elegir estilos y personas en el plan', () => {
    const juego = readFileSync(`${RAIZ}twine/denavi-prototipo/src/juego.twee`, 'utf8');
    expect(juego).toContain("item('Tu gente'");
    expect(juego).toContain('function pintarGente');
    expect(juego).toContain("''Tu música''");
    expect(juego).toContain('plan.escucha.estilo');
    expect(juego).toContain('plan.estiloProduccion');
    expect(juego).toContain('plan.cuidar');
  });

  it('los retratos del diálogo son los de 48 píxeles: el navegador solo los agranda y no los desenfoca', () => {
    const r = JSON.parse(readFileSync(`${RAIZ}arte/retratos.json`, 'utf8')).retratos as { imagen: string }[];
    for (const x of r) expect(x.imagen).toMatch(/-48\.png$/);
  });

  it('renovar equipo desde una escena (DISENO_SETUP §8): la opción cobra el precio del catálogo, el equipo entra con su curva y abre su situación', () => {
    const m2 = mundo();
    const solo = (id: string) => ({ ...m2, catalogo: { ...m2.catalogo, situaciones: m2.catalogo.situaciones.filter((s) => s.id === id) } });
    const vitrina = solo('vitrina_del_sampler');
    let e = estadoCon(vitrina, { caja: 8 });
    e.finanzas.pesos = 3_000_000;
    const primer = m2.catalogo.situaciones.find((s) => s.id === 'primer_trimestre_con_el_sampler')!;
    expect(cumpleCondiciones(primer, e, m2.reglas)).toBe(false);
    e = prepararRonda(e, vitrina);
    const comprar = e.situacion!.opciones.find((o) => o.id === 'comprar')!;
    const sp404 = m2.equipos!.catalogo.find((x) => x.id === 'sp404')!;
    expect(comprar.costoPesos).toBe(sp404.precioNuevo);
    expect(sp404.aprendizaje).toEqual({ curva: 0.25, rondas: 2, horasPorNivel: 1.5 });
    const antesRonda = e.ronda;
    e = jugar(e, { opcion: 'comprar', inversion: 0 }, vitrina);
    const nuevo = e.equipo.tengo.find((x) => x.catalogo === 'sp404')!;
    expect(nuevo).toBeDefined();
    expect(nuevo.aprendizaje).toEqual(sp404.aprendizaje);
    expect(e.equipo.dominio[nuevo.id]).toBeGreaterThanOrEqual(0);
    // Se cobró una sola vez: como costo de la opción, no además como compra (el saldo neto también mueve el sueldo del trimestre).
    const movs = e.registro.pesos.filter((x) => x.ronda === antesRonda).map((x) => x.concepto);
    expect(movs.some((c) => /^Costo: Lo compras/.test(c))).toBe(true);
    expect(movs.some((c) => /^Compra:/.test(c))).toBe(false);
    expect(cumpleCondiciones(primer, e, m2.reglas)).toBe(true);
  });
});
