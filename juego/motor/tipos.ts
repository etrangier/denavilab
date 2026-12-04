import type { EstadoAzar } from './azar.ts';
import type { AptitudId, CantidadId, Efectos, HabilidadId, HabitoId, Jornada, ModoAprendizaje, Reglas, VarId } from '../config/reglas.ts';
import type { Perfil } from '../config/perfil.ts';
import type { Catalogo, Redes } from '../datos/esquema.ts';

/** Todo lo fijo de una partida: reglas y contenido. */
export type Mundo = {
  reglas: Reglas;
  catalogo: Catalogo;
  redes: Redes;
  /** Si los ingresos musicales cubren el costo de vida esta ronda. Por defecto lo calcula finanzas. */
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
  habilidad?: AptitudId;
  consecuencia?: string;
  hitos?: { alElegir: string[]; exito: string[] };
  cantidades?: Partial<Record<CantidadId, number>>;
  /** Pesos que cuesta (gasto musical), pase lo que pase. */
  costoPesos?: number;
  /** Pesos que entran si sale bien (ingreso musical). */
  ingreso?: number;
  /** Horas que toma en el trimestre. */
  horas?: number;
  /** Opciones que arma el motor con efectos propios. */
  especial?: 'buscar_trabajo';
  /** Estilo de la opción: tu afinidad la modifica. */
  estilo?: string;
  /** Encargos, clases, producir a otros: premia la identidad versátil. */
  versatil?: boolean;
  origen: OrigenOpcion;
};

export type SituacionPreparada = {
  id: string;
  persona: { nombre: string; rol: string };
  texto: string;
  opciones: OpcionPreparada[];
};

/** Cómo repartes la semana. Se mantiene de una ronda a otra hasta que lo cambias. */
export type Plan = {
  /** Horas por semana de práctica, por habilidad. */
  practica: Partial<Record<HabilidadId, number>>;
  produccion: number;
  difusion: number;
  vinculos: number;
  habitos: HabitoId[];
  /** Cómo aprendes cada habilidad (a tu pinta si no se dice). */
  modos: Partial<Record<HabilidadId, ModoAprendizaje>>;
  jornada: Jornada;
  /** En qué estilo produces (si no se dice, tu estilo principal). */
  estiloProduccion?: string;
  /** Escuchar con atención: horas por semana y estilo. */
  escucha: { horas: number; estilo?: string };
};

export type Jugada = {
  /** Id de la opción elegida, o 'pausa'. */
  opcion: string;
  /** Puntos de inversión personal (0 = nada). */
  inversion: number;
  /** Plan semanal nuevo desde esta ronda (si no viene, sigue el anterior). */
  plan?: Plan;
};

export type Deuda = {
  id: string;
  nombre: string;
  saldo: number;
  cuota: number;
  tasaMensual: number;
  /** La tasa no vino del perfil ni se pudo calcular: es un valor de juego. */
  tasaSinVerificar: boolean;
};

/** Un movimiento de pesos, con su causa. */
export type Asiento = { ronda: number; concepto: string; monto: number };

export type Finanzas = {
  /** Saldo disponible; negativo = sobregiro. */
  pesos: number;
  /** Sueldo líquido mensual con jornada completa. */
  sueldo: number;
  empleo: 'empleado' | 'cesante' | 'renunciado';
  cesantiaRondas: number;
  arriendo: number;
  otros: number;
  deudas: Deuda[];
  limiteSobregiro: number;
  /** −1, 0 o +1 según el último trimestre. */
  flujo: number;
  /** Lo acumulado en la ronda en curso. */
  trimestre: { pesosInicio: number; ingresoMusical: number; gastoMusical: number; horasOpcion: number; habilidadOpcion?: AptitudId };
  historial: { ronda: number; ingresoMusical: number; gastoMusical: number; neto: number; gastoMensual: number; gastoTrimestre: number; saldo: number; deuda: number }[];
};

export type Estilo = {
  nombre: string;
  afinidad: number;
  /** Ronda en que entró a tu música (0 = ya lo traías). */
  desde: number;
  /** Última ronda en que lo tocaste (producir, escuchar, una opción). */
  ultima: number;
  /** false = lo estás explorando todavía. */
  tuyo: boolean;
};

export type Identidad = 'clara' | 'versatil' | 'busqueda';

export type Direccion = {
  estilos: Estilo[];
  rumbo: string | null;
  /** Foto de los estilos cada vez que cambian, para contar la evolución en el epílogo. */
  historial: { ronda: number; estilos: { nombre: string; afinidad: number }[]; rumbo: string | null }[];
  /** Canciones terminadas por estilo en el año en curso (se reinicia cada diciembre). */
  anio: Record<string, number>;
  /** Horas de escucha que quedaron a medio camino. */
  restoEscucha: number;
};

export type Aprendizaje = {
  /** Última ronda en que practicaste cada habilidad. */
  ultimaPractica: Partial<Record<HabilidadId, number>>;
  /** El nivel entero más alto alcanzado: el olvido no baja de ahí. */
  piso: Record<HabilidadId, number>;
  /** Horas que quedaron a medio camino (producción hacia una canción, difusión hacia un oyente). */
  restoProduccion: number;
  restoDifusion: number;
};

export type Fin =
  | { tipo: 'game_over'; ronda: number; variable: VarId; final: string; texto: string }
  | { tipo: 'cierre'; ronda: number; final: string; texto: string };

/** Hechos de la historia (hitos, etapas, renovaciones, finales): la semilla de la crónica. */
export type Evento = {
  ronda: number;
  tipo: 'hito' | 'etapa' | 'renovacion' | 'meta' | 'final' | 'trabajo' | 'deuda' | 'habilidad' | 'cancion' | 'musica';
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
  inicio: { vars: Record<VarId, number>; habilidades: Record<HabilidadId, number>; cantidades: Record<CantidadId, number>; pesos: number; deuda: number };
  azar: EstadoAzar;
  fracasosSeguidos: number;
  cuerda: { usos: Partial<Record<VarId, number>>; activas: VarId[]; recuperacionPendiente: VarId[] };
  apoyo: { ultimaRonda: number | null };
  meta: { rondasCubiertas: number; lograda: boolean; rondaLograda: number | null };
  usadas: string[];
  situacion: SituacionPreparada | null;
  fin: Fin | null;
  jugadas: Jugada[];
  finanzas: Finanzas;
  plan: Plan;
  /** Rondas seguidas que llevas con cada hábito, y con 3 o más a la vez. */
  habitos: { rondas: Partial<Record<HabitoId, number>>; rachaBuena: number };
  aprendizaje: Aprendizaje;
  /** Tu dirección musical: estilos con su afinidad (0–10) y el rumbo que declaras. Evoluciona (ver DISENO_DIRECCION_MUSICAL.md). */
  direccion: Direccion;
  registro: { tiradas: Tirada[]; cambios: Cambio[]; eventos: Evento[]; pesos: Asiento[] };
};
