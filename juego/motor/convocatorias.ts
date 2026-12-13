// Convocatorias con requisitos (DISENO_CONVOCATORIAS.md): anuncio, ventana y cierre;
// la carta de respaldo; postular con margen; lo que dejas pasar.
import type { Reglas } from '../config/reglas.ts';
import { d100En } from './azar.ts';
import { mesAbsoluto, periodoDeRonda, rondaConFecha } from './calendario.ts';
import { modificadoresDeFormula } from './carrera.ts';
import { calcularUmbral } from './reglas.ts';
import { anotarDiario, buscarPersona, cuidadas } from './vinculos.ts';
import type { ConvocatoriaEnCurso, Estado, Evento, Modificador, OpcionPreparada, Persona } from './tipos.ts';

export type DefConvocatoria = Reglas['convocatorias']['lista'][number];

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function anotar(b: Estado, tipo: Evento['tipo'], id: string, texto: string): void {
  b.registro.eventos.push({ ronda: b.ronda, tipo, id, texto });
}

export function defDe(id: string, r: Reglas): DefConvocatoria | undefined {
  return r.convocatorias.lista.find((d) => d.id === id);
}

export function convocatoriaDe(e: Pick<Estado, 'carrera'>, id: string): ConvocatoriaEnCurso | undefined {
  return e.carrera.convocatorias.find((c) => c.id === id);
}

/** Las semanas en que abre y cierra la ventana de un año (DISENO_SEMANAS.md §4): la que contiene cada fecha. */
function ventanaDelAnio(anio: number, d: DefConvocatoria, r: Reglas): { abre: number; cierra: number } {
  const [ma, da] = d.ventana.abre.split('-').map(Number) as [number, number];
  const [mc, dc] = d.ventana.cierra.split('-').map(Number) as [number, number];
  return { abre: rondaConFecha(anio, ma, da, r), cierra: rondaConFecha(anio, mc, dc, r) };
}

/** «30 de junio de 2027»: la fecha en que cierra la ventana. */
function textoCierre(c: ConvocatoriaEnCurso, d: DefConvocatoria, r: Reglas): string {
  const [mc, dc] = d.ventana.cierra.split('-').map(Number) as [number, number];
  const anio = c.complementaria ? periodoDeRonda(c.cierra, r).anio : c.anio;
  return c.complementaria ? periodoDeRonda(c.cierra, r).fecha : `${dc} de ${MESES[mc - 1]} de ${anio}`;
}

function habilitada(b: Estado, d: DefConvocatoria): boolean {
  if (b.etapa < d.etapaMin) return false;
  if (d.credibilidadMin !== undefined && b.vars.credibilidad < d.credibilidadMin) return false;
  if (d.requiereEmpleo && b.finanzas.empleo !== 'empleado') return false;
  if (d.convenio && b.carrera.convenio) return false;
  return true;
}

/**
 * Parte A: al empezar la semana, se anuncian las convocatorias que abren en `anuncioSemanas` (o que ya están abiertas,
 * si recién te habilitaste para ellas). Una por convocatoria y año.
 */
export function abrirConvocatorias(b: Estado, r: Reglas): void {
  const anio = periodoDeRonda(b.ronda, r).anio;
  for (const d of r.convocatorias.lista) {
    if (!habilitada(b, d)) continue;
    // La ventana de este año, o la del próximo si la de este ya cerró.
    let v = ventanaDelAnio(anio, d, r);
    let a = anio;
    if (b.ronda > v.cierra) { a = anio + 1; v = ventanaDelAnio(a, d, r); }
    if (b.ronda < v.abre - r.convocatorias.anuncioSemanas) continue;
    if (b.carrera.convocatorias.some((c) => c.id === d.id && c.anio === a)) continue;
    const c: ConvocatoriaEnCurso = {
      id: d.id, anio: a, anuncio: b.ronda, abre: v.abre, cierra: v.cierra,
      carta: null, postulacion: null, inadmisible: false, complementaria: false,
    };
    b.carrera.convocatorias.push(c);
    const mesQueAbre = Number(d.ventana.abre.slice(0, 2));
    const texto = v.abre <= b.ronda
      ? `Está abierta la postulación ${`a ${d.nombre}`.replace(/^a el /, 'al ')}: cierra el ${textoCierre(c, d, r)} y pide una carta de respaldo.`
      : `En ${MESES[mesQueAbre - 1]} abre ${d.nombre}: cierra el ${textoCierre(c, d, r)} y pide una carta de respaldo. Puedes pedirla desde ya.`;
    anotar(b, 'aviso', 'convocatoria', texto);
  }
}

/** Quién puede darte la carta: la persona de tu red con más vínculo (3 o más), abierta. */
export function quienDaLaCarta(e: Pick<Estado, 'personas'>, r: Reglas): Persona | undefined {
  const ca = r.convocatorias.carta;
  return [...e.personas]
    .filter((p) => p.estado === 'abierto' && Math.floor(p.vinculo) >= ca.vinculoMin)
    .sort((a, b) => b.vinculo - a.vinculo || b.confianza - a.confianza)[0];
}

/** Quién te manda la carta sin pedirla: la persona que cuidas esta semana con más vínculo (3 o más). */
export function quienLaManda(e: Pick<Estado, 'personas' | 'plan'>, r: Reglas): Persona | undefined {
  const ca = r.convocatorias.carta;
  if (!ca.alCuidar) return undefined;
  return cuidadas(e, r)
    .filter((p) => Math.floor(p.vinculo) >= ca.vinculoMin)
    .sort((a, b) => b.vinculo - a.vinculo || b.confianza - a.confianza)[0];
}

/**
 * La carta al cuidar: al cierre de cada mes (DISENO_SEMANAS.md §8.7), desde el anuncio hasta el cierre, si te falta la carta
 * y cuidas a alguien que puede dártela, se tira el mismo dado de pedirla. Si sale, llega sola.
 */
export function cartaAlCuidar(b: Estado, r: Reglas): void {
  for (const c of b.carrera.convocatorias) {
    const d = defDe(c.id, r);
    if (!d || c.carta || c.postulacion !== null || b.ronda > c.cierra) continue;
    const p = quienLaManda(b, r);
    if (!p) return;
    const o = { convocatoria: { id: c.id, paso: 'carta' as const }, persona: p.id };
    const mods = modificadoresDeConvocatoria(b, o, r);
    const umbral = calcularUmbral(r.convocatorias.carta.base, mods, r);
    const t = d100En(b, 'convocatorias');
    b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: `carta al cuidar a ${p.nombre} (${umbral}%)`, elegido: String(t) });
    if (t > umbral) continue;
    c.carta = { persona: p.id, nombre: p.nombre, aliado: p.vinculo >= r.convocatorias.carta.aliadoMin, ronda: b.ronda };
    anotar(b, 'carrera', 'carta_cuidado', `Se lo contaste a ${p.nombre} en una de sus juntas de la semana, y te mandó la carta de respaldo para ${d.nombre} sin que tuvieras que pedírsela.`);
  }
}

/** Parte A: los pasos pendientes de cada convocatoria abierta, dos como máximo por convocatoria. */
export function opcionesDeConvocatorias(b: Estado, r: Reglas): OpcionPreparada[] {
  const out: OpcionPreparada[] = [];
  for (const c of b.carrera.convocatorias) {
    const d = defDe(c.id, r);
    if (!d || c.postulacion !== null || b.ronda > c.cierra) continue;
    if (!c.carta) out.push(opcionCarta(b, c, d, r));
    if (b.ronda < c.abre) continue;
    out.push(opcionPostular(c, d, 'postular'));
    if (c.carta && d.ayuda) out.push(opcionPostular(c, d, 'ayuda'));
  }
  return out;
}

function opcionCarta(b: Estado, c: ConvocatoriaEnCurso, d: DefConvocatoria, r: Reglas): OpcionPreparada {
  const ca = r.convocatorias.carta;
  const p = quienDaLaCarta(b, r);
  return {
    id: `conv_${c.id}_carta`,
    texto: p ? `Le pides a ${p.nombre} una carta de respaldo para ${d.nombre}` : `Pides una carta de respaldo para ${d.nombre} a una institución que te conoce`,
    prob: p ? ca.base : ca.sinRed, costo: {}, exito: {}, fracaso: {}, horas: ca.horas,
    ...(p ? { persona: p.id } : {}),
    convocatoria: { id: c.id, paso: 'carta' }, origen: 'convocatoria',
  };
}

function opcionPostular(c: ConvocatoriaEnCurso, d: DefConvocatoria, forma: 'postular' | 'ayuda'): OpcionPreparada {
  const v = forma === 'ayuda' ? d.ayuda! : d.postular;
  const sinCarta = c.carta ? '' : ' (sin la carta: será inadmisible)';
  return {
    id: `conv_${c.id}_${forma}`, texto: v.texto + sinCarta, prob: v.prob,
    costo: 'costo' in v ? v.costo : {}, exito: v.exito, fracaso: {}, horas: v.horas,
    ...('costoPesos' in v ? { costoPesos: v.costoPesos } : {}),
    formula: d.formula, diferido: { semanas: d.resultadoEn },
    ...(d.convenio ? { especial: 'fondo' as const } : {}),
    ...(d.fuente ? { fuente: d.fuente } : {}),
    hitos: { alElegir: [...d.hitos.alElegir], exito: [...d.hitos.exito] },
    convocatoria: { id: c.id, paso: 'postular' }, origen: 'convocatoria',
  };
}

/** Modificadores propios: el vínculo al pedir la carta; la carta de un aliado y el margen al postular. */
export function modificadoresDeConvocatoria(e: Pick<Estado, 'carrera' | 'personas' | 'ronda'>, o: Pick<OpcionPreparada, 'convocatoria' | 'persona'>, r: Reglas): Modificador[] {
  if (!o.convocatoria) return [];
  const cv = r.convocatorias;
  const mods: Modificador[] = [];
  const add = (causa: string, valor: number) => { if (Math.round(valor) !== 0) mods.push({ causa, valor: Math.round(valor) }); };
  if (o.convocatoria.paso === 'carta') {
    const p = buscarPersona(e, o.persona);
    if (p) {
      add(`Tu vínculo con ${p.nombre} (${Math.floor(p.vinculo)})`, Math.floor(p.vinculo) * cv.carta.porVinculo);
      add(`Su confianza en ti (${Math.floor(p.confianza)})`, Math.floor(p.confianza) * cv.carta.porConfianza);
    }
    return mods;
  }
  const c = convocatoriaDe(e, o.convocatoria.id);
  const d = defDe(o.convocatoria.id, r);
  if (!c || !d || !c.carta) return mods;
  if (d.formula === 'instituto' && c.carta.aliado) add(`Carta de aliado: ${c.carta.nombre}`, cv.instituto.cartaAliado);
  if (!c.complementaria && e.ronda <= c.cierra - cv.margenSemanas) add('Postulas con margen', cv.margen);
  return mods;
}

/** Al salir bien la carta: queda guardada para la convocatoria de este año. */
export function cartaObtenida(b: Estado, o: OpcionPreparada, r: Reglas): void {
  const c = convocatoriaDe(b, o.convocatoria!.id);
  const d = defDe(o.convocatoria!.id, r);
  if (!c || !d) return;
  const p = buscarPersona(b, o.persona);
  const aliado = !!p && p.vinculo >= r.convocatorias.carta.aliadoMin;
  c.carta = { ...(p ? { persona: p.id } : {}), nombre: p?.nombre ?? 'una institución', aliado, ronda: b.ronda };
  const quien = p ? p.nombre : 'Una institución que te conoce';
  anotar(b, 'carrera', 'carta', `${quien} te mandó la carta de respaldo para ${d.nombre}.`);
}

/** Al postular: sin la carta, queda inadmisible (sin dado). Devuelve false si no hay que tirar. */
export function alPostular(b: Estado, o: OpcionPreparada, r: Reglas): boolean {
  const c = convocatoriaDe(b, o.convocatoria!.id);
  const d = defDe(o.convocatoria!.id, r);
  if (!c || !d) return true;
  c.postulacion = b.ronda;
  if (!c.carta) {
    c.inadmisible = true;
    anotar(b, 'carrera', 'inadmisible', `Tu postulación a ${d.nombre} quedó inadmisible: faltó la carta de respaldo.`);
    return false;
  }
  // Parte C: avisar a tiempo, después de haber perdido una ventana.
  if (!c.complementaria && b.ronda <= c.cierra - r.convocatorias.margenSemanas && b.carrera.ventanasPerdidas > 0) {
    anotarDiario(b, 'a_tiempo', `Esta vez postulaste a ${d.nombre} con margen, después de haber dejado pasar ${b.carrera.ventanasPerdidas === 1 ? 'una ventana' : `${b.carrera.ventanasPerdidas} ventanas`}.`);
  }
  return true;
}

/** Valor en pesos de lo que se juega en una convocatoria. */
function valorDe(d: DefConvocatoria, r: Reglas): number {
  if (d.convenio) return Math.round(r.carrera.fondo.monto * r.carrera.fondo.fraccionHonorarios);
  if (d.fuente) return d.fuente.pesosMes * (d.fuente.meses ?? 12);
  return 0;
}

/**
 * Al cierre de la semana: las postulaciones válidas salen de la lista (el resultado ya está pendiente);
 * si la ventana se cerró sin una válida, puede abrirse una complementaria de unas semanas, y si no, queda en lo que dejaste pasar.
 * Las convocatorias de años anteriores ya resueltas se guardan solo para no anunciarlas dos veces.
 */
export function cerrarConvocatorias(b: Estado, r: Reglas, elegiste: string): void {
  const cv = r.convocatorias;
  const siguen: ConvocatoriaEnCurso[] = [];
  for (const c of b.carrera.convocatorias) {
    const d = defDe(c.id, r);
    if (!d) continue;
    if (c.postulacion !== null && !c.inadmisible) { if (mesAbsoluto(b.ronda, r) - mesAbsoluto(c.cierra, r) < 12) siguen.push(c); continue; }
    if (b.ronda < c.cierra) { siguen.push(c); continue; }
    if (!c.complementaria) {
      const t = d100En(b, 'convocatorias');
      b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: `ventana complementaria (${cv.complementaria}%)`, elegido: String(t) });
      if (t <= cv.complementaria) {
        c.complementaria = true;
        c.abre = b.ronda + 1;
        c.cierra = b.ronda + cv.complementariaSemanas;
        c.postulacion = null;
        c.inadmisible = false;
        anotar(b, 'aviso', 'complementaria', `Se abre una ventana complementaria de ${d.nombre}, solo por ${cv.complementariaSemanas} semanas.${c.carta ? ' Tu carta sigue valiendo.' : ''}`);
        siguen.push(c);
        continue;
      }
    }
    b.carrera.ventanasPerdidas += 1;
    const prob = calcularUmbral(d.postular.prob, modificadoresDeFormula(b, { formula: d.formula }, r), r);
    b.carrera.dejadas.push({ ronda: b.ronda, texto: d.nombre.replace(/^el /, 'El ').replace(/^la /, 'La '), prob, valor: valorDe(d, r), elegiste });
    anotar(b, 'aviso', 'ventana_cerrada', c.inadmisible
      ? `Se cerró ${d.nombre}: tu postulación quedó inadmisible.`
      : `Se cerró ${d.nombre} de este año y no postulaste.`);
    if (c.carta && !c.inadmisible) {
      anotar(b, 'carrera', 'medio_camino', `Tenías la carta de ${c.carta.nombre} para ${d.nombre} y dejaste cerrar la ventana.`);
    }
  }
  b.carrera.convocatorias = siguen;
}

const clp = (n: number) => '$' + Math.round(n).toLocaleString('es-CL');

/** Parte C y D, para "Tu año en la vida": lo que dejaste pasar y tus patrones con las convocatorias. */
export function oportunidadesDelAnio(b: Estado, desde: number): string[] {
  const frases: string[] = [];
  const ds = b.carrera.dejadas.filter((d) => d.ronda >= desde);
  if (ds.length) {
    const esperado = ds.reduce((s, d) => s + (d.prob / 100) * d.valor, 0);
    const lista = ds.slice(0, 3).map((d) => `${d.texto} (${d.prob}%${d.valor ? `, ${clp(d.valor)}` : ''})`).join('; ');
    const elegiste = [...new Set(ds.map((d) => d.elegiste))].slice(0, 3).map((x) => `«${x}»`).join(', ');
    frases.push(`Dejaste pasar ${ds.length === 1 ? 'una oportunidad' : `${ds.length} oportunidades`}${esperado > 0 ? `, con un valor esperado de ~${clp(esperado)}` : ''}: ${lista}. Elegiste: ${elegiste}.`);
  }
  const ev = b.registro.eventos.filter((x) => x.ronda >= desde);
  for (const x of ev.filter((y) => y.id === 'carta')) {
    frases.push(`Empezaste por lo incómodo: ${x.texto.replace(/\.$/, '')}, antes de escribir una línea.`);
  }
  for (const x of ev.filter((y) => y.id === 'carta_cuidado')) frases.push(x.texto);
  for (const x of ev.filter((y) => y.id === 'medio_camino')) frases.push(x.texto);
  return frases;
}

/** Parte D: si eliges otra cosa, la oferta de una persona no espera: no vuelve en un año. */
export function revisarOfertas(b: Estado, elegida: string, prob: (o: OpcionPreparada) => number, r: Reglas): void {
  const s = b.situacion;
  if (!s || s.persona.institucion) return;
  const ofertas = s.opciones.filter((o) => o.origen === 'situacion' && (o.ingreso || o.fuente || o.formula));
  if (ofertas.length === 0 || s.opciones.some((o) => o.id === elegida && o.origen === 'situacion')) return;
  const valor = (o: OpcionPreparada) => (o.ingreso ?? 0) + (o.fuente ? o.fuente.pesosMes * Math.min(o.fuente.meses ?? 12, 12) : 0);
  const mejor = ofertas.reduce((a, o) => (prob(o) * valor(o) > prob(a) * valor(a) ? o : a), ofertas[0]!);
  const elegiste = s.opciones.find((o) => o.id === elegida)?.texto ?? 'una pausa';
  b.carrera.dejadas.push({ ronda: b.ronda, texto: `${s.persona.nombre}: ${mejor.texto.charAt(0).toLowerCase()}${mejor.texto.slice(1)}`, prob: prob(mejor), valor: valor(mejor), elegiste });
  b.carrera.ofertasEnPausa[s.id] = b.ronda + r.convocatorias.ofertaNoVuelve;
}
