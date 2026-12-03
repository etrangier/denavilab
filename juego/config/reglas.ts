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
