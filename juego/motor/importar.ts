// Importador de una partida jugada a mano (DISENO_IMPORTADOR.md): lee un snapshot
// (estado al cierre de una ronda) y arma el estado de la ronda siguiente. El snapshot
// del jugador vive solo en partidas/*.snapshot.local.json, que git ignora.
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { zPersonaPerfil, type Perfil } from '../config/perfil.ts';
import { HABILIDADES, VARIABLES, zCantidadId, zHabilidadId, zVarId, type Reglas } from '../config/reglas.ts';
import { periodoDeRonda, rondaDesdeFecha } from './calendario.ts';
import { cajaDerivada } from './finanzas.ts';
import { zPlan } from './horas.ts';
import { avanzarEtapas, jugar, nuevaPartida, prepararRonda, revisarUmbrales } from './partida.ts';
import { personasIniciales, sincronizarVinculos } from './vinculos.ts';
import type { Estado, Evento, Jugada, Mundo, Plan } from './tipos.ts';

const zResultado = z.enum(['exito_grande', 'exito', 'fracaso', 'fracaso_grande', 'pausa']);

export const zSnapshot = z.object({
  version: z.literal(1).default(1),
  nombre: z.string(),
  // Trimestre de cierre del snapshot (la partida a mano iba por trimestres): la partida sigue la semana siguiente
  // (trimestre n → semanas 13n−12 a 13n; DISENO_SEMANAS.md §8.10).
  ronda: z.number().int().min(1),
  origen: z.string(),
  ficticio: z.literal(true),
  vars: z.partialRecord(zVarId, z.number().min(0).max(10)),
  pesos: z.number(),
  deudas: z.array(z.object({ nombre: z.string(), saldo: z.number().min(0), cuota: z.number().min(0), tasaMensual: z.number().min(0).optional() })).default([]),
  // La ficción puede tener su propio sueldo y gastos; si no, salen del perfil.
  finanzas: z.object({ sueldo: z.number().min(0).optional(), arriendo: z.number().min(0).optional(), otros: z.number().min(0).optional() }).prefault({}),
  habilidades: z.partialRecord(zHabilidadId, z.number().min(0).max(10)).default({}),
  cantidades: z.partialRecord(zCantidadId, z.number().int().min(0)).default({}),
  plan: z.record(z.string(), z.unknown()).default({}),
  hitos: z.array(z.object({ id: z.string(), ronda: z.number().int().min(0).optional() })).default([]),
  cuerdaUsos: z.partialRecord(zVarId, z.number().int().min(0)).default({}),
  carrera: z.object({
    penalizacionFondo: z.number().default(0),
    // Ventanas de convocatorias que se cerraron sin postular (DISENO_CONVOCATORIAS.md, parte C).
    ventanasPerdidas: z.number().int().min(0).default(0),
    ultimaPublicacion: z.number().int().optional(),
    fuentes: z.array(z.object({
      id: z.string(), nombre: z.string(), pesosMes: z.number().min(0), horasSemana: z.number().min(0), rondas: z.number().int().min(1).optional(),
    })).default([]),
  }).prefault({}),
  estilos: z.array(z.object({ nombre: z.string(), afinidad: z.number().min(0).max(10), tuyo: z.boolean().default(true) })).default([]),
  rumbo: z.string().optional(),
  personas: z.array(zPersonaPerfil.extend({
    nota: z.string().optional(),
    // Personas con iniciativa (DISENO_PERSONAS_INICIATIVA.md).
    postergaciones: z.number().int().min(0).optional(),
    sinResponder: z.number().int().min(0).optional(),
    invitacion: z.string().optional(),
  })).default([]),
  notas: z.array(z.object({ texto: z.string(), origen: z.string() })).default([]),
  historial: z.object({
    tiradas: z.array(z.object({
      ronda: z.number().int().min(1), texto: z.string(),
      dado: z.number().int().min(1).max(100).optional(), umbral: z.number().int().optional(), resultado: zResultado.optional(),
    })).default([]),
    renovaciones: z.array(z.object({ anio: z.number().int(), dado: z.number().int().min(1).max(100).optional(), renovado: z.boolean().default(true) })).default([]),
    eventos: z.array(z.object({ ronda: z.number().int().min(0), texto: z.string() })).default([]),
    // Tramos de rondas sin detalle (por ejemplo, 1–15 y 50–53).
    desconocidas: z.array(z.tuple([z.number().int(), z.number().int()])).default([]),
  }).prefault({}),
  sinVerificar: z.array(z.string()).default([]),
});
export type Snapshot = z.infer<typeof zSnapshot>;

export function cargarSnapshot(ruta: string | URL): Snapshot {
  return zSnapshot.parse(JSON.parse(readFileSync(ruta, 'utf8')));
}

const NOMBRE_RESULTADO = { exito_grande: 'gran éxito', exito: 'éxito', fracaso: 'fracaso', fracaso_grande: 'gran fracaso', pausa: 'pausa' } as const;

/** Arma el estado de la ronda siguiente al snapshot, con tu perfil y una semilla nueva. */
export function importarPartida(perfil: Perfil, snap: Snapshot, semilla: string, m: Mundo): Estado {
  const r = m.reglas;
  // La base: tu perfil, con las personas de la partida (no las del perfil: son otra época).
  const base = nuevaPartida({ ...perfil, personas: snap.personas.map(({ nota: _n, postergaciones: _p, sinResponder: _s, invitacion: _i, ...p }) => p) }, semilla, m);
  const b = structuredClone(base);
  // El snapshot cuenta trimestres; el motor, semanas: el trimestre n cerró en la semana 13n.
  const semana = (t: number) => (t <= 0 ? t : 13 * t - 12);
  const ronda = 13 * snap.ronda;
  b.ronda = ronda + 1;
  b.registro = { tiradas: [], cambios: [], eventos: [], pesos: [] };
  b.usadas = [];
  b.jugadas = [];

  // Variables (la caja sale de los pesos).
  for (const v of VARIABLES) if (v !== 'caja' && snap.vars[v] !== undefined) b.vars[v] = snap.vars[v]!;
  for (const h of HABILIDADES) if (snap.habilidades[h] !== undefined) b.habilidades[h] = snap.habilidades[h]!;
  for (const h of HABILIDADES) b.aprendizaje.piso[h] = Math.floor(b.habilidades[h]);
  b.aprendizaje.ultimaPractica = Object.fromEntries(HABILIDADES.map((h) => [h, ronda]));
  b.cantidades = { ...b.cantidades, ...snap.cantidades };

  // Pesos.
  const f = b.finanzas;
  f.pesos = snap.pesos;
  f.deudas = snap.deudas.map((d, i) => ({
    id: `deuda_${i + 1}`, nombre: d.nombre, saldo: d.saldo, cuota: d.cuota,
    tasaMensual: d.tasaMensual ?? r.finanzas.tasaDeudaPorDefecto, tasaSinVerificar: d.tasaMensual === undefined,
  }));
  if (snap.finanzas.sueldo !== undefined) f.sueldo = snap.finanzas.sueldo;
  if (snap.finanzas.arriendo !== undefined) f.arriendo = snap.finanzas.arriendo;
  if (snap.finanzas.otros !== undefined) f.otros = snap.finanzas.otros;
  f.flujo = 0;
  f.historial = [];
  f.mes = { pesosInicio: f.pesos, ingresoMusical: 0, gastoMusical: 0 };
  f.semana = { horasOpcion: 0 };
  f.horasPorVenir = [];
  b.vars.caja = cajaDerivada(f, r);

  // Plan de la semana.
  b.plan = zPlan.parse({ ...b.plan, ...snap.plan }) as Plan;

  // Hitos y etapa.
  b.hitos = {};
  for (const h of snap.hitos) {
    if (!r.hitos.some((x) => x.id === h.id)) throw new Error(`Hito desconocido en el snapshot: ${h.id}`);
    b.hitos[h.id] = semana(h.ronda ?? 0);
  }
  revisarUmbrales(b, r, false, true);
  b.etapa = 0;
  avanzarEtapas(b, r);
  b.registro.eventos = []; // los avances de etapa del cálculo no son eventos de esta partida

  b.cuerda = { usos: { ...snap.cuerdaUsos }, activas: [], recuperacionPendiente: [] };
  b.fracasosSeguidos = 0;
  b.impulso = {};

  // Carrera.
  const c = b.carrera;
  c.oyentesMax = b.cantidades.oyentes;
  c.ultimaPublicacion = snap.carrera.ultimaPublicacion !== undefined ? semana(snap.carrera.ultimaPublicacion) : ronda;
  c.penalizacionFondo = snap.carrera.penalizacionFondo;
  c.ventanasPerdidas = snap.carrera.ventanasPerdidas;
  c.fuentes = snap.carrera.fuentes.map(({ rondas, ...x }) => ({ ...x, desde: ronda, restantes: rondas !== undefined ? rondas * 3 : null, ...(rondas !== undefined ? { meses: rondas * 3 } : {}) }));

  // Dirección musical: la foto del inicio (tu perfil) queda en el historial, y se agrega la de hoy.
  if (snap.estilos.length) {
    b.direccion.estilos = snap.estilos.map((x) => ({ nombre: x.nombre, afinidad: x.afinidad, desde: 0, ultima: ronda, tuyo: x.tuyo }));
    b.direccion.historial.push({ ronda, estilos: snap.estilos.map((x) => ({ nombre: x.nombre, afinidad: x.afinidad })), rumbo: snap.rumbo ?? null });
  }
  if (snap.rumbo) b.direccion.rumbo = snap.rumbo;

  // Tu gente.
  b.personas = personasIniciales({ personas: snap.personas } as Perfil).map((p) => ({ ...p, ultimoContacto: ronda, ...(p.origen ? {} : { origen: snap.origen }) }));
  for (const sp of snap.personas) {
    const p = b.personas.find((x) => x.id === sp.id)!;
    if (sp.nota) p.historia.push({ ronda, texto: sp.nota });
    if (sp.postergaciones) { p.postergaciones = sp.postergaciones; p.postergacionesTotal = sp.postergaciones; }
    if (sp.sinResponder) p.sinResponder = sp.sinResponder;
    if (sp.invitacion) p.espera = { tipo: 'invitacion', texto: sp.invitacion, desde: ronda };
  }
  b.plan.cuidar = b.plan.cuidar.filter((id) => b.personas.some((x) => x.id === id && x.estado === 'abierto'));
  if (b.plan.cuidar.length === 0) {
    b.plan.cuidar = [...b.personas].filter((x) => x.estado === 'abierto').sort((a, z2) => z2.vinculo - a.vinculo).slice(0, r.vinculos.maxCuidar).map((x) => x.id);
  }
  sincronizarVinculos(b, 'Tu gente al importar la partida', r);
  b.registro.cambios = [];

  // La historia conocida, como eventos.
  const ev: Evento[] = [];
  for (const [a, z2] of snap.historial.desconocidas) ev.push({ ronda: semana(a), tipo: 'historia', id: 'desconocido', texto: `Trimestres ${a} a ${z2}: detalle desconocido.` });
  for (const t of snap.historial.tiradas) {
    const dado = t.dado !== undefined ? ` · dado ${t.dado}${t.umbral !== undefined ? ` contra ${t.umbral}` : ''}` : '';
    const res = t.resultado ? `: ${NOMBRE_RESULTADO[t.resultado]}` : '';
    ev.push({ ronda: semana(t.ronda), tipo: 'historia', id: 'tirada', texto: `${t.texto}${dado}${res}` });
  }
  for (const x of snap.historial.eventos) ev.push({ ronda: semana(x.ronda), tipo: 'historia', id: 'evento', texto: x.texto });
  for (const rv of snap.historial.renovaciones) {
    const rr = rondaDeRenovacion(rv.anio, r);
    ev.push({ ronda: rr, tipo: 'renovacion', id: rv.renovado ? 'renovado' : 'no_renovado', texto: `${rv.renovado ? 'Te renovaron' : 'No te renovaron'} el contrato para ${rv.anio}${rv.dado !== undefined ? ` (dado ${rv.dado})` : ''}.` });
  }
  for (const [id, rh] of Object.entries(b.hitos)) {
    ev.push({ ronda: rh, tipo: 'hito', id, texto: r.hitos.find((h) => h.id === id)!.nombre });
  }
  ev.sort((a, z2) => a.ronda - z2.ronda);
  ev.push({ ronda, tipo: 'historia', id: 'importado', texto: `Partida importada al cierre de la ${periodoDeRonda(ronda, r).texto} (${snap.origen}). Desde aquí, todo queda registrado.` });
  b.registro.eventos = ev;

  b.inicio = { ...b.inicio, pesos: base.inicio.pesos, deuda: base.inicio.deuda };
  b.importado = { ronda, origen: snap.origen, notas: snap.notas, sinVerificar: snap.sinVerificar };
  return prepararRonda(b, m);
}

/** La semana al cierre de la cual se tiró la renovación «para ese año»: la anterior a la primera semana de su diciembre, como en el juego. */
function rondaDeRenovacion(anio: number, r: Reglas): number {
  if (anio < periodoDeRonda(1, r).anio) return 0;
  return Math.max(0, rondaDesdeFecha(anio, r.renovacion.mes, 1, r) - 1);
}

/** Reconstruye una partida importada desde su snapshot, la semilla y las jugadas. Debe dar el mismo estado. */
export function reconstruirImportada(perfil: Perfil, snap: Snapshot, semilla: string, jugadas: readonly Jugada[], m: Mundo): Estado {
  let e = importarPartida(perfil, snap, semilla, m);
  for (const j of jugadas) e = jugar(e, j, m);
  return e;
}
