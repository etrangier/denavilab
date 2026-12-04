import type { EstadoAzar } from './azar.ts';
import type { CantidadId, Efectos, HabilidadId, Reglas, VarId } from '../config/reglas.ts';
import type { Perfil } from '../config/perfil.ts';
import type { Catalogo, Redes } from '../datos/esquema.ts';

/** Todo lo fijo de una partida: reglas y contenido. */
export type Mundo = {
  reglas: Reglas;
  catalogo: Catalogo;
  redes: Redes;
  /** Si los ingresos musicales cubren el costo de vida esta ronda (lo calcula finanzas en H4). */
  metaCubre?: (e: Estado) => boolean;
  /** Solo para pruebas: reemplaza el d100 para fijar los resultados. */
  d100?: (e: EstadoAzar) => { valor: number; estado: EstadoAzar };
};

export type Cambio = {
  ronda: number;
  variable: VarId;
  antes: number;
  despues: number;
  causa: string;
};

export type Modificador = { causa: string; valor: number };

export type Resultado = 'exito_grande' | 'exito' | 'fracaso' | 'fracaso_grande';

export type Tirada =
  | {
      ronda: number;
      tipo: 'opcion';
      etiqueta: string;
      umbralBase: number;
      modificadores: Modificador[];
      umbral: number;
      dado: number;
      resultado: Resultado;
    }
  | {
      ronda: number;
      tipo: 'riesgo';
      etiqueta: string;
      umbral: number;
      modificadores: Modificador[];
      dado: number;
      resultado: 'evento' | 'sin_evento';
    }
  | {
      ronda: number;
      tipo: 'renovacion';
      etiqueta: string;
      umbralBase: number;
      modificadores: Modificador[];
      umbral: number;
      dado: number;
      resultado: Resultado;
    }
  | {
      ronda: number;
      tipo: 'eleccion';
      etiqueta: string;
      elegido: string;
    };

export type OrigenOpcion = 'situacion' | 'recuperacion' | 'apoyo';

export type OpcionPreparada = {
  id: string;
  texto: string;
  prob: number;
  costo: Efectos;
  exito: Efectos;
  fracaso: Efectos;
  exitoGrande?: Efectos;
  habilidad?: HabilidadId;
  consecuencia?: string;
  hitos?: { alElegir: string[]; exito: string[] };
  cantidades?: Partial<Record<CantidadId, number>>;
  origen: OrigenOpcion;
};

export type SituacionPreparada = {
  id: string;
  persona: { nombre: string; rol: string };
  texto: string;
  opciones: OpcionPreparada[];
};

export type Jugada = {
  /** Id de la opción elegida, o 'pausa'. */
  opcion: string;
  /** Puntos de inversión personal (0 = nada). */
  inversion: number;
};

export type Fin =
  | { tipo: 'game_over'; ronda: number; variable: VarId; final: string; texto: string }
  | { tipo: 'cierre'; ronda: number; final: string; texto: string };

/** Hechos de la historia (hitos, etapas, renovaciones, finales): la semilla de la crónica. */
export type Evento = {
  ronda: number;
  tipo: 'hito' | 'etapa' | 'renovacion' | 'meta' | 'final';
  id: string;
  texto: string;
};

export type Estado = {
  version: 1;
  semilla: string;
  perfil: Perfil;
  ronda: number;
  vars: Record<VarId, number>;
  habilidades: Record<HabilidadId, number>;
  cantidades: Record<CantidadId, number>;
  /** Etapa de la carrera (0 = Maquetas). */
  etapa: number;
  /** Hito → ronda en que se logró (0 = ya lo traías al empezar). */
  hitos: Record<string, number>;
  /** Cómo partiste, para el epílogo. */
  inicio: { vars: Record<VarId, number>; habilidades: Record<HabilidadId, number>; cantidades: Record<CantidadId, number> };
  azar: EstadoAzar;
  fracasosSeguidos: number;
  cuerda: { usos: Partial<Record<VarId, number>>; activas: VarId[]; recuperacionPendiente: VarId[] };
  apoyo: { ultimaRonda: number | null };
  meta: { rondasCubiertas: number; lograda: boolean; rondaLograda: number | null };
  usadas: string[];
  situacion: SituacionPreparada | null;
  fin: Fin | null;
  jugadas: Jugada[];
  registro: { tiradas: Tirada[]; cambios: Cambio[]; eventos: Evento[] };
};
