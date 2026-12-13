// Horas (H4): tu semana tiene 168 horas. Del perfil salen las fijas; lo que queda
// lo repartes en un plan. De ese plan salen las habilidades, las canciones, los
// hábitos, el descanso y los vínculos. También aquí: `sonido` y `voz` derivadas.
import { z } from 'zod';
import type { Perfil } from '../config/perfil.ts';
import { bonoEquipo } from './equipo.ts';
import {
  HABILIDADES, HABITOS, JORNADAS, zHabilidadId, zHabitoId, zModoAprendizaje,
  type AptitudId, type HabilidadId, type HabitoId, type Reglas,
} from '../config/reglas.ts';
import { periodoDeRonda } from './calendario.ts';
import { aplicarCambio } from './reglas.ts';
import type { Aprendizaje, Estado, Plan } from './tipos.ts';
import { descansoConTuGente } from './vinculos.ts';

const zHoras = z.number().min(0).max(100);

export const zPlan = z.object({
  practica: z.partialRecord(zHabilidadId, zHoras).default({}),
  produccion: zHoras.default(0),
  difusion: zHoras.default(0),
  vinculos: zHoras.default(0),
  habitos: z.array(zHabitoId).default([]).transform((xs) => HABITOS.filter((h) => xs.includes(h))),
  modos: z.partialRecord(zHabilidadId, zModoAprendizaje).default({}),
  jornada: z.enum(JORNADAS).default('completa'),
  estiloProduccion: z.string().trim().min(1).optional(),
  escucha: z.object({ horas: zHoras.default(0), estilo: z.string().trim().min(1).optional() }).prefault({}),
  publicar: z.number().int().min(0).max(10).default(0),
  soltar: z.array(z.string()).default([]),
  cuidar: z.array(z.string()).default([]),
  // R47 y R59 Desconectar (DISENO_CREAR.md, parte B): para quién haces tus canciones. Sin decidir, neutro.
  para: z.enum(['ti', 'algoritmo']).optional(),
  equipo: z.array(z.string()).optional(),
  // Sampledelia: ids de lugares de datos/sampledelia/lugares.json (el motor valida que existan).
  buscar: z.string().trim().min(1).optional(),
  grabar: z.string().trim().min(1).optional(),
  propuesto: z.object({ ronda: z.number().int().min(1), texto: z.string() }).optional(),
});

/** El plan con que partes: tus horas de música van a producir, como hoy. */
export function planInicial(p: Perfil): Plan {
  return zPlan.parse({
    produccion: p.tiempo.horasMusicaSemana,
    vinculos: p.tiempo.horasVinculos,
    habitos: p.habitos,
    modos: p.musica.aprendizaje,
    // Cuidas, de partida, a tus 3 personas abiertas más cercanas.
    cuidar: [...p.personas].filter((x) => x.estado === 'abierto').sort((a, b) => b.vinculo - a.vinculo).slice(0, 3).map((x) => x.id),
  });
}

// ── Tiempo libre y carga ────────────────────────────────────────────────────

export function horasTrabajo(e: Pick<Estado, 'finanzas' | 'plan' | 'perfil'>): number {
  if (e.finanzas.empleo !== 'empleado') return 0;
  const h = e.perfil.trabajo.horasSemana;
  return e.plan.jornada === 'media' ? h / 2 : h;
}

/** Horas libres por semana: 168 − sueño − trabajo − horas fijas. */
export function tiempoLibre(e: Pick<Estado, 'finanzas' | 'plan' | 'perfil'>, r: Reglas): number {
  const t = e.perfil.tiempo;
  return r.horas.semana - t.horasSueno * 7 - horasTrabajo(e) - t.horasFijas;
}

export function horasMusica(plan: Plan): number {
  return Object.values(plan.practica).reduce((s, x) => s + (x ?? 0), 0) + plan.produccion + plan.difusion + plan.escucha.horas;
}

export function horasHabitos(plan: Plan, r: Reglas): number {
  return plan.habitos.reduce((s, h) => s + (r.habitos.costoHoras[h] ?? 0), 0);
}

/**
 * Horas de esta semana que usa el plan, tus fuentes de ingreso y lo que pidió la opción de la semana
 * (enteras: DISENO_SEMANAS.md §2). Las horas de publicar se cuentan la semana en que publicas (carrera.ts).
 */
export function cargaSemanal(e: Pick<Estado, 'plan' | 'finanzas' | 'carrera'>, r: Reglas): number {
  // Una fuente que todavía no parte (un taller desde marzo) no ocupa horas.
  const ronda = (e as { ronda?: number }).ronda ?? Infinity;
  const fuentes = e.carrera.fuentes.filter((f) => f.inicio === undefined || ronda >= f.inicio).reduce((s, f) => s + f.horasSemana, 0);
  return horasMusica(e.plan) + e.plan.vinculos + horasHabitos(e.plan, r) + fuentes + e.finanzas.semana.horasOpcion;
}

/** Lo que el plan solo (sin la opción de la semana) deja de descanso: para avisar y para proyectar. */
export function descansoDelPlan(e: Pick<Estado, 'plan' | 'finanzas' | 'perfil' | 'carrera' | 'personas'>, r: Reglas): number {
  return descanso({ ...e, finanzas: { ...e.finanzas, semana: { horasOpcion: 0 } } }, r);
}

export function descanso(e: Pick<Estado, 'plan' | 'finanzas' | 'perfil' | 'carrera' | 'personas'>, r: Reglas): number {
  return tiempoLibre(e, r) - cargaSemanal(e, r) + descansoConTuGente(e, r);
}

/**
 * Al cierre de cada semana se anotan el descanso y las horas que faltaron; pesan al cerrar el mes, por
 * promedio (DISENO_SEMANAS.md §10): una noche larga se absorbe, sostenerlo no.
 */
export function efectosDelTiempo(b: Estado, r: Reglas): void {
  const d = descanso(b, r);
  b.mesEnCurso.semanas += 1;
  b.mesEnCurso.descanso += Math.max(0, d);
  b.mesEnCurso.deficit += Math.max(0, -d);
}

/** Al cierre de mes: lo que faltó de sueño y el descanso promedio pegan en la salud; y las horas para tu gente sin red. */
export function efectosDelMes(b: Estado, r: Reglas): void {
  const m = b.mesEnCurso;
  const falta = m.semanas > 0 ? m.deficit / m.semanas : 0;
  const golpes = Math.floor(falta / r.horas.sobreLibrePorSalud);
  if (golpes > 0) aplicarCambio(b, 'salud', -golpes, `Este mes te faltaron ${fmtH(falta)} h a la semana: las sacaste del sueño`, r);
  const prom = m.semanas > 0 ? m.descanso / m.semanas : descanso(b, r);
  if (prom < r.horas.descansoMin) {
    aplicarCambio(b, 'salud', -1, `Este mes descansaste solo ${fmtH(prom)} h a la semana`, r);
  }
  b.mesEnCurso = { semanas: 0, descanso: 0, deficit: 0 };
  // Con red de personas, las horas de vínculos se reparten entre quienes cuidas (motor/vinculos.ts).
  if (b.personas.length > 0) return;
  if (b.plan.vinculos < r.horas.vinculosMin) {
    aplicarCambio(b, 'vinculos', -1, `Solo ${fmtH(b.plan.vinculos)} h a la semana para tu gente`, r);
  } else if (b.plan.vinculos >= r.horas.vinculosBueno && b.vars.vinculos < r.horas.vinculosTecho) {
    aplicarCambio(b, 'vinculos', 1, `Tiempo de verdad con tu gente (${fmtH(b.plan.vinculos)} h a la semana)`, r);
  }
}

const fmtH = (h: number) => (Math.round(h * 10) / 10).toLocaleString('es-CL');

// ── Habilidades por horas ───────────────────────────────────────────────────

/** Horas para subir del nivel entero n al n+1: horasPorNivel × n (con el mínimo de la curva), por el factor del modo. */
export function horasParaSubir(nivel: number, factor: number, r: Reglas): number {
  return r.aprendizaje.horasPorNivel * Math.max(Math.floor(nivel), r.aprendizaje.nivelMinimoCurva) * factor;
}

/** Nuevo nivel tras practicar `horas` con un factor dado. La curva se hace más lenta en cada nivel. */
export function avanzarNivel(nivel: number, horas: number, factor: number, r: Reglas): number {
  let n = nivel, h = horas;
  while (h > 0 && n < r.escala.max) {
    const costo = horasParaSubir(n, factor, r);
    const falta = (Math.floor(n) + 1 - n) * costo;
    if (h >= falta) { n = Math.floor(n) + 1; h -= falta; }
    else { n += h / costo; h = 0; }
  }
  return Math.min(r.escala.max, Math.round(n * 1e4) / 1e4);
}

export function aprendizajeInicial(habilidades: Record<HabilidadId, number>): Aprendizaje {
  const piso = {} as Record<HabilidadId, number>;
  for (const h of HABILIDADES) piso[h] = Math.floor(habilidades[h]);
  return { ultimaPractica: {}, piso, restoProduccion: 0, restoDifusion: 0 };
}

/** Horas de práctica de la semana por habilidad, contando lo que se aprende haciendo. */
export function horasDeLaSemana(b: Estado, r: Reglas): Partial<Record<HabilidadId, number>> {
  const haciendo = r.aprendizaje.aprenderHaciendo;
  const h: Partial<Record<HabilidadId, number>> = {};
  const sumar = (id: HabilidadId, x: number) => { if (x > 0) h[id] = (h[id] ?? 0) + x; };
  for (const id of HABILIDADES) sumar(id, b.plan.practica[id] ?? 0);
  sumar('produccion', b.plan.produccion * haciendo);
  sumar('mezcla', b.plan.produccion * haciendo);
  sumar('difusion', b.plan.difusion);
  // Escuchar con atención enseña teoría, a la mitad.
  sumar('teoria', b.plan.escucha.horas * haciendo);
  const t = b.finanzas.semana;
  if (t.horasOpcion > 0 && t.habilidadOpcion) {
    for (const id of componentes(t.habilidadOpcion)) sumar(id, t.horasOpcion * haciendo);
  }
  return h;
}

/** Las habilidades que forman una aptitud (sonido = producción y mezcla; voz = canto). */
export function componentes(a: AptitudId): HabilidadId[] {
  if (a === 'sonido') return ['produccion', 'mezcla'];
  if (a === 'voz') return ['canto'];
  return [a];
}

/**
 * DISENO_HORAS_QUE_PESAN.md R5: lo que un plan haría con tus habilidades si lo sigues `semanas` semanas
 * (13: tres meses), con la misma cuenta que usa el cierre (sin las horas de las situaciones). Función pura.
 */
export function proyectarPlan(e: Estado, plan: Plan, r: Reglas, semanas = 13): Record<HabilidadId, number> {
  const prueba = { ...e, plan, finanzas: { ...e.finanzas, semana: { horasOpcion: 0 } } };
  const horas = horasDeLaSemana(prueba, r);
  const despues = { ...e.habilidades };
  for (const id of HABILIDADES) {
    const hs = (horas[id] ?? 0) * semanas;
    if (hs > 0) despues[id] = avanzarNivel(e.habilidades[id], hs, factorDe(plan, id, r), r);
  }
  return despues;
}

/** El factor de aprendizaje de una habilidad según el plan: el profesor solo rinde si la practicas. */
function factorDe(plan: Plan, id: HabilidadId, r: Reglas): number {
  const modo = plan.modos[id] ?? 'pinta';
  return r.aprendizaje.factor[(plan.practica[id] ?? 0) > 0 ? modo : modo === 'profesor' ? 'metodo' : modo];
}

/** Al cierre de la semana: sube las habilidades con sus horas (un nivel entero nuevo se anuncia la semana que cruza). */
export function practicar(b: Estado, r: Reglas): void {
  const horas = horasDeLaSemana(b, r);
  for (const id of HABILIDADES) {
    const antes = b.habilidades[id];
    const hs = horas[id] ?? 0;
    if (hs <= 0) continue;
    b.habilidades[id] = avanzarNivel(antes, hs, factorDe(b.plan, id, r), r);
    b.aprendizaje.ultimaPractica[id] = b.ronda;
    b.aprendizaje.piso[id] = Math.max(b.aprendizaje.piso[id], Math.floor(b.habilidades[id]));
    if (Math.floor(b.habilidades[id]) > Math.floor(antes)) {
      b.registro.eventos.push({ ronda: b.ronda, tipo: 'habilidad', id, texto: `${id} sube a nivel ${Math.floor(b.habilidades[id])}` });
    }
  }
}

/** Al cierre de mes: lo que llevas un año sin practicar se olvida de a poco, sin bajar del nivel entero alcanzado. */
export function olvidarHabilidades(b: Estado, r: Reglas): void {
  for (const id of HABILIDADES) {
    const antes = b.habilidades[id];
    const ultima = b.aprendizaje.ultimaPractica[id] ?? 0;
    if (antes > b.aprendizaje.piso[id] && b.ronda - ultima >= r.aprendizaje.olvidoTrasSemanas) {
      b.habilidades[id] = Math.max(b.aprendizaje.piso[id], Math.round((antes - r.aprendizaje.olvidoPorMes) * 1e4) / 1e4);
    }
  }
}

/** Pesos de las clases del mes: una por habilidad con profesor que practiques. */
export function costoClases(plan: Plan, r: Reglas): number {
  const n = HABILIDADES.filter((h) => plan.modos[h] === 'profesor' && (plan.practica[h] ?? 0) > 0).length;
  return n * r.aprendizaje.claseMensual;
}

/** Difusión → oyentes (si tienes algo publicado), cada semana. Las canciones las hace producirCanciones (crear.ts). */
export function frutosDeLaSemana(b: Estado, r: Reglas): void {
  const a = b.aprendizaje;
  if (b.cantidades.cancionesPublicadas > 0) {
    a.restoDifusion += b.plan.difusion;
    const oyentes = Math.floor(a.restoDifusion / r.horas.horasPorOyente);
    if (oyentes > 0) {
      a.restoDifusion -= oyentes * r.horas.horasPorOyente;
      b.cantidades.oyentes += oyentes;
    }
  }
}

// ── Hábitos y salud ─────────────────────────────────────────────────────────

/** Al cierre de mes: los hábitos sostenidos suben la salud lento; abandonarlos la baja rápido. */
export function efectosDeHabitos(b: Estado, r: Reglas): void {
  const h = r.habitos;
  const activos = b.plan.habitos;
  let abandonado: HabitoId | null = null;
  for (const id of HABITOS) {
    const llevaba = b.habitos.meses[id] ?? 0;
    if (activos.includes(id)) b.habitos.meses[id] = llevaba + 1;
    else {
      if (llevaba >= h.abandonoTrasMeses && !abandonado) abandonado = id;
      b.habitos.meses[id] = 0;
    }
  }
  if (activos.length >= h.paraSubir) {
    b.habitos.rachaBuena += 1;
    if (b.habitos.rachaBuena >= h.mesesParaSubir) {
      aplicarCambio(b, 'salud', 1, `Sostuviste ${activos.length} hábitos durante ${b.habitos.rachaBuena} meses`, r);
      b.habitos.rachaBuena = 0;
    }
  } else {
    b.habitos.rachaBuena = 0;
  }
  if (activos.length <= h.maxParaBajar) {
    aplicarCambio(b, 'salud', -1, activos.length === 0 ? 'Sin ningún hábito que te cuide' : 'Con un solo hábito que te cuide', r);
  }
  if (abandonado) aplicarCambio(b, 'salud', -1, `Dejaste un hábito que llevabas: ${h.nombres[abandonado]}`, r);
}

/** En invierno, sin moverte, el riesgo de la semana sube. */
export function riesgoDeInvierno(e: Pick<Estado, 'ronda' | 'plan'>, r: Reglas): number {
  const enInvierno = periodoDeRonda(e.ronda, r).meses.some((m) => r.habitos.inviernoMeses.includes(m));
  return enInvierno && !e.plan.habitos.includes('movimiento') ? r.habitos.inviernoRiesgo : 0;
}

// ── Derivadas ───────────────────────────────────────────────────────────────

export function vozColaborador(p: Perfil, r: Reglas): number {
  let mejor = 0;
  for (const pub of p.musica.publicaciones) {
    for (const c of pub.colaboradores) {
      if (r.derivadas.rolesVoz.some((x) => c.rol.toLowerCase().includes(x))) {
        mejor = Math.max(mejor, r.derivadas.vozColaborador[c.interesEnFormalizar]);
      }
    }
  }
  return mejor;
}

/** Nivel de una aptitud: una habilidad, o una derivada (sonido, voz). */
export function nivelDe(e: Pick<Estado, 'habilidades' | 'perfil' | 'equipo' | 'plan'>, a: AptitudId, r: Reglas): number {
  if (a === 'sonido') return Math.min(r.escala.max, (e.habilidades.produccion + e.habilidades.mezcla) / 2 + bonoEquipo(e, r));
  if (a === 'voz') return Math.max(e.habilidades.canto, vozColaborador(e.perfil, r));
  return e.habilidades[a];
}
