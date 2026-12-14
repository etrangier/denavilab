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
  it('toda decisión del juego cuenta qué pasa después: ninguna opción sin consecuencia (el dueño, 2026-12-13)', () => {
    for (const s of m.catalogo.situaciones) for (const o of s.opciones) expect((o.consecuencia ?? '').trim().length, `${s.id}.${o.id}`).toBeGreaterThan(5);
  });

  it('toda decisión tiene su desenlace escrito: qué pasa si sale bien y si no sale, y llega a la pantalla «Qué pasó»', () => {
    for (const s of m.catalogo.situaciones) for (const o of s.opciones) {
      expect((o.siSale ?? '').trim().length, `${s.id}.${o.id} siSale`).toBeGreaterThan(40);
      expect((o.siNoSale ?? '').trim().length, `${s.id}.${o.id} siNoSale`).toBeGreaterThan(40);
      expect(o.siSale, `${s.id}.${o.id}`).not.toBe(o.siNoSale);
    }
    const twee = readFileSync(`${RAIZ}twine/denavi-prototipo/src/juego.twee`, 'utf8');
    expect(twee).toContain('relatoJugado');
    expect(twee).not.toContain('Nada se rompió');
    expect(readFileSync(`${RAIZ}twine/motor-web/entrada.ts`, 'utf8')).toContain('siNoSale');
  });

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
    // Los textos de los pasajes pasan por conTuEquipo: nada de «{secuenciar}» literal en pantalla (dueño, 2026-12-07).
    expect(juego).toContain('function conEquipo');
    expect(juego).toMatch(/texto: conEquipo\(lineas\[0\]/);
  });

  it('los retratos del diálogo son los de 48 píxeles: el navegador solo los agranda y no los desenfoca', () => {
    const r = JSON.parse(readFileSync(`${RAIZ}arte/retratos.json`, 'utf8')).retratos as { imagen: string }[];
    for (const x of r) expect(x.imagen).toMatch(/-48\.png$/);
    // Y se pintan en un canvas del tamaño exacto en píxeles de pantalla, sin suavizado (Safari suaviza igual el <img>).
    const juego = readFileSync(`${RAIZ}twine/denavi-prototipo/src/juego.twee`, 'utf8');
    expect(juego).toContain('setup.retratoNitido = function');
    expect(juego).toContain('imageSmoothingEnabled = false');
    expect(juego).not.toMatch(/el\('img', 'retrato'\)/);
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
    expect(sp404.aprendizaje).toEqual({ curva: 0.25, semanas: 26, horasPorNivel: 1.5 });
    const antesRonda = e.ronda;
    e = jugar(e, { opcion: 'comprar', inversion: 0 }, vitrina);
    const nuevo = e.equipo.tengo.find((x) => x.catalogo === 'sp404')!;
    expect(nuevo).toBeDefined();
    expect(nuevo.aprendizaje).toEqual(sp404.aprendizaje);
    expect(e.equipo.dominio[nuevo.id]).toBeGreaterThanOrEqual(0);
    // Se cobró una sola vez: como costo de la opción, no además como compra (el saldo neto también mueve el arriendo y los gastos de la primera semana del mes).
    const movs = e.registro.pesos.filter((x) => x.ronda === antesRonda).map((x) => x.concepto);
    expect(movs.some((c) => /^Costo: Te llevas el nuevo/.test(c))).toBe(true);
    expect(movs.some((c) => /^Compra:/.test(c))).toBe(false);
    expect(cumpleCondiciones(primer, e, m2.reglas)).toBe(true);
    // El SX abre su propia situación de las primeras semanas (escena 88), no la del MKII.
    const primerSx = m2.catalogo.situaciones.find((s) => s.id === 'primer_trimestre_con_el_sx')!;
    expect(primerSx.escena).toBe('escena_88');
    expect(cumpleCondiciones(primerSx, e, m2.reglas)).toBe(false);
  });

  it('todo `compra` apunta a un equipo del catálogo, y la opción usada cobra el precio usado', () => {
    const m2 = mundo();
    const ids = new Set(m2.equipos!.catalogo.map((x) => x.id));
    for (const s of m2.catalogo.situaciones) for (const o of s.opciones) if (o.compra) expect(ids.has(o.compra), `${s.id}/${o.id}`).toBe(true);
    const solo = { ...m2, catalogo: { ...m2.catalogo, situaciones: m2.catalogo.situaciones.filter((s) => s.id === 'vitrina_del_sampler') } };
    let e = estadoCon(solo, { caja: 8 });
    e.finanzas.pesos = 3_000_000;
    e = prepararRonda(e, solo);
    const sx = m2.equipos!.catalogo.find((x) => x.id === 'sp404sx')!;
    expect(e.situacion!.opciones.find((o) => o.id === 'usado')!.costoPesos).toBe(sx.precioUsado);
    // El SX se aprende en 13 semanas y con menos castigo que el MKII, que pide 26 (pedido del dueño: sopesar curva y plata).
    expect(sx.aprendizaje!.semanas).toBe(13);
    expect(sx.aprendizaje!.semanas).toBeLessThan(26);
    expect(sx.aprendizaje!.curva).toBeLessThan(0.25);
    expect(sx.precioUsado).toBeLessThan(300_000);
  });

  it('si no te alcanza, la opción de compra queda sin compra: no te endeudas por un equipo sin verlo venir', () => {
    const m2 = mundo();
    const solo = { ...m2, catalogo: { ...m2.catalogo, situaciones: m2.catalogo.situaciones.filter((s) => s.id === 'vitrina_del_sampler') } };
    let e = estadoCon(solo, { caja: 5 });
    e.finanzas.pesos = 300_000; // alcanza para el SX usado (280.000) y no para el MKII nuevo (950.000)
    e = prepararRonda(e, solo);
    const ops = e.situacion!.opciones;
    expect(ops.find((o) => o.id === 'usado')).toBeDefined();
    const sinPlata = ops.find((o) => o.id === 'comprar_sin_plata')!;
    expect(sinPlata.texto).toMatch(/no te alcanza: cuesta \$950\.000/);
    expect(sinPlata.compra).toBeUndefined();
    expect(sinPlata.costoPesos ?? 0).toBe(0);
    const antesRonda = e.ronda;
    e = jugar(e, { opcion: 'comprar_sin_plata', inversion: 0 }, solo);
    expect(e.equipo.tengo.some((x) => x.catalogo === 'sp404')).toBe(false);
    // Nada se cobró por la opción ni como compra (el arriendo y los gastos de la primera semana del mes entran aparte).
    const movs = e.registro.pesos.filter((x) => x.ronda === antesRonda).map((x) => x.concepto);
    expect(movs.some((c) => /^Costo:|^Compra:/.test(c))).toBe(false);
  });
});
