// Escalera (DISENO_ESCALERA.md): publicar, oyentes que suben y bajan, fuentes de
// ingreso que se repiten, resultados diferidos, el Fondo con su convenio y la playlist.
import type { Reglas } from '../config/reglas.ts';
import { energiaPorPublicar, sacarPublicadas } from './crear.ts';
import { reclamoAlPublicar } from './sampledelia.ts';
import { d100 } from './azar.ts';
import { mesAbsoluto, periodoDeRonda, rondaDelMes, tocaRenovacion } from './calendario.ts';
import { gastarEnMusica, ingresarDeMusica } from './finanzas.ts';
import { nivelDe } from './horas.ts';
import { aplicarCambio, calcularUmbral, clasificarTirada, esExito } from './reglas.ts';
import type { Carrera, DefFuente, Estado, Fuente, Modificador, Mundo, OpcionPreparada } from './tipos.ts';

export function carreraInicial(oyentes: number): Carrera {
  return {
    ultimaPublicacion: 0, oyentesMax: oyentes, multiplicador: 1, fuentes: [], pendientes: [],
    convenio: null, penalizacionFondo: 0, postulaciones: [],
    convocatorias: [], dejadas: [], ventanasPerdidas: 0, ofertasEnPausa: {},
  };
}

function anotar(b: Estado, id: string, texto: string, tipo: 'carrera' | 'aviso' = 'carrera'): void {
  b.registro.eventos.push({ ronda: b.ronda, tipo, id, texto });
}

// ── Puntos para las fórmulas de la partida a mano ──────────────────────────

/** Audiencia de 0 a 10: 10 oyentes = 2, 100 = 4, 1.000 = 6, 10.000 = 8. */
export function puntosAudiencia(oyentes: number, r: Reglas): number {
  if (oyentes < 1) return 0;
  return Math.min(r.escala.max, Math.floor(r.carrera.audienciaPorDecada * Math.log10(oyentes)));
}

/** Catálogo de 0 a 10: cada 3 canciones publicadas, un punto. */
export function puntosCatalogo(publicadas: number, r: Reglas): number {
  return Math.min(r.escala.max, Math.floor(publicadas / r.carrera.cancionesPorPuntoCatalogo));
}

/** Modificadores de las fórmulas (Fondo y playlist), visibles como cualquier otro. */
export function modificadoresDeFormula(e: Pick<Estado, 'cantidades' | 'vars' | 'carrera'>, o: { formula?: 'fondo' | 'playlist' | 'instituto' }, r: Reglas): Modificador[] {
  const mods: Modificador[] = [];
  const cat = puntosCatalogo(e.cantidades.cancionesPublicadas, r);
  const add = (causa: string, valor: number) => { if (valor !== 0) mods.push({ causa, valor: Math.round(valor) }); };
  if (o.formula === 'fondo') {
    const f = r.carrera.fondo;
    add(`Tu catálogo (${cat} puntos, sobre ${f.sobreCatalogo})`, (cat - f.sobreCatalogo) * f.porCatalogo);
    add(`Tus contactos (${e.vars.contactos}, sobre ${f.sobreContactos})`, (e.vars.contactos - f.sobreContactos) * f.porContactos);
    add('Incumpliste un convenio anterior', e.carrera.penalizacionFondo);
  } else if (o.formula === 'instituto') {
    // Tu partida (adenda v3 §6.7): 50% + 3% por punto de reputación sobre 6 (la carta de aliado va en convocatorias.ts).
    const i = r.convocatorias.instituto;
    add(`Tu reputación (${e.vars.reputacion}, sobre ${i.sobreReputacion})`, (e.vars.reputacion - i.sobreReputacion) * i.porReputacion);
  } else if (o.formula === 'playlist') {
    const p = r.carrera.playlist;
    const aud = puntosAudiencia(e.cantidades.oyentes, r);
    add(`Tu audiencia (${aud} puntos, sobre ${p.sobreAudiencia})`, (aud - p.sobreAudiencia) * p.porAudiencia);
    add(`Tu catálogo (${cat} puntos, sobre ${p.sobreCatalogo})`, (cat - p.sobreCatalogo) * p.porCatalogo);
  }
  return mods;
}

// ── Publicar y oyentes ──────────────────────────────────────────────────────

export function oyentesPorCancion(e: Pick<Estado, 'habilidades' | 'perfil' | 'equipo' | 'plan'>, r: Reglas): number {
  const p = r.carrera.publicar;
  return p.oyentesBase * (1 + nivelDe(e, 'sonido', r) * p.porSonido + e.habilidades.difusion * p.porDifusion);
}

/** Publica las canciones que dice el plan (sin dado): pasan de terminadas a publicadas y traen oyentes. */
export function publicar(b: Estado, r: Reglas): number {
  const n = Math.min(b.plan.publicar, b.cantidades.cancionesTerminadas, r.carrera.publicar.maximoPorSemana);
  if (n <= 0) return 0;
  const c = b.carrera;
  // La energía de cada canción (DISENO_CREAR.md, R67 La energía) mueve sus oyentes.
  const energias = energiaPorPublicar(b, n);
  const factor = energias.reduce((s, x) => s + 1 + (x - 5) * r.crear.porEnergiaOyentes, 0);
  // R59: si haces canciones para el algoritmo, llegan a más gente.
  const algoritmo = b.plan.para === 'algoritmo' ? r.crear.para.algoritmoOyentes : 1;
  const nuevos = Math.round(factor * algoritmo * oyentesPorCancion(b, r) * c.multiplicador);
  // Las canciones con registro que salen ahora (las sin registro, de opciones, se publican primero y no tienen sample).
  const publicadas = b.crear.porPublicar.slice(0, n);
  reclamoAlPublicar(b, publicadas, r);
  sacarPublicadas(b, n);
  b.cantidades.cancionesTerminadas -= n;
  b.cantidades.cancionesPublicadas += n;
  b.cantidades.oyentes += nuevos;
  // Subir una canción cuesta sus horas la misma semana (DISENO_SEMANAS.md §2).
  b.finanzas.semana.horasOpcion += n * r.carrera.publicar.horasPorCancion;
  c.ultimaPublicacion = b.ronda;
  const extra = c.multiplicador > 1 ? ` (×${c.multiplicador} por la playlist o el sello)` : '';
  c.multiplicador = 1;
  anotar(b, 'publicada', `Publicaste ${n === 1 ? 'una canción' : `${n} canciones`}: ${nuevos} oyentes nuevos${extra}.`);
  return n;
}

/** Al cierre de mes: sin publicar, la gente se olvida: −3,5% por mes tras 6 meses, con piso del 30% del máximo. */
export function olvidoDeOyentes(b: Estado, r: Reglas): void {
  const o = r.carrera.oyentes;
  const c = b.carrera;
  c.oyentesMax = Math.max(c.oyentesMax, b.cantidades.oyentes);
  if (mesAbsoluto(b.ronda, r) - mesAbsoluto(Math.max(1, c.ultimaPublicacion), r) < o.mesesSinPublicar) return;
  const piso = Math.floor(c.oyentesMax * o.piso);
  const nuevo = Math.max(piso, Math.floor(b.cantidades.oyentes * (1 - o.caida)));
  if (nuevo < b.cantidades.oyentes) b.cantidades.oyentes = nuevo;
}

/** Distribución digital: cada diciembre, si tienes algo publicado. */
export function cobrarDistribucion(b: Estado, r: Reglas): void {
  if (tocaRenovacion(b.ronda, r) && b.cantidades.cancionesPublicadas > 0) {
    gastarEnMusica(b, r.carrera.publicar.distribucionAnual, 'Distribución digital (anual)', r);
  }
}

// ── Fuentes de ingreso ──────────────────────────────────────────────────────

export function abrirFuente(b: Estado, def: DefFuente, r: Reglas): void {
  const c = b.carrera;
  const ya = c.fuentes.find((f) => f.id === def.id);
  const restantes = def.meses ?? null;
  const inicio = def.mesInicio ? rondaDelMes(b.ronda + 1, def.mesInicio, r) : undefined;
  if (ya) { ya.restantes = restantes; if (inicio) ya.inicio = inicio; return; }
  c.fuentes.push({ ...def, desde: b.ronda, restantes, ...(inicio ? { inicio } : {}) });
  const desde = inicio ? `, desde ${periodoDeRonda(inicio, r).texto}` : '';
  anotar(b, 'fuente', `Nueva fuente de ingreso: ${def.nombre} (${def.horasSemana} h a la semana${desde}).`);
}

const activa = (f: Fuente, ronda: number) => f.inicio === undefined || ronda >= f.inicio;


export function perderFuente(b: Estado, motivo: string): void {
  const f = b.carrera.fuentes.pop();
  if (f) anotar(b, 'fuente_perdida', `${motivo}: perdiste ${f.nombre}.`);
}

/** Al cierre de mes: cada fuente paga su mes y descuenta uno. */
export function cobrarFuentes(b: Estado, r: Reglas): void {
  const c = b.carrera;
  for (const f of c.fuentes) {
    if (!activa(f, b.ronda)) continue;
    ingresarDeMusica(b, f.pesosMes, f.nombre, r);
    if (f.restantes !== null) f.restantes -= 1;
  }
  for (const f of c.fuentes.filter((x) => x.restantes === 0)) anotar(b, 'fuente_fin', `Terminó: ${f.nombre}.`);
  c.fuentes = c.fuentes.filter((x) => x.restantes !== 0);
}

export function soltarFuentes(b: Estado, ids: string[]): void {
  for (const id of ids) {
    const f = b.carrera.fuentes.find((x) => x.id === id);
    if (!f) continue;
    b.carrera.fuentes = b.carrera.fuentes.filter((x) => x.id !== id);
    anotar(b, 'fuente_soltada', `Soltaste ${f.nombre}.`);
  }
}

// ── Resultados diferidos ────────────────────────────────────────────────────

/** Guarda la opción para resolverla después, con la probabilidad de hoy. */
export function diferir(b: Estado, o: OpcionPreparada, umbralBase: number, mods: Modificador[], r: Reglas): void {
  const rondas = o.diferido!.semanas;
  const { diferido: _, ...resto } = o;
  b.carrera.pendientes.push({ ronda: b.ronda + rondas, desde: b.ronda, opcion: resto, umbralBase, modificadores: mods, umbral: calcularUmbral(umbralBase, mods, r) });
  if (o.formula === 'fondo') b.carrera.postulaciones.push(b.ronda);
  anotar(b, 'pendiente', `Queda pendiente: ${o.texto} (se resuelve en ${periodoDeRonda(b.ronda + rondas, r).texto}).`);
}

/** Resuelve lo que vence esta ronda. `alResolver` aplica los efectos de éxito y fracaso como en una opción. */
export function resolverPendientes(b: Estado, m: Mundo, alResolver: (b: Estado, o: OpcionPreparada, exito: boolean, grande: boolean) => void): void {
  const r = m.reglas;
  const vencen = b.carrera.pendientes.filter((p) => p.ronda <= b.ronda);
  b.carrera.pendientes = b.carrera.pendientes.filter((p) => p.ronda > b.ronda);
  for (const p of vencen) {
    const t = (m.d100 ?? d100)(b.azar);
    b.azar = t.estado;
    const res = clasificarTirada(t.valor, p.umbral, r);
    b.registro.tiradas.push({
      ronda: b.ronda, tipo: 'diferido', etiqueta: p.opcion.id, umbralBase: p.umbralBase,
      modificadores: p.modificadores, umbral: p.umbral, dado: t.valor, resultado: res,
    });
    const ok = esExito(res);
    anotar(b, 'resuelto', `Lo que elegiste en ${periodoDeRonda(p.desde, r).texto} se resolvió: ${p.opcion.texto} — ${ok ? 'salió bien' : 'no salió'}.`);
    alResolver(b, p.opcion, ok, res === 'exito_grande' || res === 'fracaso_grande');
  }
}

// ── El Fondo y su convenio ──────────────────────────────────────────────────

export function firmarConvenio(b: Estado, r: Reglas): void {
  const f = r.carrera.fondo;
  b.carrera.convenio = {
    monto: f.monto, hitos: f.hitos, cumplidos: 0, plazo: b.ronda + f.semanasPorHito, prorroga: false,
    honorarioPorHito: Math.round((f.monto * f.fraccionHonorarios) / f.hitos),
  };
  anotar(b, 'convenio', `Firmaste el convenio del Fondo: ${f.hitos} hitos, el primero vence la ${periodoDeRonda(b.ronda + f.semanasPorHito, r).texto}.`);
}

/** La opción de cumplir el hito del convenio, que aparece en cada semana con situación mientras haya convenio. */
export function opcionDeConvenio(b: Estado, r: Reglas): OpcionPreparada | null {
  const cv = b.carrera.convenio;
  if (!cv) return null;
  const f = r.carrera.fondo;
  return {
    id: 'convenio_hito', texto: `Cumples el hito ${cv.cumplidos + 1} de ${cv.hitos} del convenio del Fondo (vence en ${periodoDeRonda(cv.plazo, r).texto})`,
    prob: f.probHito, costo: {}, exito: {}, fracaso: {}, horas: f.horasHito, ingreso: cv.honorarioPorHito,
    especial: 'convenio_hito', origen: 'convenio',
  };
}

export function cumplirHitoConvenio(b: Estado, r: Reglas): void {
  const cv = b.carrera.convenio;
  if (!cv) return;
  cv.cumplidos += 1;
  if (cv.cumplidos >= cv.hitos) {
    b.carrera.convenio = null;
    aplicarCambio(b, 'credibilidad', 1, 'Cerraste el convenio del Fondo cumpliendo todo', r);
    anotar(b, 'convenio_cerrado', 'Cerraste el convenio del Fondo cumpliendo todos los hitos.');
  } else {
    cv.plazo = b.ronda + r.carrera.fondo.semanasPorHito;
    cv.prorroga = false;
    anotar(b, 'convenio_hito', `Cumpliste el hito ${cv.cumplidos} del convenio.`);
  }
}

/** Al cierre: si el hito venció, una prórroga; si vuelve a vencer, se cierra con incumplimiento. */
export function revisarConvenio(b: Estado, r: Reglas): void {
  const cv = b.carrera.convenio;
  if (!cv || b.ronda < cv.plazo) return;
  const f = r.carrera.fondo;
  if (!cv.prorroga) {
    cv.prorroga = true;
    cv.plazo = b.ronda + f.semanasPorHito;
    anotar(b, 'prorroga', `Venció el hito ${cv.cumplidos + 1} del convenio: pediste la prórroga (la única). Nuevo plazo: ${periodoDeRonda(cv.plazo, r).texto}.`);
    return;
  }
  b.carrera.convenio = null;
  b.carrera.penalizacionFondo += f.penalizacionIncumplir;
  aplicarCambio(b, 'reputacion', -1, 'Venció un hito del convenio del Fondo', r);
  aplicarCambio(b, 'credibilidad', -1, 'Incumpliste el convenio del Fondo', r);
  anotar(b, 'convenio_incumplido', `Se cerró el convenio con incumplimiento: no recibes los honorarios que faltaban y tus próximas postulaciones tienen ${f.penalizacionIncumplir}%.`);
}

/** Con un evento de riesgo, a veces se pierde una fuente de ingreso. */
export function riesgoParaFuentes(b: Estado, m: Mundo): void {
  if (b.carrera.fuentes.length === 0) return;
  const t = (m.d100 ?? d100)(b.azar);
  b.azar = t.estado;
  b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: 'riesgo para tus fuentes', elegido: String(t.valor) });
  if (t.valor <= m.reglas.carrera.fuentes.perderConRiesgo) perderFuente(b, 'Un imprevisto');
}


/** Al cierre de mes: la escena te olvida si dejas de publicar (DISENO_AJUSTES_REGLAS.md, parte D), en meses. */
export function olvidoDeReputacion(b: Estado, r: Reglas): void {
  const o = r.olvidoReputacion;
  const sin = mesAbsoluto(b.ronda, r) - mesAbsoluto(Math.max(1, b.carrera.ultimaPublicacion), r);
  if (b.vars.reputacion <= o.piso) return;
  if (sin === o.mesesSinPublicar - 1) {
    anotar(b, 'olvido_cerca', `Llevas ${sin} meses sin publicar: si no publicas el próximo, la escena empieza a olvidarte.`, 'aviso');
  }
  if (sin < o.mesesSinPublicar || (sin - o.mesesSinPublicar) % o.cadaMeses !== 0) return;
  aplicarCambio(b, 'reputacion', Math.max(o.baja, o.piso - b.vars.reputacion), `Llevas ${sin} meses sin publicar: la escena te olvida`, r);
}
