// Simulador de balance: juega muchas partidas sintéticas con distintas políticas
// para ver si el juego es imposible o regalado. Todo determinista por semilla.
import { esCritica, VARIABLES, type VarId } from '../config/reglas.ts';
import type { Perfil } from '../config/perfil.ts';
import { semillaDesdeTexto, siguiente } from '../motor/azar.ts';
import { jugar, nuevaPartida, PAUSA, probabilidadMostrada } from '../motor/partida.ts';
import { alerta } from '../motor/reglas.ts';
import { inversionMaxima } from '../motor/finanzas.ts';
import type { Estado, Jugada, Mundo, OpcionPreparada } from '../motor/tipos.ts';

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
  return suma(o.costo, m, 2) - inv * 2 + nuevos(o.hitos?.alElegir) +
    p * (suma(o.exito, m, 2) + nuevos(o.hitos?.exito)) + (1 - p) * suma(o.fracaso, m, 2);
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
    descripcion: 'Si hay una crítica en rojo, se recupera o pausa; si no, valor esperado',
    elegir: (e, m) => {
      const r = m.reglas;
      const enRojo = VARIABLES.filter((v) => esCritica(r, v) && alerta(e.vars[v], r) === 'roja');
      if (enRojo.length > 0) {
        const red = e.situacion!.opciones.find((o) => o.origen !== 'situacion');
        if (red) return { opcion: red.id, inversion: 0 };
        if (enRojo.includes('motivacion')) return { opcion: PAUSA, inversion: 0 };
      }
      return POLITICAS[2]!.elegir(e, m);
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

export type Resumen = {
  politica: string;
  partidas: number;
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

  for (let i = 0; i < partidas; i++) {
    let e = nuevaPartida(perfil, `${opts.prefijo ?? 'sim'}/${politica.nombre}/${i}`, m);
    while (!e.fin && e.ronda <= maxRondas) e = jugar(e, politica.elegir(e, m), m);
    etapas[e.etapa] = (etapas[e.etapa] ?? 0) + 1;
    for (const t of e.registro.tiradas) if (t.tipo === 'renovacion') { renovaciones++; if (t.resultado === 'exito' || t.resultado === 'exito_grande') renovados++; }
    if (e.fin?.tipo === 'game_over') {
      rondasGO.push(e.fin.ronda);
      causas[e.fin.variable] = (causas[e.fin.variable] ?? 0) + 1;
    }
    for (const v of VARIABLES) sumaFinal[v] += e.vars[v];
    usosCuerda += Object.values(e.cuerda.usos).reduce((s, x) => s + (x ?? 0), 0);
    rondasTotales += e.fin ? e.fin.ronda : maxRondas;
    for (const t of e.registro.tiradas) {
      if (t.tipo === 'riesgo' && t.resultado === 'evento') eventos++;
      if (t.tipo === 'opcion') { tiradas++; if (t.resultado === 'exito' || t.resultado === 'exito_grande') exitos++; }
    }
  }
  rondasGO.sort((a, b) => a - b);
  const anios = Math.ceil(maxRondas / 4);
  const supervivenciaPorAnio = Array.from({ length: anios }, (_, k) =>
    1 - rondasGO.filter((r) => r <= (k + 1) * 4).length / partidas);
  return {
    politica: politica.nombre,
    partidas,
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
  };
}
