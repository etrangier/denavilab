// La partida: crear, preparar cada ronda y jugarla. Cada función recibe un estado
// y devuelve uno nuevo; el anterior no se toca.
import { derivarValoresIniciales, habilidadesIniciales, oyentesTotales, type Perfil } from '../config/perfil.ts';
import { NOMBRE_APTITUD, APTITUDES_CARRERA, type AptitudId, type CantidadId, type Efectos, type Reglas } from '../config/reglas.ts';
import { edadEnRonda, periodoDeRonda, tocaRenovacion } from './calendario.ts';
import { d100, elegirPonderado, semillaDesdeTexto } from './azar.ts';
import {
  aplicarCambio, aplicarEfectos, apoyoDisponible, calcularUmbral, clasificarTirada, esExito,
  modificadorHabilidad, modificadorInversion, motivacionPorFracaso,
  probabilidadRiesgo, rachaActiva, reglasDeDificultad, variableEnCero, criticasEnRojo,
} from './reglas.ts';
import {
  cajaDerivada, deudaTotal, finanzasIniciales, flujoDelTrimestre, gastarEnMusica, gastoMensual,
  ingresarDeMusica, inversionMaxima, liquidarTrimestre, metaCubrePorDefecto, pesosPorPuntoInversion,
  sincronizarCaja, streamingTrimestre,
} from './finanzas.ts';
import {
  aprendizajeInicial, costoClases, descanso, efectosDeHabitos, efectosDelTiempo, frutosDelTrimestre,
  nivelDe, planInicial, practicar, riesgoDeInvierno, zPlan,
} from './horas.ts';
import { direccionInicial, evolucionar, modificadoresDeEstilo, tocarEstilo } from './direccion.ts';
import { contarMaquetas, gustosIniciales, pesoConGustos } from './gustos.ts';
import { buscadorDe, conFragmentos } from './texto.ts';
import { averias, comprar, conPrestado, conTuEquipo, EquipoInvalido, equipoDelAnio, equipoInicial, modificadoresDePreparacion, modificadoresDeToque, usarEquipo, vender, venderPorCatalogo } from './equipo.ts';
import { cerrarEstudio, estudioInicial, modificadoresDeEstudio, prepararEstudio, responderEstudio } from './estudio.ts';
import { alResolverCrear, cajon, distraccion, resistencia, crearDelAnio, crearInicial, envejecerVasija, juntarSemillas, opcionesDeAtasco, producirCanciones, reflexionDelAnio } from './crear.ts';
import {
  abrirFuente, carreraInicial, cobrarDistribucion, cobrarFuentes, cumplirHitoConvenio, diferir,
  firmarConvenio, modificadoresDeFormula, olvidoDeOyentes, olvidoDeReputacion, opcionDeConvenio, perderFuente, publicar,
  resolverPendientes, revisarConvenio, riesgoParaFuentes, soltarFuentes,
} from './carrera.ts';
import {
  apoyoConPersona, cercanas, cerrarAnioVida, modificadoresDeRed, probRedTeCuida, cierreDeVinculos, conRed, crecimientoInicial, cumpleCondicionPersona, diarioDelCierre,
  factorAfinidad, fracasoGrandeCon, modificadoresDePersona, opcionesDeCuidado, pagarCuidado, personaDeApoyo,
  alElegirConPersona, genteNueva, revisarPostergaciones, teEscriben,
  personaDeSituacion, personasIniciales, resolverCuidado, trasOpcionConPersona, usarApoyo, vinculosDerivados,
} from './vinculos.ts';
import {
  abrirConvocatorias, alPostular, cartaAlCuidar, cartaObtenida, cerrarConvocatorias, modificadoresDeConvocatoria, oportunidadesDelAnio,
  opcionesDeConvocatorias, revisarOfertas,
} from './convocatorias.ts';
import type { Estado, Evento, Jugada, Modificador, Mundo, OpcionPreparada, Plan, SituacionPreparada } from './tipos.ts';
import type { Situacion } from '../datos/esquema.ts';
import { alResolverSampledelia, lugarDe, opcionesDeReclamo, reclamosIgnorados, salirPorSonidos, sampledeliaDelAnio, sampledeliaInicial } from './sampledelia.ts';

export const PAUSA = 'pausa';
const clp = (n: number) => '$' + Math.round(n).toLocaleString('es-CL');

function cantidadesIniciales(p: Perfil): Record<CantidadId, number> {
  return {
    oyentes: oyentesTotales(p),
    cancionesPublicadas: p.musica.publicaciones.reduce((s, x) => s + x.canciones, 0),
    cancionesTerminadas: 0,
  };
}

export function nuevaPartida(perfil: Perfil, semilla: string, m: Mundo): Estado {
  const r = m.reglas;
  const finanzas = finanzasIniciales(perfil, r);
  const vars = { ...derivarValoresIniciales(perfil, r.derivacion), caja: cajaDerivada(finanzas, r) };
  const habilidades = habilidadesIniciales(perfil);
  const cantidades = cantidadesIniciales(perfil);
  const plan = planInicial(perfil);
  const personas = personasIniciales(perfil);
  // Con red de personas, "vínculos" sale de ellas.
  if (personas.length > 0) vars.vinculos = vinculosDerivados({ personas }, r);
  // Los hábitos que ya traes cuentan como sostenidos: dejarlos también cuesta.
  const rondasHabitos = Object.fromEntries(plan.habitos.map((h) => [h, r.habitos.abandonoTrasRondas]));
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
    inicio: structuredClone({ vars, habilidades, cantidades, pesos: finanzas.pesos, deuda: deudaTotal(finanzas) }),
    azar: semillaDesdeTexto(semilla),
    flujos: {},
    fracasosSeguidos: 0,
    impulso: {},
    cuerda: { usos: {}, activas: [], recuperacionPendiente: [] },
    apoyo: { ultimaRonda: null },
    meta: { rondasCubiertas: 0, lograda: false, rondaLograda: null },
    usadas: [],
    situacion: null,
    fin: null,
    jugadas: [],
    finanzas,
    plan,
    habitos: { rondas: rondasHabitos, rachaBuena: 0 },
    aprendizaje: aprendizajeInicial(habilidades),
    direccion: direccionInicial(perfil),
    gustos: gustosIniciales(),
    crear: crearInicial(),
    estudio: estudioInicial(),
    equipo: equipoInicial(perfil, m.equipos),
    sampledelia: sampledeliaInicial(),
    carrera: carreraInicial(cantidades.oyentes),
    personas,
    crecimiento: crecimientoInicial(),
    registro: { tiradas: [], cambios: [], eventos: [], pesos: [] },
  };
  // Lo que ya traías antes de empezar cuenta como hito, pero sin sumar reputación:
  // la reputación inicial ya sale de tus oyentes.
  if (cantidades.cancionesPublicadas > 0) marcarHito(e, 'primer_tema_publicado', m.reglas, false, true);
  revisarUmbrales(e, m.reglas, false, true);
  avanzarEtapas(e, m.reglas);
  return prepararRonda(e, m);
}

export function cumpleCondiciones(s: Situacion, e: Estado, r: Reglas): boolean {
  if (e.etapa < s.etapaMin || e.etapa > s.etapaMax) return false;
  const edad = edadEnRonda(e.perfil.persona.edad, e.ronda, r, e.perfil.persona.mesCumpleanos);
  if ((s.edadMin !== undefined && edad < s.edadMin) || (s.edadMax !== undefined && edad > s.edadMax)) return false;
  if (s.meses.length > 0 && !periodoDeRonda(e.ronda, r).meses.some((x) => s.meses.includes(x))) return false;
  // Una oferta que dejaste pasar no vuelve en unos trimestres (DISENO_CONVOCATORIAS.md, parte D).
  if ((e.carrera.ofertasEnPausa[s.id] ?? 0) > e.ronda) return false;
  // Una persona con quien rompiste no vuelve a aparecer hasta que reparen.
  if (personaDeSituacion(e, s)?.estado === 'cerrado') return false;
  return s.condiciones.every((c) => c.equipo !== undefined
    ? e.equipo.tengo.some((x) => x.catalogo === c.equipo || x.ficha === c.equipo)
    : c.hito !== undefined
    ? c.hito in e.hitos
    : c.fuente !== undefined
    ? cumpleCondicionFuente(e, c.fuente, c.min)
    : c.ronda
    ? (c.min === undefined || e.ronda >= c.min) && (c.max === undefined || e.ronda <= c.max)
    : c.variable === undefined
      ? cumpleCondicionPersona(e, c)
      : (c.min === undefined || e.vars[c.variable] >= c.min) && (c.max === undefined || e.vars[c.variable] <= c.max));
}

/** Una fuente de ingreso activa; con `min`, que lleve al menos esos trimestres abierta (DISENO_RESTORANES.md §5). */
function cumpleCondicionFuente(e: Estado, id: string, min?: number): boolean {
  const f = e.carrera.fuentes.find((x) => x.id === id);
  return !!f && (min === undefined || e.ronda - f.desde >= min);
}

/** Elige la situación de la ronda y arma sus opciones (con recuperación y apoyo si corresponde). */
/** El estilo de una situación: el de la primera opción que lo diga. */
function estiloDe(s: Situacion): string | undefined {
  return s.opciones.find((o) => o.estilo)?.estilo;
}

export function prepararRonda(estado: Estado, m: Mundo): Estado {
  const b = structuredClone(estado);
  const r = m.reglas;
  const validas = m.catalogo.situaciones.filter((s) => cumpleCondiciones(s, b, r));
  let candidatas = validas.filter((s) => s.repetible || !b.usadas.includes(s.id));
  if (candidatas.length === 0) candidatas = validas.length > 0 ? validas : m.catalogo.situaciones;
  const eleccion = elegirPonderado(b.azar, candidatas.map((s) => pesoConGustos(s.peso, estiloDe(s), b, r)));
  b.azar = eleccion.estado;
  const s = candidatas[eleccion.indice]!;
  b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: 'situación', elegido: s.id });
  if (!b.usadas.includes(s.id)) b.usadas.push(s.id);

  const conQuien = personaDeSituacion(b, s)?.id;
  // Lo que pide equipo y no usas, lo pides prestado; los textos nombran tu equipo (DISENO_SETUP.md §3).
  // Una opción que compra un equipo cobra su precio del catálogo como costo, así se ve antes de elegir (DISENO_SETUP.md §8).
  // Si no te alcanza, la opción queda pero no compra nada: nadie se endeuda por un equipo sin verlo venir.
  const conCompra = (o: Situacion['opciones'][number]) => {
    const def = o.compra ? m.equipos?.catalogo.find((x) => x.id === o.compra) : undefined;
    if (!def) return o;
    const precio = o.usado ? def.precioUsado : def.precioNuevo;
    if (b.finanzas.pesos < (o.costoPesos ?? 0) + precio) {
      const { compra: _c, usado: _u, ...resto } = o;
      return {
        ...resto, id: `${o.id}_sin_plata`, texto: `${o.texto} (no te alcanza: cuesta ${clp(precio)})`, exito: {}, fracaso: {},
        consecuencia: `Preguntas el precio y lo repites en la cabeza camino a casa. No te alcanza; otro trimestre, quizás.`,
      };
    }
    return { ...o, costoPesos: (o.costoPesos ?? 0) + precio };
  };
  // Los fragmentos ({frag:id}) se pegan antes que el equipo ({secuenciar}), así un fragmento puede nombrar tu equipo (DISENO_FRAGMENTOS.md).
  const frag = buscadorDe(m.fragmentos);
  const conTexto = (t: string) => conTuEquipo(conFragmentos(t, frag), b);
  const conFrag = <T extends { texto: string; consecuencia?: string }>(o: T): T => ({ ...o, texto: conFragmentos(o.texto, frag), ...(o.consecuencia ? { consecuencia: conTexto(o.consecuencia) } : {}) });
  const opciones: OpcionPreparada[] = s.opciones.map((o) => conPrestado(conFrag({ ...conCompra(o), ...(conQuien ? { persona: conQuien } : {}), origen: 'situacion' as const }), b, r));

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

  const conv = opcionDeConvenio(b, r);
  if (conv) opciones.push(conv);
  abrirConvocatorias(b, r);
  opciones.push(...opcionesDeConvocatorias(b, r));
  teEscriben(b, r);
  opciones.push(...opcionesDeCuidado(b, r));
  opciones.push(...opcionesDeAtasco(b, r, m.mazo));
  opciones.push(...opcionesDeReclamo(b, r));
  prepararEstudio(b, m.aprender, r);

  // Sin trabajo: cada ronda puedes buscar uno.
  const f = b.finanzas;
  if (f.empleo !== 'empleado' && f.sueldo > 0) {
    const em = r.empleo;
    const prob = Math.round(em.buscarBase + (b.vars.trabajo - 5) * em.buscarPorNivelTrabajo + (b.vars.credibilidad - 5) * em.buscarPorNivelCredibilidad);
    opciones.push({
      id: 'buscar_trabajo', texto: 'Buscas trabajo en serio: postulas, llamas, vas a entrevistas',
      prob: Math.min(99, Math.max(1, prob)), costo: {}, exito: em.buscarExito, fracaso: {},
      horas: em.buscarHoras, especial: 'buscar_trabajo', origen: 'recuperacion',
    });
  }

  // Con red de personas, el apoyo que es de alguien necesita a alguien cercano.
  const quien = conRed(b) ? personaDeApoyo(b, r) : undefined;
  const apoyos = m.redes.apoyo
    .map((ap) => ({ ap, con: conRed(b) ? apoyoConPersona(ap, quien) : { texto: ap.texto } }))
    .filter((x): x is { ap: (typeof m.redes.apoyo)[number]; con: { texto: string; persona?: string } } => x.con !== null);
  if (apoyos.length > 0 && apoyoDisponible(b, r)) {
    const a = elegirPonderado(b.azar, apoyos.map(() => 1));
    b.azar = a.estado;
    const { ap, con } = apoyos[a.indice]!;
    b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: 'recurso de apoyo', elegido: ap.id });
    opciones.push({
      id: `apoyo_${ap.id}`, texto: con.texto, prob: ap.prob, costo: ap.costo,
      exito: ap.exito, fracaso: ap.fracaso, ...(con.persona ? { persona: con.persona } : {}), origen: 'apoyo',
    });
  }

  const sit: SituacionPreparada = { id: s.id, persona: s.persona, texto: conTexto(s.texto), opciones };
  b.situacion = sit;
  return b;
}

/** Modificadores visibles que tendría una opción (sin tirar el dado). */
export function modificadoresDe(e: Estado, o: OpcionPreparada, inversion: number, m: Mundo): Modificador[] {
  const r = m.reglas;
  const mods: Modificador[] = [];
  if (rachaActiva(e.fracasosSeguidos, r)) {
    mods.push({ causa: `${e.fracasosSeguidos} trimestres seguidos que salieron mal`, valor: reglasDeDificultad(r).penalizacionRacha });
  }
  if (o.habilidad) {
    const nivel = nivelDe(e, o.habilidad, r);
    const v = modificadorHabilidad(nivel, r);
    if (v !== 0) mods.push({ causa: `Lo que sabes de ${NOMBRE_APTITUD[o.habilidad]} (${Math.floor(nivel)} de 10)`, valor: v });
  }
  mods.push(...modificadoresDeFormula(e, o, r));
  mods.push(...modificadoresDeConvocatoria(e, o, r));
  mods.push(...modificadoresDeEstilo(e, o, r));
  mods.push(...modificadoresDePersona(e, o, r));
  mods.push(...modificadoresDeRed(e, o, r));
  mods.push(...modificadoresDeEstudio(e));
  mods.push(...modificadoresDePreparacion(e, o, r));
  mods.push(...modificadoresDeToque(e, o, r));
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
  b.jugadas.push(structuredClone(jugada));
  if (jugada.plan) cambiarPlan(b, jugada.plan, m);
  if (jugada.maquetas?.length) contarMaquetas(b, jugada.maquetas, r);
  responderEstudio(b, jugada, m.aprender, r);
  try {
    if (jugada.vender?.length) vender(b, jugada.vender, m.equipos, r);
    if (jugada.comprar?.length) comprar(b, jugada.comprar, m.equipos, r);
  } catch (err) {
    if (err instanceof EquipoInvalido) throw new JugadaInvalida(err.message);
    throw err;
  }
  revisarPostergaciones(b, jugada.opcion, r);
  revisarOfertas(b, jugada.opcion, (o) => probabilidadMostrada(b, o, 0, m), r);

  if (jugada.opcion === PAUSA) {
    if (jugada.inversion !== 0) throw new JugadaInvalida('En la pausa no se invierte.');
    aplicarEfectos(b, r.pausa.efectos, 'Pausa: te tomas el trimestre con calma', r);
    distraccion(b, r);
  } else {
    const o = b.situacion!.opciones.find((x) => x.id === jugada.opcion);
    if (!o) throw new JugadaInvalida(`No existe la opción "${jugada.opcion}".`);
    const max = inversionMaxima(b, o, r);
    if (!Number.isInteger(jugada.inversion) || jugada.inversion < 0 || jugada.inversion > max) {
      throw new JugadaInvalida(`Inversión fuera de rango (máximo ${max} para esta opción).`);
    }
    resolverOpcion(b, o, jugada.inversion, m);
  }

  eventoDeRiesgo(b, m);
  cerrarRonda(b, m);
  return b.fin ? b : prepararRonda(b, m);
}

export class PlanInvalido extends JugadaInvalida {}

/** Cambia el plan semanal. La jornada tiene consecuencias: media jornada o renuncia. */
function cambiarPlan(b: Estado, nuevo: Plan, m: Mundo): void {
  const r = m.reglas;
  const res = zPlan.safeParse(nuevo);
  if (!res.success) throw new PlanInvalido(`Plan inválido: ${res.error.issues[0]?.message ?? ''}`);
  const plan = res.data as Plan;
  if (plan.buscar && !lugarDe(plan.buscar, 'buscar', m)) throw new PlanInvalido(`No hay dónde buscar discos con id "${plan.buscar}".`);
  if (plan.grabar && !lugarDe(plan.grabar, 'grabar', m)) throw new PlanInvalido(`No hay dónde grabar con id "${plan.grabar}".`);
  const antes = b.plan.jornada;
  b.plan = plan;
  if (plan.soltar.length) { soltarFuentes(b, plan.soltar); b.plan.soltar = []; }
  if (b.finanzas.empleo !== 'empleado' || plan.jornada === antes) return;
  if (plan.jornada === 'renuncia') {
    b.finanzas.empleo = 'renunciado';
    anotar(b, 'trabajo', 'renuncia', 'Renunciaste a tu trabajo para dedicarte a la música.');
  } else if (plan.jornada === 'media') {
    aplicarEfectos(b, r.empleo.mediaJornada, 'Pasaste a media jornada', r);
    anotar(b, 'trabajo', 'media_jornada', 'Pasaste a media jornada: la mitad del sueldo y de las horas.');
  } else {
    anotar(b, 'trabajo', 'jornada_completa', 'Volviste a jornada completa.');
  }
}

/** Una opción que propone tu semana (DISENO_SAMPLER_EN_VIVO.md §3a): deja el plan así; se cambia en «Mi semana». */
function proponerSemana(b: Estado, o: OpcionPreparada): void {
  const s = o.semana!;
  b.plan = {
    ...b.plan,
    ...(s.produccion !== undefined ? { produccion: s.produccion } : {}),
    practica: { ...b.plan.practica, ...(s.practica ?? {}) },
    escucha: { ...b.plan.escucha, ...(s.escucha ?? {}) },
    propuesto: { ronda: b.ronda, texto: o.texto },
  };
  anotar(b, 'musica', 'semana_propuesta', `Tu semana queda así: ${o.texto}. La cambias cuando quieras.`);
}

function resolverOpcion(b: Estado, o: OpcionPreparada, inversion: number, m: Mundo): void {
  const r = m.reglas;
  const mods = modificadoresDe(b, o, inversion, m); // se calculan antes de pagar costos
  if (inversion > 0) gastarEnMusica(b, inversion * pesosPorPuntoInversion(b, r), `Inversión personal (${inversion})`, r);
  gastarEnMusica(b, o.costoPesos ?? 0, `Costo: ${o.texto}`, r);
  if (o.compra) comprar(b, [o.compra], m.equipos, r, false); // el precio ya va en costoPesos (prepararRonda)
  if (o.suelta?.length) soltarFuentes(b, o.suelta);
  if (o.vende) venderPorCatalogo(b, o.vende, m.equipos, r);
  if (o.semana) proponerSemana(b, o);
  pagarCuidado(b, o, r);
  alElegirConPersona(b, o, r);
  aplicarEfectos(b, o.costo, `Costo: ${o.texto}`, r, o.persona);
  if (o.horas) {
    b.finanzas.trimestre.horasOpcion += o.horas;
    if (o.habilidad) b.finanzas.trimestre.habilidadOpcion = o.habilidad;
  }
  // Postular sin la carta: inadmisible, sin dado.
  if (o.convocatoria?.paso === 'postular' && !alPostular(b, o, r)) return;
  if (o.diferido) {
    // No se tira ahora: queda pendiente con la probabilidad de hoy.
    for (const h of o.hitos?.alElegir ?? []) marcarHito(b, h, r);
    if (o.estilo) tocarEstilo(b, o.estilo, r.direccion.porOpcion, r);
    diferir(b, o, o.prob, mods, r);
    return;
  }

  const umbral = calcularUmbral(o.prob, mods, r);
  const tirada = (m.d100 ?? d100)(b.azar);
  b.azar = tirada.estado;
  const res = clasificarTirada(tirada.valor, umbral, r);
  b.registro.tiradas.push({
    ronda: b.ronda, tipo: 'opcion', etiqueta: o.id, umbralBase: o.prob,
    modificadores: mods, umbral, dado: tirada.valor, resultado: res,
  });

  for (const h of o.hitos?.alElegir ?? []) marcarHito(b, h, r);
  if (o.estilo) tocarEstilo(b, o.estilo, r.direccion.porOpcion, r);
  if (o.crear) alResolverCrear(b, o, esExito(res), r, m.mazo);
  if (o.sampledelia) alResolverSampledelia(b, o, esExito(res), r);
  if (esExito(res)) {
    b.fracasosSeguidos = 0;
    if (o.estilo) b.crear.vivido = o.estilo;
    aplicarExito(b, o, res === 'exito_grande', r);
    if (o.origen === 'situacion' && b.situacion) genteNueva(b, b.situacion, r);
    if (o.convocatoria?.paso === 'carta') cartaObtenida(b, o, r);
  } else {
    b.fracasosSeguidos += 1;
    aplicarEfectos(b, o.fracaso, `Fracaso: ${o.texto}`, r, o.persona);
    if (res === 'fracaso_grande') {
      aplicarEfectos(b, granFracasoDe(b, o, r), 'Fracaso grande', r);
    } else {
      const dm = motivacionPorFracaso(res, b.fracasosSeguidos, r);
      if (dm !== 0) aplicarCambio(b, 'motivacion', dm, `${b.fracasosSeguidos} fracasos seguidos`, r);
    }
  }
  trasOpcionConPersona(b, o, res, r);
  if (o.cuidado) resolverCuidado(b, o, esExito(res), r);
  if (o.origen === 'apoyo') {
    b.apoyo.ultimaRonda = b.ronda;
    usarApoyo(b, o, r);
  }
}

/** Lo que trae una opción que sale bien (ahora o cuando se resuelve un pendiente). */
function aplicarExito(b: Estado, o: OpcionPreparada, grande: boolean, r: Reglas): void {
  aplicarEfectos(b, o.exito, `Éxito: ${o.texto}`, r, o.persona);
  for (const [k, v] of Object.entries(o.cantidades ?? {})) {
    b.cantidades[k as CantidadId] = Math.max(0, b.cantidades[k as CantidadId] + (v ?? 0));
  }
  for (const h of o.hitos?.exito ?? []) marcarHito(b, h, r);
  // Combinar dos ritmos que sale bien mueve la dirección más que una opción común (DISENO_SAMPLER_EN_VIVO.md §3b).
  if (o.toque === 'combinar' && o.estilo) for (let k = 1; k < r.enVivo.toque.combinar.direccionVeces; k++) tocarEstilo(b, o.estilo, r.direccion.porOpcion, r);
  ingresarDeMusica(b, o.ingreso ?? 0, `Ingreso: ${o.texto}`, r);
  if (o.fuente) abrirFuente(b, o.fuente, r);
  if (o.multiplicaOyentes) b.carrera.multiplicador = Math.max(b.carrera.multiplicador, o.multiplicaOyentes);
  if (o.especial === 'buscar_trabajo') {
    b.finanzas.empleo = 'empleado';
    b.finanzas.cesantiaRondas = 0;
    b.plan.jornada = 'completa';
    anotar(b, 'trabajo', 'nuevo_trabajo', 'Encontraste trabajo: vuelve el sueldo.');
  }
  if (o.especial === 'fondo') firmarConvenio(b, r);
  if (o.especial === 'convenio_hito') cumplirHitoConvenio(b, r);
  if (grande) recompensaDeExitoGrande(b, o, r);
}

/** ¿Es una opción de carrera? Abre una fuente, publica, usa una fórmula o te da contactos o credibilidad. */
export function esDeCarrera(o: OpcionPreparada): boolean {
  return Boolean(
    o.fuente || o.formula || o.multiplicaOyentes || o.especial === 'fondo' || o.especial === 'convenio_hito' ||
    (o.cantidades?.cancionesPublicadas ?? 0) > 0 || (o.exito.contactos ?? 0) > 0 || (o.exito.credibilidad ?? 0) > 0,
  );
}

/** La recompensa extra del éxito grande (DISENO_AJUSTES_REGLAS.md, parte A). */
function recompensaDeExitoGrande(b: Estado, o: OpcionPreparada, r: Reglas): void {
  if (o.exitoGrande) { aplicarEfectos(b, o.exitoGrande, 'Éxito grande', r); return; }
  const eg = r.exitoGrande;
  if (eg.duplicaPositivos) {
    const buenos = Object.fromEntries(Object.entries(o.exito).filter(([, v]) => (v ?? 0) > 0));
    if (Object.keys(buenos).length > 0) aplicarEfectos(b, buenos, `Éxito grande, el doble: ${o.texto}`, r, o.persona);
  }
  if (eg.duplicaIngreso && (o.ingreso ?? 0) > 0) ingresarDeMusica(b, o.ingreso!, `Éxito grande, el doble: ${o.texto}`, r);
  aplicarEfectos(b, r.exitoGrandeExtra, 'Éxito grande', r);
  if (eg.reputacionCarrera !== 0 && esDeCarrera(o)) {
    aplicarCambio(b, 'reputacion', eg.reputacionCarrera, `Éxito grande en tu carrera: ${o.texto}`, r);
  }
}

function eventoDeRiesgo(b: Estado, m: Mundo): void {
  const r = m.reglas;
  const rojas = criticasEnRojo(b.vars, r);
  const invierno = riesgoDeInvierno(b, r);
  const prob = Math.min(r.riesgo.tope, probabilidadRiesgo(b.vars, r) + invierno);
  const t = (m.d100 ?? d100)(b.azar);
  b.azar = t.estado;
  const mods: Modificador[] = [];
  if (rojas.length > 0) mods.push({ causa: `Al límite (en rojo): ${rojas.join(', ')}`, valor: probabilidadRiesgo(b.vars, r) - r.riesgo.base });
  if (invierno > 0) mods.push({ causa: 'Invierno sin moverte', valor: invierno });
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
  if (!(def.variable === 'salud' && teCuidaTuGente(b, m, def.causa))) {
    aplicarEfectos(b, { [def.variable]: r.riesgo.magnitud }, `Evento de riesgo: ${def.causa}`, r);
  }
  riesgoParaFuentes(b, m);
}

/** Un imprevisto de salud con 2 o más personas cercanas: alguien te cuida (dado propio). */
function teCuidaTuGente(b: Estado, m: Mundo, causa: string): boolean {
  const r = m.reglas;
  const prob = probRedTeCuida(b, r);
  if (prob <= 0) return false;
  const quien = cercanas(b, r)[0]!;
  const t = (m.d100 ?? d100)(b.azar);
  b.azar = t.estado;
  const ok = t.valor <= prob;
  const n = cercanas(b, r).length;
  b.registro.tiradas.push({
    ronda: b.ronda, tipo: 'red', etiqueta: 'tu gente te cuida', umbralBase: r.vinculos.red.base,
    modificadores: n > r.vinculos.red.minCercanas ? [{ causa: `${n} personas cercanas`, valor: prob - r.vinculos.red.base }] : [],
    umbral: prob, dado: t.valor, resultado: ok ? 'exito' : 'fracaso',
  });
  if (ok) {
    quien.historia.push({ ronda: b.ronda, texto: `Te cuidó en un imprevisto (${causa.toLowerCase()})` });
    anotar(b, 'vinculo', 'te_cuidaron', `${quien.nombre} te cuidó cuando te enfermaste y te obligó a descansar: no perdiste salud.`);
  }
  return ok;
}

function cerrarRonda(b: Estado, m: Mundo): void {
  const r = m.reglas;
  // 1. Tu gente: a quién cuidaste, a quién descuidaste, peleas evitadas, confianza.
  cierreDeVinculos(b, r);
  // 2. Las horas: lo que practicaste, produjiste, descansaste y cuidaste.
  practicar(b, r);
  cerrarEstudio(b, m.aprender, r);
  frutosDelTrimestre(b, r);
  // Las canciones (DISENO_CREAR.md): las horas de producción las avanzan por fases; lo vivido deja semillas.
  // La resistencia (Pressfield) se come una parte de esas horas algunos trimestres.
  // Las horas se reparten entre el equipo que usas (DISENO_SETUP.md §2b) y suben su dominio.
  const terminadas = producirCanciones(b, usarEquipo(b, resistencia(b, b.plan.produccion * r.horas.semanasPorRonda, r), r), r);
  juntarSemillas(b, b.crear.vivido, r);
  // Sampledelia: lo que trajiste de la calle y de los discos entra a la vasija con su fuente.
  salirPorSonidos(b, m);
  reclamosIgnorados(b, r);
  cajon(b, r);
  if (tocaRenovacion(b.ronda, r)) envejecerVasija(b, r);
  evolucionar(b, terminadas, r, factorAfinidad(b, r));
  publicar(b, r);
  olvidoDeOyentes(b, r);
  olvidoDeReputacion(b, r);
  // Si no diste abasto con tus horas, una fuente de ingreso se cae.
  if (descanso(b, r) < 0 && b.carrera.fuentes.length > 0) perderFuente(b, 'No diste abasto');
  efectosDelTiempo(b, r);
  efectosDeHabitos(b, r);
  if (conRed(b)) diarioDelCierre(b, descanso(b, r), r);
  const ultima = b.jugadas[b.jugadas.length - 1]?.opcion;
  cartaAlCuidar(b, r);
  cerrarConvocatorias(b, r, b.situacion?.opciones.find((o) => o.id === ultima)?.texto ?? 'una pausa');
  averias(b, m.equipos, r);
  cerrarAnioVida(b, r, (desde) => [...crearDelAnio(b, desde, r), ...sampledeliaDelAnio(b, desde), ...equipoDelAnio(b, desde, r), ...oportunidadesDelAnio(b, desde)]);
  if (tocaRenovacion(b.ronda, r)) reflexionDelAnio(b, b.ronda - 3, m.rubin);
  // 2. Los pesos: clases, streaming y el libro de los tres meses.
  gastarEnMusica(b, costoClases(b.plan, r), 'Clases con profesor', r);
  ingresarDeMusica(b, streamingTrimestre(b.cantidades.oyentes, r), 'Streaming', r);
  cobrarFuentes(b, r);
  cobrarDistribucion(b, r);
  resolverPendientes(b, m, (bb, o, ok, grande) => {
    if (ok) aplicarExito(bb, o, grande, r);
    else {
      aplicarEfectos(bb, o.fracaso, `No salió: ${o.texto}`, r, o.persona);
      if (grande) aplicarEfectos(bb, granFracasoDe(bb, o, r), 'Fracaso grande', r);
    }
    trasOpcionConPersona(bb, o, ok ? (grande ? 'exito_grande' : 'exito') : grande ? 'fracaso_grande' : 'fracaso', r);
  });
  revisarConvenio(b, r);
  for (const d of liquidarTrimestre(b, r)) {
    anotar(b, 'deuda', d.id, `Pagaste la última cuota: ${d.nombre}.`);
  }
  if (b.inicio.deuda > 0 && b.finanzas.deudas.length === 0) marcarHito(b, 'libre_de_deuda', r, false);
  b.finanzas.flujo = flujoDelTrimestre(b.finanzas, r);
  sincronizarCaja(b, 'Cierre del trimestre: tu colchón y tu flujo', r);
  registrarTrimestre(b, r);
  revisarUmbrales(b, r);
  if (tocaRenovacion(b.ronda, r) && r.renovacion.aplicaA.includes(b.perfil.trabajo.tipoContrato) && b.finanzas.empleo === 'empleado') {
    renovarContrato(b, m);
  }
  const cubre = (m.metaCubre ?? metaCubrePorDefecto)(b);
  b.meta.rondasCubiertas = cubre ? b.meta.rondasCubiertas + 1 : 0;
  if (!b.meta.lograda && b.meta.rondasCubiertas >= r.meta.rondasSeguidas) {
    b.meta.lograda = true;
    b.meta.rondaLograda = b.ronda;
    anotar(b, 'meta', 'vivir_de_la_musica', 'Tus ingresos musicales cubrieron tu costo de vida durante un año.');
    if (oficioQueFalta(b, r.etapas.length - 1, r) === 0) b.etapa = r.etapas.length - 1;
  }
  avanzarEtapas(b, r);
  let cero = variableEnCero(b.vars, r);
  // "Sin red" es perder el trabajo sin un ingreso musical que lo cubra.
  if (cero === 'trabajo' && cubre) cero = null;
  if (cero) {
    const final = r.finales.game_over[cero] ?? 'Game Over';
    const texto = r.variables[cero].siLlegaACero ?? `${cero} llegó a 0.`;
    b.fin = { tipo: 'game_over', ronda: b.ronda, variable: cero, final, texto };
    anotar(b, 'final', final, texto);
    b.situacion = null;
    return;
  }
  b.ronda += 1;
  b.finanzas.trimestre = { pesosInicio: b.finanzas.pesos, ingresoMusical: 0, gastoMusical: 0, horasOpcion: 0 };
}

/** Guarda el resumen del trimestre y revisa los hitos de ingreso. */
function registrarTrimestre(b: Estado, r: Reglas): void {
  const f = b.finanzas;
  const g = gastoMensual(f);
  const gastoTrimestre = g * r.calendario.mesesPorRonda;
  const neto = f.trimestre.ingresoMusical - f.trimestre.gastoMusical;
  f.historial.push({
    ronda: b.ronda, ingresoMusical: f.trimestre.ingresoMusical, gastoMusical: f.trimestre.gastoMusical,
    neto, gastoMensual: g, gastoTrimestre, saldo: f.pesos, deuda: deudaTotal(f),
  });
  const ing = r.ingresos;
  if (gastoTrimestre > 0 && neto >= ing.corte25 * gastoTrimestre) marcarHito(b, 'ingreso_25', r);
  const ultimas = f.historial.slice(-ing.rondas75);
  if (ultimas.length === ing.rondas75 && ultimas.every((h) => h.gastoTrimestre > 0 && h.neto >= ing.corte75 * h.gastoTrimestre)) {
    marcarHito(b, 'ingreso_75_dos_rondas', r);
  }
}

function anotar(b: Estado, tipo: Evento['tipo'], id: string, texto: string): void {
  b.registro.eventos.push({ ronda: b.ronda, tipo, id, texto });
}

/** Marca un hito (una sola vez). Por defecto suma reputación: la reputación sube solo con hitos. */
export function marcarHito(b: Estado, id: string, r: Reglas, sumaReputacion = true, inicial = false): void {
  if (id in b.hitos) return;
  const def = r.hitos.find((h) => h.id === id);
  if (!def) throw new Error(`Hito desconocido: ${id}`);
  b.hitos[id] = inicial ? 0 : b.ronda;
  if (inicial) b.registro.eventos.push({ ronda: 0, tipo: 'hito', id, texto: def.nombre });
  else anotar(b, 'hito', id, def.nombre);
  if (sumaReputacion && !def.llave && r.reputacionPorHito !== 0) {
    aplicarCambio(b, 'reputacion', r.reputacionPorHito, `Hito: ${def.nombre}`, r);
  }
}

/** Hitos de umbral: se cumplen solos al llegar a la cantidad. */
export function revisarUmbrales(b: Estado, r: Reglas, sumaReputacion = true, inicial = false): void {
  for (const h of r.hitos) {
    if (h.tipo !== 'umbral' || !h.cantidad || h.min === undefined) continue;
    if (b.cantidades[h.cantidad] >= h.min) marcarHito(b, h.id, r, sumaReputacion, inicial);
  }
}

/**
 * DISENO_HORAS_QUE_PESAN.md R4: el gran fracaso completo si improvisas; solo motivación si tu nivel en la
 * habilidad de la opción llega al de perdón (la escena ve a alguien que sabe y tuvo una mala noche).
 */
export function granFracasoDe(b: Estado, o: OpcionPreparada, r: Reglas): Efectos {
  const ef = fracasoGrandeCon(b, r);
  if (o.habilidad && nivelDe(b, o.habilidad, r) >= r.perdonGranFracaso.desdeNivel) return { motivacion: ef.motivacion ?? 0 };
  return ef;
}

/** DISENO_HORAS_QUE_PESAN.md R3: tu mejor aptitud de carrera, y cuál es. */
export function mejorOficio(e: Pick<Estado, 'habilidades' | 'perfil' | 'equipo' | 'plan'>, r: Reglas): { aptitud: AptitudId; nivel: number } {
  let mejor: { aptitud: AptitudId; nivel: number } = { aptitud: APTITUDES_CARRERA[0], nivel: -1 };
  for (const a of APTITUDES_CARRERA) {
    const n = nivelDe(e, a, r);
    if (n > mejor.nivel) mejor = { aptitud: a, nivel: n };
  }
  return mejor;
}

/** R3: si la etapa pide oficio y no lo tienes, lo que falta. */
export function oficioQueFalta(e: Pick<Estado, 'habilidades' | 'perfil' | 'equipo' | 'plan'>, etapa: number, r: Reglas): number {
  const pide = r.etapas[etapa]?.oficio ?? 0;
  return Math.max(0, pide - Math.floor(mejorOficio(e, r).nivel));
}

/** Pasa de etapa mientras se cumplan los hitos requeridos de la etapa actual y el oficio que pide la siguiente (R3). */
export function avanzarEtapas(b: Estado, r: Reglas): void {
  while (b.etapa < r.etapas.length - 2) {
    const et = r.etapas[b.etapa]!;
    const logrados = et.hitos.filter((h) => h in b.hitos).length;
    if (logrados < et.requeridos) return;
    if (oficioQueFalta(b, b.etapa + 1, r) > 0) {
      const sig = r.etapas[b.etapa + 1]!;
      if (!b.registro.eventos.some((x) => x.ronda === b.ronda && x.id === `oficio_${b.etapa + 1}`)) {
        anotar(b, 'aviso', `oficio_${b.etapa + 1}`, `Tienes los hitos para ${sig.nombre}, pero la escena pide oficio: alguna de sonido, directo, difusión o voz en ${sig.oficio} (hoy tu mejor es ${mejorOficio(b, r).aptitud} en ${Math.floor(mejorOficio(b, r).nivel)}).`);
      }
      return;
    }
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
    // Desde la ronda siguiente no hay sueldo: cesantía parcial por un tiempo y la opción de buscar trabajo.
    b.finanzas.empleo = 'cesante';
    b.finanzas.cesantiaRondas = r.empleo.cesantiaRondas;
  }
}

/** El final con nombre de un cierre voluntario: el primero de `finales.cierres` cuyas condiciones se cumplen
 *  (DISENO_PUBLICO.md §13a). El último de la lista no pide nada, así que siempre hay uno. */
export function finalDeCierre(e: Estado, r: Reglas): { nombre: string; texto: string } {
  const sano = e.vars.motivacion >= r.finales.umbralSano && e.vars.salud >= r.finales.umbralSano;
  const publicadas = e.cantidades.cancionesPublicadas;
  const c = r.finales.cierres.find((x) => {
    const q = x.cuando;
    if (q.meta !== undefined && e.meta.lograda !== q.meta) return false;
    if (q.etapaMin !== undefined && e.etapa < q.etapaMin) return false;
    if (q.publicadasMin !== undefined && publicadas < q.publicadasMin) return false;
    if (q.publicadasMax !== undefined && publicadas > q.publicadasMax) return false;
    if (q.sano !== undefined && sano !== q.sano) return false;
    return true;
  }) ?? r.finales.cierres[r.finales.cierres.length - 1];
  if (!c) throw new JugadaInvalida('No hay finales de cierre definidos en las reglas.');
  return { nombre: c.nombre, texto: c.texto };
}

/** Cerrar la partida por decisión propia. No es una derrota. */
export function cerrarPartida(estado: Estado, m: Mundo): Estado {
  if (estado.fin) throw new JugadaInvalida('La partida ya terminó.');
  const r = m.reglas;
  const b = structuredClone(estado);
  const { nombre: final, texto } = finalDeCierre(b, r);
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
