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
  'produccion', 'teclado', 'teoria', 'mezcla', 'canto', 'letras', 'difusion', 'directo',
] as const;
export type HabilidadId = (typeof HABILIDADES)[number];
export const zHabilidadId = z.enum(HABILIDADES);

export const TIPOS_CONTRATO_RENOVABLE = ['indefinido', 'plazo_fijo_anual', 'honorarios', 'sin_trabajo'] as const;

export const DIFICULTADES = ['suave', 'realista', 'extrema'] as const;
export type Dificultad = (typeof DIFICULTADES)[number];

const zEfectos = z.partialRecord(zVarId, z.number().int());
const zNivel0a10 = z.number().int().min(0).max(10);

// Cómo se derivan los valores iniciales desde el perfil. Provisional: se revisa con datos en H4.
export const zDerivacion = z.object({
  // Meses de colchón = (ahorros − deuda) / ingreso mensual. Tramos → caja.
  cajaPorColchon: z.array(z.object({ hastaMeses: z.number(), caja: zNivel0a10 })).default([
    { hastaMeses: -12, caja: 1 },
    { hastaMeses: -6, caja: 2 },
    { hastaMeses: -3, caja: 3 },
    { hastaMeses: 0, caja: 4 },
    { hastaMeses: 3, caja: 5 },
    { hastaMeses: 6, caja: 6 },
    { hastaMeses: 12, caja: 7 },
  ]),
  cajaSobreTramos: zNivel0a10.default(8),
  cajaSinIngreso: zNivel0a10.default(2),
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
  apoyoCadaRondas: z.number().int().min(1),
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
});

const defHitos: Hito[] = [
  { id: 'primer_tema_publicado', nombre: 'Primer tema publicado', tipo: 'evento' },
  { id: 'primera_vez_en_vivo', nombre: 'Primera vez en vivo', tipo: 'evento' },
  { id: 'oyentes_10', nombre: '10 oyentes mensuales', tipo: 'umbral', cantidad: 'oyentes', min: 10 },
  { id: 'critica_externa', nombre: 'Una opinión de alguien que no es tu amigo', tipo: 'evento' },
  { id: 'colaborador', nombre: 'Un colaborador comprometido', tipo: 'evento' },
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
  { id: 'ingreso_75_dos_rondas', nombre: 'Ingreso musical del 75% de tu gasto, dos rondas seguidas', tipo: 'ingreso' },
];

const defEtapas = [
  { nombre: 'Maquetas', descripcion: 'Terminar temas, mostrarlos, micrófonos abiertos, aprender.', hitos: ['primer_tema_publicado', 'primera_vez_en_vivo', 'oyentes_10', 'critica_externa', 'colaborador'], requeridos: 3 },
  { nombre: 'Escena local', descripcion: 'Bares de la región, radio comunitaria, ciclos, primeros colaboradores.', hitos: ['primer_concierto_pagado', 'oyentes_100', 'canciones_publicadas_5', 'nota_en_medio', 'postular_fondo'], requeridos: 3 },
  { nombre: 'Circuito emergente', descripcion: 'Otras ciudades, fondos, playlists, micro sellos, primeros ingresos.', hitos: ['fondo_ganado', 'oyentes_1000', 'fecha_fuera_region', 'lanzamiento_con_sello', 'ingreso_25'], requeridos: 3 },
  { nombre: 'Media jornada', descripcion: 'Reducir el trabajo, giras cortas, clases, encargos.', hitos: ['ingreso_75_dos_rondas'], requeridos: 1 },
  { nombre: 'Vivir de la música', descripcion: 'Tus ingresos musicales cubren tu costo de vida. Mantenerlo también cuesta.', hitos: [], requeridos: 1 },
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
  fracasoGrande: zEfectos.default({ motivacion: -2, credibilidad: -1 }),
  // Como en la partida jugada a mano: el éxito grande da motivación +2.
  exitoGrandeExtra: zEfectos.default({ motivacion: 2 }),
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
    variable: zVarId.default('caja'),
    porPunto: z.number().int().default(10),
    maximo: z.number().int().default(3),
    // La inversión no puede dejar la variable bajo este piso.
    piso: z.number().int().default(1),
  }).prefault({}),
  habilidad: z.object({
    // Modificador visible por cada nivel de la habilidad sobre (o bajo) el nivel medio.
    nivelMedio: z.number().default(5),
    porNivel: z.number().default(2),
  }).prefault({}),
  pausa: z.object({
    // Como en la partida jugada a mano: pausa estratégica, motivación +1.
    efectos: zEfectos.default({ motivacion: 1 }),
  }).prefault({}),
  meta: z.object({
    // "Vivir de la música": los ingresos musicales netos cubren el costo de vida
    // durante estas rondas seguidas. La cobertura la calcula finanzas (H4).
    rondasSeguidas: z.number().int().default(4),
  }).prefault({}),
  derivacion: zDerivacion,
  calendario: z.object({
    // Mes (1–12) y año en que empieza la ronda 1. Cada ronda dura `mesesPorRonda`.
    anioInicio: z.number().int().default(2026),
    mesInicio: z.number().int().min(1).max(12).default(12),
    mesesPorRonda: z.number().int().default(3),
  }).prefault({}),
  renovacion: z.object({
    // Al cierre de la ronda que termina antes de este mes se tira la renovación del contrato.
    mes: z.number().int().min(1).max(12).default(12),
    // Como en la partida a mano: base ~90%, modificada por trabajo y salud.
    base: z.number().int().default(90),
    porNivelTrabajo: z.number().default(2),
    porNivelSalud: z.number().default(1),
    exito: zEfectos.default({ trabajo: 1 }),
    // No te renuevan: quedas buscando trabajo, no fuera del juego de inmediato.
    fracaso: zEfectos.default({ trabajo: -5, caja: -2 }),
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
    cierreSano: z.string().default('Músico de fin de semana'),
    cierre: z.string().default('Te bajaste a tiempo'),
    metaLograda: z.string().default('Vivir de la música'),
    // Umbral de motivación y salud para que el cierre cuente como "sano".
    umbralSano: z.number().int().default(5),
    preguntas: z.array(z.string()).default([
      '¿Qué te dio la música en este tiempo que no te dio otra cosa?',
      '¿Qué harías distinto si partieras mañana?',
      '¿A quién le debes un agradecimiento?',
      '¿Qué aprendiste que te sirva fuera de la música?',
    ]),
  }).prefault({}),
  dificultades: z.object({
    suave: zDificultad.default({ penalizacionRacha: -3, usosCuerda: 2, apoyoCadaRondas: 2 }),
    realista: zDificultad.default({ penalizacionRacha: -5, usosCuerda: 1, apoyoCadaRondas: 3 }),
    extrema: zDificultad.default({ penalizacionRacha: -7, usosCuerda: 0, apoyoCadaRondas: 4 }),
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
