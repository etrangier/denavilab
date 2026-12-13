/**
 * «Seguir» (DISENO_SEMANAS.md §8, pregunta 3): juega semanas de rutina seguidas y las junta en un resumen.
 * Se detiene cuando pasa algo, cuando cambia algo que conviene mirar (se cerró el mes, subiste un nivel,
 * una variable que puede terminar la partida entró en alerta, cambió tu etapa) o cuando termina la historia.
 */
import { HABILIDADES, VARIABLES, type VarId } from '../config/reglas.ts';
import { tocaCierreDeMes } from './calendario.ts';
import { jugar, SEGUIR } from './partida.ts';
import { alerta } from './reglas.ts';
import type { Estado, Jugada, Mundo } from './tipos.ts';

export type Parada = 'situacion' | 'alerta' | 'nivel' | 'etapa' | 'mes' | 'semana' | 'fin';

export interface Resumen {
  semanas: number;
  /** Primera y última semana jugadas. */
  desde: number;
  hasta: number;
  parada: Parada;
}

/** Lo que se le puede pasar a la primera de las semanas (cambios de plan hechos en «Mi semana», compras, maquetas). */
export type ExtrasDeRutina = Omit<Jugada, 'opcion' | 'inversion' | 'respuesta' | 'tarea'>;

function paradaTras(antes: Estado, despues: Estado, jugada: number, m: Mundo): Parada | null {
  const r = m.reglas;
  if (despues.fin) return 'fin';
  const enAlerta = (e: Estado, v: VarId) => (alerta(e.vars[v], r) === null ? 0 : alerta(e.vars[v], r) === 'amarilla' ? 1 : 2);
  if (VARIABLES.some((v) => r.variables[v].critica && enAlerta(despues, v) > enAlerta(antes, v))) return 'alerta';
  if (despues.etapa > antes.etapa) return 'etapa';
  if (HABILIDADES.some((h) => Math.floor(despues.habilidades[h]) > Math.floor(antes.habilidades[h]))) return 'nivel';
  if (despues.situacion) return 'situacion';
  if (tocaCierreDeMes(jugada, r)) return 'mes';
  return null;
}

/**
 * Juega desde una semana de rutina. Con `unaSemana` juega solo una (la opción «semana a semana» del menú).
 * No modifica el estado que recibe.
 */
export function seguirRutina(e: Estado, m: Mundo, extras: ExtrasDeRutina = {}, unaSemana = false): { estado: Estado; resumen: Resumen } {
  const desde = e.ronda;
  let estado = jugar(e, { ...extras, opcion: SEGUIR, inversion: 0 }, m);
  let parada = paradaTras(e, estado, desde, m);
  while (parada === null && !unaSemana) {
    const antes = estado;
    estado = jugar(antes, { opcion: SEGUIR, inversion: 0 }, m);
    parada = paradaTras(antes, estado, antes.ronda, m);
  }
  const hasta = estado.fin ? estado.ronda : estado.ronda - 1;
  return { estado, resumen: { semanas: hasta - desde + 1, desde, hasta, parada: parada ?? 'semana' } };
}
