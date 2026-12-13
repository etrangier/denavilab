// Relaciones y crecimiento personal (DISENO_RELACIONES.md): personas con vínculo,
// confianza y estado; cuidar y descuidar; peleas, rupturas y reparaciones; opciones
// de cuidado; apoyo con nombre; y el diario de crecimiento personal.
// Todo se activa solo si el perfil trae personas: si no, "vínculos" sigue siendo una variable.
import type { Perfil } from '../config/perfil.ts';
import type { Efectos, Reglas } from '../config/reglas.ts';
import type { Apoyo } from '../datos/esquema.ts';
import { d100En, elegirEn } from './azar.ts';
import { mesAbsoluto, periodoDeRonda, tocaRenovacion } from './calendario.ts';
import { moverPesos } from './finanzas.ts';
import { aplicarCambio } from './reglas.ts';
import type { Crecimiento, EntradaDiario, Estado, Modificador, OpcionPreparada, Persona, SituacionPreparada, TipoCuidado } from './tipos.ts';

const redondear = (x: number) => Math.round(x * 100) / 100;

export function personasIniciales(p: Perfil): Persona[] {
  return p.personas.map((x) => ({
    id: x.id, nombre: x.nombre, rol: x.rol, desde: x.desde,
    vinculo: x.vinculo, confianza: x.confianza ?? x.vinculo, estado: x.estado,
    ultimoContacto: 0, mesesAltos: 0, pelea: null, ultimaAyuda: null, ultimaReparacion: null,
    espera: null, postergaciones: 0, postergacionesTotal: 0, sinResponder: 0,
    ...(x.origen ? { origen: x.origen } : {}),
    sinVerificar: x.confianza === undefined ? ['confianza'] : [],
    historia: [],
  }));
}

export function crecimientoInicial(): Crecimiento {
  return { diario: [], rachaHabitos: 0, rachaCalma: 0, procesado: null, sinCercanas: 0, ultimoMensaje: null };
}

export const conRed = (e: Pick<Estado, 'personas'>): boolean => e.personas.length > 0;

export function buscarPersona(e: Pick<Estado, 'personas'>, id: string | undefined): Persona | undefined {
  return id ? e.personas.find((x) => x.id === id) : undefined;
}

/** La persona de tu red que aparece en una situación: por id, o por el nombre exacto. */
export function personaDeSituacion(e: Pick<Estado, 'personas'>, s: { persona: { nombre: string; id?: string } }): Persona | undefined {
  return s.persona.id ? buscarPersona(e, s.persona.id) : e.personas.find((x) => x.nombre === s.persona.nombre);
}

function anotar(b: Estado, tipo: 'vinculo' | 'vida', id: string, texto: string): void {
  b.registro.eventos.push({ ronda: b.ronda, tipo, id, texto });
}

function historia(b: Estado, p: Persona, texto: string): void {
  p.historia.push({ ronda: b.ronda, texto });
}

export function anotarDiario(b: Estado, tipo: EntradaDiario['tipo'], texto: string): void {
  b.crecimiento.diario.push({ ronda: b.ronda, tipo, texto });
  anotar(b, 'vida', `diario_${tipo}`, `Diario: ${texto}`);
}

// ── Descanso compartido, red que sostiene y soledad (DISENO_DESCANSO_COMPARTIDO.md) ─

/** Las personas que cuidas en tu semana (abiertas, en el plan, hasta el máximo). */
export function cuidadas(e: Pick<Estado, 'personas' | 'plan'>, r: Reglas): Persona[] {
  return e.plan.cuidar.map((id) => buscarPersona(e, id)).filter((p): p is Persona => !!p && p.estado === 'abierto').slice(0, r.vinculos.maxCuidar);
}

/** A: horas a la semana con tu gente que también descansan (la mitad de las que van a quien cuidas, con vínculo 5 o más y sin pelea). */
export function descansoConTuGente(e: Pick<Estado, 'personas' | 'plan'>, r: Reglas): number {
  const cs = cuidadas(e, r);
  if (cs.length === 0) return 0;
  const dc = r.vinculos.descansoCompartido;
  const buenas = cs.filter((p) => p.vinculo >= dc.vinculoMin && !p.pelea).length;
  return (e.plan.vinculos / cs.length) * buenas * dc.fraccion;
}

/** B: personas abiertas con vínculo 7 o más. */
export function cercanas(e: Pick<Estado, 'personas'>, r: Reglas): Persona[] {
  return e.personas.filter((p) => p.estado === 'abierto' && p.vinculo >= r.vinculos.red.cercanaMin).sort((a, b) => b.vinculo - a.vinculo);
}

/** B: probabilidad de que alguien te cuide en un imprevisto de salud (0 si tienes menos de 2 cercanas). */
export function probRedTeCuida(e: Pick<Estado, 'personas'>, r: Reglas): number {
  const n = cercanas(e, r).length;
  const red = r.vinculos.red;
  if (n < red.minCercanas) return 0;
  return Math.min(red.tope, red.base + red.porCercana * (n - red.minCercanas));
}

/** B: recuperar salud o motivación es más fácil acompañado. */
export function modificadoresDeRed(e: Pick<Estado, 'personas'>, o: Pick<OpcionPreparada, 'origen' | 'id'>, r: Reglas): Modificador[] {
  if (o.origen !== 'recuperacion' || (o.id !== 'recuperar_salud' && o.id !== 'recuperar_motivacion')) return [];
  const n = cercanas(e, r).length;
  const red = r.vinculos.red;
  const valor = Math.min(red.recuperacionTope, n * red.recuperacionPorCercana);
  return valor ? [{ causa: `Tu gente cercana (${n})`, valor }] : [];
}

/** C: la soledad pesa (se cuenta por mes). Va al final del cierre de vínculos. */
function soledad(b: Estado, r: Reglas): void {
  const so = r.vinculos.soledad;
  const c = b.crecimiento;
  c.sinCercanas = cercanas(b, r).length === 0 ? c.sinCercanas + 1 : 0;
  if (c.sinCercanas === 0) return;
  if (c.sinCercanas % so.meses === so.meses - 1) {
    anotar(b, 'vinculo', 'aviso_soledad', 'Hace casi un año que no tienes a nadie cerca. Si sigue así, la soledad te va a pesar.');
  }
  if (c.sinCercanas % so.meses === 0) aplicarCambio(b, 'motivacion', so.motivacion, `${c.sinCercanas} meses sin nadie cerca`, r);
}

// ── El vínculo y la variable derivada ───────────────────────────────────────

/** Cambia el vínculo de una persona (con tope 0–10) y recalcula la variable "vínculos". */
export function moverVinculo(b: Estado, p: Persona, delta: number, causa: string, r: Reglas): void {
  const v = r.vinculos;
  const antes = p.vinculo;
  p.vinculo = redondear(Math.min(v.escala.max, Math.max(v.escala.min, p.vinculo + delta)));
  if (p.vinculo !== antes) historia(b, p, `${causa} (${fmt(antes)} → ${fmt(p.vinculo)})`);
  sincronizarVinculos(b, causa, r);
}

/** "Vínculos" = promedio de tus 3 vínculos abiertos más altos, redondeado. */
export function vinculosDerivados(e: Pick<Estado, 'personas'>, r: Reglas): number {
  const abiertos = e.personas.filter((x) => x.estado === 'abierto').map((x) => x.vinculo).sort((a, b) => b - a).slice(0, r.vinculos.promedioDe);
  if (abiertos.length === 0) return 0;
  return Math.round(abiertos.reduce((s, x) => s + x, 0) / abiertos.length);
}

export function sincronizarVinculos(b: Estado, causa: string, r: Reglas): void {
  if (!conRed(b)) return;
  const nuevo = vinculosDerivados(b, r);
  const antes = b.vars.vinculos;
  if (nuevo === antes) return;
  b.vars.vinculos = nuevo;
  b.registro.cambios.push({ ronda: b.ronda, variable: 'vinculos', antes, despues: nuevo, causa });
}

/**
 * Un efecto sobre "vínculos" (de una opción o del apoyo) cae sobre una persona: la de la opción.
 * Si no hay: lo bueno, a quien cuidas con el vínculo más bajo; lo malo, a tu vínculo más cercano.
 */
export function vinculoPorEfecto(b: Estado, delta: number, causa: string, r: Reglas, personaId?: string): void {
  const abiertas = b.personas.filter((x) => x.estado === 'abierto');
  const cuidadas = abiertas.filter((x) => b.plan.cuidar.includes(x.id));
  const p = buscarPersona(b, personaId) ?? (delta > 0
    ? [...(cuidadas.length ? cuidadas : abiertas)].sort((a, c) => a.vinculo - c.vinculo)[0]
    : [...abiertas].sort((a, c) => c.vinculo - a.vinculo)[0]);
  if (!p) return;
  moverVinculo(b, p, delta, causa, r);
}

// ── Modificadores y condiciones ─────────────────────────────────────────────

/** Una opción con alguien de tu red: (vínculo − 5) × 1; el apoyo, × 2. Las de cuidado, por la confianza. */
export function modificadoresDePersona(e: Pick<Estado, 'personas'>, o: Pick<OpcionPreparada, 'persona' | 'cuidado' | 'origen' | 'postura' | 'convocatoria'>, r: Reglas): Modificador[] {
  const p = buscarPersona(e, o.persona);
  if (!p) return [];
  const v = r.vinculos;
  const mods: Modificador[] = [];
  if (o.cuidado) {
    const por = o.cuidado === 'conversacion' ? v.conversacion.porConfianza : o.cuidado === 'reparacion' ? v.reparacion.porConfianza : o.cuidado === 'retomar' ? v.retomar.porConfianza : 0;
    const valor = Math.round(p.confianza * por);
    if (valor) mods.push({ causa: `Confianza con ${p.nombre} (${fmt(p.confianza)})`, valor });
    if (o.cuidado === 'responder') mods.push({ causa: `${p.nombre} te buscó primero`, valor: v.iniciativa.modificador });
    if (o.postura === 'sin_justificar') mods.push({ causa: 'Sin justificarte', valor: v.postura.sinJustificar });
    if (o.postura === 'razones') mods.push({ causa: 'Explicas tus razones', valor: v.postura.razones });
  } else if (o.convocatoria?.paso !== 'carta') { // la carta tiene su propio modificador de vínculo (convocatorias.ts)
    const por = o.origen === 'apoyo' ? v.apoyo.porPunto : v.porNivel;
    const valor = Math.round((Math.floor(p.vinculo) - v.nivelMedio) * por);
    if (valor) mods.push({ causa: `Tu vínculo con ${p.nombre} (${Math.floor(p.vinculo)})`, valor });
  }
  // Parte B: cada vez que la hiciste esperar, cuesta un poco más.
  if (p.postergaciones > 0) {
    mods.push({ causa: `La postergaste ${p.postergaciones} ${p.postergaciones === 1 ? 'vez' : 'veces'}`, valor: Math.max(v.postergacion.tope, v.postergacion.porVez * p.postergaciones) });
  }
  return mods;
}

/** Condición del catálogo: "esta persona con vínculo N o más". Una persona cerrada no aparece. */
export function cumpleCondicionPersona(e: Pick<Estado, 'personas'>, c: { persona?: string; min?: number; max?: number }): boolean {
  if (!c.persona) return true;
  const p = buscarPersona(e, c.persona);
  // Si no es de tu red: un mínimo de vínculo pide haberla conocido (los arcos, DISENO_PUBLICO.md §13b);
  // un máximo solo, no aplica.
  if (!p) return c.min === undefined;
  if (p.estado === 'cerrado') return false;
  return (c.min === undefined || p.vinculo >= c.min) && (c.max === undefined || p.vinculo <= c.max);
}

// ── Lo que pasa al jugar con alguien ────────────────────────────────────────

function contacto(b: Estado, p: Persona): void {
  p.ultimoContacto = b.ronda;
  p.sinResponder = 0;
  if (p.estado === 'pausa') {
    p.estado = 'abierto';
    historia(b, p, 'Retomaron el contacto');
  }
}

/** Tras una opción de la situación con esa persona: ± al vínculo; un fracaso grande es una pelea. */
export function trasOpcionConPersona(b: Estado, o: OpcionPreparada, resultado: 'exito' | 'exito_grande' | 'fracaso' | 'fracaso_grande', r: Reglas): void {
  const p = buscarPersona(b, o.persona);
  if (!p || o.cuidado || o.origen === 'apoyo') return;
  const v = r.vinculos;
  contacto(b, p);
  // Pedir una carta (DISENO_CONVOCATORIAS.md): si sale mal, no alcanzó a mandártela; no es pelea.
  if (o.convocatoria) return;
  if (resultado === 'fracaso_grande') {
    // Parte D: algo salió muy mal con alguien que quieres.
    if (p.vinculo >= v.patrones.controlarVinculo) {
      anotar(b, 'vinculo', 'patron_controlar', `Algo salió muy mal en algo que hacías con ${p.nombre}, alguien que quieres.`);
    }
    // Con alguien que apenas conoces no hay pelea: la relación se enfría.
    if (p.vinculo < v.pelea.vinculoMin) moverVinculo(b, p, v.pelea.enfriar, `Salió muy mal con ${p.nombre}: la relación se enfría`, r);
    else pelea(b, p, r);
    return;
  }
  const ok = resultado === 'exito' || resultado === 'exito_grande';
  moverVinculo(b, p, ok ? v.porOpcionExito : v.porOpcionFracaso, ok ? `Salió bien con ${p.nombre}` : `No salió con ${p.nombre}`, r);
}

export function pelea(b: Estado, p: Persona, r: Reglas): void {
  const pl = r.vinculos.pelea;
  if (p.confianza < pl.confianzaAguanta) p.confianza = Math.max(0, p.confianza + pl.confianza);
  p.pelea = { ronda: b.ronda, evitada: 0 };
  moverVinculo(b, p, pl.vinculo, `Pelea con ${p.nombre}`, r);
  anotar(b, 'vinculo', 'pelea', `Te peleaste con ${p.nombre}. Queda una conversación pendiente.`);
}

function ruptura(b: Estado, p: Persona, r: Reglas): void {
  const ru = r.vinculos.ruptura;
  p.estado = 'cerrado';
  p.pelea = null;
  p.confianza = Math.max(0, p.confianza + ru.confianza);
  historia(b, p, 'Ruptura');
  sincronizarVinculos(b, `Ruptura con ${p.nombre}`, r);
  aplicarCambio(b, 'motivacion', ru.motivacion, `Ruptura con ${p.nombre}`, r);
  anotar(b, 'vinculo', 'ruptura', `Se rompió tu relación con ${p.nombre}. Una vez al año podrás intentar repararla.`);
}

// ── Opciones de cuidado ─────────────────────────────────────────────────────

const porConfianza = (xs: Persona[]) => [...xs].sort((a, b) => b.confianza - a.confianza || b.vinculo - a.vinculo)[0];

/**
 * Las opciones de tu gente de la semana, en orden de urgencia: una persona por semana.
 * La conversación difícil y la reparación vienen en dos posturas (parte C).
 */
export function opcionesDeCuidado(b: Estado, r: Reglas): OpcionPreparada[] {
  if (!conRed(b)) return [];
  const v = r.vinculos;
  const ps = b.personas;
  const crear = (tipo: TipoCuidado, p: Persona, prob: number, texto: string, exito: Efectos = {}, extra: Partial<OpcionPreparada> = {}): OpcionPreparada => ({
    id: `cuidado_${tipo}_${p.id}`, texto, prob, costo: {}, exito, fracaso: {}, persona: p.id, cuidado: tipo, origen: 'cuidado', ...extra,
  });
  const dosPosturas = (tipo: TipoCuidado, p: Persona, prob: number, inicio: string): OpcionPreparada[] => [
    crear(tipo, p, prob, `${inicio} y le pides perdón sin justificarte`, {}, { postura: 'sin_justificar' }),
    { ...crear(tipo, p, prob, `${inicio} y le explicas tus razones`, {}, { postura: 'razones' }), id: `cuidado_${tipo}_${p.id}_razones` },
  ];
  const conPelea = porConfianza(ps.filter((p) => p.pelea && p.pelea.ronda < b.ronda && p.estado !== 'cerrado'));
  if (conPelea) return dosPosturas('conversacion', conPelea, v.conversacion.base, `Tienes la conversación difícil con ${conPelea.nombre}`);
  const escribio = porConfianza(ps.filter((p) => p.estado !== 'cerrado' && p.espera?.tipo === 'mensaje'));
  if (escribio) {
    return [crear('responder', escribio, v.iniciativa.responder.prob, `Le respondes a ${escribio.nombre}, que te escribió`, {}, { horas: v.iniciativa.responder.horas })];
  }
  const invita = porConfianza(ps.filter((p) => p.estado !== 'cerrado' && p.espera?.tipo === 'invitacion'));
  if (invita) {
    return [crear('invitacion', invita, v.invitacion.prob, `${invita.espera!.texto} (cuesta ${clp(v.invitacion.costoPesos)})`, { motivacion: v.invitacion.motivacion })];
  }
  const cerrada = porConfianza(ps.filter((p) => p.estado === 'cerrado' && (p.reparacionDesde != null
    ? b.ronda >= p.reparacionDesde
    : p.ultimaReparacion === null || b.ronda - p.ultimaReparacion >= v.reparacion.cadaSemanas)));
  if (cerrada) return dosPosturas('reparacion', cerrada, v.reparacion.base, `Buscas a ${cerrada.nombre} para intentar reparar lo que se rompió`);
  const enPausa = porConfianza(ps.filter((p) => p.estado === 'pausa'));
  if (enPausa) return [crear('retomar', enPausa, v.retomar.base, `Le escribes a ${enPausa.nombre} después de mucho tiempo`)];
  const lejos = porConfianza(ps.filter((p) => p.estado === 'abierto' && b.ronda - p.ultimoContacto >= v.visita.sinVerTrasSemanas));
  if (lejos) return [crear('visita', lejos, v.visita.prob, `Vas a ver a ${lejos.nombre} un fin de semana (cuesta ${clp(v.visita.costoPesos)})`, {}, { horas: v.visita.horas })];
  const agradecer = porConfianza(ps.filter((p) => p.estado === 'abierto' && p.vinculo >= v.cena.vinculoMin && p.ultimaAyuda !== null && b.ronda - p.ultimaAyuda <= v.cena.ayudaUltimasSemanas));
  if (agradecer) return [crear('cena', agradecer, v.cena.prob, `Invitas a ${agradecer.nombre} a una cena para agradecerle (cuesta ${clp(v.cena.costoPesos)})`, { motivacion: v.cena.motivacion })];
  return [];
}

/** La primera opción de tu gente de la semana (o ninguna). */
export function opcionDeCuidado(b: Estado, r: Reglas): OpcionPreparada | null {
  return opcionesDeCuidado(b, r)[0] ?? null;
}

// ── Personas con iniciativa (DISENO_PERSONAS_INICIATIVA.md) ─────────────────

/** Parte A: una persona como máximo te escribe por mes (DISENO_SEMANAS.md §5). Usa el azar de la partida. */
export function teEscriben(b: Estado, r: Reglas): void {
  if (!conRed(b)) return;
  const ini = r.vinculos.iniciativa;
  if (b.personas.some((p) => p.espera?.tipo === 'mensaje')) return;
  const um = b.crecimiento.ultimoMensaje;
  if (um !== null && mesAbsoluto(um, r) === mesAbsoluto(b.ronda, r)) return;
  const cands = b.personas.filter((p) => p.estado === 'abierto' && p.vinculo >= ini.vinculoMin && !p.espera && !p.pelea &&
    b.ronda - p.ultimoContacto >= ini.sinVerSemanas && p.sinResponder < ini.mensajesMax);
  if (cands.length === 0) return;
  const prob = (p: Persona) => Math.min(ini.tope, ini.base + ini.porPunto * (Math.floor(p.vinculo) - ini.vinculoMin));
  const p = cands[elegirEn(b, 'iniciativa', cands.map(prob))]!;
  const pr = prob(p);
  const t = { valor: d100En(b, 'iniciativa') };
  const ok = t.valor <= pr;
  b.registro.tiradas.push({
    ronda: b.ronda, tipo: 'iniciativa', etiqueta: `¿${p.nombre} te escribe?`, umbralBase: pr, modificadores: [], umbral: pr,
    dado: t.valor, resultado: ok ? 'exito' : 'fracaso',
  });
  b.crecimiento.ultimoMensaje = b.ronda;
  if (!ok) return;
  p.espera = { tipo: 'mensaje', texto: `${p.nombre} te escribió`, desde: b.ronda };
  historia(b, p, p.sinResponder > 0 ? 'Te volvió a escribir' : 'Te escribió primero');
}

/** Las personas que te esperaban esta semana (una por persona, aunque tenga dos opciones). */
function teEsperaban(b: Estado): Persona[] {
  const ids = new Set((b.situacion?.opciones ?? [])
    .filter((o) => o.origen === 'cuidado' && (o.cuidado === 'responder' || o.cuidado === 'invitacion' || o.cuidado === 'conversacion'))
    .map((o) => o.persona!));
  return b.personas.filter((p) => ids.has(p.id));
}

/** Parte B: al elegir, quien te esperaba y no fue elegido suma una postergación. */
export function revisarPostergaciones(b: Estado, elegida: string, r: Reglas): void {
  if (!conRed(b) || !b.situacion) return;
  const o = b.situacion.opciones.find((x) => x.id === elegida);
  const texto = o ? o.texto : 'una pausa';
  for (const p of teEsperaban(b)) {
    if (o?.persona === p.id) continue;
    postergar(b, p, texto, r);
  }
}

function postergar(b: Estado, p: Persona, elegiste: string, r: Reglas): void {
  const v = r.vinculos;
  p.postergaciones += 1;
  p.postergacionesTotal += 1;
  historia(b, p, `Postergaste a ${p.nombre}: elegiste «${elegiste}»`);
  anotar(b, 'vinculo', 'postergacion', `${p.nombre} te esperaba y elegiste otra cosa (${p.postergaciones} ${p.postergaciones === 1 ? 'vez' : 'veces'}).`);
  if (p.postergaciones % v.postergacion.cadaParaVinculo === 0) {
    moverVinculo(b, p, v.postergacion.vinculo, `Hiciste esperar a ${p.nombre} ${p.postergaciones} veces`, r);
  }
  if (p.espera?.tipo === 'mensaje') {
    p.espera = null;
    p.sinResponder += 1;
    if (p.sinResponder >= v.iniciativa.mensajesMax) {
      historia(b, p, 'Dejó de escribirte');
      anotar(b, 'vinculo', 'dejo_de_escribir', `${p.nombre} te escribió ${p.sinResponder} veces sin respuesta. No va a volver a escribirte: ahora te toca a ti.`);
    }
  }
}

/** Al elegir una opción con alguien: fuiste. Si la habías hecho esperar, rompiste el patrón (parte D). */
export function alElegirConPersona(b: Estado, o: OpcionPreparada, r: Reglas): void {
  const p = buscarPersona(b, o.persona);
  if (!p) return;
  if (p.postergaciones >= r.vinculos.patrones.romperMin) {
    anotarDiario(b, 'procesar', `Fuiste a ver a ${p.nombre} después de hacerla esperar ${p.postergaciones} veces.`);
  }
  p.postergaciones = 0;
}

/** Parte E: alguien del catálogo con quien te fue bien entra a tu red. */
export function genteNueva(b: Estado, s: SituacionPreparada, r: Reglas): void {
  if (!conRed(b) || s.persona.institucion || personaDeSituacion(b, s) || r.vinculos.genteNueva.tope <= 0) return;
  const g = r.vinculos.genteNueva;
  if (b.personas.length >= g.tope) {
    const fuera = [...b.personas].filter((p) => p.estado === 'pausa').sort((a, c) => a.vinculo - c.vinculo)[0];
    if (!fuera) return;
    b.personas = b.personas.filter((p) => p !== fuera);
    anotar(b, 'vinculo', 'fuera_de_tu_red', `${fuera.nombre} sale de tu red: hace mucho que no se hablan.`);
  }
  const base = s.persona.id ?? s.persona.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  let id = base;
  for (let k = 2; b.personas.some((p) => p.id === id); k++) id = `${base}_${k}`;
  b.personas.push({
    id, nombre: s.persona.nombre, rol: s.persona.rol, desde: periodoDeRonda(b.ronda, r).anio,
    vinculo: g.vinculo, confianza: g.confianza, estado: 'abierto',
    ultimoContacto: b.ronda, mesesAltos: 0, pelea: null, ultimaAyuda: null, ultimaReparacion: null,
    espera: null, postergaciones: 0, postergacionesTotal: 0, sinResponder: 0,
    origen: 'la partida', sinVerificar: [], historia: [{ ronda: b.ronda, texto: 'Entró a tu red' }],
  });
  anotar(b, 'vinculo', 'gente_nueva', `${s.persona.nombre} (${s.persona.rol}) entra a tu red.`);
}

/** Antes del dado: lo que cuesta en pesos una visita o una cena (gasto de la vida, no de la música). */
export function pagarCuidado(b: Estado, o: OpcionPreparada, r: Reglas): void {
  const v = r.vinculos;
  if (o.cuidado === 'visita') moverPesos(b, -v.visita.costoPesos, `Visita: ${o.texto}`);
  if (o.cuidado === 'cena') moverPesos(b, -v.cena.costoPesos, `Cena: ${o.texto}`);
  if (o.cuidado === 'invitacion') moverPesos(b, -v.invitacion.costoPesos, `Invitación: ${o.texto}`);
}

/** El resultado de una opción de cuidado sobre la persona y el diario. */
export function resolverCuidado(b: Estado, o: OpcionPreparada, ok: boolean, r: Reglas): void {
  const p = buscarPersona(b, o.persona);
  if (!p || !o.cuidado) return;
  const v = r.vinculos;
  switch (o.cuidado) {
    case 'conversacion':
      // Explicando tus razones, si sale mal la pelea sigue abierta (parte C).
      if (ok || o.postura !== 'razones') p.pelea = null;
      contacto(b, p);
      if (ok) moverVinculo(b, p, v.conversacion.vinculo, `Conversaste con ${p.nombre}`, r);
      anotarDiario(b, 'procesar', ok ? `Hablaste lo que dolía con ${p.nombre}.` : `Intentaste hablar con ${p.nombre}. No salió como esperabas, pero lo dijiste.`);
      b.crecimiento.procesado = b.ronda;
      break;
    case 'reparacion':
      p.ultimaReparacion = b.ronda;
      // Explicando tus razones, si sale mal el próximo intento espera el doble (parte C).
      p.reparacionDesde = !ok && o.postura === 'razones' ? b.ronda + 2 * v.reparacion.cadaSemanas : null;
      if (ok) {
        p.estado = 'abierto';
        p.vinculo = Math.max(p.vinculo, v.reparacion.vinculoAlReparar);
        p.ultimoContacto = b.ronda;
        historia(b, p, 'Reparación');
        sincronizarVinculos(b, `Reparaste tu relación con ${p.nombre}`, r);
        anotar(b, 'vinculo', 'reparacion', `Reparaste tu relación con ${p.nombre}.`);
      }
      anotarDiario(b, 'procesar', ok ? `Reparaste lo que se había roto con ${p.nombre}${o.postura === 'sin_justificar' ? ', sin justificarte' : ''}.` : `Buscaste a ${p.nombre} para reparar. Todavía no fue posible, y lo intentaste.`);
      b.crecimiento.procesado = b.ronda;
      break;
    case 'retomar':
      if (ok) {
        contacto(b, p);
        anotar(b, 'vinculo', 'retomar', `Retomaste el contacto con ${p.nombre}.`);
      }
      break;
    case 'visita':
      p.ultimoContacto = b.ronda;
      if (ok) moverVinculo(b, p, v.visita.vinculo, `Visitaste a ${p.nombre}`, r);
      break;
    case 'responder':
      p.espera = null;
      contacto(b, p);
      if (ok) moverVinculo(b, p, v.iniciativa.responder.vinculo, `Le respondiste a ${p.nombre}`, r);
      historia(b, p, ok ? 'Le respondiste' : 'Le respondiste, pero no se encontraron');
      break;
    case 'invitacion':
      p.espera = null;
      contacto(b, p);
      historia(b, p, ok ? `Fueron: ${o.texto}` : `Fueron, pero no resultó como esperabas: ${o.texto}`);
      if (ok) moverVinculo(b, p, v.invitacion.vinculo, `${o.texto}`, r);
      break;
    case 'cena':
      p.ultimoContacto = b.ronda;
      p.ultimaAyuda = null;
      if (ok) {
        moverVinculo(b, p, v.cena.vinculo, `Cena de gratitud con ${p.nombre}`, r);
        anotarDiario(b, 'gratitud', `Le agradeciste a ${p.nombre} lo que hizo por ti.`);
      }
      break;
  }
}

// ── Apoyo con nombre ────────────────────────────────────────────────────────

/** Quién te puede ayudar: abierta, con vínculo 6 o más; la más cercana. */
export function personaDeApoyo(b: Estado, r: Reglas): Persona | undefined {
  return [...b.personas].filter((p) => p.estado === 'abierto' && p.vinculo >= r.vinculos.apoyo.vinculoMin)
    .sort((a, c) => c.vinculo - a.vinculo || c.confianza - a.confianza)[0];
}

/** El recurso de apoyo, con la persona que te ayuda (si el apoyo es de alguien). */
export function apoyoConPersona(ap: Apoyo, p: Persona | undefined): { texto: string; persona?: string } | null {
  if (!ap.textoPersona) return { texto: ap.texto };
  if (!p) return null;
  return { texto: ap.textoPersona.replaceAll('{nombre}', p.nombre), persona: p.id };
}

/** Pedir ayuda: cuenta para el diario. Pedirle dos veces sin cuidarla entremedio le pesa. */
export function usarApoyo(b: Estado, o: OpcionPreparada, r: Reglas): void {
  if (!conRed(b)) return;
  const p = buscarPersona(b, o.persona);
  if (p) {
    if (p.ultimaAyuda !== null && p.ultimoContacto <= p.ultimaAyuda) {
      moverVinculo(b, p, r.vinculos.apoyo.repetirSinCuidar, `Le volviste a pedir ayuda a ${p.nombre} sin haberla cuidado`, r);
    }
    p.ultimaAyuda = b.ronda;
    p.ultimoContacto = b.ronda;
  }
  anotarDiario(b, 'ayuda', p ? `Le pediste ayuda a ${p.nombre}.` : 'Pediste ayuda.');
}

// ── Cierre del mes ──────────────────────────────────────────────────────────

/** Cuidar y descuidar, silencio, peleas evitadas y confianza. Va al inicio del cierre de mes (DISENO_SEMANAS.md §5). */
export function cierreDeVinculos(b: Estado, r: Reglas): void {
  if (!conRed(b)) return;
  const v = r.vinculos;
  const cs = cuidadas(b, r);
  const horasCada = cs.length ? b.plan.vinculos / cs.length : 0;
  for (const p of cs) {
    if (horasCada >= v.horasPorPersona) {
      p.ultimoContacto = b.ronda;
      if (p.vinculo < v.escala.max) moverVinculo(b, p, v.subePorCuidado, `Le dedicaste tiempo a ${p.nombre}`, r);
    }
  }
  for (const p of b.personas) {
    // Una pelea que no conversas: a los 2 meses evitándola, ruptura.
    if (p.pelea && p.pelea.ronda < b.ronda && p.estado !== 'cerrado') {
      p.pelea.evitada += 1;
      if (p.pelea.evitada >= v.pelea.evitarMeses) { ruptura(b, p, r); continue; }
    }
    if (p.estado !== 'abierto') continue;
    const sin = b.ronda - p.ultimoContacto;
    if (sin >= v.pausaTrasSemanas) {
      p.estado = 'pausa';
      historia(b, p, 'Silencio: la relación queda en pausa');
      anotar(b, 'vinculo', 'pausa', `Hace mucho que no hablas con ${p.nombre}: la relación queda en pausa. No es una ruptura.`);
      sincronizarVinculos(b, `Silencio con ${p.nombre}`, r);
      continue;
    }
    if (sin >= v.olvidoTrasSemanas) {
      const piso = p.confianza * v.pisoPorConfianza;
      if (p.vinculo > piso) moverVinculo(b, p, -Math.min(v.olvido, p.vinculo - piso), `Hace tiempo que no ves a ${p.nombre}`, r);
    }
    // La confianza se construye con los años.
    if (p.vinculo >= v.confianza.minVinculo) {
      p.mesesAltos += 1;
      if (p.mesesAltos >= v.confianza.mesesPorPunto && p.confianza < v.escala.max) {
        p.confianza = Math.min(v.escala.max, p.confianza + 1);
        p.mesesAltos = 0;
        historia(b, p, `La confianza sube a ${fmt(p.confianza)}`);
      }
    } else {
      p.mesesAltos = 0;
    }
  }
  sincronizarVinculos(b, 'Tu gente este mes', r);
  soledad(b, r);
}

/** Hábitos sostenidos y calma: entradas del diario. Va después de los hábitos. */
export function diarioDelCierre(b: Estado, descansoSemanal: number, r: Reglas): void {
  const d = r.vinculos.diario;
  const c = b.crecimiento;
  c.rachaHabitos = b.plan.habitos.length >= r.habitos.paraSubir ? c.rachaHabitos + 1 : 0;
  if (c.rachaHabitos === d.habitosMeses) anotarDiario(b, 'habitos', `Llevas un año sosteniendo ${b.plan.habitos.length} hábitos. Tu cuerpo lo agradece.`);
  c.rachaCalma = descansoSemanal >= d.calmaHoras ? c.rachaCalma + 1 : 0;
  if (c.rachaCalma === d.calmaMeses) anotarDiario(b, 'calma', 'Un año con tiempo para descansar. Bajaste el ritmo.');
}

/** Cuánto te protege lo que has crecido: puntos de motivación que el fracaso grande ya no te quita. */
export function resiliencia(e: Pick<Estado, 'crecimiento'>, r: Reglas): number {
  return Math.floor(e.crecimiento.diario.length / r.vinculos.diario.entradasPorResiliencia);
}

/** El fracaso grande, con la resiliencia descontada de la motivación (hasta 0). */
export function fracasoGrandeCon(e: Pick<Estado, 'crecimiento'>, r: Reglas): Efectos {
  const base = r.fracasoGrande;
  const m = base.motivacion ?? 0;
  if (m >= 0) return base;
  return { ...base, motivacion: Math.min(0, m + resiliencia(e, r)) };
}

/** El factor de afinidad de la semana: doble si procesaste una ruptura o una reparación. */
export function factorAfinidad(e: Pick<Estado, 'crecimiento' | 'ronda'>, r: Reglas): number {
  return e.crecimiento.procesado === e.ronda ? r.vinculos.diario.factorAfinidad : 1;
}

/** Cada diciembre, "Tu año en la vida". */
export function cerrarAnioVida(b: Estado, r: Reglas, extra: (desde: number) => string[] = () => []): void {
  if (!tocaRenovacion(b.ronda, r)) return;
  const desde = b.ronda - 51;
  if (!conRed(b)) {
    const solo = extra(desde);
    if (solo.length) anotar(b, 'vida', 'anio_vida', `Tu año en la vida (${periodoDeRonda(b.ronda, r).anio}): ${solo.join(' ')}`);
    return;
  }
  const entradas = b.crecimiento.diario.filter((x) => x.ronda >= desde);
  const ev = b.registro.eventos.filter((x) => x.ronda >= desde && x.tipo === 'vinculo');
  const cuenta = (id: string) => ev.filter((x) => x.id === id).length;
  const cercanas = [...b.personas].filter((p) => p.estado === 'abierto').sort((a, c) => c.vinculo - a.vinculo).slice(0, 2).map((p) => p.nombre);
  const partes: string[] = [];
  partes.push(cercanas.length ? `Tu gente más cercana: ${cercanas.join(' y ')}.` : 'Este año estuviste solo.');
  if (cuenta('pelea')) partes.push(cuenta('pelea') === 1 ? 'Hubo una pelea.' : `Hubo ${cuenta('pelea')} peleas.`);
  if (cuenta('ruptura')) partes.push('Algo se rompió.');
  if (cuenta('reparacion')) partes.push('Algo se reparó.');
  partes.push(...patronesDelAnio(b, desde, r));
  partes.push(...extra(desde));
  partes.push(entradas.length === 0 ? 'Tu diario quedó en blanco.' : `Tu diario suma ${entradas.length} ${entradas.length === 1 ? 'entrada' : 'entradas'} este año.`);
  anotar(b, 'vida', 'anio_vida', `Tu año en la vida (${periodoDeRonda(b.ronda, r).anio}): ${partes.join(' ')}`);
}

/** Parte D: tus patrones del año, devueltos como relato (no cambian probabilidades). */
export function patronesDelAnio(b: Estado, desde: number, r: Reglas): string[] {
  const pa = r.vinculos.patrones;
  const frases: string[] = [];
  for (const p of b.personas) {
    const post = p.historia.filter((h) => h.ronda >= desde && h.texto.startsWith('Postergaste'));
    if (post.length < pa.evitacionMin) continue;
    const elegidas = [...new Set(post.map((h) => /«(.*)»/.exec(h.texto)?.[1]).filter((x): x is string => !!x && x !== 'una pausa'))].slice(0, 3);
    frases.push(`Este año hiciste esperar a ${p.nombre} ${post.length} veces.${elegidas.length ? ` Elegiste lo concreto: ${elegidas.map((x) => `«${x}»`).join(', ')}.` : ''}`);
  }
  const controlar = b.registro.eventos.filter((x) => x.ronda >= desde && x.tipo === 'vinculo' && x.id === 'patron_controlar');
  if (controlar.length) frases.push(`${controlar.map((x) => x.texto).join(' ')} ¿Quisiste corregir o controlar?`);
  return frases;
}

const fmt = (x: number) => (Math.round(x * 100) / 100).toLocaleString('es-CL');
const clp = (n: number) => '$' + Math.round(n).toLocaleString('es-CL');
