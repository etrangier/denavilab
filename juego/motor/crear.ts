// La canción tiene vida (DISENO_CREAR.md, parte A). Inspirado en Rick Rubin, *El acto de crear*
// (2023; ed. en español: Diana, 2023): las cuatro fases del proceso —R28 Semillas,
// R29 Experimentación, R31 Construcción, R35 Finalización— y R5 La vasija y el filtro.
// Las ideas están parafraseadas; el libro no se cita textual aquí.
// Tira de su propio flujo de azar ('crear'), así que no corre las tiradas del resto.
import type { Reglas } from '../config/reglas.ts';
import { d100En, dadoEn, elegirEn } from './azar.ts';
import { principal } from './direccion.ts';
import { nivelDe } from './horas.ts';
import { conTuEquipo, tienes } from './equipo.ts';
import type { AreaRubin, Carta } from '../datos/esquema.ts';
import type { Cancion, Crear, Estado, FaseCancion, OpcionPreparada, Semilla } from './tipos.ts';
import { usarDisco } from './sampledelia.ts';

export const NOMBRE_FASE: Record<FaseCancion, string> = {
  experimentacion: 'experimentación', construccion: 'construcción', finalizacion: 'finalización',
};

export function crearInicial(): Crear {
  return {
    vasija: [], canciones: [], porPublicar: [], terminadas: [], cuaderno: {}, siguienteId: 1, vivido: null, restoEscucha: 0,
    resistencia: { seguidas: 0, profesional: false, ultima: null }, cartas: [],
  };
}

/** Marca un área de *El acto de crear* en tu Cuaderno (parte D): la primera ronda en que la viviste. */
export function tocarArea(b: Estado, area: number): void {
  if (!(area in b.crear.cuaderno)) b.crear.cuaderno[area] = b.ronda;
}

const redondear = (x: number) => Math.round(x * 100) / 100;
const acotar = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

function estiloPorDefecto(b: Estado): string {
  return b.plan.estiloProduccion ?? principal(b.direccion)?.nombre ?? 'Sin estilo';
}

/** R5 La vasija: guarda una semilla (una idea sin juicio). La energía sale del dado y de tu afinidad con el estilo. */
export function guardarSemilla(b: Estado, origen: string, estilo: string, r: Reglas, area?: number): Semilla {
  const c = r.crear;
  const afinidad = b.direccion.estilos.find((x) => x.nombre.toLowerCase() === estilo.toLowerCase())?.afinidad ?? 3;
  const energia = acotar(dadoEn(b, 'crear', 6) + Math.round(afinidad * c.energiaPorAfinidad), 1, 10);
  const s: Semilla = { id: b.crear.siguienteId++, origen, estilo, energia, ronda: b.ronda };
  b.crear.vasija.push(s);
  if (b.crear.vasija.length > c.vasijaMax) {
    // La vasija se llena: se va la idea con menos energía.
    const i = b.crear.vasija.reduce((m, x, k, xs) => (x.energia < xs[m]!.energia ? k : m), 0);
    b.crear.vasija.splice(i, 1);
  }
  tocarArea(b, 5);
  if (area) tocarArea(b, area);
  return s;
}

/** Al cierre de mes: las semillas del mes, por vivir (las horas de escucha se juntan semana a semana). */
export function juntarSemillas(b: Estado, opcionConEstilo: string | null, r: Reglas): void {
  const c = r.crear;
  // R14 Siempre está ahí: algo te llega cada mes.
  for (let i = 0; i < c.semillaBase; i++) guardarSemilla(b, 'algo que te pasó', estiloPorDefecto(b), r, 14);
  // R9 Inmersión y R23 Escuchar: escuchar con atención (lo que no alcanza a una semilla se guarda para el mes siguiente).
  b.crear.restoEscucha += b.plan.escucha.horas * b.mesEnCurso.semanas;
  const escucha = Math.floor(b.crear.restoEscucha / c.horasEscuchaPorSemilla);
  b.crear.restoEscucha -= escucha * c.horasEscuchaPorSemilla;
  for (let i = 0; i < escucha; i++) guardarSemilla(b, 'algo que escuchaste', b.plan.escucha.estilo ?? estiloPorDefecto(b), r, 9);
  // R10 La naturaleza como maestra: moverte, salir.
  if (b.plan.habitos.includes('movimiento')) guardarSemilla(b, 'una caminata', estiloPorDefecto(b), r, 10);
  // Lo que viviste en el mes (una opción con estilo que salió bien).
  if (opcionConEstilo) guardarSemilla(b, 'lo que viviste', opcionConEstilo, r, 13);
  b.crear.vivido = null;
}

/** R36 La mentalidad de la abundancia: una idea guardada un año o más pierde fuerza (cada diciembre). */
export function envejecerVasija(b: Estado, r: Reglas): void {
  for (const s of b.crear.vasija) if (b.ronda - s.ronda >= 52) s.energia = Math.max(1, s.energia - r.crear.energiaOlvido);
}

const ADJ = ['Lento', 'Último', 'Azul', 'Frío', 'Quieto', 'Nocturno', 'Lejano', 'Breve', 'Roto', 'Claro', 'Austral', 'Gris', 'Tibio', 'Hondo', 'Suelto'];
const SUST = ['viento', 'muelle', 'invierno', 'faro', 'eco', 'pasillo', 'estrecho', 'ruido', 'cometa', 'andén', 'umbral', 'pulso', 'reflejo', 'litoral', 'domingo'];

function nombreNuevo(b: Estado): string {
  const usados = new Set([...b.crear.canciones, ...b.crear.terminadas].map((x) => x.nombre));
  for (let k = 0; k < 20; k++) {
    const n = `${SUST[dadoEn(b, 'crear', SUST.length) - 1]!.replace(/^./, (x) => x.toUpperCase())} ${ADJ[dadoEn(b, 'crear', ADJ.length) - 1]!.toLowerCase()}`;
    if (!usados.has(n)) return n;
  }
  return `Tema ${b.crear.siguienteId}`;
}

/** Empieza una canción con la semilla de más energía (o con lo que tengas a mano si la vasija está vacía). */
export function empezarCancion(b: Estado, r: Reglas): Cancion {
  const v = b.crear.vasija;
  let s: Semilla | undefined;
  let otra: Semilla | undefined;
  if (v.length) {
    const i = v.reduce((m, x, k, xs) => (x.energia > xs[m]!.energia ? k : m), 0);
    s = v.splice(i, 1)[0];
    // La mezcla de mundos (DISENO_SAMPLEDELIA.md §4): un sample con otra fuente, o con algo tuyo.
    const fuente = (x: Semilla) => x.fuente ?? 'propia';
    const j = v.findIndex((x) => fuente(x) !== fuente(s!) && (x.fuente || s!.fuente));
    if (j >= 0) otra = v.splice(j, 1)[0];
  }
  const can: Cancion = {
    id: b.crear.siguienteId++, nombre: nombreNuevo(b), estilo: s?.estilo ?? estiloPorDefecto(b),
    energia: s?.energia ?? r.crear.energiaSinSemilla, fase: 'experimentacion', horas: 0, atascada: 0,
    desde: b.ronda, ultima: b.ronda, origen: s?.origen ?? 'lo que tenías a mano',
    ...(otra ? { mezcla: true } : {}), ...(s?.riesgo || otra?.riesgo ? { riesgo: true } : {}),
  };
  for (const x of [s, otra]) if (x?.fuente === 'disco' || x?.fuente === 'prestado') usarDisco(b, x.id);
  b.crear.canciones.push(can);
  b.registro.eventos.push({ ronda: b.ronda, tipo: 'cancion', id: 'empezada', texto: `Empezaste «${can.nombre}» (${can.estilo}), a partir de ${can.origen}${otra ? ` y ${otra.origen}` : ''}.` });
  tocarArea(b, 28);
  return can;
}

const ORDEN: Record<FaseCancion, number> = { finalizacion: 0, construccion: 1, experimentacion: 2 };

/**
 * Las horas de producción de la semana avanzan tus canciones: primero la que está más cerca de terminar.
 * Devuelve cuántas terminaste. Reemplaza al contador de 40 horas por canción (en promedio cuesta lo mismo).
 */
export function producirCanciones(b: Estado, horas: number, r: Reglas): number {
  const c = r.crear;
  let quedan = horas;
  let terminadas = 0;
  let guardia = 0;
  while (quedan > 0.001 && guardia++ < 50) {
    const activas = b.crear.canciones.filter((x) => x.atascada < c.atascoVeces).sort((a, z) => ORDEN[a.fase] - ORDEN[z.fase] || a.desde - z.desde);
    let can = activas[0];
    if (!can) {
      if (b.crear.canciones.length >= c.activasMax) break; // todas atascadas: no avanzas
      can = empezarCancion(b, r);
    }
    // R32 Impulso: si la trabajaste la semana pasada, las horas rinden más.
    const rinde = can.ultima === b.ronda - 1 && can.desde < b.ronda ? 1 + c.impulso : 1;
    if (rinde > 1) tocarArea(b, 32);
    const falta = c.fases[can.fase] - can.horas;
    const uso = Math.min(quedan, falta / rinde);
    can.horas = redondear(can.horas + uso * rinde);
    can.ultima = b.ronda;
    quedan -= uso;
    if (can.horas + 0.001 < c.fases[can.fase]) break;
    if (avanzarFase(b, can, r)) terminadas++;
  }
  return terminadas;
}

/** Una canción completó las horas de su fase: pasa a la siguiente (la experimentación con dado). Devuelve true si terminó. */
function avanzarFase(b: Estado, can: Cancion, r: Reglas): boolean {
  const c = r.crear;
  if (can.fase === 'experimentacion') {
    tocarArea(b, 29);
    const prob = acotar(c.experimentar.base + (can.energia - 5) * c.experimentar.porEnergia + (can.mezcla ? r.sampledelia.mezclaProb : 0), 0, 100);
    const t = d100En(b, 'crear');
    b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: `experimentar con «${can.nombre}» (${prob}%)`, elegido: String(t) });
    if (t <= prob) {
      can.fase = 'construccion'; can.horas = 0; can.atascada = 0;
      return false;
    }
    // R51 Atención a las sorpresas: lo que no funcionó queda como semilla.
    can.horas = redondear(can.horas * (1 - c.fracasoPierde));
    can.atascada += 1;
    guardarSemilla(b, `un intento fallido de «${can.nombre}»`, can.estilo, r, 51);
    if (can.atascada >= c.atascoVeces) {
      tocarArea(b, 34);
      b.registro.eventos.push({ ronda: b.ronda, tipo: 'cancion', id: 'atascada', texto: `«${can.nombre}» quedó en un loop: no sale de la experimentación.` });
    }
    return false;
  }
  if (can.fase === 'construccion') {
    tocarArea(b, 31);
    can.fase = 'finalizacion'; can.horas = 0;
    return false;
  }
  // R35 Finalización y R45 Esencia: la mezcla y soltarla. El oficio ajusta la energía final.
  tocarArea(b, 35);
  const oficio = (nivelDe(b, 'sonido', r) - 5) * c.porOficio;
  // R47 y R59 Desconectar: para ti o para el algoritmo.
  const para = b.plan.para === 'ti' ? c.para.tiEnergia : b.plan.para === 'algoritmo' ? c.para.algoritmoEnergia : 0;
  if (b.plan.para) tocarArea(b, b.plan.para === 'ti' ? 47 : 59);
  const energia = acotar(Math.round(can.energia + oficio + para + (dadoEn(b, 'crear', 5) - 3)), 1, 10);
  b.crear.canciones = b.crear.canciones.filter((x) => x !== can);
  const t = { nombre: can.nombre, estilo: can.estilo, energia, ronda: b.ronda, ...(can.riesgo ? { riesgo: true } : {}) };
  b.crear.terminadas.push(t);
  b.crear.porPublicar.push(t);
  b.cantidades.cancionesTerminadas += 1;
  b.registro.eventos.push({ ronda: b.ronda, tipo: 'cancion', id: 'terminada', texto: `Terminaste «${can.nombre}» (${can.estilo}, energía ${energia}).` });
  tocarArea(b, 68);
  return true;
}

/** Soltar una canción: sus ideas vuelven a la vasija (R36 abundancia, R72 Que así sea). */
export function soltarCancion(b: Estado, id: number, r: Reglas, sinDecidirlo = false): void {
  const can = b.crear.canciones.find((x) => x.id === id);
  if (!can) return;
  b.crear.canciones = b.crear.canciones.filter((x) => x !== can);
  b.crear.vasija.push({ id: b.crear.siguienteId++, origen: `lo que quedó de «${can.nombre}»`, estilo: can.estilo, energia: Math.max(1, can.energia - 1), ronda: b.ronda });
  b.registro.eventos.push({
    ronda: b.ronda, tipo: 'cancion', id: 'soltada',
    texto: sinDecidirlo ? `«${can.nombre}» se quedó en el cajón: sus ideas vuelven a la vasija.` : `Soltaste «${can.nombre}»: sus ideas vuelven a la vasija.`,
  });
  tocarArea(b, 36);
  tocarArea(b, 72);
  void r;
}

/** Una canción atascada que nadie mira termina en el cajón. */
export function cajon(b: Estado, r: Reglas): void {
  for (const can of [...b.crear.canciones]) {
    if (can.atascada >= r.crear.atascoVeces && b.ronda - can.ultima >= r.crear.cajonSemanas) soltarCancion(b, can.id, r, true);
  }
}

/**
 * Opciones del loop atascado (R16 Las dos dudas, R21 y R38 el mazo): desarmar la canción, encerrarte
 * a dudar de ti, robar una carta del mazo o soltarla.
 */
export function opcionesDeAtasco(b: Estado, r: Reglas, mazo?: Carta[]): OpcionPreparada[] {
  const c = r.crear;
  const can = b.crear.canciones.find((x) => x.atascada >= c.atascoVeces);
  if (!can) return [];
  const crear = (accion: 'insistir' | 'soltar', via?: 'cancion' | 'ti' | 'carta', carta?: string) =>
    ({ cancion: can.id, accion, ...(via ? { via } : {}), ...(carta ? { carta } : {}) });
  const ops: OpcionPreparada[] = [
    {
      id: `crear_desarmar_${can.id}`, texto: `Desarmas «${can.nombre}» parte por parte (dudas de la canción, no de ti)`,
      prob: acotar(c.insistir + c.dudas.cancion, 0, 100), costo: {}, exito: { motivacion: 1 }, fracaso: {},
      horas: c.dudas.horasCancion, origen: 'crear', crear: crear('insistir', 'cancion'),
    },
    {
      id: `crear_encerrarte_${can.id}`, texto: `Te encierras con «${can.nombre}» preguntándote si sirves para esto`,
      prob: acotar(c.insistir + c.dudas.ti, 0, 100), costo: {}, exito: { motivacion: 1 }, fracaso: { motivacion: c.dudas.motivacionTi },
      horas: 10, origen: 'crear', crear: crear('insistir', 'ti'),
    },
  ];
  // Una carta del mazo, de preferencia una que no hayas usado.
  if (mazo?.length) {
    const vistas = new Set(b.crear.cartas);
    // Solo cartas cuya técnica puedes hacer con tu equipo (DISENO_SETUP.md §3).
    const pesos = mazo.map((x) => (x.pide && !tienes(b, x.pide) ? 0 : vistas.has(x.id) ? 1 : 4));
    const carta = pesos.some((w) => w > 0) ? mazo[elegirEn(b, 'crear', pesos)] : undefined;
    if (carta) ops.push({
      id: `crear_carta_${can.id}`, texto: `Robas una carta del mazo: «${conTuEquipo(carta.texto, b)}»`,
      prob: acotar(c.insistir + carta.mod, 0, 100), costo: {}, exito: { motivacion: 1 }, fracaso: {},
      horas: 10, origen: 'crear', crear: crear('insistir', 'carta', carta.id),
    });
  }
  ops.push({
    id: `crear_soltar_${can.id}`, texto: `Sueltas «${can.nombre}»: sus ideas vuelven a la vasija`, prob: 95,
    costo: {}, exito: {}, fracaso: {}, origen: 'crear', crear: crear('soltar'),
  });
  return ops;
}

function destrabar(b: Estado, can: Cancion, como: string): void {
  can.fase = 'construccion'; can.horas = 0; can.atascada = 0; can.ultima = b.ronda;
  b.registro.eventos.push({ ronda: b.ronda, tipo: 'cancion', id: 'destrabada', texto: `«${can.nombre}» salió del loop${como}.` });
}

/** Resultado de una opción de crear. */
export function alResolverCrear(b: Estado, o: OpcionPreparada, ok: boolean, r: Reglas, mazo?: Carta[]): void {
  if (!o.crear) return;
  const can = b.crear.canciones.find((x) => x.id === o.crear!.cancion);
  if (!can) return;
  if (o.crear.accion === 'soltar') { soltarCancion(b, can.id, r); return; }
  can.ultima = b.ronda;
  const via = o.crear.via;
  if (via === 'cancion' || via === 'ti') tocarArea(b, 16);
  const carta = via === 'carta' ? mazo?.find((x) => x.id === o.crear!.carta) : undefined;
  if (carta) {
    tocarArea(b, 21); tocarArea(b, 38);
    if (carta.mod <= 0) tocarArea(b, 22);
    if (!b.crear.cartas.includes(carta.id)) b.crear.cartas.push(carta.id);
  }
  if (!ok) return;
  if (carta) can.energia = acotar(can.energia + carta.energia, 1, 10);
  destrabar(b, can, carta ? ` con la carta «${carta.texto}». La técnica: ${carta.tecnica}` : via === 'cancion' ? ': la desarmaste y encontraste qué sobraba' : '');
}

/** R18 Distracción: una pausa deja que la cabeza siga trabajando; puede destrabar una canción. */
export function distraccion(b: Estado, r: Reglas): void {
  const can = b.crear.canciones.find((x) => x.atascada >= r.crear.atascoVeces);
  if (!can) return;
  const t = d100En(b, 'crear');
  b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: `la pausa destraba «${can.nombre}» (${r.crear.distraccion}%)`, elegido: String(t) });
  if (t > r.crear.distraccion) return;
  tocarArea(b, 18);
  destrabar(b, can, ' mientras descansabas: la solución llegó en una caminata');
}

/**
 * La resistencia (Pressfield, *La guerra del arte*): algunas semanas te sientas a producir y no cumples.
 * Devuelve las horas que de verdad usaste. Cumplir semana tras semana te vuelve profesional.
 */
export function resistencia(b: Estado, horas: number, r: Reglas): number {
  const c = r.crear.resistencia;
  const rs = b.crear.resistencia;
  if (horas <= 0) { rs.ultima = null; return horas; }
  const abiertas = Math.max(1, b.crear.canciones.length);
  const prob = acotar(c.base + c.porActiva * (abiertas - 1) + (rs.profesional ? c.profesional : 0), 0, 100);
  const t = d100En(b, 'resistencia');
  b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: `las ganas de postergar (${prob}%)`, elegido: String(t) });
  if (t <= prob) {
    const cumplidas = redondear(horas * (1 - c.pierde));
    rs.ultima = { plan: horas, cumplidas };
    rs.seguidas = 0;
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'cancion', id: 'resistencia', texto: `Te costó sentarte a trabajar: de ${horas} h de producción cumpliste ${cumplidas}. Ordenaste el estudio, revisaste el teléfono, «mañana».` });
    return cumplidas;
  }
  rs.ultima = { plan: horas, cumplidas: horas };
  rs.seguidas += 1;
  if (!rs.profesional && rs.seguidas >= c.semanasProfesional) {
    rs.profesional = true;
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'cancion', id: 'profesional', texto: `${rs.seguidas} semanas seguidas cumpliendo tus horas: te sientas a trabajar aunque no tengas ganas. Cada vez te cuesta menos empezar.` });
  }
  return horas;
}

/** R37 El experimentador y el finalizador: cuál eres, según lo que hiciste en los últimos dos años. */
export function rasgoCreativo(b: Estado, r: Reglas): 'experimentador' | 'finalizador' | null {
  const c = r.crear.rasgo;
  const desde = b.ronda - c.semanas;
  const ev = b.registro.eventos.filter((x) => x.tipo === 'cancion' && x.ronda > desde);
  const empezadas = ev.filter((x) => x.id === 'empezada').length;
  const terminadas = ev.filter((x) => x.id === 'terminada').length;
  if (empezadas + terminadas < c.min) return null;
  if (empezadas >= c.razon * Math.max(1, terminadas)) return 'experimentador';
  if (terminadas >= empezadas) return 'finalizador';
  return null;
}

/** Para "Tu año en la vida": tus canciones del año y tu rasgo. */
export function crearDelAnio(b: Estado, desde: number, r: Reglas): string[] {
  const ev = b.registro.eventos.filter((x) => x.tipo === 'cancion' && x.ronda >= desde);
  const n = (id: string) => ev.filter((x) => x.id === id).length;
  const frases: string[] = [];
  const t = b.crear.terminadas.filter((x) => x.ronda >= desde);
  if (n('empezada') || t.length) {
    const mejor = [...t].sort((a, z) => z.energia - a.energia)[0];
    frases.push(`Empezaste ${n('empezada')} ${n('empezada') === 1 ? 'canción' : 'canciones'} y terminaste ${t.length}` +
      (mejor ? `; la de más energía fue «${mejor.nombre}» (${mejor.energia}).` : '.') +
      (n('soltada') ? ` Soltaste ${n('soltada')}.` : ''));
  }
  const rasgo = rasgoCreativo(b, r);
  if (rasgo) {
    tocarArea(b, 37);
    frases.push(rasgo === 'experimentador'
      ? 'Este año fuiste más experimentador que finalizador: empiezas mucho y cierras poco.'
      : 'Este año fuiste finalizador: lo que empiezas, lo terminas.');
  }
  return frases;
}

/** Energía media de las próximas canciones a publicar (las que no tienen registro valen 5). */
export function energiaPorPublicar(b: Estado, n: number): number[] {
  const out: number[] = [];
  const sinRegistro = Math.max(0, b.cantidades.cancionesTerminadas - b.crear.porPublicar.length);
  for (let i = 0; i < n; i++) out.push(i < sinRegistro ? 5 : b.crear.porPublicar[i - sinRegistro]?.energia ?? 5);
  return out;
}

/** Saca de la cola las canciones que se publicaron (primero las que no tienen registro). */
export function sacarPublicadas(b: Estado, n: number): void {
  const sinRegistro = Math.max(0, b.cantidades.cancionesTerminadas - b.crear.porPublicar.length);
  b.crear.porPublicar.splice(0, Math.max(0, n - sinRegistro));
}


// ── Parte D: el Cuaderno de Rubin ───────────────────────────────────────────

/** Los hechos de tu año que pueden traer una reflexión (las etiquetas `cuando` de rubin.json). */
export function hechosDelAnio(b: Estado, desde: number): Set<string> {
  const h = new Set<string>(['siempre']);
  const ev = b.registro.eventos.filter((x) => x.ronda >= desde);
  const hay = (f: (x: (typeof ev)[number]) => boolean) => ev.some(f);
  if (hay((x) => x.tipo === 'hito')) h.add('hitos');
  if (hay((x) => x.tipo === 'cancion' && x.id === 'terminada')) h.add('canciones');
  if (hay((x) => x.tipo === 'cancion' && (x.id === 'atascada' || x.id === 'soltada'))) h.add('atasco');
  if (hay((x) => x.id === 'pelea' || x.id === 'ruptura')) h.add('peleas');
  if (hay((x) => x.id === 'nuevo_estilo')) h.add('estilo_nuevo');
  if (hay((x) => x.id === 'gente_nueva')) h.add('gente_nueva');
  if (hay((x) => x.id === 'publicada')) h.add('publicaste');
  if (hay((x) => x.id === 'evitacion' || x.id === 'patron')) h.add('patrones');
  if (b.carrera.dejadas.some((x) => x.ronda >= desde)) h.add('dejaste_pasar');
  if (b.registro.cambios.some((x) => x.ronda >= desde && x.causa.includes('la escena te olvida'))) h.add('oyentes');
  const fracasos = b.registro.tiradas.filter((t) => t.ronda >= desde && t.tipo === 'opcion' && (t.resultado === 'fracaso' || t.resultado === 'fracaso_grande')).length;
  if (fracasos >= 2) h.add('fracasos');
  if (b.plan.escucha.horas > 0) h.add('escucha');
  if (b.plan.habitos.length >= 2) h.add('habitos');
  if (Object.values(b.plan.practica).some((x) => (x ?? 0) > 0)) h.add('practica');
  if (b.vars.salud <= 4 || b.vars.motivacion <= 4) h.add('vida');
  return h;
}

/**
 * Cada diciembre, "Tu año en la vida" trae una reflexión del Cuaderno: un área que calce con tu año,
 * de preferencia una que todavía no hayas recorrido. En palabras propias, con su cita (área y página).
 */
export function reflexionDelAnio(b: Estado, desde: number, rubin: AreaRubin[] | undefined): void {
  if (!rubin?.length) return;
  const hechos = hechosDelAnio(b, desde);
  const calzan = rubin.filter((a) => a.cuando.some((c) => hechos.has(c)));
  if (!calzan.length) return;
  const pesos = calzan.map((a) => (a.n in b.crear.cuaderno ? 1 : 6) * (a.cuando.includes('siempre') ? 1 : 3));
  const a = calzan[elegirEn(b, 'crear', pesos)]!;
  tocarArea(b, a.n);
  b.registro.eventos.push({ ronda: b.ronda, tipo: 'vida', id: `rubin_${a.n}`, texto: `Del Cuaderno, R${a.n} «${a.titulo}» (Rubin, El acto de crear, p. ${a.pagina}): ${a.idea} ${a.pregunta}` });
}

/** Cuántas de las 78 áreas recorriste. */
export function areasRecorridas(b: Pick<Estado, 'crear'>): number {
  return Object.keys(b.crear.cuaderno).length;
}
