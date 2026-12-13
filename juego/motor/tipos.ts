import type { EstadoAzar } from './azar.ts';
import type { AptitudId, CantidadId, Efectos, HabilidadId, HabitoId, Jornada, ModoAprendizaje, Reglas, VarId } from '../config/reglas.ts';
import type { EstadoVinculo, Perfil } from '../config/perfil.ts';
import type { Aprender, AreaRubin, Capacidad, Carta, Catalogo, Equipos, Fragmento, Lugar, Redes, TipoEquipo } from '../datos/esquema.ts';

/** Todo lo fijo de una partida: reglas y contenido. */
export type Mundo = {
  reglas: Reglas;
  catalogo: Catalogo;
  redes: Redes;
  /** Las 78 áreas de *El acto de crear*, parafraseadas (DISENO_CREAR.md, parte D). */
  rubin?: AreaRubin[];
  /** El mazo de desbloqueo: cartas propias con técnicas reales (DISENO_CREAR.md, parte B). */
  mazo?: Carta[];
  /** Desafíos, fichas de género y tareas reales (DISENO_CREAR.md, parte C). */
  aprender?: Aprender;
  /** Fichas técnicas y catálogo de equipos (DISENO_SETUP.md). */
  equipos?: Equipos;
  /** Dónde buscar discos y grabar afuera (DISENO_SAMPLEDELIA.md). */
  lugares?: Lugar[];
  /** Fragmentos de texto citados con {frag:id} (DISENO_FRAGMENTOS.md). */
  fragmentos?: Fragmento[];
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
      tipo: 'renovacion' | 'diferido' | 'convenio' | 'red' | 'iniciativa';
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

export type OrigenOpcion = 'situacion' | 'recuperacion' | 'apoyo' | 'convenio' | 'cuidado' | 'convocatoria' | 'crear' | 'sampledelia';

export type TipoCuidado = 'conversacion' | 'reparacion' | 'retomar' | 'visita' | 'cena' | 'responder' | 'invitacion';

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
  /** Se toca con el sonido del local (DISENO_RESTORANES.md §3): resta sin `amplificar`. */
  sonido?: 'local';
  /** Cómo tocas el set (DISENO_SAMPLER_EN_VIVO.md §3b). */
  toque?: 'tal_cual' | 'efectos' | 'combinar';
  /** Propone tu semana al elegirla (§3a). */
  semana?: { produccion?: number; practica?: Partial<Record<HabilidadId, number>>; escucha?: { horas?: number; estilo?: string } };
  /** Vende un equipo tuyo al elegirla (id del catálogo o de la ficha). */
  vende?: string;
  /** Fuentes de ingreso que sueltas al elegirla. */
  suelta?: string[];
  /** Pesos que entran si sale bien (ingreso musical). */
  ingreso?: number;
  /** Horas que toma en el trimestre. */
  horas?: number;
  /** Opciones con efectos propios: buscar trabajo, ganar el Fondo (abre un convenio), cumplir un hito del convenio. */
  especial?: 'buscar_trabajo' | 'fondo' | 'convenio_hito';
  /** Si sale bien, abre una fuente de ingreso que se repite. */
  fuente?: DefFuente;
  /** El dado no se tira ahora: se resuelve estas rondas después, con la probabilidad de hoy. */
  diferido?: { rondas: number };
  /** Probabilidad con la fórmula de la partida a mano. */
  formula?: 'fondo' | 'playlist' | 'instituto';
  /** Si sale bien, multiplica los oyentes de tu próxima publicación. */
  multiplicaOyentes?: number;
  /** Estilo de la opción: tu afinidad la modifica. */
  estilo?: string;
  /** Encargos, clases, producir a otros: premia la identidad versátil. */
  versatil?: boolean;
  /** Id de la persona de tu red con quien es la opción (su vínculo la modifica). */
  persona?: string;
  /** Opción de cuidado relacional. */
  cuidado?: TipoCuidado;
  /** En una conversación o reparación: pedir perdón sin justificarte, o explicar tus razones. */
  postura?: 'sin_justificar' | 'razones';
  /** Un paso de una convocatoria: pedir la carta o postular (DISENO_CONVOCATORIAS.md). */
  convocatoria?: { id: string; paso: 'carta' | 'postular' };
  /** Opciones de una canción (DISENO_CREAR.md): insistir o soltar una canción atascada. */
  crear?: { cancion: number; accion: 'insistir' | 'soltar'; via?: ViaAtasco; carta?: string };
  /** Un reclamo por un sample comercial (DISENO_SAMPLEDELIA.md §3A): bajar la canción, negociar o reemplazar el sample. */
  sampledelia?: { reclamo: number; accion: 'bajar' | 'negociar' | 'reemplazar' };
  /** Capacidad de equipo que pide; `prestado` si no la tienes en uso y la pides prestada. */
  pide?: Capacidad;
  /** Compra este equipo del catálogo al elegirla (DISENO_SETUP.md §8). */
  compra?: string;
  /** La compra es de segunda mano: cobra el precio usado. */
  usado?: boolean;
  prestado?: boolean;
  origen: OrigenOpcion;
};

export type SituacionPreparada = {
  id: string;
  persona: { nombre: string; rol: string; id?: string; institucion?: boolean };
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
  /** Canciones terminadas que publicas este trimestre. */
  publicar: number;
  /** Fuentes de ingreso que sueltas (ids); se aplica una vez. */
  soltar: string[];
  /** Personas a quienes dedicas tus horas de vínculos (ids, hasta 3). */
  cuidar: string[];
  /** R47 y R59 Desconectar: para quién haces tus canciones (sin decidir, neutro). */
  para?: 'ti' | 'algoritmo';
  /** Ids de los equipos que usas este trimestre (DISENO_SETUP.md §2b). Sin definir, usas todo. */
  equipo?: string[];
  /** La última opción del relato que dejó la semana así (DISENO_SAMPLER_EN_VIVO.md §3a); «Mi semana» lo muestra. */
  propuesto?: { ronda: number; texto: string };
  /** Sampledelia (DISENO_SAMPLEDELIA.md): a dónde sales a buscar discos y dónde grabas afuera este trimestre (ids de lugares). */
  buscar?: string;
  grabar?: string;
};

export type DefFuente = { id: string; nombre: string; pesosMes: number; horasSemana: number; rondas?: number; mesInicio?: number };
/** `inicio`: ronda desde la que paga y ocupa horas (un taller que parte en marzo). */
export type Fuente = DefFuente & { desde: number; restantes: number | null; inicio?: number };

/** Una convocatoria en curso: anuncio, ventana y requisitos (DISENO_CONVOCATORIAS.md). */
export type ConvocatoriaEnCurso = {
  id: string;
  anio: number;
  anuncio: number;
  /** Primera y última ronda de la ventana. */
  abre: number;
  cierra: number;
  carta: { persona?: string; nombre: string; aliado: boolean; ronda: number } | null;
  /** Ronda en que postulaste (válida o inadmisible). */
  postulacion: number | null;
  inadmisible: boolean;
  complementaria: boolean;
};

/** Algo que dejaste pasar, con su probabilidad y su valor (en pesos). */
export type Dejada = { ronda: number; texto: string; prob: number; valor: number; elegiste: string };

export type Pendiente = {
  /** Ronda en que se resuelve. */
  ronda: number;
  desde: number;
  opcion: OpcionPreparada;
  umbralBase: number;
  modificadores: Modificador[];
  umbral: number;
};

export type Convenio = {
  monto: number;
  hitos: number;
  cumplidos: number;
  /** Ronda límite del hito en curso. */
  plazo: number;
  prorroga: boolean;
  honorarioPorHito: number;
};

export type Carrera = {
  ultimaPublicacion: number;
  oyentesMax: number;
  /** Multiplicador de oyentes para la próxima publicación (playlist, sello). */
  multiplicador: number;
  fuentes: Fuente[];
  pendientes: Pendiente[];
  convenio: Convenio | null;
  /** Puntos que se restan a futuras postulaciones al Fondo por incumplir. */
  penalizacionFondo: number;
  /** Rondas en que postulaste al Fondo. */
  postulaciones: number[];
  convocatorias: ConvocatoriaEnCurso[];
  /** Lo que dejaste pasar (convocatorias cerradas, ofertas de personas). */
  dejadas: Dejada[];
  /** Ventanas que se cerraron sin una postulación válida. */
  ventanasPerdidas: number;
  /** Situaciones (ofertas de personas) que no vuelven hasta esa ronda. */
  ofertasEnPausa: Record<string, number>;
};

export type Persona = {
  id: string;
  nombre: string;
  rol: string;
  desde: number;
  vinculo: number;
  confianza: number;
  estado: EstadoVinculo;
  /** Última ronda con contacto (0 = antes de empezar). */
  ultimoContacto: number;
  /** Rondas seguidas con el vínculo alto, hacia el próximo punto de confianza. */
  rondasAltas: number;
  /** Una pelea sin conversar: ronda y trimestres que llevas evitándola. */
  pelea: { ronda: number; evitada: number } | null;
  /** Última vez que te ayudó (recurso de apoyo). */
  ultimaAyuda: number | null;
  /** Último intento de reparar. */
  ultimaReparacion: number | null;
  /** Desde cuándo puede volver a intentarse la reparación (null: según la regla general). */
  reparacionDesde?: number | null;
  /** Alguien que te espera: te escribió, o hay una invitación pendiente (DISENO_PERSONAS_INICIATIVA.md). */
  espera: { tipo: 'mensaje' | 'invitacion'; texto: string; desde: number } | null;
  /** Postergaciones seguidas (vuelve a 0 cuando vas) y en total. */
  postergaciones: number;
  postergacionesTotal: number;
  /** Mensajes suyos sin respuesta; al llegar al máximo, deja de escribirte hasta que la busques. */
  sinResponder: number;
  origen?: string;
  /** Datos que no vinieron del perfil. */
  sinVerificar: string[];
  historia: { ronda: number; texto: string }[];
};

export type EntradaDiario = { ronda: number; tipo: 'procesar' | 'ayuda' | 'habitos' | 'calma' | 'gratitud' | 'a_tiempo'; texto: string };

export type Crecimiento = {
  diario: EntradaDiario[];
  /** Rondas seguidas con 3 hábitos o más, y con descanso alto. */
  rachaHabitos: number;
  rachaCalma: number;
  /** Ronda en que procesaste una ruptura o reparación (cuenta doble para tu música). */
  procesado: number | null;
  /** Trimestres seguidos sin ninguna persona cercana. */
  sinCercanas: number;
};

export type Importado = {
  /** Ronda de cierre del snapshot: la partida sigue en la siguiente. */
  ronda: number;
  origen: string;
  notas: { texto: string; origen: string }[];
  sinVerificar: string[];
};

export type Jugada = {
  /** Id de la opción elegida, o 'pausa'. */
  opcion: string;
  /** Puntos de inversión personal (0 = nada). */
  inversion: number;
  /** Plan semanal nuevo desde esta ronda (si no viene, sigue el anterior). */
  plan?: Plan;
  /** Maquetas nuevas de DenaviLab que la consola encontró en tu carpeta (DISENO_GUSTOS.md). */
  maquetas?: Maqueta[];
  /** Tu respuesta al desafío del trimestre (índice de la opción), si había uno (DISENO_CREAR.md, parte C). */
  respuesta?: number;
  /** Si dices que hiciste la tarea real del trimestre. */
  tarea?: boolean;
  /** Comprar (ids del catálogo) y vender (ids de tu equipo) este trimestre (DISENO_SETUP.md §4). */
  comprar?: string[];
  vender?: string[];
};

/** Lo que el juego lee de un .denavi de DenaviLab: solo la música, nunca la letra ni el título. */
export type Maqueta = {
  /** Identificador estable: archivo + fecha de guardado. */
  id: string;
  guardado: string;
  genero: string;
  banda: string;
  bpm: number;
  /** Modo de la tonalidad: mayor o menor. */
  modo: 'mayor' | 'menor';
  animo?: string;
};

/** Tus gustos detectados en DenaviLab: qué maquetas ya contó la partida y cuánto usas cada género y banda. */
export type FaseCancion = 'experimentacion' | 'construccion' | 'finalizacion';
/** Una idea en la vasija (DISENO_CREAR.md, parte A; Rubin R5, R28). */
/** `fuente`: de dónde salió el material (DISENO_SAMPLEDELIA.md); `riesgo`: un sample comercial sin permiso. */
export type FuenteSemilla = 'disco' | 'captura' | 'prestado';
export type Semilla = { id: number; origen: string; estilo: string; energia: number; ronda: number; fuente?: FuenteSemilla; riesgo?: boolean };
/** Una canción en curso: su fase, sus horas en la fase y cuántas veces seguidas se atascó. */
export type Cancion = {
  id: number; nombre: string; estilo: string; energia: number; fase: FaseCancion; horas: number;
  atascada: number; desde: number; ultima: number; origen: string;
  /** Lleva un sample comercial; mezcla dos mundos (sample y otra fuente). */
  riesgo?: boolean; mezcla?: boolean;
};
/** Cómo enfrentas una canción atascada (R16 las dos dudas; R21 el mazo). */
export type ViaAtasco = 'cancion' | 'ti' | 'carta';
/** La resistencia (Pressfield): racha de trimestres en que cumpliste tus horas de producción. */
export type Resistencia = { seguidas: number; profesional: boolean; ultima: { plan: number; cumplidas: number } | null };
export type CancionTerminada = { nombre: string; estilo: string; energia: number; ronda: number; riesgo?: boolean };
export type Crear = {
  vasija: Semilla[];
  canciones: Cancion[];
  /** Terminadas que esperan publicarse, en orden. */
  porPublicar: CancionTerminada[];
  terminadas: CancionTerminada[];
  /** Tu Cuaderno de Rubin: área → primera ronda en que la viviste (parte D). */
  cuaderno: Record<number, number>;
  siguienteId: number;
  resistencia: Resistencia;
  /** Cartas del mazo que ya usaste (su técnica queda en tu Cuaderno). */
  cartas: string[];
  /** Estilo de lo que viviste este trimestre (una opción con estilo que salió bien): será semilla al cierre. */
  vivido: string | null;
};

/** Aprender música de verdad (parte C): repetición espaciada por pregunta, la tarea y las fichas vistas. */
export type Estudio = {
  /** Pregunta → caja de Leitner (0 a 4) y ronda en que vuelve. */
  cajas: Record<string, { caja: number; proxima: number }>;
  /** El desafío de esta ronda (id de pregunta) y la tarea real propuesta. */
  desafio: string | null;
  tarea: string | null;
  /** Bono a la tirada de esta ronda por acertar. */
  bono: number;
  aciertos: number;
  intentos: number;
  ultimoTema: string | null;
  tareasHechas: number;
  /** Horas extra de práctica por la tarea hecha, que se suman al cierre. */
  horasTarea: { habilidad: string; horas: number } | null;
  fichas: string[];
};

/** Un equipo tuyo (DISENO_SETUP.md). */
export type Equipo = {
  id: string; nombre: string; apodo: string; tipo: TipoEquipo; capacidades: Capacidad[];
  ficha?: string; catalogo?: string;
  /** Ronda en que lo compraste (los del perfil no la tienen). */
  comprado?: number;
  /** Curva de aprendizaje propia (del catálogo): fracción de horas que rinde menos, cuántos trimestres, y cuánto más cuesta cada nivel de dominio. */
  aprendizaje?: { curva: number; rondas: number; horasPorNivel: number };
  /** Desde qué dominio le sacas los efectos en vivo (del catálogo; sin esto, la regla general). */
  toque?: { efectosDesde: number };
  /** Ronda en que lo usaste por última vez. */
  ultimoUso: number;
  averiado: boolean;
};
export type EstadoEquipo = {
  tengo: Equipo[];
  dominio: Record<string, number>;
  compras: { ronda: number; id: string; nombre: string }[];
  ventas: { ronda: number; nombre: string }[];
  siguienteId: number;
};

export type Gustos = { vistas: string[]; generos: Record<string, number>; bandas: Record<string, number> };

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
  tipo: 'hito' | 'etapa' | 'renovacion' | 'meta' | 'final' | 'trabajo' | 'deuda' | 'habilidad' | 'cancion' | 'musica' | 'carrera' | 'aviso' | 'vinculo' | 'vida' | 'historia';
  id: string;
  texto: string;
};

/** Un disco de tu caja (DISENO_SAMPLEDELIA.md §3A). */
export type Disco = { id: number; semilla: number; nombre: string; estilo: string; energia: number; ronda: number; comercial: boolean; prestado: boolean; usado: boolean };
/** Un reclamo por un sample comercial: llega estas rondas después de publicar. */
export type Reclamo = { id: number; cancion: string; ronda: number; resuelto: boolean };
export type Sampledelia = { caja: Disco[]; capturas: number; salidas: number; reclamos: Reclamo[]; siguienteId: number };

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
  /** Flujos de azar por subsistema (ver azar.ts): las tiradas de un subsistema no corren las de otro. */
  flujos: Record<string, EstadoAzar>;
  fracasosSeguidos: number;
  /** Lo que la motivación subió sobre el tope, guardado para el próximo golpe (DISENO_AJUSTES_REGLAS.md, parte C). */
  impulso: Partial<Record<VarId, number>>;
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
  /** Tus gustos detectados en tus maquetas de DenaviLab (DISENO_GUSTOS.md). */
  gustos: Gustos;
  /** Tus canciones, tu vasija de ideas y tu Cuaderno (DISENO_CREAR.md). */
  crear: Crear;
  estudio: Estudio;
  equipo: EstadoEquipo;
  /** Tu caja de discos, tus capturas y los reclamos por samples (DISENO_SAMPLEDELIA.md). */
  sampledelia: Sampledelia;
  carrera: Carrera;
  /** Tu gente (vacío si el perfil no trae personas: entonces "vínculos" es una sola variable). */
  personas: Persona[];
  crecimiento: Crecimiento;
  /** Si la partida sigue una partida a mano importada (DISENO_IMPORTADOR.md). */
  importado?: Importado;
  registro: { tiradas: Tirada[]; cambios: Cambio[]; eventos: Evento[]; pesos: Asiento[] };
};
