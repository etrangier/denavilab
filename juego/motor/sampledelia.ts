// Sampledelia (DISENO_SAMPLEDELIA.md): buscar discos, capturar sonidos del mundo y pagar las
// consecuencias de un sample comercial. Alimenta la vasija de semillas (crear.ts) con material que
// tiene origen; no reemplaza nada de lo que ya hay. Tira de su propio flujo de azar ('sampledelia').
import type { Reglas } from '../config/reglas.ts';
import type { Lugar } from '../datos/esquema.ts';
import { d100En, dadoEn, elegirEn } from './azar.ts';
import { guardarSemilla, tocarArea } from './crear.ts';
import { tocarEstilo } from './direccion.ts';
import { gastarEnMusica } from './finanzas.ts';
import { aplicarCambio } from './reglas.ts';
import { cercanas } from './vinculos.ts';
import type { CancionTerminada, Estado, Mundo, OpcionPreparada, Sampledelia } from './tipos.ts';

export function sampledeliaInicial(): Sampledelia {
  return { caja: [], capturas: 0, salidas: 0, reclamos: [], siguienteId: 1 };
}

const acotar = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export function lugarDe(id: string | undefined, tipo: Lugar['tipo'], m: Pick<Mundo, 'lugares'>): Lugar | undefined {
  return id ? m.lugares?.find((l) => l.id === id && l.tipo === tipo) : undefined;
}

/** Un lugar que pide a alguien cercano (discos prestados, una conversación) necesita que tengas a quién pedirle. */
function tienesAQuien(b: Estado, l: Lugar, r: Reglas): boolean {
  return !l.prestado || cercanas(b, r).length > 0;
}

/**
 * Al cierre de mes: sales a buscar discos y grabas afuera según tu plan. Cada disco y cada captura
 * es una semilla con fuente; los discos quedan en tu caja. Las horas cuentan como las de una opción, en la semana del cierre.
 */
export function salirPorSonidos(b: Estado, m: Mundo): void {
  const r = m.reglas;
  const c = r.sampledelia;
  const sd = b.sampledelia;
  const anotar = (id: string, texto: string) => b.registro.eventos.push({ ronda: b.ronda, tipo: 'musica', id, texto });

  const buscar = lugarDe(b.plan.buscar, 'buscar', m);
  if (buscar) {
    if (!tienesAQuien(b, buscar, r)) {
      anotar('sin_a_quien', `Querías pedir ${buscar.nombre}, pero no tienes a nadie cercano a quien pedirle.`);
    } else {
      gastarEnMusica(b, buscar.pesos, `Discos: ${buscar.nombre}`, r);
      b.finanzas.semana.horasOpcion += buscar.horas;
      const nombres: string[] = [];
      for (let i = 0; i < (buscar.discos ?? 1); i++) {
        const estilo = buscar.estilos[elegirEn(b, 'sampledelia', buscar.estilos.map(() => 1))]!;
        const joya = buscar.joya > 0 && d100En(b, 'sampledelia') <= buscar.joya;
        const s = guardarSemilla(b, `un disco de ${buscar.nombre}`, estilo, r, 23);
        s.energia = acotar(s.energia + (joya ? c.energiaJoya : 0) + (buscar.prestado ? c.energiaPrestado : 0), 1, 10);
        s.fuente = buscar.prestado ? 'prestado' : 'disco';
        if (buscar.comercial) s.riesgo = true;
        const nombre = `${joya ? 'una joya de ' : ''}${estilo.toLowerCase()} (${dadoEn(b, 'sampledelia', 30) + 1965})`;
        sd.caja.push({ id: sd.siguienteId++, semilla: s.id, nombre, estilo, energia: s.energia, ronda: b.ronda, comercial: buscar.comercial, prestado: buscar.prestado, usado: false });
        nombres.push(nombre);
      }
      sd.salidas += 1;
      anotar('discos', `${buscar.texto} Trajiste ${nombres.join(' y ')}.` + (buscar.comercial ? ' Si sampleas un disco comercial y lo publicas, alguien puede reclamar.' : ''));
    }
  }

  const grabar = lugarDe(b.plan.grabar, 'grabar', m);
  if (grabar) {
    if (!tienesAQuien(b, grabar, r)) {
      anotar('sin_a_quien', `Querías grabar ${grabar.nombre}, pero no tienes a nadie cercano a quien pedírselo.`);
      return;
    }
    b.finanzas.semana.horasOpcion += grabar.horas;
    const estilo = grabar.estilos[elegirEn(b, 'sampledelia', grabar.estilos.map(() => 1))]!;
    const s = guardarSemilla(b, `una captura de ${grabar.nombre}`, estilo, r, 10);
    s.fuente = grabar.prestado ? 'prestado' : 'captura';
    for (const e of grabar.estilos) tocarEstilo(b, e, c.afinidadCaptura, r);
    sd.capturas += 1;
    anotar('captura', `${grabar.texto} Queda como semilla (${estilo}, energía ${s.energia}).`);
  }
}

/** Marca como usado el disco cuya semilla entró a una canción. */
export function usarDisco(b: Estado, semillaId: number): void {
  const d = b.sampledelia.caja.find((x) => x.semilla === semillaId);
  if (d) d.usado = true;
}

// ── El reclamo diferido (DISENO_SAMPLEDELIA.md §3A) ─────────────────────────

/** Al publicar: una canción con un sample comercial puede traer un reclamo unos meses después. */
export function reclamoAlPublicar(b: Estado, publicadas: readonly CancionTerminada[], r: Reglas): void {
  const c = r.sampledelia.reclamo;
  for (const can of publicadas) {
    if (!can.riesgo) continue;
    can.riesgo = false; // una sola tirada por canción
    const registrada = b.crear.terminadas.find((x) => x.nombre === can.nombre && x.ronda === can.ronda);
    if (registrada) registrada.riesgo = false;
    const prob = acotar(c.base + c.porEtapa * b.etapa, 0, 100);
    const t = d100En(b, 'sampledelia');
    b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: `reclamo por el sample de «${can.nombre}» (${prob}%)`, elegido: String(t) });
    if (t <= prob) b.sampledelia.reclamos.push({ id: b.sampledelia.siguienteId++, cancion: can.nombre, ronda: b.ronda + c.semanas, resuelto: false });
  }
}

function reclamoVigente(b: Estado) {
  return b.sampledelia.reclamos.find((x) => !x.resuelto && x.ronda <= b.ronda);
}

/** Las opciones del reclamo: bajar la canción, negociar o reemplazar el sample. Aparecen mientras no lo resuelvas. */
export function opcionesDeReclamo(b: Estado, r: Reglas): OpcionPreparada[] {
  const rc = reclamoVigente(b);
  if (!rc) return [];
  const c = r.sampledelia.reclamo;
  const con = (accion: 'bajar' | 'negociar' | 'reemplazar') => ({ reclamo: rc.id, accion });
  if (rc.ronda === b.ronda) {
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'aviso', id: 'reclamo', texto: `Te escribieron por el sample de «${rc.cancion}»: reconocen el disco y piden que lo arregles.` });
  }
  return [
    {
      id: `sample_bajar_${rc.id}`, texto: `Bajas «${rc.cancion}» de las plataformas y pides disculpas`, prob: 95,
      costo: {}, exito: {}, fracaso: {}, origen: 'sampledelia', sampledelia: con('bajar'),
    },
    {
      id: `sample_negociar_${rc.id}`, texto: `Negocias el uso del sample de «${rc.cancion}» y pagas por él`, prob: c.negociarProb,
      costo: {}, exito: { credibilidad: 1 }, fracaso: {}, costoPesos: c.negociarPesos, origen: 'sampledelia', sampledelia: con('negociar'),
    },
    {
      id: `sample_reemplazar_${rc.id}`, texto: `Reemplazas el sample de «${rc.cancion}» por algo tuyo y la vuelves a subir`, prob: c.reemplazarProb,
      costo: {}, exito: { motivacion: 1 }, fracaso: {}, horas: c.reemplazarHoras, habilidad: 'produccion', origen: 'sampledelia', sampledelia: con('reemplazar'),
    },
  ];
}

function bajarCancion(b: Estado, nombre: string, r: Reglas, causa: string): void {
  const pierde = Math.round(b.cantidades.oyentes * r.sampledelia.reclamo.bajarOyentes);
  b.cantidades.oyentes -= pierde;
  aplicarCambio(b, 'motivacion', -1, causa, r);
  b.registro.eventos.push({ ronda: b.ronda, tipo: 'musica', id: 'cancion_bajada', texto: `«${nombre}» salió de las plataformas: ${pierde} oyentes menos.` });
}

/** Resultado de una opción del reclamo. Negociar o reemplazar sin éxito termina igual: la canción se baja. */
export function alResolverSampledelia(b: Estado, o: OpcionPreparada, ok: boolean, r: Reglas): void {
  if (!o.sampledelia) return;
  const rc = b.sampledelia.reclamos.find((x) => x.id === o.sampledelia!.reclamo);
  if (!rc || rc.resuelto) return;
  rc.resuelto = true;
  tocarArea(b, 42); // R42 Las reglas del juego: lo que aprendes del lado legal del oficio
  const { accion } = o.sampledelia;
  if (accion === 'bajar' || !ok) {
    bajarCancion(b, rc.cancion, r, accion === 'bajar' ? `Bajaste «${rc.cancion}»` : `No pudiste arreglar el sample de «${rc.cancion}»`);
    return;
  }
  b.registro.eventos.push({
    ronda: b.ronda, tipo: 'musica', id: accion === 'negociar' ? 'sample_pagado' : 'sample_reemplazado',
    texto: accion === 'negociar' ? `Pagaste el sample de «${rc.cancion}»: ahora es legal y lo sabes.` : `Reemplazaste el sample de «${rc.cancion}» con algo tuyo: suena distinto y es tuyo.`,
  });
}

/** Un reclamo que dejaste pasar medio año se resuelve solo, y mal: la canción se baja y pierdes credibilidad. */
export function reclamosIgnorados(b: Estado, r: Reglas): void {
  for (const rc of b.sampledelia.reclamos) {
    if (rc.resuelto || b.ronda - rc.ronda < r.sampledelia.reclamo.semanas) continue;
    rc.resuelto = true;
    bajarCancion(b, rc.cancion, r, `Ignoraste el reclamo por «${rc.cancion}»`);
    aplicarCambio(b, 'credibilidad', -1, `Ignoraste el reclamo por «${rc.cancion}»`, r);
  }
}

/** Para "Tu año en la vida": discos, capturas y reclamos del año. */
export function sampledeliaDelAnio(b: Estado, desde: number): string[] {
  const sd = b.sampledelia;
  const discos = sd.caja.filter((d) => d.ronda >= desde);
  const capturas = b.registro.eventos.filter((x) => x.id === 'captura' && x.ronda >= desde).length;
  const frases: string[] = [];
  if (discos.length || capturas) {
    const mejor = [...discos].sort((a, z) => z.energia - a.energia)[0];
    frases.push(`Este año trajiste ${discos.length} ${discos.length === 1 ? 'disco' : 'discos'} y grabaste afuera ${capturas} ${capturas === 1 ? 'vez' : 'veces'}` +
      (mejor ? `; el disco que más te movió fue ${mejor.nombre}.` : '.'));
  }
  const reclamos = sd.reclamos.filter((x) => x.ronda >= desde);
  if (reclamos.length) frases.push(`Te reclamaron por ${reclamos.length === 1 ? 'un sample' : `${reclamos.length} samples`}: ahora miras los discos de otra manera.`);
  return frases;
}
