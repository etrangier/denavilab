// Simulador de balance: juega muchas partidas sintéticas con distintas políticas
// para ver si el juego es imposible o regalado. Todo determinista por semilla.
import { esCritica, VARIABLES, type VarId } from '../config/reglas.ts';
import type { Perfil } from '../config/perfil.ts';
import { semillaDesdeTexto, siguiente } from '../motor/azar.ts';
import { jugar, nuevaPartida, PAUSA, probabilidadMostrada, SEGUIR } from '../motor/partida.ts';
import { alerta } from '../motor/reglas.ts';
import { inversionMaxima, pesosPorPuntoCaja } from '../motor/finanzas.ts';
import { descanso } from '../motor/horas.ts';
import type { Estado, Jugada, Mundo, OpcionPreparada, Plan } from '../motor/tipos.ts';
import { deudaTotal } from '../motor/finanzas.ts';
import { identidad, principal } from '../motor/direccion.ts';
import { HABILIDADES } from '../config/reglas.ts';
import { quienLaManda } from '../motor/convocatorias.ts';

export type Politica = { nombre: string; descripcion: string; elegir: (e: Estado, m: Mundo) => Jugada };

/** Suma de efectos; las variables críticas pesan `pesoCritica` veces. */
function suma(ef: Partial<Record<VarId, number>>, m: Mundo, pesoCritica: number): number {
  let s = 0;
  for (const [k, v] of Object.entries(ef)) s += (v ?? 0) * (esCritica(m.reglas, k as VarId) ? pesoCritica : 1);
  return s;
}

/** Valor esperado simple de una opción (las variables críticas pesan el doble). */
function valorEsperado(e: Estado, o: OpcionPreparada, inv: number, m: Mundo): number {
  const p = probabilidadMostrada(e, o, inv, m) / 100;
  // Un hito nuevo vale como 1,5 puntos: abre etapas y suma reputación.
  const nuevos = (ids: string[] = []) => ids.filter((h) => !(h in e.hitos)).length * 1.5;
  return suma(o.costo, m, 2) - inv * 2 + nuevos(o.hitos?.alElegir) + valorEnPesos(e, o, p, m) +
    p * (suma(o.exito, m, 2) + nuevos(o.hitos?.exito)) + (1 - p) * suma(o.fracaso, m, 2);
}

/**
 * Los pesos de una opción, en puntos de caja (que es crítica: pesa el doble).
 * Una fuente vale lo que pagaría en un año (o en su duración); si no te alcanzan las horas, no vale nada.
 */
function valorEnPesos(e: Estado, o: OpcionPreparada, p: number, m: Mundo): number {
  const r = m.reglas;
  const punto = Math.max(1, pesosPorPuntoCaja(e.finanzas, r));
  const cuidado = o.cuidado === 'visita' ? r.vinculos.visita.costoPesos : o.cuidado === 'cena' ? r.vinculos.cena.costoPesos : o.cuidado === 'invitacion' ? r.vinculos.invitacion.costoPesos : 0;
  let pesos = p * (o.ingreso ?? 0) - (o.costoPesos ?? 0) - cuidado;
  if (o.fuente) {
    const yaLaTienes = e.carrera.fuentes.some((f) => f.id === o.fuente!.id);
    const alcanza = descanso(e, r) - o.fuente.horasSemana >= r.horas.descansoMin;
    if (!yaLaTienes && alcanza) pesos += p * o.fuente.pesosMes * Math.min(o.fuente.meses ?? 12, 12);
  }
  return (pesos / punto) * 2;
}

/** Todas las políticas publican lo que terminan (hasta 3 por semana). */
export function conPublicar(e: Estado, m: Mundo, j: Jugada): Jugada {
  const publicar = Math.min(m.reglas.carrera.publicar.maximoPorSemana, e.cantidades.cancionesTerminadas);
  const plan = j.plan ?? e.plan;
  if (plan.publicar === publicar) return j;
  return { ...j, plan: { ...plan, publicar } };
}

/**
 * Las políticas responden los desafíos con un acierto fijo y hacen la mitad de las tareas reales
 * (DISENO_CREAR.md §7). El "dado" sale de la semilla y la ronda, sin tocar el azar de la partida.
 */
export const ACIERTO_SIM = 70;
export const TAREAS_SIM = 50;
export function conEstudio(e: Estado, m: Mundo, j: Jugada): Jugada {
  const q = m.aprender?.preguntas.find((x) => x.id === e.estudio.desafio);
  const [h1, h2] = semillaDesdeTexto(`${e.semilla}/sim-estudio/${e.ronda}`);
  const out: Jugada = { ...j };
  if (q) out.respuesta = (h1 >>> 0) % 100 < ACIERTO_SIM ? q.correcta : (q.correcta + 1) % 4;
  if (e.estudio.tarea && (h2 >>> 0) % 100 < TAREAS_SIM) out.tarea = true;
  return out;
}

function mejor(e: Estado, m: Mundo, puntaje: (o: OpcionPreparada) => number): OpcionPreparada {
  const ops = e.situacion!.opciones;
  return ops.reduce((a, b) => (puntaje(b) > puntaje(a) ? b : a), ops[0]!);
}

export const POLITICAS: Politica[] = [
  {
    nombre: 'segura',
    descripcion: 'Siempre la opción con más probabilidad de éxito',
    elegir: (e, m) => ({ opcion: mejor(e, m, (o) => probabilidadMostrada(e, o, 0, m)).id, inversion: 0 }),
  },
  {
    nombre: 'ambiciosa',
    descripcion: 'La opción que más promete para la carrera, invirtiendo todo lo posible',
    elegir: (e, m) => {
      const o = mejor(e, m, (x) => (x.exito.reputacion ?? 0) + (x.exito.contactos ?? 0) + (x.exito.credibilidad ?? 0));
      return { opcion: o.id, inversion: inversionMaxima(e, o, m.reglas) };
    },
  },
  {
    nombre: 'valor_esperado',
    descripcion: 'La opción con mejor valor esperado; pausa si nada vale la pena',
    elegir: (e, m) => {
      const o = mejor(e, m, (x) => valorEsperado(e, x, 0, m));
      return valorEsperado(e, o, 0, m) < 0 ? { opcion: PAUSA, inversion: 0 } : { opcion: o.id, inversion: 0 };
    },
  },
  {
    nombre: 'cuidadosa',
    descripcion: 'Si hay una crítica en rojo, se recupera o pausa; responde a quien postergó 2 veces o le escribe por última vez; si no, valor esperado',
    elegir: (e, m) => {
      const r = m.reglas;
      const enRojo = VARIABLES.filter((v) => esCritica(r, v) && alerta(e.vars[v], r) === 'roja');
      const convenio = e.situacion!.opciones.find((o) => o.origen === 'convenio');
      if (enRojo.length === 0 && convenio) return { opcion: convenio.id, inversion: 0 };
      if (enRojo.length > 0) {
        const red = e.situacion!.opciones.find((o) => o.origen === 'recuperacion' || o.origen === 'apoyo');
        if (red) return { opcion: red.id, inversion: 0 };
        if (enRojo.includes('motivacion')) return { opcion: PAUSA, inversion: 0 };
      }
      // Personas con iniciativa: responde a quien la espera si ya la postergó 2 veces, o si es su último mensaje.
      const espera = e.situacion!.opciones.find((o) => {
        if (o.origen !== 'cuidado' || !(o.cuidado === 'responder' || o.cuidado === 'invitacion' || o.cuidado === 'conversacion')) return false;
        const p = e.personas.find((x) => x.id === o.persona);
        return !!p && (p.postergaciones >= 2 || (o.cuidado === 'responder' && p.sinResponder >= m.reglas.vinculos.iniciativa.mensajesMax - 1));
      });
      if (espera) return { opcion: espera.id, inversion: 0 };
      // Convocatorias: pide la carta apenas se anuncia y postula con la carta (nunca sin ella).
      const paso = pasoDeConvocatoria(e, m);
      if (paso) return { opcion: paso.id, inversion: 0 };
      // Si espera la carta (llega sola al cuidar), no postula sin ella ni gasta el trimestre en pedirla.
      const sinPasos = e.situacion!.opciones.filter((o) => o.origen !== 'convocatoria');
      return POLITICAS[2]!.elegir(sinPasos.length ? { ...e, situacion: { ...e.situacion!, opciones: sinPasos } } : e, m);
    },
  },
  // Políticas por plan de horas (DISENO §6): eligen como "cuidadosa" y cambian la semana (la ronda 1 siempre trae situación;
  // los cambios del «año 2» caen en la primera semana con situación desde la 53).
  conPlan('diez_horas', '10 horas de música a la semana sin tocar el trabajo, con método y 3 hábitos', (e) =>
    e.ronda === 1 ? diezHoras(e) : undefined),
  conPlan('media_jornada', 'Como diez_horas; desde el año 2, media jornada y 20 horas de música', (e) =>
    e.ronda === 1 ? diezHoras(e) : e.ronda >= 53 && e.plan.jornada === 'completa' ? { ...diezHoras(e), produccion: 10, difusion: 4, practica: { teclado: 3, teoria: 1, mezcla: 2 }, jornada: 'media' } : undefined),
  conPlan('renunciar', 'Como diez_horas; desde el año 2, renuncia y 35 horas de música', (e) =>
    e.ronda === 1 ? diezHoras(e) : e.ronda >= 53 && e.plan.jornada === 'completa' ? { ...diezHoras(e), produccion: 18, difusion: 7, practica: { teclado: 5, teoria: 2, mezcla: 3 }, jornada: 'renuncia' } : undefined),
  conPlan('sampledelica', 'Como diez_horas; cada mes graba afuera y, uno de cada dos trimestres, sale a la feria por discos', (e) =>
    ({ ...diezHoras(e), grabar: 'costanera', buscar: Math.floor((e.ronda - 1) / 13) % 2 === 1 ? 'feria' : undefined })),
  conPlan('todo_sonido', 'Como diez_horas, pero 8 h a producir y nada de difusión ni directo', (e) =>
    ({ ...diezHoras(e), produccion: 8, difusion: 0, practica: { mezcla: 2 }, modos: { mezcla: 'metodo' } })),
  conPlan('todo_escena', 'Como diez_horas, pero 4 h de directo y 4 de difusión, sin producir', (e) =>
    ({ ...diezHoras(e), produccion: 0, difusion: 4, practica: { directo: 4 }, modos: { directo: 'metodo' } })),
  conPlan('explorar', 'Como diez_horas, pero produce y escucha un estilo nuevo desde el inicio', (e) =>
    e.ronda === 1 ? { ...diezHoras(e), estiloProduccion: 'Estilo nuevo', escucha: { horas: 2, estilo: 'Estilo nuevo' } } : undefined),
  // Tu setup (DISENO_SETUP.md §5): como cuidadosa, y una vez al año compra el equipo más barato que le
  // sume una capacidad nueva, si tiene tres veces su precio. Mide el costo de la fiebre del equipo.
  {
    nombre: 'compra_equipo',
    descripcion: 'Como cuidadosa; una vez al año compra el equipo más barato que le sume una capacidad, si tiene 3 veces su precio',
    elegir: (e, m) => {
      const j = POLITICAS.find((x) => x.nombre === 'cuidadosa')!.elegir(e, m);
      const ultima = e.equipo.compras.at(-1)?.ronda ?? -39;
      if (e.ronda - ultima < 52 || !m.equipos) return j;
      const tiene = new Set(e.equipo.tengo.flatMap((x) => x.capacidades));
      const nuevos = m.equipos.catalogo
        .filter((c) => c.capacidades.some((x) => !tiene.has(x)) && e.finanzas.pesos >= 3 * c.precioNuevo)
        .sort((a, b) => a.precioNuevo - b.precioNuevo);
      return nuevos[0] ? { ...j, comprar: [nuevos[0].id] } : j;
    },
  },
  // Relaciones (DISENO_RELACIONES.md §9.6): igual que la cuidadosa, cambiando solo cómo trata a su gente.
  {
    nombre: 'cuida_su_gente',
    descripcion: 'Como cuidadosa; 6 h para 3 personas; responde, conversa, repara y agradece cuando aparece',
    elegir: (e, m) => {
      const j = POLITICAS.find((x) => x.nombre === 'cuidadosa')!.elegir(e, m);
      const enRojo = VARIABLES.some((v) => esCritica(m.reglas, v) && alerta(e.vars[v], m.reglas) === 'roja');
      // Responde, conversa, repara y agradece; retomar y visitar a quien no está en su semana, no
      // (con personas que escriben, elegir todo dejaría sin carrera).
      const cuidado = e.situacion!.opciones.find((o) => o.origen === 'cuidado' && o.cuidado !== 'visita' && o.cuidado !== 'retomar');
      const plan = e.ronda === 1 ? { ...e.plan, vinculos: Math.max(6, e.plan.vinculos) } : undefined;
      const base = cuidado && !enRojo ? { opcion: cuidado.id, inversion: 0 } : j;
      return plan ? { ...base, plan } : base;
    },
  },
  // Fase 2 (DISENO_PUBLICO.md §13f): como cuida_su_gente, pero cada semana cuida primero a la gente que conoció
  // jugando (origen 'la partida'), la de vínculo más alto primero, para que los arcos de persona lleguen a su cierre.
  {
    nombre: 'cuida_nuevos',
    descripcion: 'Como cuida_su_gente; cada semana cuida primero a la gente que conoció jugando',
    elegir: (e, m) => {
      const j = POLITICAS.find((x) => x.nombre === 'cuida_su_gente')!.elegir(e, m);
      const v = m.reglas.vinculos;
      const abiertas = e.personas.filter((p) => p.estado === 'abierto');
      const nuevas = abiertas.filter((p) => p.origen === 'la partida').sort((a, b) => b.vinculo - a.vinculo);
      const resto = abiertas.filter((p) => p.origen !== 'la partida').sort((a, b) => b.vinculo - a.vinculo);
      const cuidar = [...nuevas, ...resto].slice(0, v.maxCuidar).map((p) => p.id);
      const plan = { ...(j.plan ?? e.plan), cuidar, vinculos: Math.max(j.plan?.vinculos ?? e.plan.vinculos, v.horasPorPersona * cuidar.length) };
      return { ...j, plan };
    },
  },
  {
    nombre: 'no_cuida',
    descripcion: 'Como cuidadosa, pero sin horas para su gente y sin elegir nunca las opciones de cuidado',
    elegir: (e, m) => {
      // Sin cuidado y sin pedir cartas: tampoco puede postular a las convocatorias.
      const ops = e.situacion!.opciones.filter((o) => o.origen !== 'cuidado' && o.convocatoria?.paso !== 'carta');
      const sin = { ...e, situacion: { ...e.situacion!, opciones: ops } };
      const j = POLITICAS.find((x) => x.nombre === 'cuidadosa')!.elegir(sin, m);
      return e.ronda === 1 ? { ...j, plan: { ...e.plan, vinculos: 0, cuidar: [] } } : j;
    },
  },
  // El circuito de los restoranes (DISENO_RESTORANES.md §7): como cuida_nuevos, ensaya directo 2 h a la semana desde
  // la primera ronda y toma toda opción del circuito que abra o mantenga una fuente, compre el parlante o toque en vivo.
  {
    nombre: 'restoranes',
    descripcion: 'Como cuida_nuevos; practica directo 2 h, toma el micro abierto, el café, el restorán, el parlante y el verano',
    elegir: (e, m) => {
      const j = POLITICAS.find((x) => x.nombre === 'cuida_nuevos')!.elegir(e, m);
      const plan = { ...(j.plan ?? e.plan) };
      if ((plan.practica.directo ?? 0) < 2) plan.practica = { ...plan.practica, directo: 2 };
      const ids = new Set(['micro_abierto_con_el_sampler', 'cafe_de_la_tarde', 'restoran_de_la_costanera', 'la_mochila_y_la_micro',
        'invertir_en_el_circuito', 'temporada_de_verano', 'el_local_cambia_de_dueno',
        'el_camino_del_sampler', 'beats_para_el_cafe', 'la_noche_en_el_cafe', 'el_que_pregunta', 'dos_maquinas']);
      if (!ids.has(e.situacion!.id)) return { ...j, plan };
      const ops = e.situacion!.opciones.filter((o) => o.origen === 'situacion');
      const preferida = ops.find((o) => o.id === 'usado') ?? ops.find((o) => o.id === 'camino') ?? ops.find((o) => o.id === 'nuevos') ?? ops.find((o) => o.id === 'mostrar')
        ?? ops.find((o) => o.id === 'en_cadena') ?? ops.find((o) => o.fuente) ?? ops.find((o) => o.pide === 'en_vivo') ?? ops.find((o) => o.id === 'en_micro');
      return preferida ? { opcion: preferida.id, inversion: 0, plan } : { ...j, plan };
    },
  },
  // El camino del sampler con el SX (DISENO_SAMPLER_EN_VIVO.md §7): como restoranes, pero compra el SX al decidir el camino
  // y en el café combina dos ritmos (lo que castiga mientras el dominio sea bajo).
  {
    nombre: 'sampler_sx',
    descripcion: 'Como restoranes; elige el camino con el SX usado y en el café combina dos ritmos',
    elegir: (e, m) => {
      const j = POLITICAS.find((x) => x.nombre === 'restoranes')!.elegir(e, m);
      const ops = e.situacion!.opciones.filter((o) => o.origen === 'situacion');
      const sx = ops.find((o) => o.id === 'camino_sx') ?? ops.find((o) => o.id === 'combinar');
      return sx ? { ...j, opcion: sx.id } : j;
    },
  },
  {
    nombre: 'azar',
    descripcion: 'Una opción cualquiera (referencia: jugar sin pensar)',
    elegir: (e) => {
      const ops = e.situacion!.opciones;
      const v = siguiente(semillaDesdeTexto(`${e.semilla}/politica/${e.ronda}`)).valor;
      return { opcion: ops[v % ops.length]!.id, inversion: 0 };
    },
  },
];

/** El paso de convocatoria que tomaría una política prudente: la carta, o postular si ya la tiene. */
function pasoDeConvocatoria(e: Estado, m: Mundo): OpcionPreparada | undefined {
  const pasos = e.situacion!.opciones.filter((o) => o.origen === 'convocatoria');
  const conv = (o: OpcionPreparada) => e.carrera.convocatorias.find((c) => c.id === o.convocatoria!.id);
  const listas = pasos.filter((o) => o.convocatoria!.paso === 'postular' && conv(o)?.carta);
  const mejorDe = (xs: OpcionPreparada[]) => xs.reduce((a, b) => (valorEsperado(e, b, 0, m) > valorEsperado(e, a, 0, m) ? b : a), xs[0]!);
  // Primero lo que cierra esta semana o ya no tiene margen; después la carta; después postular con margen.
  const cierran = listas.filter((o) => conv(o)!.cierra - e.ronda <= m.reglas.convocatorias.margenSemanas);
  if (cierran.length) return mejorDe(cierran);
  // La carta: si cuidas a alguien que puede mandarla, se espera mientras quede tiempo.
  const carta = pasos.find((o) => o.convocatoria!.paso === 'carta' && !(quienLaManda(e, m.reglas) && e.ronda < conv(o)!.cierra - m.reglas.convocatorias.margenSemanas));
  if (carta) return carta;
  return listas.length ? mejorDe(listas) : undefined;
}

function diezHoras(e: Estado): Plan {
  return {
    ...e.plan,
    produccion: 4, difusion: 2, practica: { teclado: 2, teoria: 2 }, modos: { teclado: 'metodo', teoria: 'metodo' },
    habitos: ['sueno', 'movimiento', 'alimentacion'], vinculos: Math.max(e.plan.vinculos, 6),
  };
}

function conPlan(nombre: string, descripcion: string, plan: (e: Estado) => Plan | undefined): Politica {
  return {
    nombre, descripcion,
    elegir: (e, m) => {
      const j = POLITICAS.find((x) => x.nombre === 'cuidadosa')!.elegir(e, m);
      const p = plan(e);
      return p ? { ...j, plan: p } : j;
    },
  };
}

export type Resumen = {
  politica: string;
  partidas: number;
  /** Cada partida, en orden de semilla: para comparaciones pareadas (sim/comparar.ts). */
  detalle: { go: boolean; etapa: number }[];
  maxRondas: number;
  gameOver: number;
  tasaGameOver: number;
  medianaRondaGameOver: number | null;
  causas: Partial<Record<VarId, number>>;
  supervivenciaPorAnio: number[];
  promedioFinal: Record<VarId, number>;
  usosCuerdaPromedio: number;
  eventosRiesgoPorRonda: number;
  tasaExito: number;
  /** Proporción de partidas que terminan (o llegan al tope) en cada etapa. */
  etapaFinal: number[];
  tasaRenovacion: number;
  saldoFinal: number;
  deudaFinal: number;
  netoMusicalTotal: number;
  habilidadMedia: number;
  cancionesTerminadas: number;
  tasaMeta: number;
  /** Proporción de partidas que terminan con cada identidad, y con otro estilo principal. */
  identidad: Record<string, number>;
  cambioPrincipal: number;
  /** Etapa al cerrar el año 3 (semana 156; o al Game Over si fue antes). */
  etapaAnio3: number[];
  oyentesFinal: number;
  publicadasFinal: number;
  fuentesFinal: number;
  tasaFondo: number;
  /** Postulaciones válidas al Fondo, ventanas perdidas e inadmisibles por partida. */
  postulacionesFondo: number;
  ventanasPerdidas: number;
  inadmisibles: number;
  /** Lo que dejaste pasar, por partida. */
  dejadas: number;
  /** Ingreso musical del último año sobre el gasto de ese año. */
  coberturaUltimoAnio: number;
  /** Game Over por motivación o salud. */
  tasaGOMotivacionSalud: number;
  diarioFinal: number;
  rupturas: number;
  peleas: number;
  /** Personas abiertas con vínculo 7 o más al final. */
  cercanasFinal: number;
};

export function simular(opts: {
  perfil: Perfil; mundo: Mundo; politica: Politica; partidas: number; maxRondas: number; prefijo?: string;
}): Resumen {
  const { perfil, mundo: m, politica, partidas, maxRondas } = opts;
  const rondasGO: number[] = [];
  const causas: Partial<Record<VarId, number>> = {};
  const sumaFinal = Object.fromEntries(VARIABLES.map((v) => [v, 0])) as Record<VarId, number>;
  let usosCuerda = 0, eventos = 0, rondasTotales = 0, tiradas = 0, exitos = 0, renovaciones = 0, renovados = 0;
  const etapas: number[] = [];
  let saldo = 0, deuda = 0, neto = 0, habilidad = 0, canciones = 0, metas = 0, cambios = 0;
  const identidades: Record<string, number> = {};
  const etapa3: number[] = [];
  let oyentes = 0, publicadas = 0, fuentes = 0, fondos = 0, cobertura = 0;
  let goMS = 0, diario = 0, rupturas = 0, peleas = 0, cercanas = 0;
  let postFondo = 0, perdidas = 0, inadm = 0, dejadas = 0;
  const detalle: { go: boolean; etapa: number }[] = [];

  for (let i = 0; i < partidas; i++) {
    let e = nuevaPartida(perfil, `${opts.prefijo ?? 'sim'}/${politica.nombre}/${i}`, m);
    let anio3: number | null = null;
    while (!e.fin && e.ronda <= maxRondas) {
      // Una semana de rutina (DISENO_SEMANAS.md) se sigue; la política decide solo cuando pasa algo.
      const j = e.situacion === null ? { opcion: SEGUIR, inversion: 0 } : politica.elegir(e, m);
      e = jugar(e, conEstudio(e, m, conPublicar(e, m, j)), m);
      if (anio3 === null && (e.fin || e.ronda > 156)) anio3 = e.etapa;
    }
    etapa3[anio3 ?? e.etapa] = (etapa3[anio3 ?? e.etapa] ?? 0) + 1;
    oyentes += e.cantidades.oyentes;
    if (e.fin?.tipo === 'game_over' && (e.fin.variable === 'motivacion' || e.fin.variable === 'salud')) goMS++;
    diario += e.crecimiento.diario.length;
    rupturas += e.registro.eventos.filter((x) => x.tipo === 'vinculo' && x.id === 'ruptura').length;
    peleas += e.registro.eventos.filter((x) => x.tipo === 'vinculo' && x.id === 'pelea').length;
    cercanas += e.personas.filter((x) => x.estado === 'abierto' && x.vinculo >= 7).length;
    publicadas += e.cantidades.cancionesPublicadas;
    fuentes += e.carrera.fuentes.length;
    if ('fondo_ganado' in e.hitos) fondos++;
    postFondo += e.carrera.postulaciones.length;
    perdidas += e.carrera.ventanasPerdidas;
    inadm += e.registro.eventos.filter((x) => x.id === 'inadmisible').length;
    dejadas += e.carrera.dejadas.length;
    const ultimoAnio = e.finanzas.historial.slice(-12);
    if (ultimoAnio.length > 0) {
      const ing = ultimoAnio.reduce((s, h) => s + h.ingresoMusical, 0);
      const gasto = ultimoAnio.reduce((s, h) => s + h.gastoMes, 0);
      cobertura += gasto > 0 ? ing / gasto : 0;
    }
    etapas[e.etapa] = (etapas[e.etapa] ?? 0) + 1;
    detalle.push({ go: e.fin?.tipo === 'game_over', etapa: e.etapa });
    for (const t of e.registro.tiradas) if (t.tipo === 'renovacion') { renovaciones++; if (t.resultado === 'exito' || t.resultado === 'exito_grande') renovados++; }
    if (e.fin?.tipo === 'game_over') {
      rondasGO.push(e.fin.ronda);
      causas[e.fin.variable] = (causas[e.fin.variable] ?? 0) + 1;
    }
    for (const v of VARIABLES) sumaFinal[v] += e.vars[v];
    saldo += e.finanzas.pesos;
    deuda += deudaTotal(e.finanzas);
    neto += e.finanzas.historial.reduce((s, h) => s + h.neto, 0);
    habilidad += HABILIDADES.reduce((s, h) => s + e.habilidades[h], 0) / HABILIDADES.length;
    canciones += e.cantidades.cancionesTerminadas;
    if (e.meta.lograda) metas++;
    const id = identidad(e.direccion, m.reglas);
    identidades[id] = (identidades[id] ?? 0) + 1;
    if (principal(e.direccion)?.nombre !== perfil.musica.estilos[0]) cambios++;
    usosCuerda += Object.values(e.cuerda.usos).reduce((s, x) => s + (x ?? 0), 0);
    rondasTotales += e.fin ? e.fin.ronda : maxRondas;
    for (const t of e.registro.tiradas) {
      if (t.tipo === 'riesgo' && t.resultado === 'evento') eventos++;
      if (t.tipo === 'opcion') { tiradas++; if (t.resultado === 'exito' || t.resultado === 'exito_grande') exitos++; }
    }
  }
  rondasGO.sort((a, b) => a - b);
  const anios = Math.ceil(maxRondas / 52);
  const supervivenciaPorAnio = Array.from({ length: anios }, (_, k) =>
    1 - rondasGO.filter((r) => r <= (k + 1) * 52).length / partidas);
  return {
    politica: politica.nombre,
    partidas,
    detalle,
    maxRondas,
    gameOver: rondasGO.length,
    tasaGameOver: rondasGO.length / partidas,
    medianaRondaGameOver: rondasGO.length ? rondasGO[Math.floor(rondasGO.length / 2)]! : null,
    causas,
    supervivenciaPorAnio,
    promedioFinal: Object.fromEntries(VARIABLES.map((v) => [v, sumaFinal[v] / partidas])) as Record<VarId, number>,
    usosCuerdaPromedio: usosCuerda / partidas,
    eventosRiesgoPorRonda: eventos / rondasTotales,
    tasaExito: tiradas ? exitos / tiradas : 0,
    etapaFinal: Array.from({ length: m.reglas.etapas.length }, (_, k) => (etapas[k] ?? 0) / partidas),
    tasaRenovacion: renovaciones ? renovados / renovaciones : 0,
    saldoFinal: saldo / partidas,
    deudaFinal: deuda / partidas,
    netoMusicalTotal: neto / partidas,
    habilidadMedia: habilidad / partidas,
    cancionesTerminadas: canciones / partidas,
    tasaMeta: metas / partidas,
    identidad: Object.fromEntries(Object.entries(identidades).map(([k, v]) => [k, v / partidas])),
    cambioPrincipal: cambios / partidas,
    etapaAnio3: Array.from({ length: m.reglas.etapas.length }, (_, k) => (etapa3[k] ?? 0) / partidas),
    oyentesFinal: oyentes / partidas,
    publicadasFinal: publicadas / partidas,
    fuentesFinal: fuentes / partidas,
    tasaFondo: fondos / partidas,
    postulacionesFondo: postFondo / partidas,
    ventanasPerdidas: perdidas / partidas,
    inadmisibles: inadm / partidas,
    dejadas: dejadas / partidas,
    coberturaUltimoAnio: cobertura / partidas,
    tasaGOMotivacionSalud: goMS / partidas,
    diarioFinal: diario / partidas,
    rupturas: rupturas / partidas,
    peleas: peleas / partidas,
    cercanasFinal: cercanas / partidas,
  };
}
