// Esquemas del contenido del juego: situaciones, recursos de apoyo y opciones de
// recuperación. Todo esto es FICTICIO (personas, eventos); los datos reales van
// aparte, en datos_reales.sqlite (H2).
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { zHabilidadId, zVarId } from '../config/reglas.ts';

const zEfectos = z.partialRecord(zVarId, z.number().int());

export const zOpcion = z.object({
  id: z.string().min(1),
  texto: z.string().min(1),
  prob: z.number().int().min(1).max(99),
  // Lo que se paga elijas lo que elijas, antes de tirar el dado.
  costo: zEfectos.default({}),
  exito: zEfectos.default({}),
  fracaso: zEfectos.default({}),
  exitoGrande: zEfectos.optional(),
  habilidad: zHabilidadId.optional(),
  consecuencia: z.string().optional(),
}).refine((o) => o.fracaso.motivacion === undefined, {
  // Compromiso total: la motivación solo la mueven las reglas de fracaso del motor.
  message: 'El fracaso de una opción no puede tocar la motivación (lo hace el motor).',
  path: ['fracaso', 'motivacion'],
});
export type Opcion = z.infer<typeof zOpcion>;

const zCondicion = z.object({
  variable: zVarId,
  min: z.number().int().optional(),
  max: z.number().int().optional(),
});

export const zSituacion = z.object({
  id: z.string().min(1),
  persona: z.object({ nombre: z.string(), rol: z.string() }),
  texto: z.string().min(1),
  peso: z.number().positive().default(1),
  repetible: z.boolean().default(false),
  condiciones: z.array(zCondicion).default([]),
  opciones: z.array(zOpcion).length(4),
});
export type Situacion = z.infer<typeof zSituacion>;

export const zCatalogo = z.object({
  nombre: z.string(),
  ficticio: z.literal(true),
  provisional: z.boolean().default(false),
  situaciones: z.array(zSituacion).min(1),
});
export type Catalogo = z.infer<typeof zCatalogo>;

export const zRecuperacion = z.object({
  variable: zVarId,
  texto: z.string(),
  prob: z.number().int().min(1).max(99),
  costo: zEfectos.default({}),
  exito: zEfectos,
  fracaso: zEfectos.default({}),
});

export const zApoyo = z.object({
  id: z.string(),
  texto: z.string(),
  prob: z.number().int().min(1).max(90),
  // Nunca es gratis.
  costo: zEfectos.refine((c) => Object.values(c).some((v) => v < 0), 'Un recurso de apoyo siempre cuesta algo.'),
  exito: zEfectos,
  fracaso: zEfectos.default({}),
});

export const zRedes = z.object({
  ficticio: z.literal(true),
  recuperacion: z.array(zRecuperacion),
  apoyo: z.array(zApoyo).min(1),
});
export type Redes = z.infer<typeof zRedes>;
export type Recuperacion = z.infer<typeof zRecuperacion>;
export type Apoyo = z.infer<typeof zApoyo>;

export function cargarCatalogo(ruta: string | URL): Catalogo {
  return zCatalogo.parse(JSON.parse(readFileSync(ruta, 'utf8')));
}

export function cargarRedes(ruta: string | URL): Redes {
  return zRedes.parse(JSON.parse(readFileSync(ruta, 'utf8')));
}
