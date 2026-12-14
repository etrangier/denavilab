// El motor de Denavi: Life empaquetado para el navegador, como `window.Denavi`, para que una historia de
// Twine (SugarCube) lo use como núcleo. Mismo motor que la consola: puro, determinista, con sus datos
// JSON empaquetados por esbuild (ver twine/construir.ts). Los textos de las situaciones los pone Twine:
// aquí solo viajan los ids y los números.
import { z } from 'zod';
import { NOMBRE_APTITUD, HABILIDADES, HABITOS, MODOS_APRENDIZAJE, VARIABLES, zReglas, type HabilidadId, type VarId } from '../../config/reglas.ts';
import { zPerfil, type Perfil } from '../../config/perfil.ts';
import {
  zCatalogo, zEquipoCatalogo, zFicha, zFichaEquipo, zFragmento, zLugar, zMazo, zPregunta, zRedes, zRubin, zTarea, type Catalogo,
} from '../../datos/esquema.ts';
import reglasJson from '../../config/reglas.json' with { type: 'json' };
import perfilJson from '../../config/perfiles/ejemplo.json' with { type: 'json' };
import conTiempoJson from '../../config/perfiles/arquetipos/con_tiempo.json' with { type: 'json' };
import conPlataJson from '../../config/perfiles/arquetipos/con_plata.json' with { type: 'json' };
import volverJson from '../../config/perfiles/arquetipos/volver.json' with { type: 'json' };
import protagonistaJson from '../../config/perfiles/arquetipos/protagonista.json' with { type: 'json' };
import provisionalJson from '../../datos/situaciones/provisional.json' with { type: 'json' };
import escaleraJson from '../../datos/situaciones/escalera.json' with { type: 'json' };
import etapasJson from '../../datos/situaciones/etapas.json' with { type: 'json' };
import momentosJson from '../../datos/situaciones/momentos.json' with { type: 'json' };
import restoranesJson from '../../datos/situaciones/restoranes.json' with { type: 'json' };
import redesJson from '../../datos/redes.json' with { type: 'json' };
import rubinJson from '../../datos/crear/rubin.json' with { type: 'json' };
import mazoJson from '../../datos/crear/mazo.json' with { type: 'json' };
import preguntasJson from '../../datos/aprender/preguntas.json' with { type: 'json' };
import generosJson from '../../datos/aprender/generos.json' with { type: 'json' };
import tareasJson from '../../datos/aprender/tareas.json' with { type: 'json' };
import fichasJson from '../../datos/equipos/fichas.json' with { type: 'json' };
import catalogoEquiposJson from '../../datos/equipos/catalogo.json' with { type: 'json' };
import lugaresJson from '../../datos/sampledelia/lugares.json' with { type: 'json' };
import fragmentosJson from '../../datos/fragmentos.json' with { type: 'json' };
import {
  cerrarPartida, jugar, JugadaInvalida, mejorOficio, modificadoresDe, nuevaPartida, oficioQueFalta, PAUSA, probabilidadDeSituacion,
  probabilidadMostrada, reconstruir, SEGUIR,
} from '../../motor/partida.ts';
import { seguirRutina, type ExtrasDeRutina, type Resumen } from '../../motor/rutina.ts';
import { descanso, nivelDe, proyectarPlan, tiempoLibre } from '../../motor/horas.ts';
import { edadEnRonda, mesAbsoluto, periodoDeRonda, tocaCierreDeMes } from '../../motor/calendario.ts';
import { epilogo } from '../../motor/epilogo.ts';
import { costoEnPesos, inversionMaxima, pesosPorPuntoInversion } from '../../motor/finanzas.ts';
import { grillaEnTexto } from '../../motor/estudio.ts';
import { conTuEquipo } from '../../motor/equipo.ts';
import { buscadorDe, conFragmentos } from '../../motor/texto.ts';
import { alerta, modificadorHabilidad, probabilidadRiesgo, repartirRiesgo } from '../../motor/reglas.ts';
import { maquetaDe } from '../../datos/denavilab.ts';
import { maquetasNuevas } from '../../motor/gustos.ts';
import { cercanas, probRedTeCuida } from '../../motor/vinculos.ts';
import { identidad, NOMBRE_IDENTIDAD, principal } from '../../motor/direccion.ts';
import type { Maqueta } from '../../motor/tipos.ts';
import type { Estado, Jugada, Mundo, Plan } from '../../motor/tipos.ts';

function unirCatalogos(cs: Catalogo[]): Catalogo {
  const situaciones = cs.flatMap((c) => c.situaciones);
  const ids = new Set<string>();
  for (const s of situaciones) { if (ids.has(s.id)) throw new Error(`Situación repetida: ${s.id}`); ids.add(s.id); }
  return { nombre: cs.map((c) => c.nombre).join(' + '), ficticio: true, provisional: cs.some((c) => c.provisional), situaciones };
}

const mundo: Mundo = {
  reglas: zReglas.parse(reglasJson),
  catalogo: unirCatalogos([zCatalogo.parse(provisionalJson), zCatalogo.parse(escaleraJson), zCatalogo.parse(etapasJson), zCatalogo.parse(momentosJson), zCatalogo.parse(restoranesJson)]),
  redes: zRedes.parse(redesJson),
  rubin: zRubin.parse(rubinJson).areas,
  mazo: zMazo.parse(mazoJson).cartas,
  aprender: {
    preguntas: z.object({ preguntas: z.array(zPregunta) }).parse(preguntasJson).preguntas,
    fichas: z.object({ fichas: z.array(zFicha) }).parse(generosJson).fichas,
    tareas: z.object({ tareas: z.array(zTarea) }).parse(tareasJson).tareas,
  },
  equipos: {
    fichas: z.object({ equipos: z.array(zFichaEquipo) }).parse(fichasJson).equipos,
    catalogo: z.object({ equipos: z.array(zEquipoCatalogo) }).parse(catalogoEquiposJson).equipos,
  },
  lugares: z.object({ lugares: z.array(zLugar) }).parse(lugaresJson).lugares,
  fragmentos: z.object({ fragmentos: z.array(zFragmento) }).parse(fragmentosJson).fragmentos,
};

/** El relato en Twine empieza desde cero (decisión del dueño, 2026-12-06): el perfil de ejemplo aporta la persona,
 *  el trabajo, las finanzas y el conocimiento musical, pero sin canciones publicadas ni oyentes previos. */
export function desdeCero(p: unknown): Perfil {
  const base = zPerfil.parse(p);
  return { ...base, musica: { ...base.musica, publicaciones: [] } };
}
/** Arquetipos de inicio (DISENO_PUBLICO.md §3 y §14). Decisión del dueño (2026-12-06): por ahora un solo protagonista
 *  (hombre de 40, sin hijos, trabajo estable, endeudado, sabe poco o nada); los otros tres quedan en reserva. */
const ARQUETIPOS = [
  { id: 'protagonista', json: protagonistaJson },
].map((a) => ({ id: a.id, nombre: a.json._arquetipo.nombre, descripcion: a.json._arquetipo.descripcion, perfil: desdeCero(a.json) }));
void perfilJson; void conTiempoJson; void conPlataJson; void volverJson; // en reserva; el perfil de ejemplo sigue siendo el de la consola y el simulador
/** El perfil para las partidas nuevas; una partida cargada usa el suyo sin tocar este. */
let perfilNuevo: Perfil = ARQUETIPOS[0]!.perfil;
let perfil: Perfil = perfilNuevo;
let estado: Estado | null = null;
let semilla = '';

const clp = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-CL');
const dec = (n: number) => (Math.round(n * 10) / 10).toLocaleString('es-CL');
const nombreVar = (k: string) => (k in mundo.reglas.variables ? mundo.reglas.variables[k as VarId].nombre.toLowerCase() : k);
const fmtEfectos = (ef: Record<string, number | undefined>) => Object.entries(ef).filter(([, v]) => v).map(([k, v]) => `${nombreVar(k)} ${v! > 0 ? '+' : ''}${v}`).join(', ');

function exigir(): Estado {
  if (!estado) throw new Error('No hay partida: llama a Denavi.nueva(semilla) o Denavi.cargar(guardado).');
  return estado;
}

/** Lo que una pantalla necesita para dibujar la ronda. Solo datos; los textos de las situaciones los pone Twine. */
export function vista() {
  const e = exigir();
  const r = mundo.reglas;
  const rondaVista = e.fin ? e.ronda : e.ronda - 1;
  const et = r.etapas[e.etapa]!;
  const sig = r.etapas[e.etapa + 1];
  const mejor = mejorOficio(e, r);
  const vars = (grupo: 'vida' | 'carrera') => VARIABLES.filter((v) => r.variables[v].grupo === grupo)
    .map((v: VarId) => ({ id: v, nombre: r.variables[v].nombre, valor: e.vars[v], alerta: alerta(e.vars[v], r), impulso: e.impulso[v] ?? 0, critica: r.variables[v].critica }));
  const s = e.situacion;
  const desafio = mundo.aprender?.preguntas.find((q) => q.id === e.estudio.desafio);
  const tarea = mundo.aprender?.tareas.find((t) => t.id === e.estudio.tarea);
  return {
    ronda: e.ronda,
    periodo: periodoDeRonda(e.ronda, r).texto,
    fecha: periodoDeRonda(e.ronda, r).fecha,
    // Semanas (DISENO_SEMANAS.md): si esta semana pasa algo y por qué; si cierra el mes; qué pasó en la ronda jugada.
    semana: { rutina: !e.fin && e.situacion === null, motivo: e.semana.motivo, cierraMes: tocaCierreDeMes(e.ronda, r), probSituacion: probabilidadDeSituacion(e, r) },
    seguir: SEGUIR,
    mesesCubiertos: e.meta.mesesCubiertos,
    edad: edadEnRonda(e.perfil.persona.edad, e.ronda, r, e.perfil.persona.mesCumpleanos),
    etapa: {
      indice: e.etapa, nombre: et.nombre, descripcion: et.descripcion, requeridos: et.requeridos,
      hitos: et.hitos.map((h) => ({ id: h, nombre: r.hitos.find((x) => x.id === h)?.nombre ?? h, logrado: h in e.hitos })),
      oficio: sig && sig.oficio > 0 ? { pide: sig.oficio, mejor: { aptitud: mejor.aptitud, nivel: Math.floor(mejor.nivel) }, falta: oficioQueFalta(e, e.etapa + 1, r), siguiente: sig.nombre } : null,
    },
    vida: vars('vida'), carrera: vars('carrera'),
    cantidades: { oyentes: e.cantidades.oyentes, publicadas: e.cantidades.cancionesPublicadas, terminadas: e.cantidades.cancionesTerminadas, pesos: e.finanzas.pesos, pesosTexto: clp(e.finanzas.pesos) },
    horasLibres: dec(tiempoLibre(e, r)), descanso: dec(descanso(e, r)),
    riesgo: repartirRiesgo(probabilidadRiesgo(e.vars, r), r),
    racha: e.fracasosSeguidos, cuerda: e.cuerda.activas,
    eventos: e.registro.eventos.filter((x) => x.ronda === rondaVista && x.tipo !== 'final').map((x) => ({ tipo: x.tipo, id: x.id, texto: x.texto })),
    cambios: e.registro.cambios.filter((c) => c.ronda === rondaVista).map((c) => ({ variable: c.variable, antes: c.antes, despues: c.despues, causa: c.causa })),
    tiradas: e.registro.tiradas.filter((t) => t.ronda === rondaVista).map((t) => {
      if (t.tipo === 'opcion') return { tipo: 'opcion', opcion: t.etiqueta, dado: t.dado, umbral: t.umbral, resultado: t.resultado };
      if (t.tipo === 'renovacion') return { tipo: 'renovacion', dado: t.dado, umbral: t.umbral, resultado: t.resultado };
      if (t.tipo === 'riesgo') return { tipo: 'riesgo', dado: t.dado, umbral: t.umbral, resultado: t.resultado };
      return null;
    }).filter((x) => x !== null),
    situacion: s ? {
      id: s.id, persona: s.persona, texto: s.texto,
      opciones: s.opciones.map((o) => ({
        id: o.id, texto: o.texto, origen: o.origen, base: o.prob,
        prob: probabilidadMostrada(e, o, 0, mundo),
        mods: modificadoresDe(e, o, 0, mundo).map((x) => `${x.valor > 0 ? '+' : ''}${x.valor} ${x.causa}`),
        costo: fmtEfectos(o.costo), exito: fmtEfectos(o.exito), fracaso: fmtEfectos(o.fracaso),
        pesos: costoEnPesos(e, o, r), pesosTexto: costoEnPesos(e, o, r) ? clp(costoEnPesos(e, o, r)) : '',
        horas: o.horas ?? 0, ingreso: o.ingreso ?? 0, ingresoTexto: o.ingreso ? clp(o.ingreso) : '',
        habilidad: o.habilidad ?? null, consecuencia: o.consecuencia ?? '', siSale: o.siSale ?? '', siNoSale: o.siNoSale ?? '',
        diferido: o.diferido ? periodoDeRonda(e.ronda + o.diferido.semanas, r).texto : '',
        semanas: o.semanas ?? 1,
        inversionMax: inversionMaxima(e, o, r),
      })),
      pausa: { id: PAUSA, texto: e.ultimaPausa !== null && mesAbsoluto(e.ultimaPausa, r) === mesAbsoluto(e.ronda, r) ? 'Te tomas la semana con calma (la pausa de este mes ya te levantó)' : `Te tomas la semana con calma (${fmtEfectos(r.pausa.efectos)})` },
      pesosPorPunto: clp(pesosPorPuntoInversion(e, r)), porPunto: r.inversion.porPunto,
    } : null,
    desafio: desafio ? { id: desafio.id, tema: desafio.tema, nivel: desafio.nivel, pregunta: desafio.pregunta, grilla: grillaEnTexto(desafio.grilla), opciones: desafio.opciones, correcta: desafio.correcta, explica: desafio.explica, enlace: desafio.enlace ?? '', bono: r.estudio.bono } : null,
    tarea: tarea ? { id: tarea.id, habilidad: tarea.habilidad, texto: conTuEquipo(tarea.texto, e) } : null,
    pendientes: e.carrera.pendientes.map((p) => ({ texto: p.opcion.texto, cuando: periodoDeRonda(p.ronda, r).texto, umbral: p.umbral })),
    plan: e.plan,
    propuestoCuando: e.plan.propuesto ? periodoDeRonda(e.plan.propuesto.ronda, r).fecha : '',
    // Sampledelia (DISENO_SAMPLEDELIA.md): a dónde puedes salir y qué tienes en la caja.
    lugares: (mundo.lugares ?? []).map((l) => ({ id: l.id, tipo: l.tipo, nombre: l.nombre, texto: l.texto, horas: l.horas, pesos: l.pesos, pesosTexto: l.pesos ? clp(l.pesos) : '', discos: l.discos ?? 0, comercial: l.comercial, prestado: l.prestado, joya: l.joya, estilos: l.estilos })),
    tienesAQuien: cercanas(e, r).length > 0,
    sampledelia: {
      caja: e.sampledelia.caja.map((d) => ({ id: d.id, nombre: d.nombre, estilo: d.estilo, energia: d.energia, comercial: d.comercial, prestado: d.prestado, usado: d.usado })),
      capturas: e.sampledelia.capturas, salidas: e.sampledelia.salidas,
      reclamos: e.sampledelia.reclamos.filter((x) => !x.resuelto).map((x) => ({ cancion: x.cancion, cuando: periodoDeRonda(x.ronda, r).texto, llego: x.ronda <= e.ronda })),
    },
    // Tus gustos (DISENO_GUSTOS.md): lo que la partida ya contó de tus maquetas de DenaviLab.
    gustos: { maquetas: e.gustos.vistas.length, generos: Object.entries(e.gustos.generos).sort((a, b) => b[1] - a[1]) },
    // Tu dirección musical (DISENO_DIRECCION_MUSICAL.md): lo que el motor ya lleva, visible en el juego (pedido del dueño, 2026-12-07).
    direccion: {
      estilos: [...e.direccion.estilos].sort((a, b) => b.afinidad - a.afinidad).map((x) => ({
        nombre: x.nombre, afinidad: Math.round(x.afinidad * 10) / 10, tuyo: x.tuyo, dormido: e.ronda - x.ultima >= r.direccion.olvidoTrasSemanas,
      })),
      principal: principal(e.direccion)?.nombre ?? '',
      identidad: NOMBRE_IDENTIDAD[identidad(e.direccion, r)],
      rumbo: e.direccion.rumbo,
      anio: e.registro.eventos.filter((x) => x.tipo === 'musica' && x.id === 'anio').map((x) => x.texto),
      cambios: e.registro.eventos.filter((x) => x.tipo === 'musica' && x.id !== 'anio').map((x) => ({ cuando: periodoDeRonda(x.ronda, r).texto, texto: x.texto })),
      sugeridos: r.direccion.estilosSugeridos,
      produces: e.plan.estiloProduccion ?? principal(e.direccion)?.nombre ?? '',
      escuchas: e.plan.escucha.estilo ?? '',
    },
    // Tu gente (DISENO_RELACIONES.md, DISENO_PERSONAS_INICIATIVA.md): vínculo, confianza, desde cuándo y lo que pasó entre ustedes.
    gente: [...e.personas].sort((a, b) => b.vinculo - a.vinculo).map((p) => ({
      id: p.id, nombre: p.nombre, rol: p.rol, desde: p.desde, anios: periodoDeRonda(e.ronda, r).anio - p.desde,
      vinculo: Math.round(p.vinculo * 10) / 10, confianza: Math.round(p.confianza * 10) / 10, estado: p.estado,
      cuidas: e.plan.cuidar.includes(p.id), sinVerse: e.ronda - p.ultimoContacto, pelea: !!p.pelea,
      espera: p.espera ? p.espera.texto : '', postergaciones: p.postergaciones, callo: p.sinResponder >= r.vinculos.iniciativa.mensajesMax,
      cercana: p.estado === 'abierto' && p.vinculo >= r.vinculos.red.cercanaMin,
      historia: p.historia.slice(-4).map((h) => ({ cuando: periodoDeRonda(h.ronda, r).texto, texto: h.texto })),
    })),
    red: { teCuida: probRedTeCuida(e, r), minCercanas: r.vinculos.red.minCercanas, maxCuidar: r.vinculos.maxCuidar, sinCercanas: e.crecimiento.sinCercanas },
    diario: e.crecimiento.diario.slice(-5).map((d) => ({ cuando: periodoDeRonda(d.ronda, r).texto, texto: d.texto })),
    habilidades: Object.fromEntries(HABILIDADES.map((h) => [h, e.habilidades[h]])) as Record<HabilidadId, number>,
    fin: e.fin, epilogo: e.fin ? epilogo(e, mundo) : null, meta: e.meta,
    jugadas: e.jugadas.length,
  };
}

export type Vista = ReturnType<typeof vista>;

/** Lo que el plan haría en tres meses (DISENO_HORAS_QUE_PESAN.md R5), en frases. */
export function proyectar(plan: Plan): string[] {
  const e = exigir();
  const r = mundo.reglas;
  const despues = proyectarPlan(e, plan, r);
  const partes = HABILIDADES.filter((h) => despues[h] !== e.habilidades[h]).map((h) => `${h} ${dec(e.habilidades[h])} → ${dec(despues[h])}`);
  const d2 = { ...e, plan, habilidades: despues };
  const umbrales = (['sonido', 'directo', 'difusion', 'voz'] as const).map((a) => [a, modificadorHabilidad(nivelDe(e, a, r), r), modificadorHabilidad(nivelDe(d2, a, r), r)] as const)
    .filter(([, a, b]) => a !== b).map(([a, antes, desp]) => `${a} ${antes >= 0 ? '+' : ''}${antes} → ${desp >= 0 ? '+' : ''}${desp}`);
  const prueba = { ...e, plan };
  const lineas = [`Con este plan te quedan ${dec(descanso(prueba, r))} h de descanso a la semana (tienes ${dec(tiempoLibre(e, r))} h libres).`];
  lineas.push(partes.length ? `En tres meses: ${partes.join(' · ')}.` : 'Este plan no mueve ninguna habilidad en tres meses.');
  if (umbrales.length) lineas.push(`Te irá mejor cuando dependa de ti: ${umbrales.join(' · ')}.`);
  return lineas;
}

const VERSION_GUARDADO = 2;

/** Lo que pasó en las semanas que se siguieron, para mostrarlo junto. */
function resumirRutina(antes: Estado, despues: Estado, resumen: Resumen) {
  const r = mundo.reglas;
  const dentro = (ronda: number) => ronda >= resumen.desde && ronda <= resumen.hasta;
  return {
    semanas: resumen.semanas,
    parada: resumen.parada,
    desde: periodoDeRonda(resumen.desde, r).fecha,
    hasta: periodoDeRonda(resumen.hasta, r).fecha,
    pesosAntes: clp(antes.finanzas.pesos),
    pesosDespues: clp(despues.finanzas.pesos),
    cambios: despues.registro.cambios.filter((c) => dentro(c.ronda)).map((c) => ({ variable: c.variable, antes: c.antes, despues: c.despues, causa: c.causa })),
    // Lo que se repite semana a semana (la resistencia, por ejemplo) se dice una sola vez.
    eventos: [...new Map(despues.registro.eventos.filter((x) => dentro(x.ronda) && x.tipo !== 'final').map((x) => [x.texto, { tipo: x.tipo, texto: x.texto }])).values()].slice(-8),
  };
}

export const Denavi = {
  version: '0.1',
  HABILIDADES, HABITOS, MODOS: MODOS_APRENDIZAJE,
  nombresVariables: Object.fromEntries(VARIABLES.map((v) => [v, mundo.reglas.variables[v].nombre])),
  /** Carga un perfil (JSON con la forma de config/perfiles/ejemplo.json) para las partidas nuevas. */
  perfil(p?: unknown) { if (p !== undefined) perfilNuevo = desdeCero(p); return perfilNuevo; },
  arquetipos: () => ARQUETIPOS.map((a) => ({ id: a.id, nombre: a.nombre, descripcion: a.descripcion, edad: a.perfil.persona.edad, cargo: a.perfil.trabajo.cargo ?? a.perfil.trabajo.profesion })),
  nueva(s: string, arquetipo?: string) {
    const a = ARQUETIPOS.find((x) => x.id === arquetipo);
    perfil = a ? a.perfil : perfilNuevo;
    semilla = s || 'denavi'; estado = nuevaPartida(perfil, semilla, mundo); return vista();
  },
  cargar(g: { version?: number; semilla: string; jugadas: Jugada[]; perfil?: unknown }) {
    /* Las partidas guardadas cuando una ronda era un trimestre no se rehacen (DISENO_SEMANAS.md §8.10). */
    if (g.version !== VERSION_GUARDADO) throw new Error('Partida de otra versión del juego');
    perfil = g.perfil ? zPerfil.parse(g.perfil) : perfilNuevo;
    semilla = g.semilla; estado = reconstruir(perfil, g.semilla, g.jugadas, mundo); return vista();
  },
  guardable() { const e = exigir(); return { version: VERSION_GUARDADO, semilla, jugadas: e.jugadas, perfil }; },
  /** «Seguir» (DISENO_SEMANAS.md): juega semanas de rutina hasta que pase algo y las resume. */
  seguir(extras: ExtrasDeRutina = {}, unaSemana = false) {
    try {
      const antes = exigir();
      const { estado: despues, resumen } = seguirRutina(antes, mundo, extras, unaSemana);
      estado = despues;
      return resumirRutina(antes, despues, resumen);
    } catch (err) {
      if (err instanceof JugadaInvalida) return { error: err.message } as const;
      throw err;
    }
  },
  semilla: () => semilla,
  jugadasHechas: () => estado?.jugadas.length ?? -1,
  vista,
  jugar(j: Jugada) {
    try { estado = jugar(exigir(), j, mundo); return vista(); } catch (err) {
      if (err instanceof JugadaInvalida) return { error: err.message } as const;
      throw err;
    }
  },
  cerrar() { estado = cerrarPartida(exigir(), mundo); return vista(); },
  proyectar,
  /** Interpreta el texto de un .denavi (DenaviLab, «Descargar la maqueta»); null si no es una maqueta. */
  maqueta: (texto: string, archivo: string, fecha = '') => maquetaDe(texto, archivo, fecha),
  /** Las maquetas que la partida todavía no contó. */
  maquetasNuevas: (ms: Maqueta[]) => maquetasNuevas(exigir(), ms),
  /** Cómo se nombra un oficio donde lo lee el jugador («tocar en vivo» por «directo»). */
  nombreAptitud: (id: string) => (NOMBRE_APTITUD as Record<string, string>)[id] ?? id,
  conTuEquipo: (texto: string) => conTuEquipo(texto, exigir()),
  /** Fragmentos ({frag:id}: primero lo que dé `buscar`, en Twine el pasaje frag_<id>; si no, el catálogo) y después tu equipo. */
  conTexto: (texto: string, buscar?: (id: string) => string | undefined) => {
    const del = buscadorDe(mundo.fragmentos);
    const pegado = conFragmentos(texto, (id) => buscar?.(id) ?? del(id));
    return estado ? conTuEquipo(pegado, estado) : pegado;
  },
  clp, dec,
};

declare global { interface Window { Denavi: typeof Denavi } }
if (typeof window !== 'undefined') window.Denavi = Denavi;
