// La partida: crear, preparar cada ronda y jugarla. Cada función recibe un estado
// y devuelve uno nuevo; el anterior no se toca.
import { derivarValoresIniciales, habilidadesIniciales, oyentesTotales, type Perfil } from '../config/perfil.ts';
import type { CantidadId, Reglas } from '../config/reglas.ts';
import { periodoDeRonda, tocaRenovacion } from './calendario.ts';
import { d100, elegirPonderado, semillaDesdeTexto } from './azar.ts';
import {
  aplicarCambio, aplicarEfectos, apoyoDisponible, calcularUmbral, clasificarTirada, esExito,
  inversionMaxima, modificadorHabilidad, modificadorInversion, motivacionPorFracaso,
  probabilidadRiesgo, rachaActiva, reglasDeDificultad, variableEnCero, criticasEnRojo,
} from './reglas.ts';
import type { Estado, Evento, Jugada, Modificador, Mundo, OpcionPreparada, SituacionPreparada } from './tipos.ts';
import type { Situacion } from '../datos/esquema.ts';

export const PAUSA = 'pausa';

function cantidadesIniciales(p: Perfil): Record<CantidadId, number> {
  return {
    oyentes: oyentesTotales(p),
    cancionesPublicadas: p.musica.publicaciones.reduce((s, x) => s + x.canciones, 0),
    cancionesTerminadas: 0,
  };
}

export function nuevaPartida(perfil: Perfil, semilla: string, m: Mundo): Estado {
  const vars = derivarValoresIniciales(perfil, m.reglas.derivacion);
  const habilidades = habilidadesIniciales(perfil);
  const cantidades = cantidadesIniciales(perfil);
  const e: Estado = {
    version: 1,
    semilla,
    perfil,
    ronda: 1,
    vars,
    habilidades,
    cantidades,
    etapa: 0,
    hitos: {},
    inicio: structuredClone({ vars, habilidades, cantidades }),
    azar: semillaDesdeTexto(semilla),
    fracasosSeguidos: 0,
    cuerda: { usos: {}, activas: [], recuperacionPendiente: [] },
    apoyo: { ultimaRonda: null },
    meta: { rondasCubiertas: 0, lograda: false, rondaLograda: null },
    usadas: [],
    situacion: null,
    fin: null,
    jugadas: [],
    registro: { tiradas: [], cambios: [], eventos: [] },
  };
  // Lo que ya traías antes de empezar cuenta como hito, pero sin sumar reputación:
  // la reputación inicial ya sale de tus oyentes.
  if (cantidades.cancionesPublicadas > 0) marcarHito(e, 'primer_tema_publicado', m.reglas, false);
  revisarUmbrales(e, m.reglas, false);
  avanzarEtapas(e, m.reglas);
  return prepararRonda(e, m);
}

function cumpleCondiciones(s: Situacion, e: Estado, r: Reglas): boolean {
  if (e.etapa < s.etapaMin || e.etapa > s.etapaMax) return false;
  if (s.meses.length > 0 && !periodoDeRonda(e.ronda, r).meses.some((x) => s.meses.includes(x))) return false;
  return s.condiciones.every((c) =>
    (c.min === undefined || e.vars[c.variable] >= c.min) &&
    (c.max === undefined || e.vars[c.variable] <= c.max));
}

/** Elige la situación de la ronda y arma sus opciones (con recuperación y apoyo si corresponde). */
export function prepararRonda(estado: Estado, m: Mundo): Estado {
  const b = structuredClone(estado);
  const r = m.reglas;
  const validas = m.catalogo.situaciones.filter((s) => cumpleCondiciones(s, b, r));
  let candidatas = validas.filter((s) => s.repetible || !b.usadas.includes(s.id));
  if (candidatas.length === 0) candidatas = validas.length > 0 ? validas : m.catalogo.situaciones;
  const eleccion = elegirPonderado(b.azar, candidatas.map((s) => s.peso));
  b.azar = eleccion.estado;
  const s = candidatas[eleccion.indice]!;
  b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: 'situación', elegido: s.id });
  if (!b.usadas.includes(s.id)) b.usadas.push(s.id);

  const opciones: OpcionPreparada[] = s.opciones.map((o) => ({ ...o, origen: 'situacion' as const }));

  // Recuperación: la ronda siguiente a quedar en la cuerda trae una opción de ≥55%.
  for (const v of b.cuerda.recuperacionPendiente) {
    const def = m.redes.recuperacion.find((x) => x.variable === v);
    if (!def) continue;
    opciones.push({
      id: `recuperar_${v}`, texto: def.texto, prob: Math.max(def.prob, r.cuerda.probRecuperacionMin),
      costo: def.costo, exito: def.exito, fracaso: def.fracaso, origen: 'recuperacion',
    });
  }
  b.cuerda.recuperacionPendiente = [];

  if (apoyoDisponible(b, r)) {
    const a = elegirPonderado(b.azar, m.redes.apoyo.map(() => 1));
    b.azar = a.estado;
    const ap = m.redes.apoyo[a.indice]!;
    b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: 'recurso de apoyo', elegido: ap.id });
    opciones.push({
      id: `apoyo_${ap.id}`, texto: ap.texto, prob: ap.prob, costo: ap.costo,
      exito: ap.exito, fracaso: ap.fracaso, origen: 'apoyo',
    });
  }

  const sit: SituacionPreparada = { id: s.id, persona: s.persona, texto: s.texto, opciones };
  b.situacion = sit;
  return b;
}

/** Modificadores visibles que tendría una opción (sin tirar el dado). */
export function modificadoresDe(e: Estado, o: OpcionPreparada, inversion: number, m: Mundo): Modificador[] {
  const r = m.reglas;
  const mods: Modificador[] = [];
  if (rachaActiva(e.fracasosSeguidos, r)) {
    mods.push({ causa: `Racha de ${e.fracasosSeguidos} fracasos seguidos`, valor: reglasDeDificultad(r).penalizacionRacha });
  }
  if (o.habilidad) {
    const v = modificadorHabilidad(e.habilidades[o.habilidad], r);
    if (v !== 0) mods.push({ causa: `Tu nivel de ${o.habilidad} (${e.habilidades[o.habilidad]})`, valor: v });
  }
  if (inversion > 0) mods.push({ causa: `Inversión personal (${inversion})`, valor: modificadorInversion(inversion, r) });
  return mods;
}

/** Probabilidad real de éxito que se le muestra al jugador. */
export function probabilidadMostrada(e: Estado, o: OpcionPreparada, inversion: number, m: Mundo): number {
  return calcularUmbral(o.prob, modificadoresDe(e, o, inversion, m), m.reglas);
}

export class JugadaInvalida extends Error {}

/** Juega la ronda: resuelve la elección, el evento de riesgo y el cierre. */
export function jugar(estado: Estado, jugada: Jugada, m: Mundo): Estado {
  const r = m.reglas;
  if (estado.fin) throw new JugadaInvalida('La partida terminó.');
  if (!estado.situacion) throw new JugadaInvalida('No hay situación preparada.');
  const b = structuredClone(estado);
  b.jugadas.push({ ...jugada });

  if (jugada.opcion === PAUSA) {
    if (jugada.inversion !== 0) throw new JugadaInvalida('En la pausa no se invierte.');
    aplicarEfectos(b, r.pausa.efectos, 'Pausa: te tomas el trimestre con calma', r);
  } else {
    const o = b.situacion!.opciones.find((x) => x.id === jugada.opcion);
    if (!o) throw new JugadaInvalida(`No existe la opción "${jugada.opcion}".`);
    const max = inversionMaxima(b.vars, r, o.costo);
    if (!Number.isInteger(jugada.inversion) || jugada.inversion < 0 || jugada.inversion > max) {
      throw new JugadaInvalida(`Inversión fuera de rango (máximo ${max} para esta opción).`);
    }
    resolverOpcion(b, o, jugada.inversion, m);
  }

  eventoDeRiesgo(b, m);
  cerrarRonda(b, m);
  return b.fin ? b : prepararRonda(b, m);
}

function resolverOpcion(b: Estado, o: OpcionPreparada, inversion: number, m: Mundo): void {
  const r = m.reglas;
  const mods = modificadoresDe(b, o, inversion, m); // se calculan antes de pagar costos
  if (inversion > 0) aplicarCambio(b, r.inversion.variable, -inversion, 'Inversión personal', r);
  aplicarEfectos(b, o.costo, `Costo: ${o.texto}`, r);

  const umbral = calcularUmbral(o.prob, mods, r);
  const tirada = (m.d100 ?? d100)(b.azar);
  b.azar = tirada.estado;
  const res = clasificarTirada(tirada.valor, umbral, r);
  b.registro.tiradas.push({
    ronda: b.ronda, tipo: 'opcion', etiqueta: o.id, umbralBase: o.prob,
    modificadores: mods, umbral, dado: tirada.valor, resultado: res,
  });

  for (const h of o.hitos?.alElegir ?? []) marcarHito(b, h, r);
  if (esExito(res)) {
    b.fracasosSeguidos = 0;
    aplicarEfectos(b, o.exito, `Éxito: ${o.texto}`, r);
    for (const [k, v] of Object.entries(o.cantidades ?? {})) {
      b.cantidades[k as CantidadId] = Math.max(0, b.cantidades[k as CantidadId] + (v ?? 0));
    }
    for (const h of o.hitos?.exito ?? []) marcarHito(b, h, r);
    if (res === 'exito_grande') aplicarEfectos(b, o.exitoGrande ?? r.exitoGrandeExtra, 'Éxito grande', r);
  } else {
    b.fracasosSeguidos += 1;
    aplicarEfectos(b, o.fracaso, `Fracaso: ${o.texto}`, r);
    if (res === 'fracaso_grande') {
      aplicarEfectos(b, r.fracasoGrande, 'Fracaso grande', r);
    } else {
      const dm = motivacionPorFracaso(res, b.fracasosSeguidos, r);
      if (dm !== 0) aplicarCambio(b, 'motivacion', dm, `${b.fracasosSeguidos} fracasos seguidos`, r);
    }
  }
  if (o.origen === 'apoyo') b.apoyo.ultimaRonda = b.ronda;
}

function eventoDeRiesgo(b: Estado, m: Mundo): void {
  const r = m.reglas;
  const rojas = criticasEnRojo(b.vars, r);
  const prob = probabilidadRiesgo(b.vars, r);
  const t = (m.d100 ?? d100)(b.azar);
  b.azar = t.estado;
  const mods: Modificador[] = rojas.length > 0
    ? [{ causa: `Variables críticas en rojo: ${rojas.join(', ')}`, valor: prob - r.riesgo.base }]
    : [];
  const hay = t.valor <= prob;
  b.registro.tiradas.push({
    ronda: b.ronda, tipo: 'riesgo', etiqueta: 'evento de riesgo', umbral: prob,
    modificadores: mods, dado: t.valor, resultado: hay ? 'evento' : 'sin_evento',
  });
  if (!hay) return;
  const blanco = elegirPonderado(b.azar, r.riesgo.blancos.map((x) => x.peso));
  b.azar = blanco.estado;
  const def = r.riesgo.blancos[blanco.indice]!;
  b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: 'blanco del riesgo', elegido: def.variable });
  aplicarCambio(b, def.variable, r.riesgo.magnitud, `Evento de riesgo: ${def.causa}`, r);
}

function cerrarRonda(b: Estado, m: Mundo): void {
  const r = m.reglas;
  revisarUmbrales(b, r);
  if (tocaRenovacion(b.ronda, r) && r.renovacion.aplicaA.includes(b.perfil.trabajo.tipoContrato)) {
    renovarContrato(b, m);
  }
  const cubre = m.metaCubre?.(b) ?? false;
  b.meta.rondasCubiertas = cubre ? b.meta.rondasCubiertas + 1 : 0;
  if (!b.meta.lograda && b.meta.rondasCubiertas >= r.meta.rondasSeguidas) {
    b.meta.lograda = true;
    b.meta.rondaLograda = b.ronda;
    anotar(b, 'meta', 'vivir_de_la_musica', 'Tus ingresos musicales cubrieron tu costo de vida durante un año.');
    b.etapa = r.etapas.length - 1;
  }
  avanzarEtapas(b, r);
  const cero = variableEnCero(b.vars, r);
  if (cero) {
    const final = r.finales.game_over[cero] ?? 'Game Over';
    const texto = r.variables[cero].siLlegaACero ?? `${cero} llegó a 0.`;
    b.fin = { tipo: 'game_over', ronda: b.ronda, variable: cero, final, texto };
    anotar(b, 'final', final, texto);
    b.situacion = null;
    return;
  }
  b.ronda += 1;
}

function anotar(b: Estado, tipo: Evento['tipo'], id: string, texto: string): void {
  b.registro.eventos.push({ ronda: b.ronda, tipo, id, texto });
}

/** Marca un hito (una sola vez). Por defecto suma reputación: la reputación sube solo con hitos. */
export function marcarHito(b: Estado, id: string, r: Reglas, sumaReputacion = true): void {
  if (id in b.hitos) return;
  const def = r.hitos.find((h) => h.id === id);
  if (!def) throw new Error(`Hito desconocido: ${id}`);
  b.hitos[id] = b.ronda === 1 && !sumaReputacion ? 0 : b.ronda;
  anotar(b, 'hito', id, def.nombre);
  if (sumaReputacion && r.reputacionPorHito !== 0) {
    aplicarCambio(b, 'reputacion', r.reputacionPorHito, `Hito: ${def.nombre}`, r);
  }
}

/** Hitos de umbral: se cumplen solos al llegar a la cantidad. */
export function revisarUmbrales(b: Estado, r: Reglas, sumaReputacion = true): void {
  for (const h of r.hitos) {
    if (h.tipo !== 'umbral' || !h.cantidad || h.min === undefined) continue;
    if (b.cantidades[h.cantidad] >= h.min) marcarHito(b, h.id, r, sumaReputacion);
  }
}

/** Pasa de etapa mientras se cumplan los hitos requeridos de la etapa actual. */
export function avanzarEtapas(b: Estado, r: Reglas): void {
  while (b.etapa < r.etapas.length - 2) {
    const et = r.etapas[b.etapa]!;
    const logrados = et.hitos.filter((h) => h in b.hitos).length;
    if (logrados < et.requeridos) return;
    b.etapa += 1;
    anotar(b, 'etapa', String(b.etapa), `Nueva etapa: ${r.etapas[b.etapa]!.nombre}`);
  }
}

/** Renovación anual del contrato: un d100 propio, modificado por trabajo y salud. */
function renovarContrato(b: Estado, m: Mundo): void {
  const r = m.reglas;
  const rn = r.renovacion;
  const mods: Modificador[] = [];
  const mt = Math.round((b.vars.trabajo - 5) * rn.porNivelTrabajo);
  const ms = Math.round((b.vars.salud - 5) * rn.porNivelSalud);
  if (mt !== 0) mods.push({ causa: `Tu trabajo (${b.vars.trabajo})`, valor: mt });
  if (ms !== 0) mods.push({ causa: `Tu salud (${b.vars.salud})`, valor: ms });
  const umbral = calcularUmbral(rn.base, mods, r);
  const t = (m.d100 ?? d100)(b.azar);
  b.azar = t.estado;
  const res = clasificarTirada(t.valor, umbral, r);
  b.registro.tiradas.push({
    ronda: b.ronda, tipo: 'renovacion', etiqueta: 'renovación de contrato', umbralBase: rn.base,
    modificadores: mods, umbral, dado: t.valor, resultado: res,
  });
  const anio = periodoDeRonda(b.ronda + 1, r).anio;
  if (esExito(res)) {
    aplicarEfectos(b, rn.exito, `Te renovaron el contrato (${anio})`, r);
    anotar(b, 'renovacion', 'renovado', `Te renovaron el contrato para ${anio}.`);
  } else {
    aplicarEfectos(b, rn.fracaso, `No te renovaron el contrato (${anio})`, r);
    anotar(b, 'renovacion', 'no_renovado', `No te renovaron el contrato para ${anio}. Quedas buscando trabajo.`);
    // La ronda siguiente trae la opción de buscar trabajo (recuperación de 55% o más).
    if (!b.cuerda.recuperacionPendiente.includes('trabajo')) b.cuerda.recuperacionPendiente.push('trabajo');
  }
}

/** Cerrar la partida por decisión propia. No es una derrota. */
export function cerrarPartida(estado: Estado, m: Mundo): Estado {
  if (estado.fin) throw new JugadaInvalida('La partida ya terminó.');
  const r = m.reglas;
  const b = structuredClone(estado);
  const sana = b.vars.motivacion >= r.finales.umbralSano && b.vars.salud >= r.finales.umbralSano;
  const final = b.meta.lograda ? r.finales.metaLograda : sana ? r.finales.cierreSano : r.finales.cierre;
  const texto = b.meta.lograda
    ? 'Cerraste la partida después de vivir de la música.'
    : sana
      ? 'Elegiste la música como parte de tu vida, no como tu sustento. No es una derrota.'
      : 'Te bajaste antes de que el costo fuera mayor.';
  b.fin = { tipo: 'cierre', ronda: b.ronda, final, texto };
  b.situacion = null;
  anotar(b, 'final', final, texto);
  return b;
}

/** Reconstruye una partida desde la semilla y las jugadas. Debe dar el mismo estado. */
export function reconstruir(perfil: Perfil, semilla: string, jugadas: readonly Jugada[], m: Mundo): Estado {
  let e = nuevaPartida(perfil, semilla, m);
  for (const j of jugadas) e = jugar(e, j, m);
  return e;
}
