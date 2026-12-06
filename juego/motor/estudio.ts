// Aprender música de verdad (DISENO_CREAR.md, parte C). Separa tu progreso real (lo que sabes)
// del de tu personaje (horas y dados), y los une con bonos pequeños:
// - Desafíos de teoría y producción al practicar con método, con repetición espaciada (cajas de
//   Leitner) e intercalado de temas, que es lo que respalda la evidencia sobre aprender.
// - Fichas de género al escuchar con atención (Rubin R9 Inmersión, R23 Escuchar).
// - Tareas reales con autoreporte (Werner, Effortless Mastery): el juego no las verifica.
// Tira de su propio flujo de azar ('aprender').
import { HABILIDADES, type HabilidadId, type Reglas } from '../config/reglas.ts';
import type { Aprender, Ficha, Pregunta } from '../datos/esquema.ts';
import { elegirEn } from './azar.ts';
import { tocarArea } from './crear.ts';
import { tienes } from './equipo.ts';
import { avanzarNivel } from './horas.ts';
import type { Estado, Estudio, Jugada, Modificador } from './tipos.ts';

export function estudioInicial(): Estudio {
  return {
    cajas: {}, desafio: null, tarea: null, bono: 0, aciertos: 0, intentos: 0, ultimoTema: null,
    tareasHechas: 0, horasTarea: null, fichas: [],
  };
}

/** Qué temas de desafío calzan con cada habilidad que practicas. */
export const TEMAS_DE: Partial<Record<HabilidadId, string[]>> = {
  teoria: ['intervalos', 'escalas', 'acordes', 'funciones', 'modos'],
  teclado: ['escalas', 'acordes', 'funciones'],
  produccion: ['ritmo', 'produccion', 'sintesis', 'sampleo'],
  mezcla: ['produccion'],
  cuerdas: ['acordes', 'funciones'],
};

const practicadas = (b: Estado) => HABILIDADES.filter((h) => (b.plan.practica[h] ?? 0) > 0);
const conMetodo = (b: Estado) => practicadas(b).filter((h) => (b.plan.modos[h] ?? 'pinta') !== 'pinta');

/** El nivel más alto abierto: empiezas en 1 y cada tantos aciertos se abre el siguiente. */
export function nivelAbierto(b: Pick<Estado, 'estudio'>, r: Reglas): number {
  return Math.min(3, 1 + Math.floor(b.estudio.aciertos / r.estudio.aciertosPorNivel));
}

/** Peso de cada pregunta para salir hoy: 0 si no le toca. */
export function pesosDesafio(b: Estado, preguntas: Pregunta[], r: Reglas): number[] {
  const p = r.estudio.pesos;
  const nivel = nivelAbierto(b, r);
  const temas = new Set(conMetodo(b).flatMap((h) => TEMAS_DE[h] ?? []));
  return preguntas.map((q) => {
    if (q.nivel > nivel) return 0;
    const c = b.estudio.cajas[q.id];
    if (c && c.proxima > b.ronda) return 0;
    let w = c ? p.vencida : p.nueva;
    if (q.tema === b.estudio.ultimoTema) w *= p.mismoTema;
    if (temas.has(q.tema)) w *= p.tuTema;
    return w;
  });
}

/** Al preparar la ronda: el desafío (si practicas con método) y la tarea real (si practicas algo). */
export function prepararEstudio(b: Estado, a: Aprender | undefined, r: Reglas): void {
  const s = b.estudio;
  s.desafio = null; s.tarea = null; s.bono = 0;
  if (!a) return;
  if (conMetodo(b).length) {
    const pesos = pesosDesafio(b, a.preguntas, r);
    if (pesos.some((w) => w > 0)) s.desafio = a.preguntas[elegirEn(b, 'aprender', pesos)]!.id;
  }
  const hs = practicadas(b);
  if (hs.length) {
    const pesos = a.tareas.map((t) => (hs.includes(t.habilidad as HabilidadId) && !(t.pide && !tienes(b, t.pide)) ? 1 : 0));
    if (pesos.some((w) => w > 0)) s.tarea = a.tareas[elegirEn(b, 'aprender', pesos)]!.id;
  }
}

/** Tu respuesta y tu tarea, al jugar la ronda. Sin azar: la consola la usa también para mostrar el bono. */
export function responderEstudio(b: Estado, j: Pick<Jugada, 'respuesta' | 'tarea'>, a: Aprender | undefined, r: Reglas): void {
  const s = b.estudio;
  if (!a) return;
  const q = a.preguntas.find((x) => x.id === s.desafio);
  if (q && j.respuesta !== undefined) {
    const ok = j.respuesta === q.correcta;
    const antes = s.cajas[q.id];
    if (!antes) tocarArea(b, 25); // R25 La mente del principiante: algo que no sabías
    tocarArea(b, 8);
    const caja = ok ? Math.min(4, (antes ? antes.caja : -1) + 1) : 0;
    s.cajas[q.id] = { caja, proxima: b.ronda + r.estudio.intervalos[caja]! };
    s.intentos += 1;
    s.ultimoTema = q.tema;
    if (ok) { s.aciertos += 1; s.bono = r.estudio.bono; }
    b.registro.eventos.push({
      ronda: b.ronda, tipo: 'habilidad', id: ok ? 'desafio_ok' : 'desafio_no',
      texto: `${ok ? 'Acertaste' : 'No acertaste'} el desafío de ${q.tema}: ${q.explica}`,
    });
    s.desafio = null;
  }
  const t = a.tareas.find((x) => x.id === s.tarea);
  if (t && j.tarea) {
    s.tareasHechas += 1;
    s.horasTarea = { habilidad: t.habilidad, horas: r.estudio.horasTarea };
    tocarArea(b, 27); // R27 Hábitos
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'habilidad', id: 'tarea', texto: `Hiciste la tarea real: ${t.texto}` });
  }
  s.tarea = null;
}

/** El bono del desafío acertado, como modificador visible de la tirada. */
export function modificadoresDeEstudio(e: Estado): Modificador[] {
  return e.estudio.bono > 0 ? [{ causa: 'Acertaste el desafío del trimestre', valor: e.estudio.bono }] : [];
}

/** La ficha de un estilo (por nombre o alias). */
export function fichaDe(estilo: string | undefined, fichas: Ficha[]): Ficha | undefined {
  if (!estilo) return undefined;
  const k = estilo.trim().toLowerCase();
  return fichas.find((f) => f.estilo.toLowerCase() === k || f.alias.some((x) => x.toLowerCase() === k));
}

/** Al cierre: las horas de la tarea hecha y la ficha del estilo que escuchaste (la primera vez). */
export function cerrarEstudio(b: Estado, a: Aprender | undefined, r: Reglas): void {
  const s = b.estudio;
  s.bono = 0;
  if (s.horasTarea) {
    const h = s.horasTarea.habilidad as HabilidadId;
    if (h in b.habilidades) b.habilidades[h] = avanzarNivel(b.habilidades[h], s.horasTarea.horas, r.aprendizaje.factor.metodo, r);
    s.horasTarea = null;
  }
  if (!a || b.plan.escucha.horas <= 0) return;
  const f = fichaDe(b.plan.escucha.estilo, a.fichas);
  if (!f || s.fichas.includes(f.estilo)) return;
  s.fichas.push(f.estilo);
  tocarArea(b, 9); tocarArea(b, 23);
  b.registro.eventos.push({
    ronda: b.ronda, tipo: 'musica', id: `ficha_${f.estilo}`,
    texto: `Ficha de ${f.estilo}: ${f.linaje} Para escuchar fuera del juego: ${f.temas.map((x) => `${x.artista}, «${x.tema}» (${x.anio})`).join('; ')}.`,
  });
}

/** Una grilla de 16 pasos como en el secuenciador del EP-133, en líneas de texto. */
export function grillaEnTexto(g: Partial<Record<'bombo' | 'caja' | 'hat', string>> | null | undefined): string[] {
  if (!g) return [];
  const nombre = { bombo: 'Bombo', caja: 'Caja ', hat: 'Hat  ' } as const;
  return (['hat', 'caja', 'bombo'] as const).filter((k) => g[k]).map((k) => `${nombre[k]} ${g[k]!.match(/.{4}/g)!.join(' ')}`);
}
