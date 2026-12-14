// Esquemas del contenido del juego: situaciones, recursos de apoyo y opciones de
// recuperación. Todo esto es FICTICIO (personas, eventos); los datos reales van
// aparte, en datos_reales.sqlite (H2).
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { HABILIDADES, zAptitudId, zCantidadId, zVarId } from '../config/reglas.ts';

const zEfectos = z.partialRecord(zVarId, z.number().int());

// ── Equipos (DISENO_SETUP.md) ───────────────────────────────────────────────
export const CAPACIDADES = ['samplear', 'secuenciar', 'sintetizar', 'teclas', 'cuerdas', 'grabar', 'mezclar', 'monitorear', 'en_vivo', 'amplificar'] as const;
export type Capacidad = (typeof CAPACIDADES)[number];
export const zCapacidad = z.enum(CAPACIDADES);
export const TIPOS_EQUIPO = ['sampler', 'sintetizador', 'teclado', 'controlador', 'guitarra', 'bajo', 'cuerdas', 'bateria', 'voz', 'consola', 'software', 'otro'] as const;
export type TipoEquipo = (typeof TIPOS_EQUIPO)[number];
export const zTipoEquipo = z.enum(TIPOS_EQUIPO);

export const zOpcion = z.object({
  // 'pausa' está reservado para la pausa del juego.
  id: z.string().min(1).refine((x) => x !== 'pausa', { message: "El id 'pausa' está reservado." }),
  texto: z.string().min(1),
  prob: z.number().int().min(1).max(99),
  // Lo que se paga elijas lo que elijas, antes de tirar el dado.
  costo: zEfectos.default({}),
  exito: zEfectos.default({}),
  fracaso: zEfectos.default({}),
  exitoGrande: zEfectos.optional(),
  // Una habilidad o una derivada (sonido, voz) que modifica la probabilidad. DISENO_HORAS_QUE_PESAN.md R2:
  // toda opción la declara; null dice "esta opción no pide oficio" a propósito (un test lo exige).
  habilidad: zAptitudId.nullable().optional().transform((x) => x ?? undefined),
  consecuencia: z.string().optional(),
  // El relato del resultado (pedido del dueño, 2026-12-13): qué pasa si sale bien y si no sale. Se leen en «Qué pasó»,
  // debajo de la consecuencia. El motor no los usa para nada más.
  siSale: z.string().optional(),
  siNoSale: z.string().optional(),
  // Nota del autor (de qué se trata y para qué está): viaja a Twine como /* nota: … */ y vuelve. El motor no la lee.
  nota: z.string().optional(),
  // Pesos (gasto musical) que cuesta, pase lo que pase. Precios de juego hasta tener fuente.
  costoPesos: z.number().int().min(0).optional(),
  // Pesos (ingreso musical) si sale bien.
  ingreso: z.number().int().min(0).optional(),
  // Horas que toma, enteras en la semana en que la eliges; con `semanas`, repartidas en esas semanas (DISENO_SEMANAS.md §2).
  horas: z.number().int().min(0).optional(),
  semanas: z.number().int().min(1).optional(),
  // Estilo de la opción (texto libre): tu afinidad con él la modifica.
  estilo: z.string().optional(),
  // Encargos, clases, producir a otros: premia la identidad versátil.
  versatil: z.boolean().optional(),
  // Si sale bien, abre una fuente de ingreso que se repite (pesos al mes, horas a la semana, meses; sin meses = hasta que la sueltes).
  fuente: z.object({
    id: z.string(), nombre: z.string(), pesosMes: z.number().int().min(0),
    horasSemana: z.number().min(0), meses: z.number().int().min(1).optional(),
  }).optional(),
  // El dado se tira estas semanas después, con la probabilidad del momento en que eliges.
  diferido: z.object({ semanas: z.number().int().min(1) }).optional(),
  formula: z.enum(['fondo', 'playlist']).optional(),
  // Capacidad de equipo que pide (DISENO_SETUP.md §3): sin ella, la opción sale como "pides prestado".
  pide: zCapacidad.optional(),
  // Comprar un equipo del catálogo al elegir la opción (DISENO_SETUP.md §8): el precio se cobra como costo de la opción.
  compra: z.string().optional(),
  // Con `usado`, la compra cobra el precio usado del catálogo.
  usado: z.boolean().optional(),
  // Fuentes de ingreso (por id) que sueltas al elegirla, pase lo que pase (DISENO_RESTORANES.md §4: irse del local).
  suelta: z.array(z.string()).optional(),
  // 'local': se toca con el sonido del lugar, que zumba (DISENO_RESTORANES.md §3): resta mientras no tengas `amplificar`.
  sonido: z.enum(['local']).optional(),
  // Cómo tocas el set (DISENO_SAMPLER_EN_VIVO.md §3b), solo con `pide: "en_vivo"`: tal cual, efectos encima o combinar dos ritmos.
  toque: z.enum(['tal_cual', 'efectos', 'combinar']).optional(),
  // Propone tu semana al elegirla (§3a): deja el plan así; lo cambias en «Mi semana» cuando quieras.
  semana: z.object({
    produccion: z.number().min(0).optional(),
    practica: z.partialRecord(z.enum(HABILIDADES), z.number().min(0)).optional(),
    escucha: z.object({ horas: z.number().min(0).optional(), estilo: z.string().optional() }).optional(),
  }).optional(),
  // Vende un equipo tuyo al elegirla (§4, «dos máquinas»): por id del catálogo o de la ficha; cobra el precio usado.
  vende: z.string().optional(),
  multiplicaOyentes: z.number().min(1).optional(),
  // 'fondo': si sale bien, firmas un convenio con hitos.
  especial: z.enum(['fondo']).optional(),
  // Hitos que marca: al elegirla (pase lo que pase) o solo si sale bien.
  hitos: z.object({
    alElegir: z.array(z.string()).default([]),
    exito: z.array(z.string()).default([]),
  }).prefault({}),
  // Cantidades reales que suma si sale bien (oyentes, canciones).
  cantidades: z.partialRecord(zCantidadId, z.number().int()).default({}),
}).refine((o) => o.fracaso.motivacion === undefined, {
  // Compromiso total: la motivación solo la mueven las reglas de fracaso del motor.
  message: 'El fracaso de una opción no puede tocar la motivación (lo hace el motor).',
  path: ['fracaso', 'motivacion'],
});
export type Opcion = z.infer<typeof zOpcion>;

// Una condición sobre una variable, o sobre tu vínculo con una persona de tu red (por id).
const zCondicion = z.object({
  variable: zVarId.optional(),
  persona: z.string().optional(),
  // Un equipo del catálogo que tienes (DISENO_SETUP.md §8): la situación aparece solo si lo compraste.
  equipo: z.string().optional(),
  // Un hito ya logrado (DISENO_RESTORANES.md §5): la situación aparece solo después de él.
  hito: z.string().optional(),
  // Una fuente de ingreso activa (por id); con `min`, los meses que lleva abierta.
  fuente: z.string().optional(),
  // La semana de la partida (1 = la primera), o el mes (1 = el primero; DISENO_PUBLICO.md §4d, «el primer mes sin
  // historia previa»): con `min`/`max`, desde y hasta cuándo puede aparecer.
  semana: z.literal(true).optional(),
  mes: z.literal(true).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
}).refine((c) => [c.variable, c.persona, c.equipo, c.hito, c.fuente, c.semana, c.mes].filter((x) => x !== undefined).length === 1,
  'Una condición es sobre una variable, una persona, un equipo, un hito, una fuente, la semana o el mes.');

export const zSituacion = z.object({
  id: z.string().min(1),
  // `id`: si la persona es de tu red (perfil), su vínculo modifica las opciones.
  // institucion: no es una persona (un sello, una agencia, tu cuerpo): no entra a tu red.
  persona: z.object({ nombre: z.string(), rol: z.string(), id: z.string().optional(), institucion: z.boolean().optional() }),
  texto: z.string().min(1),
  nota: z.string().optional(),
  peso: z.number().positive().default(1),
  repetible: z.boolean().default(false),
  // Escena (arte/escenas.json) que acompaña a la situación en Twine; se edita desde el .twee.
  escena: z.string().optional(),
  condiciones: z.array(zCondicion).default([]),
  // Etapas de la carrera en que puede aparecer (0 = Maquetas).
  etapaMin: z.number().int().min(0).default(0),
  etapaMax: z.number().int().min(0).default(99),
  // Edad en que puede aparecer (con los años se abren otras puertas).
  edadMin: z.number().int().min(0).optional(),
  edadMax: z.number().int().min(0).optional(),
  // Meses (1–12) en que puede aparecer; vacío = todo el año. Para convocatorias con fecha.
  meses: z.array(z.number().int().min(1).max(12)).default([]),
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
  // Si hay red de personas: el texto con {nombre} de quien te ayuda (abierta, con vínculo alto).
  textoPersona: z.string().optional(),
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

// ── Fragmentos de texto (DISENO_FRAGMENTOS.md): se citan con {frag:id}; texto, nunca reglas ──
export const zFragmento = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/, 'id en minúsculas, números y guiones bajos'),
  texto: z.string().min(1).refine((t) => !t.includes('{frag:'), 'un fragmento no cita otro fragmento'),
  nota: z.string().optional(),
});
export type Fragmento = z.infer<typeof zFragmento>;
export function cargarFragmentos(ruta: string | URL): Fragmento[] {
  const fs = z.object({ _nota: z.string(), fragmentos: z.array(zFragmento) }).parse(JSON.parse(readFileSync(ruta, 'utf8'))).fragmentos;
  const ids = new Set<string>();
  for (const f of fs) { if (ids.has(f.id)) throw new Error(`Fragmento repetido: ${f.id}`); ids.add(f.id); }
  return fs;
}

export function cargarRedes(ruta: string | URL): Redes {
  return zRedes.parse(JSON.parse(readFileSync(ruta, 'utf8')));
}

// ── El acto de crear y la Biblioteca (DISENO_CREAR.md, parte D) ─────────────
export const zAreaRubin = z.object({
  n: z.number().int().min(1).max(78),
  titulo: z.string(),
  pagina: z.number().int(),
  // Paráfrasis propia, nunca texto del libro (DISENO_CREAR.md §1).
  idea: z.string(),
  pregunta: z.string(),
  mecanica: z.string().nullable(),
  // Hechos del año que la traen como reflexión de diciembre.
  cuando: z.array(z.string()),
});
export type AreaRubin = z.infer<typeof zAreaRubin>;
export const zRubin = z.object({ _fuente: z.string(), areas: z.array(zAreaRubin).length(78) });

export const zObra = z.object({
  autor: z.string(), anio: z.number().int(), titulo: z.string(), edicion: z.string(), enlace: z.string().url(),
  idea: z.string(), enElJuego: z.string(),
});
export type Obra = z.infer<typeof zObra>;
export const zBiblioteca = z.object({ _nota: z.string(), obras: z.array(zObra).min(1) });

export const zCarta = z.object({
  id: z.string(), texto: z.string(), inspiracion: z.string(), tecnica: z.string(),
  // Suma a la probabilidad de insistir y a la energía de la canción si sale.
  mod: z.number().int(), energia: z.number().int(),
  pide: zCapacidad.optional(),
});
export type Carta = z.infer<typeof zCarta>;
export const zMazo = z.object({ _nota: z.string(), cartas: z.array(zCarta).min(1) });
export function cargarMazo(ruta: string | URL): Carta[] {
  return zMazo.parse(JSON.parse(readFileSync(ruta, 'utf8'))).cartas;
}

// ── Aprender música de verdad (DISENO_CREAR.md, parte C) ────────────────────
const zGrilla = z.object({ bombo: z.string().length(16), caja: z.string().length(16), hat: z.string().length(16) }).partial();
export const zPregunta = z.object({
  id: z.string(), tema: z.string(), nivel: z.number().int().min(1).max(3), pregunta: z.string(),
  opciones: z.array(z.string()).length(4), correcta: z.number().int().min(0).max(3), explica: z.string(),
  grilla: zGrilla.optional(), enlace: z.string().url().optional(),
});
export type Pregunta = z.infer<typeof zPregunta>;
export const zFicha = z.object({
  estilo: z.string(), alias: z.array(z.string()), linaje: z.string(), rasgos: z.string(),
  bpm: z.tuple([z.number(), z.number()]).nullable(), grilla: zGrilla.nullable(),
  temas: z.array(z.object({ artista: z.string(), tema: z.string(), anio: z.number().int(), nota: z.string().optional() })).length(3),
});
export type Ficha = z.infer<typeof zFicha>;
export const zTarea = z.object({ id: z.string(), habilidad: z.string(), texto: z.string(), pide: zCapacidad.optional() });
export type Tarea = z.infer<typeof zTarea>;
export type Aprender = { preguntas: Pregunta[]; fichas: Ficha[]; tareas: Tarea[] };
export function cargarAprender(dir: string | URL): Aprender {
  const leer = (n: string) => JSON.parse(readFileSync(new URL(n, dir), 'utf8'));
  return {
    preguntas: z.object({ preguntas: z.array(zPregunta).min(1) }).parse(leer('preguntas.json')).preguntas,
    fichas: z.object({ fichas: z.array(zFicha).min(1) }).parse(leer('generos.json')).fichas,
    tareas: z.object({ tareas: z.array(zTarea).min(1) }).parse(leer('tareas.json')).tareas,
  };
}

export const zDatoFicha = z.object({ dato: z.string(), valor: z.string(), fuente: z.string().min(1), estado: z.enum(['verificado', 'sin_verificar', 'conflicto']) });
export const zFichaEquipo = z.object({
  id: z.string(), nombre: z.string(), apodo: z.string(), tipo: zTipoEquipo,
  capacidades: z.array(zCapacidad).min(1),
  datos: z.array(zDatoFicha).min(1),
  documentacion: z.array(z.object({ titulo: z.string(), url: z.string(), oficial: z.boolean() })),
});
export type FichaEquipo = z.infer<typeof zFichaEquipo>;
export const zEquipoCatalogo = z.object({
  id: z.string(), nombre: z.string(), tipo: zTipoEquipo, capacidades: z.array(zCapacidad).min(1),
  // Precios de juego hasta tener fuente (DISENO_SETUP.md §4).
  precioNuevo: z.number().int().min(0), precioUsado: z.number().int().min(0), descripcion: z.string(),
  // Curva de aprendizaje propia (DISENO_SETUP.md §8): sin ella rige la regla general (`equipo.curvaSemanas`).
  aprendizaje: z.object({ curva: z.number().min(0).max(1), semanas: z.number().int().min(1), horasPorNivel: z.number().min(0.5) }).optional(),
  // Cómo se toca (DISENO_SAMPLER_EN_VIVO.md §3c): desde qué dominio le sacas los efectos en vivo (sin esto, la regla general).
  toque: z.object({ efectosDesde: z.number().min(0) }).optional(),
});
export type EquipoCatalogo = z.infer<typeof zEquipoCatalogo>;
export type Equipos = { fichas: FichaEquipo[]; catalogo: EquipoCatalogo[] };
export function cargarEquipos(dir: string | URL): Equipos {
  const leer = (n: string) => JSON.parse(readFileSync(new URL(n, dir), 'utf8'));
  return {
    fichas: z.object({ equipos: z.array(zFichaEquipo).min(1) }).parse(leer('fichas.json')).equipos,
    catalogo: z.object({ precios: z.literal('sin_verificar'), equipos: z.array(zEquipoCatalogo).min(1) }).parse(leer('catalogo.json')).equipos,
  };
}

export function cargarRubin(ruta: string | URL): AreaRubin[] {
  return zRubin.parse(JSON.parse(readFileSync(ruta, 'utf8'))).areas;
}
export function cargarBiblioteca(ruta: string | URL): Obra[] {
  return zBiblioteca.parse(JSON.parse(readFileSync(ruta, 'utf8'))).obras;
}

// ── Sampledelia (DISENO_SAMPLEDELIA.md §3): dónde buscar discos y dónde grabar afuera ──
export const zLugar = z.object({
  id: z.string().min(1), tipo: z.enum(['buscar', 'grabar']), nombre: z.string().min(1), texto: z.string().min(1),
  // Horas de la salida (viaje incluido) y pesos; discos que traes si es de buscar.
  horas: z.number().int().min(0), pesos: z.number().int().min(0).default(0), discos: z.number().int().min(1).optional(),
  // Discos comerciales traen el riesgo diferido del reclamo; una joya tiene energía extra (probabilidad en %).
  comercial: z.boolean().default(false), joya: z.number().int().min(0).max(100).default(0),
  // Pide a alguien cercano (discos prestados, una conversación con permiso).
  prestado: z.boolean().default(false),
  estilos: z.array(z.string().min(1)).min(1),
});
export type Lugar = z.infer<typeof zLugar>;
export function cargarLugares(ruta: string | URL): Lugar[] {
  const ls = z.object({ _nota: z.string(), lugares: z.array(zLugar).min(1) }).parse(JSON.parse(readFileSync(ruta, 'utf8'))).lugares;
  const ids = new Set<string>();
  for (const l of ls) { if (ids.has(l.id)) throw new Error(`Lugar repetido: ${l.id}`); ids.add(l.id); }
  return ls;
}
