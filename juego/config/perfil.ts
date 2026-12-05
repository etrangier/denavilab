// La persona: se define antes de jugar. Todo lo que dice el perfil es dato real
// del jugador (lo declara él); el motor deriva de aquí los valores iniciales.
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { zCapacidad, zTipoEquipo } from '../datos/esquema.ts';
import { HABILIDADES, TIPOS_CONTRATO_RENOVABLE, zDerivacion, zHabilidadId, zHabitoId, zModoAprendizaje, type Derivacion, type HabilidadId, type VarId } from './reglas.ts';

const zPesos = z.number().int().min(0);
const zNivel = z.number().int().min(0).max(10);

export const TIPOS_CONTRATO = TIPOS_CONTRATO_RENOVABLE;

export const zPublicacion = z.object({
  proyecto: z.string().min(1),
  canciones: z.number().int().min(0),
  oyentesMensuales: z.number().int().min(0),
  plataformas: z.array(z.string()).default([]),
  // Las personas reales que colaboran entran solo con su rol; en el juego
  // reciben un nombre ficticio.
  colaboradores: z.array(z.object({
    rol: z.string(),
    interesEnFormalizar: z.enum(['alto', 'medio', 'bajo']).default('medio'),
  })).default([]),
});

export const ESTADOS_VINCULO = ['abierto', 'pausa', 'cerrado'] as const;
export type EstadoVinculo = (typeof ESTADOS_VINCULO)[number];

// Una persona importante para ti. En el repo, solo personas inventadas: las reales
// van con nombre ficticio en tu perfil local (DISENO_RELACIONES.md §7).
export const zPersonaPerfil = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  nombre: z.string().min(1),
  rol: z.string().min(1),
  // Año en que se conocen.
  desde: z.number().int().min(1900).max(2100),
  vinculo: z.number().min(0).max(10),
  // Si no se dice, igual al vínculo y marcada sin verificar.
  confianza: z.number().min(0).max(10).optional(),
  estado: z.enum(ESTADOS_VINCULO).default('abierto'),
  // De dónde sale el dato (por ejemplo, "reconstruido del relato, R53").
  origen: z.string().optional(),
});
export type PersonaPerfil = z.infer<typeof zPersonaPerfil>;

export const zPerfil = z.object({
  version: z.literal(1).default(1),
  persona: z.object({
    alias: z.string().default('Tú'),
    edad: z.number().int().min(15).max(99),
    ciudad: z.string(),
    region: z.string(),
    // Mes en que cumples años (1–12). Si no se dice, se cumplen en el mes en que empieza la partida.
    mesCumpleanos: z.number().int().min(1).max(12).optional(),
    hijos: z.number().int().min(0).default(0),
    pareja: z.boolean().default(false),
  }),
  trabajo: z.object({
    profesion: z.string(),
    cargo: z.string().optional(),
    tipoContrato: z.enum(TIPOS_CONTRATO),
    ingresoMensual: zPesos,
    ingresoEs: z.enum(['liquido', 'bruto', 'sin_definir']).default('sin_definir'),
    // Horas de contrato a la semana, más lo que te llevas a la casa.
    horasSemana: z.number().min(0).max(100).default(44),
  }),
  finanzas: z.object({
    // Saldo de la deuda. Con cuota y cuotas restantes el juego calcula la tasa;
    // si falta la tasa y no se puede calcular, usa una de juego (sin_verificar).
    deuda: zPesos.default(0),
    cuotaMensual: zPesos.optional(),
    tasaMensual: z.number().min(0).max(0.2).optional(),
    cuotasRestantes: z.number().int().min(1).optional(),
    ahorros: zPesos.default(0),
    vivienda: z.enum(['arriendo', 'propia', 'familia', 'otra']),
    arriendo: zPesos.optional(),
    otrosGastosMensuales: zPesos.optional(),
  }),
  tiempo: z.object({
    horasMusicaSemana: z.number().min(0).max(80),
    // Horas por noche.
    horasSueno: z.number().min(3).max(12).default(7),
    // Traslados, comidas y tareas de la casa, por semana.
    horasFijas: z.number().min(0).max(100).default(25),
    // Tiempo con amistades, familia o pareja, por semana.
    horasVinculos: z.number().min(0).max(80).default(6),
  }),
  salud: z.object({
    // Cómo se siente la persona hoy: energía, sueño, hábitos. 0–10.
    energia: zNivel.default(5),
  }).prefault({}),
  // Hábitos que hoy sostienes.
  habitos: z.array(zHabitoId).default(['sueno', 'alimentacion']),
  musica: z.object({
    conocimiento: z.partialRecord(zHabilidadId, zNivel).default({}),
    estilos: z.array(z.string()).min(1),
    referentes: z.array(z.string()).default([]),
    // Hacia dónde quieres llevar tu música, en tus palabras (opcional).
    direccion: z.string().optional(),
    // Estilos que estás probando pero que todavía no son tuyos.
    explorando: z.array(z.string()).default([]),
    // Tu setup (DISENO_SETUP.md). `ficha` apunta a datos/equipos/fichas.json; sin `capacidades`, salen del tipo.
    instrumentos: z.array(z.object({
      nombre: z.string(),
      tipo: zTipoEquipo,
      apodo: z.string().optional(),
      ficha: z.string().optional(),
      capacidades: z.array(zCapacidad).optional(),
    })).default([]),
    publicaciones: z.array(zPublicacion).default([]),
    // La conexión con DenaviLab (DISENO_GUSTOS.md): carpetas donde quedan tus .denavi (por defecto, Descargas).
    denavilab: z.object({ carpetas: z.array(z.string()).min(1) }).optional(),
    // Cómo aprendes cada habilidad hoy (a tu pinta si no se dice).
    aprendizaje: z.partialRecord(zHabilidadId, zModoAprendizaje).default({}),
  }),
  personas: z.array(zPersonaPerfil).default([]).refine((xs) => new Set(xs.map((x) => x.id)).size === xs.length, 'Hay ids de personas repetidos.'),
  motivacionInicial: zNivel.default(7),
  vinculosIniciales: zNivel.default(5),
  meta: z.object({
    creado: z.string(),
    fuente: z.literal('jugador').default('jugador'),
  }),
});

export type Perfil = z.infer<typeof zPerfil>;

export function cargarPerfil(ruta: string | URL): Perfil {
  return zPerfil.parse(JSON.parse(readFileSync(ruta, 'utf8')));
}

// ── Derivación de los valores iniciales ─────────────────────────────────────
// La caja no se deriva aquí: sale de los pesos (motor/finanzas.ts).

/** Gasto mensual fijo: arriendo + otros gastos + cuota. */
export function gastoMensual(p: Perfil): number {
  return (p.finanzas.arriendo ?? 0) + (p.finanzas.otrosGastosMensuales ?? 0) + (p.finanzas.deuda > 0 ? (p.finanzas.cuotaMensual ?? 0) : 0);
}

/** Meses de gasto que cubren tus ahorros. */
export function mesesDeColchon(p: Perfil): number | null {
  const g = gastoMensual(p);
  return g > 0 ? p.finanzas.ahorros / g : null;
}

export function oyentesTotales(p: Perfil): number {
  return p.musica.publicaciones.reduce((s, x) => s + x.oyentesMensuales, 0);
}

export function derivarValoresIniciales(p: Perfil, d: Derivacion = zDerivacion.parse(undefined)): Omit<Record<VarId, number>, 'caja'> {
  const oyentes = oyentesTotales(p);
  // Reputación en escala logarítmica: 10 oyentes = 1, 100 = 2, 1.000 = 3…
  const reputacion = Math.min(10, Math.floor(Math.log10(oyentes + 1)));
  const niveles = Object.values(p.musica.conocimiento);
  const domina = niveles.some((n) => n >= d.nivelDominio);
  const publico = p.musica.publicaciones.some((x) => x.canciones > 0);
  const colaboradores = p.musica.publicaciones.reduce((s, x) => s + x.colaboradores.length, 0);
  return {
    trabajo: d.trabajoPorContrato[p.trabajo.tipoContrato],
    salud: p.salud.energia,
    motivacion: p.motivacionInicial,
    vinculos: p.vinculosIniciales,
    reputacion,
    credibilidad: Math.min(10, d.credibilidadBase + (publico ? d.credibilidadSiPublico : 0) + (domina ? d.credibilidadSiDomina : 0)),
    contactos: Math.min(10, d.contactosBase + Math.min(colaboradores, d.contactosMaxPorColaboradores)),
  };
}

export function habilidadesIniciales(p: Perfil): Record<HabilidadId, number> {
  const h = {} as Record<HabilidadId, number>;
  for (const id of HABILIDADES) h[id] = p.musica.conocimiento[id] ?? 0;
  return h;
}
