// DISENO_CREAR.md, parte C: aprender música de verdad. Desafíos con repetición espaciada e
// intercalado, la grilla de 16 pasos, fichas de género y tareas reales con autoreporte.
import { describe, expect, it } from 'vitest';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { cerrarEstudio, fichaDe, grillaEnTexto, modificadoresDeEstudio, nivelAbierto, pesosDesafio, prepararEstudio, responderEstudio } from '../motor/estudio.ts';
import { jugar, modificadoresDe, nuevaPartida, PAUSA } from '../motor/partida.ts';
import type { Estado } from '../motor/tipos.ts';
import { conEstudio } from '../sim/simular.ts';
import { mundo, perfilEjemplo } from './ayuda.ts';

const m = mundoPorDefecto();
const r = m.reglas;
const a = m.aprender!;
const nueva = (semilla = 'estudio'): Estado => structuredClone(nuevaPartida(perfilEjemplo(), semilla, m));
const conMetodo = (b: Estado) => { b.plan = { ...b.plan, practica: { teoria: 2 }, modos: { teoria: 'metodo' } }; return b; };
const pregunta = (b: Estado) => a.preguntas.find((x) => x.id === b.estudio.desafio)!;

describe('el contenido', () => {
  it('unas 60 preguntas de 8 temas, con 4 opciones, explicación y niveles 1 a 3', () => {
    expect(a.preguntas.length).toBeGreaterThanOrEqual(60);
    expect(new Set(a.preguntas.map((x) => x.id)).size).toBe(a.preguntas.length);
    expect(new Set(a.preguntas.map((x) => x.tema)).size).toBeGreaterThanOrEqual(8);
    for (const n of [1, 2, 3]) expect(a.preguntas.some((x) => x.nivel === n)).toBe(true);
  });

  it('las respuestas correctas no están siempre en el mismo lugar', () => {
    const lugares = new Set(a.preguntas.map((x) => x.correcta));
    expect(lugares.size).toBe(4);
  });

  it('cada ficha de género trae linaje, rasgos y 3 temas para escuchar fuera del juego', () => {
    expect(a.fichas.length).toBeGreaterThanOrEqual(12);
    expect(a.fichas.every((f) => f.temas.length === 3 && f.linaje.includes('→'))).toBe(true);
    expect(fichaDe('trip-hop', a.fichas)!.estilo).toBe('Trip hop');
  });

  it('la grilla se muestra en 4 grupos de 4 pasos, como el secuenciador', () => {
    expect(grillaEnTexto({ bombo: 'x...x...x...x...' })).toEqual(['Bombo x... x... x... x...']);
  });
});

describe('los desafíos (R8 En la práctica)', () => {
  it('solo aparecen si practicas con método o con profesor; la tarea, si practicas algo', () => {
    const b = nueva();
    b.plan = { ...b.plan, practica: { teoria: 2 }, modos: { teoria: 'pinta' } };
    prepararEstudio(b, a, r);
    expect(b.estudio.desafio).toBeNull();
    expect(b.estudio.tarea).not.toBeNull();
    conMetodo(b);
    prepararEstudio(b, a, r);
    expect(b.estudio.desafio).not.toBeNull();
  });

  it('acertar suma un bono pequeño a la tirada de la semana, visible como modificador', () => {
    const b = conMetodo(nueva());
    prepararEstudio(b, a, r);
    responderEstudio(b, { respuesta: pregunta(b).correcta }, a, r);
    expect(modificadoresDeEstudio(b)).toEqual([{ causa: 'Acertaste el desafío de la semana', valor: r.estudio.bono }]);
    expect(b.estudio.aciertos).toBe(1);
    expect(b.crear.cuaderno).toMatchObject({ 8: b.ronda, 25: b.ronda });
  });

  it('repetición espaciada: si aciertas, la pregunta sube de caja y vuelve más tarde; si fallas, vuelve pronto', () => {
    const b = conMetodo(nueva());
    prepararEstudio(b, a, r);
    const q = pregunta(b);
    responderEstudio(b, { respuesta: q.correcta }, a, r);
    expect(b.estudio.cajas[q.id]).toEqual({ caja: 0, proxima: b.ronda + r.estudio.intervalos[0]! });
    b.ronda = b.estudio.cajas[q.id]!.proxima;
    b.estudio.desafio = q.id;
    responderEstudio(b, { respuesta: q.correcta }, a, r);
    expect(b.estudio.cajas[q.id]).toEqual({ caja: 1, proxima: b.ronda + r.estudio.intervalos[1]! });
    b.estudio.desafio = q.id;
    responderEstudio(b, { respuesta: (q.correcta + 1) % 4 }, a, r);
    expect(b.estudio.cajas[q.id]).toEqual({ caja: 0, proxima: b.ronda + r.estudio.intervalos[0]! });
    expect(b.estudio.bono).toBe(r.estudio.bono); // el acierto anterior; el error no lo suma
  });

  it('una pregunta que no toca todavía no sale; las vencidas pesan más que las nuevas', () => {
    const b = conMetodo(nueva());
    const [q1, q2] = a.preguntas.filter((x) => x.nivel === 1 && x.tema === 'intervalos');
    b.estudio.cajas[q1!.id] = { caja: 2, proxima: b.ronda + 3 };
    b.estudio.cajas[q2!.id] = { caja: 1, proxima: b.ronda };
    const pesos = pesosDesafio(b, a.preguntas, r);
    const nuevaQ = a.preguntas.findIndex((x) => x.nivel === 1 && x.tema === 'intervalos' && !(x.id in b.estudio.cajas));
    expect(pesos[a.preguntas.indexOf(q1!)]).toBe(0);
    expect(pesos[a.preguntas.indexOf(q2!)]).toBeGreaterThan(pesos[nuevaQ]!);
  });

  it('intercalado: el tema de la pregunta anterior pesa menos', () => {
    const b = conMetodo(nueva());
    const i = a.preguntas.findIndex((x) => x.nivel === 1 && x.tema === 'escalas');
    const antes = pesosDesafio(b, a.preguntas, r)[i]!;
    b.estudio.ultimoTema = 'escalas';
    expect(pesosDesafio(b, a.preguntas, r)[i]).toBeCloseTo(antes * r.estudio.pesos.mismoTema, 6);
  });

  it('niveles: al principio solo el 1; cada tantos aciertos se abre el siguiente', () => {
    const b = conMetodo(nueva());
    expect(nivelAbierto(b, r)).toBe(1);
    const pesos = pesosDesafio(b, a.preguntas, r);
    expect(a.preguntas.filter((_, k) => pesos[k]! > 0).every((x) => x.nivel === 1)).toBe(true);
    b.estudio.aciertos = r.estudio.aciertosPorNivel;
    expect(nivelAbierto(b, r)).toBe(2);
  });

  it('el bono entra a la tirada de la opción y dura solo esa semana', () => {
    const m = mundo(); // toda semana con situación
    let e = nuevaPartida(perfilEjemplo(), 'bono', m);
    e = jugar(e, { opcion: PAUSA, inversion: 0, plan: { ...e.plan, practica: { teoria: 2 }, modos: { teoria: 'metodo' } } }, m);
    const q = pregunta(e);
    expect(q).toBeDefined();
    const o = e.situacion!.opciones[0]!;
    const vista = structuredClone(e);
    responderEstudio(vista, { respuesta: q.correcta }, a, r);
    expect(modificadoresDe(vista, o, 0, m).some((x) => x.causa.startsWith('Acertaste'))).toBe(true);
    const despues = jugar(e, { opcion: o.id, inversion: 0, respuesta: q.correcta }, m);
    const tirada = despues.registro.tiradas.find((t) => t.tipo === 'opcion' && t.ronda === e.ronda)!;
    expect(tirada.tipo === 'opcion' && tirada.modificadores.some((x) => x.causa.startsWith('Acertaste'))).toBe(true);
    expect(despues.estudio.bono).toBe(0);
  });
});

describe('tareas reales y fichas de género', () => {
  it('decir que hiciste la tarea suma horas de práctica con método a su habilidad (R27 Hábitos)', () => {
    const b = conMetodo(nueva());
    prepararEstudio(b, a, r);
    const t = a.tareas.find((x) => x.id === b.estudio.tarea)!;
    expect(t.habilidad).toBe('teoria');
    const antes = b.habilidades.teoria;
    responderEstudio(b, { tarea: true }, a, r);
    cerrarEstudio(b, a, r);
    expect(b.habilidades.teoria).toBeGreaterThan(antes);
    expect(b.estudio.tareasHechas).toBe(1);
    expect(b.crear.cuaderno[27]).toBe(b.ronda);
  });

  it('escuchar un estilo con ficha te la entrega una vez, con sus temas (R9, R23)', () => {
    const b = nueva();
    b.plan = { ...b.plan, escucha: { horas: 2, estilo: 'Trip hop' } };
    cerrarEstudio(b, a, r);
    cerrarEstudio(b, a, r);
    const fichas = b.registro.eventos.filter((x) => x.id === 'ficha_Trip hop');
    expect(fichas).toHaveLength(1);
    expect(fichas[0]!.texto).toContain('Portishead');
    expect(b.estudio.fichas).toEqual(['Trip hop']);
  });

  it('el simulador acierta cerca del 70% y no toca el azar de la partida', () => {
    let ok = 0; let n = 0;
    for (let i = 0; i < 300; i++) {
      const b = conMetodo(nueva(`sim/${i}`));
      prepararEstudio(b, a, r);
      if (!b.estudio.desafio) continue;
      const azar = b.azar;
      const j = conEstudio(b, m, { opcion: PAUSA, inversion: 0 });
      n++; if (j.respuesta === pregunta(b).correcta) ok++;
      expect(b.azar).toBe(azar);
    }
    expect(ok / n).toBeGreaterThan(0.62);
    expect(ok / n).toBeLessThan(0.78);
  });
});
