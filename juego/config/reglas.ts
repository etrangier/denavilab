// Esquema de las reglas del motor. Todos los números del juego viven aquí,
// con su valor por defecto. `config/reglas.json` debe coincidir con estos valores
// (lo comprueba test/config.test.ts).
import { readFileSync } from 'node:fs';
import { z } from 'zod';

export const VARIABLES = [
  'caja', 'trabajo', 'salud', 'motivacion', 'vinculos',
  'reputacion', 'credibilidad', 'contactos',
] as const;
export type VarId = (typeof VARIABLES)[number];
export const zVarId = z.enum(VARIABLES);

export const HABILIDADES = [
  'produccion', 'teclado', 'teoria', 'mezcla', 'canto', 'letras', 'difusion', 'directo', 'cuerdas',
] as const;
export type HabilidadId = (typeof HABILIDADES)[number];
export const zHabilidadId = z.enum(HABILIDADES);

export const TIPOS_CONTRATO_RENOVABLE = ['indefinido', 'plazo_fijo_anual', 'honorarios', 'sin_trabajo'] as const;

// Lo que se puede pedir en una opción: una habilidad o una derivada (sonido, voz).
export const APTITUDES = [...HABILIDADES, 'sonido', 'voz'] as const;
export type AptitudId = (typeof APTITUDES)[number];
/** Cómo se nombra cada oficio donde lo lee el jugador (REVISION_LENGUAJE.md: verbos, sin jerga). */
export const NOMBRE_APTITUD: Record<AptitudId, string> = {
  produccion: 'producir', teclado: 'tocar teclado', teoria: 'entender la música', mezcla: 'mezclar', canto: 'cantar', letras: 'escribir letras',
  difusion: 'difundir tu música', directo: 'tocar en vivo', cuerdas: 'tocar cuerdas', sonido: 'tu sonido', voz: 'tu voz',
};
export const zAptitudId = z.enum(APTITUDES);

export const HABITOS = ['sueno', 'movimiento', 'alimentacion', 'alcohol', 'pantallas'] as const;
export type HabitoId = (typeof HABITOS)[number];
export const zHabitoId = z.enum(HABITOS);

// Cómo aprendes una habilidad: a tu pinta (el doble de horas), con método o con profesor.
export const MODOS_APRENDIZAJE = ['pinta', 'metodo', 'profesor'] as const;
export type ModoAprendizaje = (typeof MODOS_APRENDIZAJE)[number];
export const zModoAprendizaje = z.enum(MODOS_APRENDIZAJE);

export const JORNADAS = ['completa', 'media', 'renuncia'] as const;
export type Jornada = (typeof JORNADAS)[number];

export const DIFICULTADES = ['suave', 'realista', 'extrema'] as const;
export type Dificultad = (typeof DIFICULTADES)[number];

const zEfectos = z.partialRecord(zVarId, z.number().int());
const zNivel0a10 = z.number().int().min(0).max(10);

// Cómo se derivan los valores iniciales desde el perfil (la caja sale de finanzas).
export const zDerivacion = z.object({
  trabajoPorContrato: z.object({
    indefinido: zNivel0a10.default(7),
    plazo_fijo_anual: zNivel0a10.default(6),
    honorarios: zNivel0a10.default(4),
    sin_trabajo: zNivel0a10.default(2),
  }).prefault({}),
  credibilidadBase: zNivel0a10.default(1),
  credibilidadSiPublico: z.number().int().default(1),
  credibilidadSiDomina: z.number().int().default(1),
  nivelDominio: zNivel0a10.default(6),
  contactosBase: zNivel0a10.default(1),
  contactosMaxPorColaboradores: z.number().int().default(3),
}).prefault({});

export type Derivacion = z.infer<typeof zDerivacion>;


const zDefVariable = z.object({
  nombre: z.string(),
  grupo: z.enum(['vida', 'carrera']),
  critica: z.boolean(),
  explicacion: z.string(),
  siLlegaACero: z.string().optional(),
});

const zDificultad = z.object({
  penalizacionRacha: z.number().int().max(0),
  usosCuerda: z.number().int().min(0),
  // Semanas entre un recurso de apoyo y el siguiente (DISENO_SEMANAS.md §3: antes, 2 a 4 trimestres).
  apoyoCadaSemanas: z.number().int().min(1),
});

const defVariables = {
  caja: { nombre: 'Caja', grupo: 'vida', critica: true, explicacion: 'Tu liquidez, contando la deuda.', siLlegaACero: 'No alcanzas a pagar arriendo ni cuotas.' },
  trabajo: { nombre: 'Trabajo', grupo: 'vida', critica: true, explicacion: 'Estabilidad laboral y relación con la jefatura.', siLlegaACero: 'Pierdes el trabajo sin un ingreso que lo reemplace.' },
  salud: { nombre: 'Salud', grupo: 'vida', critica: true, explicacion: 'Energía, sueño, condición física y hábitos.', siLlegaACero: 'Una crisis de salud te obliga a parar.' },
  motivacion: { nombre: 'Motivación', grupo: 'vida', critica: true, explicacion: 'Ganas de seguir con la música.', siLlegaACero: 'Dejas la música.' },
  vinculos: { nombre: 'Vínculos', grupo: 'vida', critica: false, explicacion: 'Amistades, familia, pareja.' },
  reputacion: { nombre: 'Reputación', grupo: 'carrera', critica: false, explicacion: 'Cuánto te conoce la escena. Sube con hitos.' },
  credibilidad: { nombre: 'Credibilidad', grupo: 'carrera', critica: false, explicacion: 'Si te toman en serio quienes deciden.' },
  contactos: { nombre: 'Contactos', grupo: 'carrera', critica: false, explicacion: 'Tu red en la escena.' },
} as const;


// ── Narrativa: hitos, etapas, calendario y finales ─────────────────────────

export const CANTIDADES = ['oyentes', 'cancionesPublicadas', 'cancionesTerminadas'] as const;
export type CantidadId = (typeof CANTIDADES)[number];
export const zCantidadId = z.enum(CANTIDADES);

const zHito = z.object({
  id: z.string(),
  nombre: z.string(),
  // 'evento': lo marca una opción del catálogo. 'umbral': se cumple solo al llegar a una cantidad.
  // 'ingreso': lo calculará finanzas (H4).
  tipo: z.enum(['evento', 'umbral', 'ingreso']),
  // Llave narrativa (DISENO_SAMPLER_EN_VIVO.md §5): abre situaciones, no suma reputación ni cuenta para ninguna etapa.
  llave: z.boolean().optional(),
  cantidad: zCantidadId.optional(),
  min: z.number().optional(),
});
export type Hito = z.infer<typeof zHito>;

const zEtapa = z.object({
  nombre: z.string(),
  descripcion: z.string(),
  // Hitos que cuentan para pasar a la etapa siguiente, y cuántos se necesitan.
  hitos: z.array(z.string()),
  requeridos: z.number().int().min(1),
  // DISENO_HORAS_QUE_PESAN.md R3: nivel mínimo en alguna aptitud de carrera para ENTRAR a esta etapa.
  oficio: z.number().default(0),
});

// Las aptitudes que cuentan como oficio de carrera (R3).
export const APTITUDES_CARRERA = ['sonido', 'directo', 'difusion', 'voz'] as const satisfies readonly AptitudId[];

export const zCierre = z.object({
  id: z.string(),
  nombre: z.string(),
  texto: z.string(),
  cuando: z.object({
    meta: z.boolean().optional(),
    etapaMin: z.number().int().optional(),
    publicadasMin: z.number().int().optional(),
    publicadasMax: z.number().int().optional(),
    sano: z.boolean().optional(),
  }).default({}),
});
export type Cierre = z.infer<typeof zCierre>;
const defCierres: Cierre[] = [
  { id: 'vivir', nombre: 'Vivir de la música', texto: 'Cerraste la partida después de vivir de la música. Sigues despertando a las siete, por costumbre, y te demoras un momento en recordar que ya no hay campana que te espere.', cuando: { meta: true } },
  { id: 'medio_camino', nombre: 'A medio camino', texto: 'Reduciste tu jornada y la música ya paga una parte de tu vida: el arriendo unos meses, el pan otros. No llegaste a vivir de ella. Estás más cerca de lo que estabas, y eso se mide en mañanas.', cuando: { etapaMin: 3 } },
  { id: 'disco', nombre: 'Un disco en la mano', texto: 'No vives de la música, pero existe un disco tuyo, con su peso exacto en la mano. Lo hiciste con sueño atrasado y el cuerpo que tenías. Eso ya no te lo quita nadie.', cuando: { publicadasMin: 5, sano: true } },
  { id: 'fin_de_semana', nombre: 'Músico de fin de semana', texto: 'Elegiste la música como parte de tu vida, no como tu sustento. El lunes vuelves a clases con las manos todavía tibias del fin de semana. No es una derrota, aunque algunas noches se le parezca.', cuando: { publicadasMin: 1, sano: true } },
  { id: 'cajon', nombre: 'Lo que quedó en el cajón', texto: 'Aprendiste, tocaste, grabaste. Nada salió al mundo. Lo que hiciste sigue en tu computador, esperando, igual que esperan las cartas que uno escribe y no manda.', cuando: { publicadasMax: 0, sano: true } },
  { id: 'a_tiempo', nombre: 'Te bajaste a tiempo', texto: 'Te bajaste antes de que el costo fuera mayor. El cuerpo lo supo primero; tú te demoraste un poco más en darle la razón.', cuando: {} },
];

const defHitos: Hito[] = [
  { id: 'primer_tema_publicado', nombre: 'Primer tema publicado', tipo: 'evento' },
  { id: 'primera_vez_en_vivo', nombre: 'Primera vez en vivo', tipo: 'evento' },
  { id: 'oyentes_10', nombre: '10 oyentes mensuales', tipo: 'umbral', cantidad: 'oyentes', min: 10 },
  { id: 'critica_externa', nombre: 'Una opinión de alguien que no es tu amigo', tipo: 'evento' },
  { id: 'colaborador', nombre: 'Un colaborador comprometido', tipo: 'evento' },
  { id: 'camino_del_sampler', nombre: 'El camino del sampler', tipo: 'evento', llave: true },
  { id: 'primer_concierto_pagado', nombre: 'Primer concierto con pago', tipo: 'evento' },
  { id: 'oyentes_100', nombre: '100 oyentes mensuales', tipo: 'umbral', cantidad: 'oyentes', min: 100 },
  { id: 'canciones_publicadas_5', nombre: '5 canciones publicadas', tipo: 'umbral', cantidad: 'cancionesPublicadas', min: 5 },
  { id: 'nota_en_medio', nombre: 'Una nota o entrevista en un medio', tipo: 'evento' },
  { id: 'postular_fondo', nombre: 'Postular a un fondo', tipo: 'evento' },
  { id: 'fondo_ganado', nombre: 'Ganar un fondo', tipo: 'evento' },
  { id: 'oyentes_1000', nombre: '1.000 oyentes mensuales', tipo: 'umbral', cantidad: 'oyentes', min: 1000 },
  { id: 'fecha_fuera_region', nombre: 'Una fecha fuera de la región', tipo: 'evento' },
  { id: 'lanzamiento_con_sello', nombre: 'Un lanzamiento con sello', tipo: 'evento' },
  { id: 'ingreso_25', nombre: 'Ingreso musical del 25% de tu gasto', tipo: 'ingreso' },
  { id: 'ingreso_75_seis_meses', nombre: 'Ingreso musical del 75% de tu gasto durante seis meses', tipo: 'ingreso' },
  { id: 'libre_de_deuda', nombre: 'Libre de la deuda', tipo: 'evento' },
];

const defEtapas = [
  { nombre: 'Maquetas', descripcion: 'Terminar temas, mostrarlos, micrófonos abiertos, aprender.', hitos: ['primer_tema_publicado', 'primera_vez_en_vivo', 'oyentes_10', 'critica_externa', 'colaborador'], requeridos: 3, oficio: 0 },
  { nombre: 'Escena local', descripcion: 'Bares de la región, radio comunitaria, ciclos, primeros colaboradores.', hitos: ['primer_concierto_pagado', 'oyentes_100', 'canciones_publicadas_5', 'nota_en_medio', 'postular_fondo'], requeridos: 5, oficio: 4 },
  { nombre: 'Circuito emergente', descripcion: 'Otras ciudades, fondos, playlists, micro sellos, primeros ingresos.', hitos: ['fondo_ganado', 'oyentes_1000', 'fecha_fuera_region', 'lanzamiento_con_sello', 'ingreso_25'], requeridos: 3, oficio: 5 },
  { nombre: 'Media jornada', descripcion: 'Reducir el trabajo, giras cortas, clases, encargos.', hitos: ['ingreso_75_seis_meses'], requeridos: 1, oficio: 6 },
  { nombre: 'Vivir de la música', descripcion: 'Tus ingresos musicales cubren tu costo de vida. Mantenerlo también cuesta.', hitos: [], requeridos: 1, oficio: 7 },
];

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;
export { MESES_CORTOS };

export const zReglas = z.object({
  version: z.literal(1).default(1),
  dificultad: z.enum(DIFICULTADES).default('suave'),
  escala: z.object({ min: z.number().int().default(0), max: z.number().int().default(10) }).prefault({}),
  variables: z.record(zVarId, zDefVariable).default(defVariables as never),
  alertas: z.object({
    amarilla: z.number().int().default(3),
    roja: z.number().int().default(2),
  }).prefault({}),
  dado: z.object({
    exitoGrandeHasta: z.number().int().default(10),
    fracasoGrandeDesde: z.number().int().default(91),
    // Como 1–10 siempre es éxito y 91–100 siempre es fracaso, la probabilidad
    // real queda entre 10% y 90%. El umbral se limita a ese rango para que la
    // probabilidad que se muestra sea la verdadera.
    umbralMin: z.number().int().default(10),
    umbralMax: z.number().int().default(90),
  }).prefault({}),
  // Como en la partida a mano (adenda v3 §6b): motivación −2 y reputación −1 (DISENO_AJUSTES_REGLAS.md, parte B).
  // La credibilidad −1 se mantiene tras calibrar: sin ella, la carrera quedaba demasiado fácil.
  fracasoGrande: zEfectos.default({ motivacion: -2, reputacion: -1, credibilidad: -1 }),
  // DISENO_HORAS_QUE_PESAN.md R4: con este nivel o más en la habilidad de la opción, el gran fracaso
  // solo quita motivación (fallar preparado no es fallar improvisando).
  perdonGranFracaso: z.object({ desdeNivel: z.number().default(7) }).prefault({}),
  // Como en la partida jugada a mano: el éxito grande da motivación +2.
  exitoGrandeExtra: zEfectos.default({ motivacion: 2 }),
  // La recompensa extra del éxito grande (parte A): lo bueno del éxito se duplica,
  // y en una opción de carrera suma reputación. Si la opción trae su propio éxito grande, manda ese.
  exitoGrande: z.object({
    duplicaPositivos: z.boolean().default(true),
    duplicaIngreso: z.boolean().default(true),
    // +2 tras calibrar: con +1, la reputación caía ~1,2 puntos a 10 años.
    reputacionCarrera: z.number().int().default(2),
  }).prefault({}),
  // Lo que una variable sube sobre el tope se guarda como impulso y se gasta primero cuando baja (parte C).
  impulso: z.object({
    variables: z.array(zVarId).default(['motivacion']),
    tope: z.number().int().min(0).default(3),
  }).prefault({}),
  // La escena te olvida si dejas de publicar (parte D).
  // Se revisa al cierre de cada mes (DISENO_SEMANAS.md §5): tras `mesesSinPublicar`, −1 cada `cadaMeses`.
  olvidoReputacion: z.object({
    mesesSinPublicar: z.number().int().default(24),
    cadaMeses: z.number().int().default(12),
    baja: z.number().int().max(0).default(-1),
    piso: z.number().int().default(3),
  }).prefault({}),
  racha: z.object({
    fracasosParaActivar: z.number().int().default(2),
  }).prefault({}),
  compromiso: z.object({
    // Un fracaso normal no baja la motivación. A partir del fracaso número
    // `desdeFracasoSeguido` de una racha, cada fracaso normal la baja en
    // `motivacionPorFracasoSeguido`. El fracaso grande no suma este −1.
    desdeFracasoSeguido: z.number().int().default(2),
    motivacionPorFracasoSeguido: z.number().int().default(-1),
  }).prefault({}),
  riesgo: z.object({
    base: z.number().int().default(10),
    porCriticaRoja: z.number().int().default(5),
    tope: z.number().int().default(25),
    magnitud: z.number().int().default(-1),
    // La probabilidad de arriba vale para un trimestre; se reparte en estas semanas con situación (DISENO_SEMANAS.md §8.6).
    repartirEn: z.number().positive().default(4),
    // Como en la partida jugada a mano: segundo dado 1–50 golpea la caja, 51–100 la salud.
    blancos: z.array(z.object({ variable: zVarId, peso: z.number().positive(), causa: z.string() })).default([
      { variable: 'caja', peso: 50, causa: 'Un gasto imprevisto (arreglo, médico, cuenta atrasada)' },
      { variable: 'salud', peso: 50, causa: 'Una gripe fuerte o una mala racha de sueño' },
    ]),
  }).prefault({}),
  cuerda: z.object({
    // Si una variable crítica estaba en este valor o menos y un golpe la llevaría a 0,
    // queda en `quedaEn`. Sale de la cuerda cuando vuelve a `salidaEn` o más.
    umbralPrevio: z.number().int().default(2),
    quedaEn: z.number().int().default(1),
    salidaEn: z.number().int().default(3),
    probRecuperacionMin: z.number().int().default(55),
  }).prefault({}),
  apoyo: z.object({
    minCriticasRojas: z.number().int().default(2),
    fracasosSeguidos: z.number().int().default(3),
  }).prefault({}),
  inversion: z.object({
    porPunto: z.number().int().default(10),
    maximo: z.number().int().default(3),
    // Cada punto cuesta esta fracción de tu sueldo mensual (DISENO §8). No puede dejarte en sobregiro.
    fraccionSueldoPorPunto: z.number().default(0.05),
  }).prefault({}),
  habilidad: z.object({
    // Modificador visible por cada nivel de la habilidad sobre (o bajo) el nivel medio.
    nivelMedio: z.number().default(5),
    // DISENO_HORAS_QUE_PESAN.md R1: nivel 3 resta 8, nivel 7 suma 8.
    porNivel: z.number().default(4),
  }).prefault({}),
  pausa: z.object({
    // Como en la partida jugada a mano: pausa estratégica, motivación +1 (una vez por mes, DISENO_SEMANAS.md §5).
    efectos: zEfectos.default({ motivacion: 1 }),
  }).prefault({}),
  // El tiempo pasa de semana en semana (DISENO_SEMANAS.md §1): no toda semana trae una situación.
  semanas: z.object({
    // Probabilidad base de que una semana traiga una situación; sube con los contactos y la etapa, con tope.
    probSituacion: z.number().int().default(20),
    porContacto: z.number().default(2),
    sobreContactos: z.number().default(3),
    porEtapa: z.number().default(3),
    desdeEtapa: z.number().int().default(1),
    tope: z.number().int().default(35),
    // Sin trabajo, la búsqueda aparece la primera semana de cada mes (fuerza semana con situación).
    buscarTrabajoSemanas: z.number().int().default(4),
  }).prefault({}),
  meta: z.object({
    // "Vivir de la música": el ingreso musical neto del mes cubre el gasto del mes durante estos meses seguidos,
    // medidos al cierre de mes, con `mesesDeGracia` meses flojos permitidos por año (DISENO_SEMANAS.md §6 y §8).
    mesesSeguidos: z.number().int().default(12),
    mesesDeGracia: z.number().int().default(1),
  }).prefault({}),
  derivacion: zDerivacion,
  calendario: z.object({
    // Lunes (AAAA-MM-DD) con que empieza la ronda 1. Cada ronda es una semana (DISENO_SEMANAS.md §4).
    fechaInicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default('2026-12-07'),
  }).prefault({}),
  renovacion: z.object({
    // Al cierre de la última semana antes de este mes se tira la renovación del contrato.
    mes: z.number().int().min(1).max(12).default(12),
    // Como en la partida a mano: base ~90%, modificada por trabajo y salud.
    base: z.number().int().default(90),
    porNivelTrabajo: z.number().default(2),
    porNivelSalud: z.number().default(1),
    exito: zEfectos.default({ trabajo: 1 }),
    // No te renuevan: quedas buscando trabajo, no fuera del juego de inmediato.
    // El golpe a la plata es real: el sueldo se corta (ver `empleo`).
    fracaso: zEfectos.default({ trabajo: -5 }),
    aplicaA: z.array(z.enum(TIPOS_CONTRATO_RENOVABLE)).default(['plazo_fijo_anual']),
  }).prefault({}),
  reputacionPorHito: z.number().int().default(1),
  hitos: z.array(zHito).default(defHitos),
  etapas: z.array(zEtapa).default(defEtapas),
  finales: z.object({
    game_over: z.record(zVarId, z.string()).default({
      caja: 'Quiebre', salud: 'El cuerpo dijo basta', motivacion: 'Quemado', trabajo: 'Sin red',
      vinculos: 'Solo', reputacion: 'Olvidado', credibilidad: 'Sin crédito', contactos: 'Aislado',
    } as never),
    // Cierre voluntario (DISENO_PUBLICO.md §13a): el primer final cuyas condiciones se cumplen es el que se nombra.
    // `sano` = motivación y salud en `umbralSano` o más.
    cierres: z.array(zCierre).default(defCierres),
    // Umbral de motivación y salud para que el cierre cuente como "sano".
    umbralSano: z.number().int().default(5),
    preguntas: z.array(z.string()).default([
      '¿Qué te dio la música en este tiempo que no te dio otra cosa?',
      '¿Qué harías distinto si partieras mañana?',
      '¿A quién le debes un agradecimiento?',
      '¿Qué aprendiste que te sirva fuera de la música?',
    ]),
  }).prefault({}),
  // ── H4: finanzas, horas, aprendizaje, hábitos, derivadas e ingresos ────────
  // Valores de juego: no son datos reales. Los marcados `sinVerificar` vienen de
  // cifras que necesitan fuente antes de tratarse como reales.
  finanzas: z.object({
    // Un efecto antiguo de caja ±1 (catálogo, riesgo, apoyo) equivale a ± esta fracción del gasto mensual.
    mesesPorPuntoCaja: z.number().default(0.5),
    // Meses de colchón (pesos / gasto mensual) → caja. Bajo 0 = usando sobregiro.
    cajaPorColchon: z.array(z.object({ hastaMeses: z.number(), caja: zNivel0a10 })).default([
      { hastaMeses: 0.5, caja: 2 },
      { hastaMeses: 1, caja: 3 },
      { hastaMeses: 2, caja: 4 },
      { hastaMeses: 3, caja: 5 },
      { hastaMeses: 6, caja: 6 },
      { hastaMeses: 12, caja: 7 },
      { hastaMeses: 24, caja: 8 },
    ]),
    cajaSobreTramos: zNivel0a10.default(9),
    cajaEnSobregiro: zNivel0a10.default(1),
    // Excedente del mes: +1; déficit: −1 (al cierre de mes). Nunca baja de 1 por el flujo.
    flujo: z.number().int().default(1),
    // Límite del sobregiro, en sueldos mensuales del perfil. Pasarlo = no pagaste: caja 0.
    limiteSobregiroSueldos: z.number().default(1),
    // Tasas mensuales de juego (sin_verificar) cuando el perfil no trae la tasa real.
    tasaDeudaPorDefecto: z.number().default(0.015),
    tasaSobregiro: z.number().default(0.025),
    // Si el perfil no trae cuota ni plazo, se supone este plazo en meses.
    plazoPorDefecto: z.number().int().default(48),
    // Si el rescate de la cuerda toca la caja, el exceso del sobregiro pasa a un crédito a este plazo.
    plazoCreditoEmergencia: z.number().int().default(24),
    sinVerificar: z.array(z.string()).default(['tasaDeudaPorDefecto', 'tasaSobregiro', 'limiteSobregiroSueldos']),
  }).prefault({}),
  empleo: z.object({
    // Si no te renuevan: un ingreso parcial por estos meses (porcentaje sin_verificar).
    cesantiaMeses: z.number().int().default(6),
    cesantiaFraccion: z.number().default(0.5),
    // Buscar trabajo: aparece la primera semana de cada mes mientras no tengas.
    buscarBase: z.number().int().default(45),
    buscarPorNivelTrabajo: z.number().default(3),
    buscarPorNivelCredibilidad: z.number().default(2),
    buscarHoras: z.number().int().default(20),
    buscarExito: zEfectos.default({ trabajo: 3 }),
    // Pasar a media jornada: la mitad del sueldo y de las horas, y la jefatura lo nota.
    mediaJornada: zEfectos.default({ trabajo: -1 }),
    sinVerificar: z.array(z.string()).default(['cesantiaFraccion']),
  }).prefault({}),
  horas: z.object({
    semana: z.number().default(168),
    // Bajo este descanso semanal promedio en el mes, salud −1 al cierre de mes; las horas que faltan salen del sueño esa semana.
    descansoMin: z.number().default(14),
    // Cada estas horas semanales sacadas del sueño, salud −1.
    sobreLibrePorSalud: z.number().default(5),
    vinculosMin: z.number().default(4),
    vinculosBueno: z.number().default(10),
    // Con tiempo de sobra para los vínculos, suben hasta este techo.
    vinculosTecho: z.number().int().default(7),
    // Producción: cada estas horas, una canción terminada (provisional).
    horasPorCancion: z.number().default(40),
    // Difusión: cada estas horas, un oyente más, si tienes algo publicado (provisional, H5 lo calibra).
    horasPorOyente: z.number().default(10),
  }).prefault({}),
  aprendizaje: z.object({
    // Del nivel n al n+1: horasPorNivel × n horas (del 0 al 1 se usa nivelMinimoCurva).
    horasPorNivel: z.number().default(30),
    nivelMinimoCurva: z.number().default(0.5),
    factor: z.object({
      pinta: z.number().default(2),
      metodo: z.number().default(1),
      profesor: z.number().default(0.7),
    }).prefault({}),
    // Clase con profesor, por habilidad y por mes (valor de juego).
    claseMensual: z.number().int().default(60000),
    // Producir enseña producción y mezcla a esta fracción; las horas de una opción, a su habilidad.
    aprenderHaciendo: z.number().default(0.5),
    // Sin practicar una habilidad estas semanas, baja `olvidoPorMes` al cierre de cada mes (antes: 0,1 por trimestre).
    olvidoTrasSemanas: z.number().int().default(52),
    olvidoPorMes: z.number().default(0.034),
  }).prefault({}),
  habitos: z.object({
    costoHoras: z.record(zHabitoId, z.number()).default({ sueno: 3, movimiento: 3, alimentacion: 3, alcohol: 0, pantallas: 2 } as never),
    nombres: z.record(zHabitoId, z.string()).default({
      sueno: 'Dormir bien', movimiento: 'Moverte', alimentacion: 'Comer bien', alcohol: 'Poco alcohol', pantallas: 'Sin pantallas de noche',
    } as never),
    // Se cuentan por mes (DISENO_SEMANAS.md §5): con al menos `paraSubir` hábitos durante `mesesParaSubir` meses seguidos, salud +1.
    paraSubir: z.number().int().default(3),
    mesesParaSubir: z.number().int().default(2),
    // Con `maxParaBajar` o menos, salud −1 cada mes.
    maxParaBajar: z.number().int().default(1),
    // Abandonar un hábito que llevabas estos meses: salud −1 de inmediato.
    abandonoTrasMeses: z.number().int().default(2),
    inviernoMeses: z.array(z.number().int().min(1).max(12)).default([6, 7, 8]),
    inviernoRiesgo: z.number().int().default(5),
  }).prefault({}),
  derivadas: z.object({
    // sonido = (producción + mezcla) / 2 + equipo. El equipo en uso suma por capacidad de producción
    // cubierta (producir, grabar, mezclar, monitorear), con tope, más tu dominio medio × porDominio (DISENO_SETUP.md §3).
    equipoPorCapacidad: z.number().default(0.25),
    equipoMax: z.number().default(1),
    equipoPorDominio: z.number().default(0.05),
    // voz = la mejor entre tu canto y la de un colaborador vocal declarado (según su interés).
    vozColaborador: z.object({ alto: z.number().default(6), medio: z.number().default(4), bajo: z.number().default(2) }).prefault({}),
    rolesVoz: z.array(z.string()).default(['voz', 'canto', 'vocal']),
  }).prefault({}),
  ingresos: z.object({
    // Streaming: oyentes × reproducciones por oyente al mes × US$ por reproducción × pesos por dólar.
    reproduccionesPorOyenteMes: z.number().default(3),
    usdPorReproduccion: z.number().default(0.004),
    clpPorUsd: z.number().default(950),
    // Hitos de ingreso (DISENO_SEMANAS.md §3): el 25% sobre los últimos 3 meses del historial; el 75% sobre los últimos 6.
    corte25: z.number().default(0.25),
    meses25: z.number().int().default(3),
    corte75: z.number().default(0.75),
    meses75: z.number().int().default(6),
    sinVerificar: z.array(z.string()).default(['reproduccionesPorOyenteMes', 'usdPorReproduccion', 'clpPorUsd']),
  }).prefault({}),
  // ── Escalera (DISENO_ESCALERA.md): publicar, oyentes, fuentes, diferidos ────
  carrera: z.object({
    publicar: z.object({
      horasPorCancion: z.number().default(2),
      maximoPorSemana: z.number().int().default(3),
      // Distribución digital, cobrada cada diciembre si tienes algo publicado (valor de juego, sin_verificar).
      distribucionAnual: z.number().int().default(25000),
      // Oyentes nuevos por canción: base × (1 + sonido × porSonido + difusión × porDifusion) × multiplicador.
      oyentesBase: z.number().default(3),
      porSonido: z.number().default(0.1),
      porDifusion: z.number().default(0.1),
    }).prefault({}),
    // Sin publicar `mesesSinPublicar`, los oyentes bajan `caida` al cierre de cada mes (antes 10% por trimestre), con piso.
    oyentes: z.object({
      mesesSinPublicar: z.number().int().default(6),
      caida: z.number().default(0.035),
      piso: z.number().default(0.3),
    }).prefault({}),
    // Puntos de 0 a 10 para las fórmulas de la partida a mano: audiencia = 2 × log10(oyentes); catálogo = publicadas / 3.
    audienciaPorDecada: z.number().default(2),
    cancionesPorPuntoCatalogo: z.number().default(3),
    fuentes: z.object({
      // Con un evento de riesgo, esta probabilidad de perder una fuente (el bar cierra, un alumno se va).
      perderConRiesgo: z.number().int().default(25),
    }).prefault({}),
    fondo: z.object({
      // Prompt "Denavi: Life" §5: 30% + 3% por punto de catálogo sobre 5 + 2% por punto de contactos sobre 4.
      porCatalogo: z.number().default(3),
      sobreCatalogo: z.number().default(5),
      porContactos: z.number().default(2),
      sobreContactos: z.number().default(4),
      penalizacionIncumplir: z.number().int().default(-10),
      // Monto de juego (sin_verificar; la partida a mano usó 6 M). Tus honorarios son una parte, pagada por hito cumplido.
      monto: z.number().int().default(6_000_000),
      fraccionHonorarios: z.number().default(0.15),
      hitos: z.number().int().default(2),
      semanasPorHito: z.number().int().default(26),
      probHito: z.number().int().default(60),
      horasHito: z.number().int().default(30),
      sinVerificar: z.array(z.string()).default(['monto', 'fraccionHonorarios']),
    }).prefault({}),
    playlist: z.object({
      // Prompt "Denavi: Life" §5: 40% + 3% por punto de audiencia sobre 4 + 3% por punto de catálogo sobre 6.
      porAudiencia: z.number().default(3),
      sobreAudiencia: z.number().default(4),
      porCatalogo: z.number().default(3),
      sobreCatalogo: z.number().default(6),
    }).prefault({}),
  }).prefault({}),
  // ── Dirección musical (DISENO_DIRECCION_MUSICAL.md) ────────────────────────
  direccion: z.object({
    porCancion: z.number().default(0.5),
    escuchaHoras: z.number().default(10),
    porEscucha: z.number().default(0.25),
    porOpcion: z.number().default(0.25),
    // Un estilo que no tocas estas semanas pierde `olvidoPorMes` al cierre de cada mes (antes 0,25 por trimestre).
    olvidoTrasSemanas: z.number().int().default(52),
    olvidoPorMes: z.number().default(0.085),
    piso: z.number().default(1),
    // Un estilo en exploración pasa a ser tuyo al llegar aquí.
    pasaATuyo: z.number().default(5),
    afinidadNuevo: z.number().default(2),
    // Identidad: clara si el principal tiene `claraMin` o más y como máximo `claraOtros` estilos más tienen `claraOtrosMin`;
    // versátil si `versatilCantidad` o más estilos tienen `versatilMin`.
    claraMin: z.number().default(7),
    claraOtrosMin: z.number().default(6),
    claraOtros: z.number().int().default(1),
    versatilMin: z.number().default(5),
    versatilCantidad: z.number().int().default(4),
    bonoIdentidad: z.number().int().default(3),
    // Modificador por afinidad con el estilo de una opción: (afinidad − nivelMedio) × porNivel.
    nivelMedio: z.number().default(5),
    porNivel: z.number().default(1),
    estilosSugeridos: z.array(z.string()).default([
      'Electrónica', 'Synth pop', 'Indie', 'Ambient', 'House', 'Deep house', 'Techno', 'French touch', 'Hip hop', 'Trap',
      'Pop', 'Rock', 'Folk', 'Cumbia', 'Música chilena de raíz', 'Jazz', 'Instrumental', 'Lo-fi', 'Bandas sonoras',
    ]),
    preguntasPorEdad: z.object({
      menos40: z.array(z.string()).default([
        '¿Qué parte de este camino quieres que siga contigo a los 50?',
        '¿Qué sonido tuyo todavía no te atreves a mostrar?',
      ]),
      de40a49: z.array(z.string()).default([
        '¿Qué le dirías a quien eras cuando empezaste a hacer música?',
        '¿Qué estilo dejaste en el camino y por qué?',
        '¿A quién le podrías enseñar lo que aprendiste?',
      ]),
      desde50: z.array(z.string()).default([
        '¿Qué música quieres dejar hecha?',
        '¿Qué te sigue sorprendiendo de hacer música a esta edad?',
      ]),
    }).prefault({}),
  }).prefault({}),
  // Relaciones y crecimiento personal (DISENO_RELACIONES.md). Solo se activa si el perfil trae personas.
  vinculos: z.object({
    escala: z.object({ min: z.number().default(0), max: z.number().default(10) }).prefault({}),
    // Cuidar: hasta `maxCuidar` personas; con `horasPorPersona` h a la semana o más cada una, +`subePorCuidado`.
    maxCuidar: z.number().int().default(3),
    horasPorPersona: z.number().default(2),
    subePorCuidado: z.number().default(0.17),
    // Lo que depende de sostener algo se mira al cierre de cada mes (DISENO_SEMANAS.md §5).
    // Cuidar sube el vínculo `subePorCuidado` por mes (antes 0,5 por trimestre).
    // Descuidar: tras estas semanas sin contacto, −olvido por mes, sin bajar de confianza × pisoPorConfianza.
    olvidoTrasSemanas: z.number().int().default(52),
    olvido: z.number().default(0.085),
    pisoPorConfianza: z.number().default(0.5),
    // Silencio: tras estas semanas sin contacto, el estado pasa a "en pausa" (no es ruptura).
    pausaTrasSemanas: z.number().int().default(104),
    // Confianza: +1 por cada `mesesPorPunto` meses con el vínculo en `minVinculo` o más.
    confianza: z.object({ mesesPorPunto: z.number().int().default(12), minVinculo: z.number().default(6) }).prefault({}),
    // Una opción con esa persona: ± al vínculo según salga. Un fracaso grande es una pelea.
    porOpcionExito: z.number().default(0.5),
    porOpcionFracaso: z.number().default(-0.5),
    // Modificador de las opciones con una persona: (vínculo − nivelMedio) × porNivel.
    nivelMedio: z.number().default(5),
    porNivel: z.number().default(1),
    pelea: z.object({
      vinculo: z.number().default(-2),
      confianza: z.number().default(-1),
      // Con esta confianza o más, la confianza aguanta la pelea.
      confianzaAguanta: z.number().default(5),
      // Evitar la conversación difícil estos meses seguidos es una ruptura.
      evitarMeses: z.number().int().default(2),
      // Con menos vínculo que esto, un gran fracaso no es una pelea: la relación se enfría (vínculo −1).
      vinculoMin: z.number().default(5),
      enfriar: z.number().default(-1),
    }).prefault({}),
    ruptura: z.object({ confianza: z.number().default(-2), motivacion: z.number().int().default(-1) }).prefault({}),
    // Opciones de cuidado (probabilidad = base + porConfianza × confianza).
    conversacion: z.object({ base: z.number().int().default(40), porConfianza: z.number().default(4), vinculo: z.number().default(1) }).prefault({}),
    reparacion: z.object({
      base: z.number().int().default(25), porConfianza: z.number().default(4),
      vinculoAlReparar: z.number().default(3), cadaSemanas: z.number().int().default(52),
    }).prefault({}),
    retomar: z.object({ base: z.number().int().default(50), porConfianza: z.number().default(3) }).prefault({}),
    visita: z.object({
      sinVerTrasSemanas: z.number().int().default(52), prob: z.number().int().default(70), vinculo: z.number().default(1),
      // Ferry o pasajes y el fin de semana (valor de juego, sin_verificar).
      costoPesos: z.number().int().default(60000), horas: z.number().int().default(12),
    }).prefault({}),
    cena: z.object({
      vinculoMin: z.number().default(7), ayudaUltimasSemanas: z.number().int().default(52),
      prob: z.number().int().default(80), vinculo: z.number().default(1), motivacion: z.number().int().default(1),
      costoPesos: z.number().int().default(30000),
    }).prefault({}),
    // El recurso de apoyo con una persona: abierta, con este vínculo o más; +porPunto por punto sobre 5.
    apoyo: z.object({ vinculoMin: z.number().default(6), porPunto: z.number().default(2), repetirSinCuidar: z.number().default(-1) }).prefault({}),
    // Variable "vínculos" = promedio de los `promedioDe` vínculos abiertos más altos.
    promedioDe: z.number().int().default(3),
    diario: z.object({
      // Cada estas entradas, el fracaso grande cuesta 1 de motivación menos (hasta 0).
      entradasPorResiliencia: z.number().int().default(3),
      habitosMeses: z.number().int().default(12),
      calmaHoras: z.number().default(20),
      calmaMeses: z.number().int().default(12),
      // La semana en que procesas una ruptura o reparación, tus canciones cuentan este factor para la afinidad.
      factorAfinidad: z.number().default(2),
    }).prefault({}),
    // DISENO_DESCANSO_COMPARTIDO.md. A: las horas con quienes cuidas (vínculo ≥ vinculoMin, sin pelea) descansan esta fracción.
    descansoCompartido: z.object({ fraccion: z.number().default(0.5), vinculoMin: z.number().default(5) }).prefault({}),
    // B: "cercanas" = abiertas con vínculo ≥ cercanaMin. Con minCercanas o más, alguien te cuida en un imprevisto de salud.
    red: z.object({
      cercanaMin: z.number().default(7), minCercanas: z.number().int().default(2),
      base: z.number().int().default(30), porCercana: z.number().int().default(10), tope: z.number().int().default(60),
      recuperacionPorCercana: z.number().int().default(3), recuperacionTope: z.number().int().default(9),
    }).prefault({}),
    // C: sin ninguna cercana, cada `meses` meses, motivación −1 (con aviso un mes antes).
    soledad: z.object({ meses: z.number().int().default(12), motivacion: z.number().int().default(-1) }).prefault({}),
    // Personas con iniciativa (DISENO_PERSONAS_INICIATIVA.md).
    // A: una persona como máximo te escribe por mes (DISENO_SEMANAS.md §5).
    iniciativa: z.object({
      vinculoMin: z.number().default(5),
      sinVerSemanas: z.number().int().default(26),
      base: z.number().default(15),
      porPunto: z.number().default(5),
      tope: z.number().default(40),
      // Tras estos mensajes sin respuesta, deja de escribirte hasta que la busques.
      mensajesMax: z.number().int().default(2),
      modificador: z.number().int().default(10),
      responder: z.object({ prob: z.number().int().default(60), horas: z.number().default(2), vinculo: z.number().default(1) }).prefault({}),
    }).prefault({}),
    // Una invitación pendiente (la cena con Lorena) se ofrece hasta que vayas.
    invitacion: z.object({ prob: z.number().int().default(60), costoPesos: z.number().default(30000), vinculo: z.number().default(1), motivacion: z.number().int().default(1) }).prefault({}),
    // B: cuando alguien te esperaba y elegiste otra cosa.
    postergacion: z.object({
      porVez: z.number().int().default(-5),
      tope: z.number().int().default(-20),
      cadaParaVinculo: z.number().int().default(3),
      vinculo: z.number().default(-1),
    }).prefault({}),
    // C: pedir perdón sin justificarte o explicar tus razones.
    postura: z.object({ sinJustificar: z.number().int().default(15), razones: z.number().int().default(-15) }).prefault({}),
    // D: tus patrones, leídos cada diciembre.
    patrones: z.object({ evitacionMin: z.number().int().default(3), controlarVinculo: z.number().default(7), romperMin: z.number().int().default(3) }).prefault({}),
    // E: gente nueva en tu red.
    genteNueva: z.object({ vinculo: z.number().default(3), confianza: z.number().default(3), tope: z.number().int().default(20) }).prefault({}),
    sinVerificar: z.array(z.string()).default(['visita.costoPesos', 'cena.costoPesos', 'invitacion.costoPesos']),
  }).prefault({}),
  // ── Crear: la canción con fases (DISENO_CREAR.md, parte A; Rubin, El acto de crear, R28–R37) ──
  crear: z.object({
    vasijaMax: z.number().int().default(12),
    // Semillas al cierre de cada mes: una por vivir (R14), una cada tantas horas de escucha (R9), una por moverte (R10).
    semillaBase: z.number().int().default(1),
    horasEscuchaPorSemilla: z.number().default(10),
    // Energía de una semilla: 1d6 + afinidad con su estilo × esto (tope 10).
    energiaPorAfinidad: z.number().default(0.4),
    energiaSinSemilla: z.number().int().default(3),
    // Cada diciembre, una idea guardada más de un año pierde energía (R36).
    energiaOlvido: z.number().int().default(1),
    // Horas de cada fase: suman lo que antes costaba una canción (40).
    fases: z.object({
      experimentacion: z.number().default(12),
      construccion: z.number().default(18),
      finalizacion: z.number().default(10),
    }).prefault({}),
    // Pasar de la experimentación: base + (energía − 5) × porEnergia. Si falla, se pierde esta parte de las horas de la fase.
    experimentar: z.object({ base: z.number().int().default(75), porEnergia: z.number().default(4) }).prefault({}),
    fracasoPierde: z.number().default(0.5),
    // Dos fracasos seguidos: la canción queda en un loop. Si nadie la mira, al cajón tras estas semanas.
    atascoVeces: z.number().int().default(2),
    cajonSemanas: z.number().int().default(39),
    insistir: z.number().int().default(60),
    // R32 Impulso: horas que rinden más si trabajaste la canción la semana anterior.
    impulso: z.number().default(0.1),
    activasMax: z.number().int().default(3),
    // Energía final: + (sonido − 5) × porOficio + 1d5 − 3.
    porOficio: z.number().default(0.3),
    // Oyentes de una canción publicada: × (1 + (energía − 5) × porEnergiaOyentes).
    porEnergiaOyentes: z.number().default(0.06),
    // R37: experimentador si en las últimas `semanas` empezaste `razon` veces lo que terminaste.
    rasgo: z.object({ semanas: z.number().int().default(104), min: z.number().int().default(3), razon: z.number().default(2) }).prefault({}),
    // ── Parte B: lo que traba y lo que destraba ──
    // La resistencia (Pressfield): prob. de perder parte de las horas de producción de la semana.
    resistencia: z.object({
      base: z.number().default(25),
      // Más canciones abiertas, más resistencia.
      porActiva: z.number().default(10),
      pierde: z.number().default(0.25),
      // Tras estas semanas seguidas cumpliendo, te vuelves profesional: la resistencia baja
      // (DISENO_SEMANAS.md §10: 52 seguidas al 25% era inalcanzable; 8 se logra ~1 de cada 10 intentos).
      semanasProfesional: z.number().int().default(8),
      profesional: z.number().default(-15),
    }).prefault({}),
    // R16 Las dos dudas: dudar de la canción ayuda; dudar de ti, no.
    dudas: z.object({
      cancion: z.number().int().default(15), horasCancion: z.number().default(14),
      ti: z.number().int().default(-15), motivacionTi: z.number().int().default(-2),
    }).prefault({}),
    // R18 Distracción: una pausa con una canción atascada puede destrabarla.
    distraccion: z.number().int().default(40),
    // R47 y R59 Desconectar: para ti (más energía) o para el algoritmo (más oyentes, menos energía).
    para: z.object({ tiEnergia: z.number().int().default(1), algoritmoOyentes: z.number().default(1.15), algoritmoEnergia: z.number().int().default(-1) }).prefault({}),
  }).prefault({}),
  // ── Tu setup: tener y usar, comprar y vender (DISENO_SETUP.md) ─────────────
  equipo: z.object({
    // Dominio por equipo (0–10): las horas de producción se reparten entre lo que usas.
    dominio: z.object({ horasPorNivel: z.number().default(20), olvidoPorSemana: z.number().default(0.008), olvidoTrasSemanas: z.number().int().default(26) }).prefault({}),
    // Luna de miel: meses con una semilla extra tras comprar (al cierre de mes). Curva: las primeras `curvaSemanas` rinden menos.
    lunaDeMielMeses: z.number().int().default(2),
    curva: z.number().default(0.1),
    curvaSemanas: z.number().int().default(13),
    // Sin la capacidad que pide una opción, la pides prestada: probabilidad y horas extra.
    prestado: z.object({ prob: z.number().int().default(-10), horas: z.number().int().default(5) }).prefault({}),
    // Compras por año desde las que el juego lo anota como patrón.
    patronCompras: z.number().int().default(2),
    // Averías: probabilidad por mes (si tienes equipo); reparar cuesta esta parte del precio usado.
    averia: z.object({ prob: z.number().int().default(1), reparar: z.number().default(0.2) }).prefault({}),
    // Equipo sin usar durante estas semanas: el juego te pregunta por él en diciembre.
    sinUsarSemanas: z.number().int().default(52),
  }).prefault({}),
  // ── Tocar en vivo: la preparación cuenta (DISENO_RESTORANES.md §3) ────────
  enVivo: z.object({
    preparacion: z.object({
      // Dominio del equipo con `en_vivo` que usas: desde dominioMin suma bonoDominio; desde dominioAlto, bonoDominioAlto.
      dominioMin: z.number().default(3), bonoDominio: z.number().int().default(5),
      dominioAlto: z.number().default(6), bonoDominioAlto: z.number().int().default(10),
      // Horas de práctica de `directo` a la semana desde las que cuenta el ensayo.
      horasEnsayo: z.number().default(2), bonoEnsayo: z.number().int().default(5),
      // El equipo lleva menos de su curva contigo: todavía no lo conoces.
      castigoCurva: z.number().int().default(-10),
      // Tope de la suma de bonificaciones.
      tope: z.number().int().default(15),
      // Tocar con el sonido del local (opciones con `sonido: "local"`) sin equipo que amplifique.
      sinAmplificar: z.number().int().default(-10),
    }).prefault({}),
    // Cómo tocas el set (DISENO_SAMPLER_EN_VIVO.md §3b): una opción en vivo con `toque` «efectos» o «combinar».
    toque: z.object({
      // Efectos encima: piden conocer el sampler (dominio) o castigan; con oficio de mezcla suman.
      efectos: z.object({ dominioMin: z.number().default(2), castigo: z.number().int().default(-10), oficio: z.number().default(2), bono: z.number().int().default(5) }).prefault({}),
      // Combinar dos ritmos a la vez: piden más dominio; con oficio de directo suman; mueven la dirección `direccionVeces` veces.
      combinar: z.object({ dominioMin: z.number().default(4), castigo: z.number().int().default(-15), oficio: z.number().default(3), bono: z.number().int().default(5), direccionVeces: z.number().int().min(1).default(2) }).prefault({}),
    }).prefault({}),
  }).prefault({}),
  // ── Aprender música de verdad (DISENO_CREAR.md, parte C) ──────────────────
  estudio: z.object({
    // Acertar el desafío suma esto a la tirada de la semana (un bono pequeño).
    bono: z.number().int().default(2),
    // Repetición espaciada (cajas de Leitner): semanas hasta que vuelve una pregunta según su caja.
    intervalos: z.array(z.number().int()).length(5).default([2, 4, 8, 16, 32]),
    // Cada tantos aciertos se abre el nivel siguiente (1 a 3).
    aciertosPorNivel: z.number().int().default(12),
    // Pesos al elegir: vencidas, nuevas, del mismo tema que la anterior (intercalado) y del tema que practicas.
    pesos: z.object({ vencida: z.number().default(3), nueva: z.number().default(1), mismoTema: z.number().default(0.3), tuTema: z.number().default(2) }).prefault({}),
    // La tarea real hecha suma estas horas de práctica, con método.
    horasTarea: z.number().default(4),
  }).prefault({}),
  // ── Sampledelia (DISENO_SAMPLEDELIA.md) ───────────────────────────────────
  sampledelia: z.object({
    // Una joya (disco raro, cassette familiar) suma esto a la energía de la semilla; lo prestado por tu gente, esto otro.
    energiaJoya: z.number().int().default(3),
    energiaPrestado: z.number().int().default(2),
    // Cada captura de campo sube la afinidad con sus estilos (ambient, experimental).
    afinidadCaptura: z.number().default(0.3),
    // Una canción que mezcla mundos (disco + captura, o sample + instrumento) pasa mejor la experimentación.
    mezclaProb: z.number().int().default(5),
    // El reclamo por un sample comercial: probabilidad al publicar = base + porEtapa × etapa; llega `semanas` después
    // y, si lo ignoras otras tantas, se resuelve solo y mal.
    reclamo: z.object({
      base: z.number().int().default(5), porEtapa: z.number().int().default(8), semanas: z.number().int().default(26),
      // Bajar la canción pierde esta parte de los oyentes; negociar cuesta pesos; reemplazar el sample cuesta horas.
      bajarOyentes: z.number().default(0.1), negociarPesos: z.number().int().default(60000), negociarProb: z.number().int().default(50),
      reemplazarHoras: z.number().int().default(12), reemplazarProb: z.number().int().default(70),
    }).prefault({}),
  }).prefault({}),
  // ── Tus gustos desde DenaviLab (DISENO_GUSTOS.md) ─────────────────────────
  gustos: z.object({
    // Cada maqueta nueva sube la afinidad de su género, como media canción terminada.
    porMaqueta: z.number().default(0.25),
    // Las maquetas no suben un estilo más allá de esto: el resto lo ganas produciendo y escuchando.
    tope: z.number().default(7),
    // Las situaciones de un estilo que usas en DenaviLab salen más: peso × (1 + pesoSituacion × tu parte de ese género).
    pesoSituacion: z.number().default(1),
  }).prefault({}),
  // ── Convocatorias con requisitos (DISENO_CONVOCATORIAS.md) ──────────────────
  convocatorias: z.object({
    // A: la carta de respaldo. La pides a alguien de tu red con vínculo 3 o más (si no hay nadie, a una institución que te conoce).
    carta: z.object({
      vinculoMin: z.number().default(3),
      base: z.number().int().default(50),
      porVinculo: z.number().default(5),
      porConfianza: z.number().default(1),
      horas: z.number().int().default(2),
      // Con vínculo 7 o más, es la carta de un aliado.
      aliadoMin: z.number().default(7),
      sinRed: z.number().int().default(40),
      // Si cuidas en tu semana a alguien de tu red con vínculo 3 o más, la carta llega sola (con su dado, al cierre de cada mes), sin ocupar la semana.
      alCuidar: z.boolean().default(true),
    }).prefault({}),
    // A: si la ventana se cierra sin una postulación válida, puede abrirse una complementaria de `complementariaSemanas`.
    complementaria: z.number().int().default(30),
    complementariaSemanas: z.number().int().default(4),
    // El anuncio llega estas semanas antes de que abra la ventana (DISENO_SEMANAS.md §4).
    anuncioSemanas: z.number().int().default(8),
    // B: fórmula del instituto (tu partida, adenda v3 §6.7): 50% + 3% por punto de reputación sobre 6 + 5% por carta de aliado.
    instituto: z.object({
      porReputacion: z.number().default(3),
      sobreReputacion: z.number().default(6),
      cartaAliado: z.number().int().default(5),
    }).prefault({}),
    // C: postular con margen = antes de las últimas `margenSemanas` de la ventana.
    margen: z.number().int().default(5),
    margenSemanas: z.number().int().default(4),
    // D: una oferta de una persona que dejas pasar no vuelve en estas semanas.
    ofertaNoVuelve: z.number().int().default(52),
    lista: z.array(z.object({
      id: z.string(),
      nombre: z.string(),
      // Fechas (MM-DD) en que abre y cierra la ventana de postulación, cada año.
      ventana: z.object({ abre: z.string().regex(/^\d{2}-\d{2}$/), cierra: z.string().regex(/^\d{2}-\d{2}$/) }),
      etapaMin: z.number().int().default(0),
      credibilidadMin: z.number().optional(),
      requiereEmpleo: z.boolean().default(false),
      // Semanas hasta el resultado.
      resultadoEn: z.number().int().min(1),
      formula: z.enum(['fondo', 'instituto']),
      postular: z.object({ texto: z.string(), prob: z.number().int(), horas: z.number().int(), costo: zEfectos.default({}), exito: zEfectos.default({}) }),
      // Una segunda forma de postular, con ayuda (aparece cuando ya tienes la carta).
      ayuda: z.object({ texto: z.string(), prob: z.number().int(), horas: z.number().int(), costoPesos: z.number().int(), exito: zEfectos.default({}) }).optional(),
      // Si ganas: un convenio con hitos (el Fondo) o una fuente de ingreso.
      convenio: z.boolean().default(false),
      fuente: z.object({
        id: z.string(), nombre: z.string(), pesosMes: z.number().int(), horasSemana: z.number(),
        meses: z.number().int().optional(), mesInicio: z.number().int().min(1).max(12).optional(),
      }).optional(),
      hitos: z.object({ alElegir: z.array(z.string()).default([]), exito: z.array(z.string()).default([]) }).prefault({}),
    })).prefault([
      {
        id: 'fondo', nombre: 'el Fondo de la Música', ventana: { abre: '05-01', cierra: '06-30' }, etapaMin: 1, credibilidadMin: 3, resultadoEn: 26, formula: 'fondo',
        postular: { texto: 'Postulas al Fondo: formulas el proyecto y el anexo, de noche, durante tres semanas', prob: 30, horas: 30, costo: { salud: -1 }, exito: { credibilidad: 1 } },
        ayuda: { texto: 'Postulas al Fondo con Daniela, que formula contigo el proyecto y el anexo ($150.000)', prob: 35, horas: 12, costoPesos: 150_000, exito: { credibilidad: 1, contactos: 1 } },
        convenio: true,
        hitos: { alElegir: ['postular_fondo'], exito: ['fondo_ganado'] },
      },
      {
        id: 'instituto', nombre: 'el concurso de talleres del instituto', ventana: { abre: '08-01', cierra: '09-30' }, etapaMin: 2, requiereEmpleo: true, resultadoEn: 13, formula: 'instituto',
        postular: { texto: 'Postulas al concurso de talleres con el programa del taller (el anexo)', prob: 50, horas: 10, exito: { credibilidad: 1 } },
        fuente: { id: 'taller_instituto', nombre: 'Taller en el instituto', pesosMes: 250_000, horasSemana: 4, meses: 6, mesInicio: 3 },
      },
    ]),
    sinVerificar: z.array(z.string()).default(['lista.fondo.ventana', 'lista.instituto.ventana', 'lista.instituto.fuente.pesosMes', 'lista.fondo.ayuda.costoPesos']),
  }).prefault({}),
  dificultades: z.object({
    suave: zDificultad.default({ penalizacionRacha: -3, usosCuerda: 2, apoyoCadaSemanas: 26 }),
    realista: zDificultad.default({ penalizacionRacha: -5, usosCuerda: 1, apoyoCadaSemanas: 39 }),
    extrema: zDificultad.default({ penalizacionRacha: -7, usosCuerda: 0, apoyoCadaSemanas: 52 }),
  }).prefault({}),
});

export type Reglas = z.infer<typeof zReglas>;
export type Efectos = Partial<Record<VarId, number>>;

export function reglasPorDefecto(): Reglas {
  return zReglas.parse({});
}

export function cargarReglas(ruta = new URL('./reglas.json', import.meta.url)): Reglas {
  return zReglas.parse(JSON.parse(readFileSync(ruta, 'utf8')));
}

export function esCritica(r: Reglas, v: VarId): boolean {
  return r.variables[v]?.critica ?? false;
}
