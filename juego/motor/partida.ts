// La partida: crear, preparar cada ronda y jugarla. Cada función recibe un estado
// y devuelve uno nuevo; el anterior no se toca.
import { derivarValoresIniciales, habilidadesIniciales, type Perfil } from '../config/perfil.ts';
import { d100, elegirPonderado, semillaDesdeTexto } from './azar.ts';
import {
  aplicarCambio, aplicarEfectos, apoyoDisponible, calcularUmbral, clasificarTirada, esExito,
  inversionMaxima, modificadorHabilidad, modificadorInversion, motivacionPorFracaso,
  probabilidadRiesgo, rachaActiva, reglasDeDificultad, variableEnCero, criticasEnRojo,
} from './reglas.ts';
import type { Estado, Jugada, Modificador, Mundo, OpcionPreparada, SituacionPreparada } from './tipos.ts';
import type { Situacion } from '../datos/esquema.ts';

export const PAUSA = 'pausa';

export function nuevaPartida(perfil: Perfil, semilla: string, m: Mundo): Estado {
  const e: Estado = {
    version: 1,
    semilla,
    perfil,
    ronda: 1,
    vars: derivarValoresIniciales(perfil, m.reglas.derivacion),
    habilidades: habilidadesIniciales(perfil),
    azar: semillaDesdeTexto(semilla),
    fracasosSeguidos: 0,
    cuerda: { usos: {}, activas: [], recuperacionPendiente: [] },
    apoyo: { ultimaRonda: null },
    meta: { rondasCubiertas: 0, lograda: false, rondaLograda: null },
    usadas: [],
    situacion: null,
    fin: null,
    jugadas: [],
    registro: { tiradas: [], cambios: [] },
  };
  return prepararRonda(e, m);
}

function cumpleCondiciones(s: Situacion, e: Estado): boolean {
  return s.condiciones.every((c) =>
    (c.min === undefined || e.vars[c.variable] >= c.min) &&
    (c.max === undefined || e.vars[c.variable] <= c.max));
}

/** Elige la situación de la ronda y arma sus opciones (con recuperación y apoyo si corresponde). */
export function prepararRonda(estado: Estado, m: Mundo): Estado {
  const b = structuredClone(estado);
  const r = m.reglas;
  const validas = m.catalogo.situaciones.filter((s) => cumpleCondiciones(s, b));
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

  if (esExito(res)) {
    b.fracasosSeguidos = 0;
    aplicarEfectos(b, o.exito, `Éxito: ${o.texto}`, r);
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
  const cubre = m.metaCubre?.(b) ?? false;
  b.meta.rondasCubiertas = cubre ? b.meta.rondasCubiertas + 1 : 0;
  if (!b.meta.lograda && b.meta.rondasCubiertas >= r.meta.rondasSeguidas) {
    b.meta.lograda = true;
    b.meta.rondaLograda = b.ronda;
  }
  const cero = variableEnCero(b.vars, r);
  if (cero) {
    b.fin = { tipo: 'game_over', ronda: b.ronda, variable: cero, texto: r.variables[cero].siLlegaACero ?? `${cero} llegó a 0.` };
    b.situacion = null;
    return;
  }
  b.ronda += 1;
}

/** Reconstruye una partida desde la semilla y las jugadas. Debe dar el mismo estado. */
export function reconstruir(perfil: Perfil, semilla: string, jugadas: readonly Jugada[], m: Mundo): Estado {
  let e = nuevaPartida(perfil, semilla, m);
  for (const j of jugadas) e = jugar(e, j, m);
  return e;
}
