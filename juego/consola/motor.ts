// Consola del motor: primero se define la persona, después se juega ronda a ronda.
// npm run motor -- [--perfil ruta.json] [--semilla texto] [--nueva] [--importar partidas/x.snapshot.local.json]
// También acepta las órdenes por la entrada estándar (útil para pruebas):
//   printf 'ejemplo\nsemilla-1\n1\np\ns\n' | npm run -s motor
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { cargarPerfil, ESTADOS_VINCULO, TIPOS_CONTRATO, zPerfil, type Perfil, type PersonaPerfil } from '../config/perfil.ts';
import { cercanas, descansoConTuGente, probRedTeCuida, resiliencia } from '../motor/vinculos.ts';
import { APTITUDES_CARRERA, HABILIDADES, HABITOS, JORNADAS, MODOS_APRENDIZAJE, VARIABLES, type HabilidadId, type HabitoId } from '../config/reglas.ts';
import { costoEnPesos, gastoMensual, pesosPorPuntoInversion, sueldoEfectivo } from '../motor/finanzas.ts';
import { descanso, horasHabitos, horasMusica, nivelDe, proyectarPlan, riesgoDeInvierno, tiempoLibre } from '../motor/horas.ts';
import { edadEnRonda } from '../motor/calendario.ts';
import { identidad, NOMBRE_IDENTIDAD, principal as estiloPrincipal } from '../motor/direccion.ts';
import { CARPETAS_POR_DEFECTO, leerMaquetas } from '../datos/denavilab.ts';
import { maquetasNuevas, resumenDeGustos } from '../motor/gustos.ts';
import { areasRecorridas, NOMBRE_FASE, rasgoCreativo } from '../motor/crear.ts';
import { cargarBiblioteca } from '../datos/esquema.ts';
import { fichaDe, grillaEnTexto, nivelAbierto, responderEstudio } from '../motor/estudio.ts';
import { capacidades, conTuEquipo, enUso, NOMBRE_CAPACIDAD, precioVenta } from '../motor/equipo.ts';
import { TIPOS_EQUIPO, type TipoEquipo } from '../datos/esquema.ts';
import type { Maqueta } from '../motor/tipos.ts';
import { mundoPorDefecto, RUTA_PERFIL_EJEMPLO } from '../motor/cargar.ts';
import { cerrarPartida, JugadaInvalida, jugar, mejorOficio, modificadoresDe, nuevaPartida, oficioQueFalta, PAUSA, probabilidadMostrada, SEGUIR } from '../motor/partida.ts';
import { mesAbsoluto, periodoDeRonda } from '../motor/calendario.ts';
import { epilogo } from '../motor/epilogo.ts';
import { defDe, quienLaManda } from '../motor/convocatorias.ts';
import { cargarSnapshot, importarPartida } from '../motor/importar.ts';
import { alerta, modificadorHabilidad, probabilidadRiesgo, repartirRiesgo } from '../motor/reglas.ts';
import { inversionMaxima } from '../motor/finanzas.ts';
import type { Estado, Mundo, Plan } from '../motor/tipos.ts';

const { values } = parseArgs({
  options: { perfil: { type: 'string' }, semilla: { type: 'string' }, nueva: { type: 'boolean', default: false }, importar: { type: 'string' } },
});

// ── Entrada línea a línea (funciona con teclado y con tuberías) ────────────
const rl = createInterface({ input: process.stdin, terminal: false });
const lineas = rl[Symbol.asyncIterator]();
async function preguntar(texto: string, porDefecto = ''): Promise<string> {
  process.stdout.write(texto + (porDefecto ? ` [${porDefecto}]` : '') + ': ');
  const r = await lineas.next();
  if (r.done) { console.log('\n(fin de la entrada)'); process.exit(0); }
  const v = r.value.trim();
  if (!process.stdin.isTTY) console.log(v);
  return v === '' ? porDefecto : v;
}
async function numero(texto: string, porDefecto: number, min = 0, max = Number.MAX_SAFE_INTEGER): Promise<number> {
  for (;;) {
    const v = Number((await preguntar(texto, String(porDefecto))).replace(/\./g, '').replace(',', '.'));
    if (Number.isFinite(v) && v >= min && v <= max) return v;
    console.log(`  Escribe un número entre ${min} y ${max}.`);
  }
}
/** Un tipo probable para un equipo, por su nombre; la persona lo confirma. */
function adivinarTipo(nombre: string): TipoEquipo {
  const n = nombre.toLowerCase();
  if (/sampler|k\.o\.|ep-133|sp-404|mpc/.test(n)) return 'sampler';
  if (/sinte|synth|b1|minilogue|volca/.test(n)) return 'sintetizador';
  if (/controlador|mpk|launchkey|midi/.test(n)) return 'controlador';
  if (/piano|teclado/.test(n)) return 'teclado';
  if (/bajo|guitarra|ukelele|cuerdas/.test(n)) return 'cuerdas';
  if (/bater|caja de ritmos|drum|d1|tr-/.test(n)) return 'bateria';
  if (/consola|mixer|mezclad/.test(n)) return 'consola';
  if (/logic|ableton|live|fl studio|reaper|daw|software|garage/.test(n)) return 'software';
  if (/voz|micr/.test(n)) return 'voz';
  return 'otro';
}

async function opcionDe<T extends string>(texto: string, opciones: readonly T[], porDefecto: T): Promise<T> {
  for (;;) {
    const v = await preguntar(`${texto} (${opciones.join(' / ')})`, porDefecto);
    if ((opciones as readonly string[]).includes(v)) return v as T;
    console.log('  Elige una de las opciones.');
  }
}
const lista = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

// ── Crear la persona ────────────────────────────────────────────────────────
async function crearPersona(): Promise<Perfil> {
  console.log('\n— Crear la persona —  (Enter acepta el valor entre corchetes)\n');
  const ej = cargarPerfil(RUTA_PERFIL_EJEMPLO);
  const alias = await preguntar('Nombre o alias', 'Tú');
  const edad = await numero('Edad', ej.persona.edad, 15, 99);
  const ciudad = await preguntar('Ciudad', ej.persona.ciudad);
  const region = await preguntar('Región', ej.persona.region);
  const profesion = await preguntar('Profesión', ej.trabajo.profesion);
  const tipoContrato = await opcionDe('Tipo de contrato', TIPOS_CONTRATO, ej.trabajo.tipoContrato);
  const ingresoMensual = await numero('Ingreso mensual en pesos', ej.trabajo.ingresoMensual);
  const ingresoEs = await opcionDe('Ese ingreso es', ['liquido', 'bruto', 'sin_definir'] as const, 'liquido');
  const horasSemana = await numero('Horas de trabajo a la semana (contando lo que te llevas a la casa)', ej.trabajo.horasSemana, 0, 100);
  const deuda = await numero('Deuda: saldo en pesos (0 si no tienes)', ej.finanzas.deuda);
  const cuotaMensual = deuda > 0 ? await numero('  Cuota mensual en pesos', ej.finanzas.cuotaMensual ?? 0) : undefined;
  const cuotasRestantes = deuda > 0 ? await numero('  Cuotas que te quedan (0 si no sabes)', ej.finanzas.cuotasRestantes ?? 0, 0, 600) : 0;
  const ahorros = await numero('Ahorros disponibles en pesos', ej.finanzas.ahorros);
  const vivienda = await opcionDe('Vivienda', ['arriendo', 'propia', 'familia', 'otra'] as const, ej.finanzas.vivienda);
  const arriendo = vivienda === 'arriendo' ? await numero('  Arriendo mensual en pesos', ej.finanzas.arriendo ?? 0) : undefined;
  const otrosGastosMensuales = await numero('Otros gastos básicos al mes (comida, cuentas, transporte)', ej.finanzas.otrosGastosMensuales ?? 0);
  const horasMusicaSemana = await numero('Horas a la semana que hoy le dedicas a la música', ej.tiempo.horasMusicaSemana, 0, 80);
  const horasSueno = await numero('Horas que duermes por noche', ej.tiempo.horasSueno, 3, 12);
  const horasFijas = await numero('Horas a la semana en traslados, comidas y la casa', ej.tiempo.horasFijas, 0, 100);
  const horasVinculos = await numero('Horas a la semana con amistades, familia o pareja', ej.tiempo.horasVinculos, 0, 80);
  const energia = await numero('Tu energía y salud hoy, de 0 a 10', ej.salud.energia, 0, 10);
  const habitos = lista(await preguntar(`Hábitos que hoy sostienes (${HABITOS.join(', ')})`, ej.habitos.join(', ')))
    .filter((h): h is HabitoId => (HABITOS as readonly string[]).includes(h));
  const mesCumple = await numero('Mes de tu cumpleaños (1–12, 0 si prefieres no decirlo)', 0, 0, 12);
  console.log('\nConocimiento musical, de 0 (nada) a 10 (profesional):');
  const conocimiento: Partial<Record<(typeof HABILIDADES)[number], number>> = {};
  for (const h of HABILIDADES) conocimiento[h] = await numero(`  ${h}`, ej.musica.conocimiento[h] ?? 0, 0, 10);
  console.log(`\nEstilos (texto libre). Algunos para inspirarte: ${mundoPorDefecto().reglas.direccion.estilosSugeridos.join(', ')}.`);
  const estilos = lista(await preguntar('Estilos y géneros que te mueven, del más tuyo al menos (separados por coma)', ej.musica.estilos.join(', ')));
  const explorando = lista(await preguntar('Estilos que estás probando (separados por coma; Enter si ninguno)', ''));
  const direccion = await preguntar('Hacia dónde quieres llevar tu música, en una frase (Enter para saltar)', '');
  const referentes = lista(await preguntar('Referentes (separados por coma)', ej.musica.referentes.join(', ')));
  const nombresEquipo = lista(await preguntar('Instrumentos y equipos que tienes (separados por coma)', ej.musica.instrumentos.map((i) => i.nombre).join(', ')));
  const instrumentos: Perfil['musica']['instrumentos'] = [];
  for (const nombre of nombresEquipo) {
    const tipo = await opcionDe(`  ¿Qué es "${nombre}"?`, TIPOS_EQUIPO, adivinarTipo(nombre));
    instrumentos.push({ nombre, tipo });
  }
  const publicaciones: Perfil['musica']['publicaciones'] = [];
  for (;;) {
    const proyecto = await preguntar('Proyecto con música publicada (Enter si no hay más)', publicaciones.length === 0 ? (ej.musica.publicaciones[0]?.proyecto ?? '') : '');
    if (!proyecto) break;
    const canciones = await numero('  Canciones publicadas', 0);
    const oyentesMensuales = await numero('  Oyentes mensuales', 0);
    const colab = await preguntar('  ¿Con quién? Solo el rol, sin nombre real (ej: voz y letras; Enter si fue solo)', '');
    publicaciones.push({ proyecto, canciones, oyentesMensuales, plataformas: [], colaboradores: colab ? [{ rol: colab, interesEnFormalizar: 'medio' }] : [] });
  }
  console.log('\nTu gente: las personas importantes para ti. Usa nombres inventados si prefieres; el archivo queda solo en tu computador.');
  const personas: PersonaPerfil[] = [];
  for (;;) {
    const nombre = await preguntar('Nombre (Enter si no hay más)', '');
    if (!nombre) break;
    const rol = await preguntar('  Quién es para ti (hermana, amigo de la U, socio…)', 'amistad');
    const desde = await numero('  Año en que se conocieron', 2010, 1900, 2100);
    const vinculo = await numero('  Qué tan cerca están hoy, de 0 a 10', 5, 0, 10);
    const confianza = await numero('  Cuánta confianza se tienen, de 0 a 10', vinculo, 0, 10);
    const estado = await opcionDe('  Cómo está la relación', ESTADOS_VINCULO, 'abierto');
    const base = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'persona';
    let id = base;
    for (let i = 2; personas.some((x) => x.id === id); i++) id = `${base}_${i}`;
    personas.push({ id, nombre, rol, desde, vinculo, confianza, estado });
  }
  const perfil = zPerfil.parse({
    persona: { alias, edad, ciudad, region, ...(mesCumple ? { mesCumpleanos: mesCumple } : {}) },
    trabajo: { profesion, tipoContrato, ingresoMensual, ingresoEs, horasSemana },
    finanzas: {
      deuda, ahorros, vivienda, otrosGastosMensuales,
      ...(arriendo !== undefined ? { arriendo } : {}),
      ...(cuotaMensual ? { cuotaMensual } : {}),
      ...(cuotasRestantes ? { cuotasRestantes } : {}),
    },
    tiempo: { horasMusicaSemana, horasSueno, horasFijas, horasVinculos },
    salud: { energia },
    habitos,
    musica: { conocimiento, estilos, explorando, ...(direccion ? { direccion } : {}), referentes, instrumentos, publicaciones },
    personas,
    meta: { creado: new Date().toISOString().slice(0, 10) },
  });
  const archivo = new URL(`../config/perfiles/${alias.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'persona'}.local.json`, import.meta.url);
  writeFileSync(archivo, JSON.stringify(perfil, null, 2) + '\n');
  console.log(`\nPersona guardada en ${archivo.pathname}`);
  return perfil;
}

// ── Mostrar el estado ───────────────────────────────────────────────────────
function marca(e: Estado, m: Mundo, v: (typeof VARIABLES)[number]): string {
  const a = alerta(e.vars[v], m.reglas);
  if (!m.reglas.variables[v].critica) return '  ';
  return a === 'roja' ? '🔴' : a === 'amarilla' ? '🟡' : '  ';
}

const clp = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-CL');
const dec = (x: number) => (Math.round(x * 10) / 10).toLocaleString('es-CL');

function mostrarFinanzas(e: Estado, m: Mundo): void {
  const r = m.reglas;
  const f = e.finanzas;
  const libro = e.registro.pesos.filter((x) => x.ronda === e.ronda - 1);
  if (libro.length) {
    console.log('Libro de la semana anterior:');
    for (const a of libro) console.log(`  ${a.concepto.padEnd(48)} ${clp(a.monto).padStart(12)}`);
  }
  const g = gastoMensual(f);
  const empleo = f.empleo === 'empleado' ? (e.plan.jornada === 'media' ? 'media jornada' : 'con contrato')
    : f.empleo === 'cesante' ? (f.cesantiaMeses > 0 ? `sin contrato (cesantía ${f.cesantiaMeses} mes(es) más)` : 'sin contrato') : 'renunciaste';
  console.log(`Pesos    saldo ${clp(f.pesos)} · colchón ${g > 0 ? dec(f.pesos / g) : '∞'} meses · gasto mensual ${clp(g)} · sueldo ${clp(sueldoEfectivo(e))} (${empleo})`);
  for (const d of f.deudas) {
    console.log(`         ${d.nombre}: ${clp(d.saldo)}, cuota ${clp(d.cuota)}, tasa ${dec(d.tasaMensual * 100)}% mensual${d.tasaSinVerificar ? ' (valor de juego, sin verificar)' : ''}`);
  }
  const h = f.historial.at(-1);
  if (h) console.log(`         Música el último mes cerrado: ingresos ${clp(h.ingresoMusical)}, gastos ${clp(h.gastoMusical)}, neto ${clp(h.neto)} (para vivir de ella: ${clp(h.gastoMes)})`);
}

function mostrarPlan(e: Estado, m: Mundo): void {
  const r = m.reglas;
  const p = e.plan;
  const practica = Object.entries(p.practica).filter(([, x]) => x).map(([k, x]) => `${k} ${x} h (${p.modos[k as HabilidadId] ?? 'pinta'})`);
  console.log(`Semana   libres ${dec(tiempoLibre(e, r))} h → música ${dec(horasMusica(p))} h [producir ${p.produccion}, difundir ${p.difusion}${practica.length ? ', practicar: ' + practica.join(', ') : ''}] · vínculos ${p.vinculos} h · hábitos ${dec(horasHabitos(p, r))} h · descanso ${dec(descanso(e, r))} h${descansoConTuGente(e, r) > 0 ? ` (${dec(descansoConTuGente(e, r))} h con tu gente)` : ''}`);
  console.log(`         hábitos: ${p.habitos.map((x) => r.habitos.nombres[x]).join(', ') || 'ninguno'}`);
  console.log('Habilidades ' + HABILIDADES.map((h) => `${h} ${dec(e.habilidades[h])}`).join(' · ') + ` · sonido ${dec(nivelDe(e, 'sonido', r))} · voz ${dec(nivelDe(e, 'voz', r))}`);
  const d = e.direccion;
  const orden = [...d.estilos].sort((a, b) => b.afinidad - a.afinidad);
  console.log(`Tu música (${NOMBRE_IDENTIDAD[identidad(d, r)]}) ` + orden.map((x) => `${x.nombre} ${dec(x.afinidad)}${x.tuyo ? '' : ' (explorando)'}`).join(' · '));
  const g = resumenDeGustos(maquetasActuales);
  if (g.maquetas > 0) {
    const sugerido = g.generos.find(([x]) => x !== p.escucha.estilo)?.[0];
    console.log(`DenaviLab ${g.maquetas === 1 ? '1 maqueta' : `${g.maquetas} maquetas`} · ${g.generos.slice(0, 3).map(([x, n]) => `${x} ${n}`).join(', ')}` +
      (g.bandas.length ? ` · bandas: ${g.bandas.slice(0, 3).map(([x]) => x).join(', ')}` : '') +
      (g.bpm ? ` · ~${g.bpm} bpm` : '') + (g.menor !== null ? ` · ${g.menor}% en menor` : '') +
      (sugerido ? `\n         sugerencia: escuchar ${sugerido} (h → escucha)` : ''));
  }
  console.log(`         produces ${p.estiloProduccion ?? estiloPrincipal(d)?.nombre ?? '—'}` + (p.escucha.horas > 0 && p.escucha.estilo ? ` · escuchas ${p.escucha.estilo} ${p.escucha.horas} h` : '') + (d.rumbo ? ` · rumbo: "${d.rumbo}"` : ''));
}

async function editarPlan(e: Estado, m: Mundo): Promise<Plan> {
  const r = m.reglas;
  const p = structuredClone(e.plan);
  console.log(`\n— Tu semana — tienes ${dec(tiempoLibre(e, r))} h libres. Enter mantiene el valor.`);
  p.produccion = await numero('Horas para producir', p.produccion, 0, 100);
  p.difusion = await numero('Horas para difundir', p.difusion, 0, 100);
  for (const h of HABILIDADES) {
    const x = await numero(`Horas para practicar ${h}`, p.practica[h] ?? 0, 0, 100);
    if (x > 0) {
      p.practica[h] = x;
      p.modos[h] = await opcionDe(`  ¿Cómo aprendes ${h}?`, MODOS_APRENDIZAJE, p.modos[h] ?? 'pinta');
    } else delete p.practica[h];
  }
  p.vinculos = await numero('Horas para tu gente', p.vinculos, 0, 80);
  const abiertas = e.personas.filter((x) => x.estado === 'abierto');
  if (abiertas.length) {
    const max = m.reglas.vinculos.maxCuidar;
    console.log(`  Con ${m.reglas.vinculos.horasPorPersona} h a la semana o más por persona, el vínculo sube. Puedes cuidar hasta ${max}: ${abiertas.map((x) => `${x.id} (${x.nombre})`).join(', ')}`);
    p.cuidar = lista(await preguntar('  ¿A quiénes cuidas en tu semana?', p.cuidar.join(', '))).filter((x) => abiertas.some((a) => a.id === x)).slice(0, max);
  }
  p.habitos = lista(await preguntar(`Hábitos que sostienes (${HABITOS.join(', ')})`, p.habitos.join(', ')))
    .filter((h): h is HabitoId => (HABITOS as readonly string[]).includes(h));
  const ppal = estiloPrincipal(e.direccion)?.nombre ?? '';
  const prod = await preguntar('Estilo en que produces (uno nuevo entra a explorar)', p.estiloProduccion ?? ppal);
  if (prod && prod !== ppal) p.estiloProduccion = prod; else delete p.estiloProduccion;
  // Sampledelia (DISENO_SAMPLEDELIA.md): salir a buscar discos y grabar afuera.
  const lugares = m.lugares ?? [];
  const buscar = lugares.filter((l) => l.tipo === 'buscar');
  const grabar = lugares.filter((l) => l.tipo === 'grabar');
  if (buscar.length) {
    console.log(`  Buscar discos: ${buscar.map((l) => `${l.id} (${l.horas} h${l.pesos ? `, $${l.pesos.toLocaleString('es-CL')}` : ''})`).join(', ')}`);
    const b = (await preguntar('  ¿Sales a buscar sonidos cada mes? (id o Enter = no)', p.buscar ?? '')).trim();
    if (b && buscar.some((l) => l.id === b)) p.buscar = b; else delete p.buscar;
  }
  if (grabar.length) {
    console.log(`  Grabar afuera: ${grabar.map((l) => `${l.id} (${l.horas} h)`).join(', ')}`);
    const g = (await preguntar('  ¿Grabas afuera cada mes? (id o Enter = no)', p.grabar ?? '')).trim();
    if (g && grabar.some((l) => l.id === g)) p.grabar = g; else delete p.grabar;
  }
  if (e.equipo.tengo.length > 1) {
    // Tener no es usar (DISENO_SETUP.md §2b): con uno solo lo dominas rápido; con todos, más capacidades.
    console.log(`  Tu equipo: ${e.equipo.tengo.map((x) => `${x.id} = ${x.apodo}${x.averiado ? ' (averiado)' : ''}`).join(', ')}`);
    const ids = lista(await preguntar('  ¿Qué equipos usas? (ids separados por coma; Enter = todos)', p.equipo?.join(', ') ?? ''))
      .filter((x) => e.equipo.tengo.some((t) => t.id === x));
    if (ids.length) p.equipo = ids; else delete p.equipo;
  }
  if (p.produccion > 0) {
    // R47 y R59 Desconectar (DISENO_CREAR.md, parte B).
    const para = await opcionDe('¿Para quién haces tus canciones? (ti: más energía; algoritmo: más oyentes, menos energía)', ['sin decidir', 'ti', 'algoritmo'] as const, p.para ?? 'sin decidir');
    if (para === 'sin decidir') delete p.para; else p.para = para;
  }
  p.escucha.horas = await numero('Horas para escuchar con atención (discos, referentes, análisis)', p.escucha.horas, 0, 40);
  if (p.escucha.horas > 0) p.escucha.estilo = await preguntar('  ¿Qué estilo escuchas?', p.escucha.estilo ?? ppal);
  if (e.finanzas.empleo === 'empleado') p.jornada = await opcionDe('Jornada (renuncia no se deshace)', JORNADAS, p.jornada);
  const listas = Math.min(r.carrera.publicar.maximoPorSemana, e.cantidades.cancionesTerminadas);
  if (listas > 0) p.publicar = await numero(`Canciones que publicas esta semana (tienes ${e.cantidades.cancionesTerminadas} terminadas)`, Math.min(p.publicar, listas), 0, listas);
  if (e.carrera.fuentes.length > 0) {
    const ids = e.carrera.fuentes.map((f) => f.id);
    p.soltar = lista(await preguntar(`Fuentes que sueltas (${ids.join(', ')}; Enter para ninguna)`, '')).filter((x) => ids.includes(x));
  }
  const prueba = { ...e, plan: p };
  console.log(`Con este plan te quedan ${dec(descanso(prueba, r))} h de descanso a la semana.`);
  mostrarProyeccion(e, p, m);
  return p;
}

/** DISENO_HORAS_QUE_PESAN.md R5: lo que este plan mueve en tus habilidades y en tus umbrales (sin contar la situación). */
function mostrarProyeccion(e: Estado, p: Plan, m: Mundo): void {
  const r = m.reglas;
  const despues = proyectarPlan(e, p, r);
  const partes = HABILIDADES.filter((h) => despues[h] !== e.habilidades[h]).map((h) => `${h} ${dec(e.habilidades[h])} → ${dec(despues[h])}`);
  if (!partes.length) { console.log('Este plan no mueve ninguna habilidad en tres meses.'); return; }
  const d2 = { ...e, plan: p, habilidades: despues };
  const umbrales = APTITUDES_CARRERA.map((a) => [a, modificadorHabilidad(nivelDe(e, a, r), r), modificadorHabilidad(nivelDe(d2, a, r), r)] as const)
    .filter(([, antes, desp]) => antes !== desp).map(([a, antes, desp]) => `${a} ${antes >= 0 ? '+' : ''}${antes} → ${desp >= 0 ? '+' : ''}${desp}`);
  console.log(`En tres meses: ${partes.join(' · ')}.` + (umbrales.length ? ` En tus tiradas: ${umbrales.join(' · ')}.` : ''));
}

/** Lo que la escalera agrega: publicar, fuentes de ingreso, lo pendiente y el convenio del Fondo. */
function mostrarCarrera(e: Estado, m: Mundo): void {
  const r = m.reglas;
  const c = e.carrera;
  const lineas: string[] = [];
  if (e.plan.publicar > 0) lineas.push(`Esta semana publicas ${e.plan.publicar} canción(es) (${r.carrera.publicar.horasPorCancion} h cada una).`);
  if (c.multiplicador > 1) lineas.push(`Tu próxima publicación llega a ×${c.multiplicador} oyentes (playlist o sello).`);
  if (e.cantidades.cancionesPublicadas > 0 && e.plan.publicar === 0 && mesAbsoluto(e.ronda, r) - mesAbsoluto(Math.max(1, c.ultimaPublicacion), r) >= r.carrera.oyentes.mesesSinPublicar) {
    lineas.push(`Si no publicas este mes, tus oyentes bajan ${Math.round(r.carrera.oyentes.caida * 100)}% (con piso de ${Math.floor(c.oyentesMax * r.carrera.oyentes.piso)}). Publica desde tu semana (h).`);
  }
  for (const f of c.fuentes) {
    const parte = f.inicio !== undefined && e.ronda < f.inicio ? ` · parte en ${periodoDeRonda(f.inicio, r).texto}` : '';
    lineas.push(`Fuente: ${f.nombre} · ${clp(f.pesosMes)} al mes · ${f.horasSemana} h a la semana · ${f.restantes === null ? 'sin fecha de término' : `${f.restantes} mes(es) más`}${parte} (valor de juego, sin verificar)`);
  }
  for (const p of c.pendientes) lineas.push(`Pendiente: "${p.opcion.texto}" se resuelve la ${periodoDeRonda(p.ronda, r).texto} (${p.umbral}%).`);
  if (c.convenio) {
    const cv = c.convenio;
    lineas.push(`Convenio del Fondo: hito ${cv.cumplidos + 1} de ${cv.hitos}, vence la ${periodoDeRonda(cv.plazo, r).texto}${cv.prorroga ? ' (ya usaste la prórroga)' : ''}.`);
  }
  // Convocatorias (DISENO_CONVOCATORIAS.md): cuándo cierra, la carta y lo que falta.
  for (const cv of c.convocatorias) {
    const d = defDe(cv.id, r);
    if (!d) continue;
    const nombre = d.nombre.charAt(0).toUpperCase() + d.nombre.slice(1);
    const cuando = e.ronda < cv.abre ? `abre la ${periodoDeRonda(cv.abre, r).texto}` : e.ronda < cv.cierra ? `cierra la ${periodoDeRonda(cv.cierra, r).texto}` : 'cierra esta semana';
    const carta = cv.carta ? `carta ✓ (${cv.carta.nombre}${cv.carta.aliado ? ', aliado' : ''})` : (() => { const q = quienLaManda(e, r); return q ? `falta la carta (puede llegarte sola si sigues cuidando a ${q.nombre})` : 'falta la carta'; })();
    const falta = cv.postulacion !== null ? (cv.inadmisible ? 'inadmisible' : 'postulaste') : 'falta postular';
    lineas.push(`Convocatoria: ${nombre}${cv.complementaria ? ' (ventana complementaria)' : ''} · ${cuando} · ${carta} · ${falta}`);
  }
  if (c.ventanasPerdidas > 0) lineas.push(`Ventanas que dejaste cerrar: ${c.ventanasPerdidas}.`);
  if (c.penalizacionFondo < 0) lineas.push(`Por un convenio incumplido, tus postulaciones al Fondo llevan ${c.penalizacionFondo}%.`);
  for (const l of lineas) console.log('         ' + l);
}

/** Tu gente y tu diario (DISENO_RELACIONES.md). */
function mostrarGente(e: Estado, m: Mundo): void {
  if (e.personas.length === 0) return;
  const r = m.reglas;
  const estado = { abierto: '', pausa: ' · en pausa (silencio)', cerrado: ' · CERRADA' } as const;
  console.log('Tu gente');
  for (const p of [...e.personas].sort((a, b) => b.vinculo - a.vinculo)) {
    const sin = e.ronda - p.ultimoContacto;
    const cuidas = e.plan.cuidar.includes(p.id) ? ' · la cuidas' : '';
    const visto = p.estado === 'abierto' && sin >= r.vinculos.olvidoTrasSemanas ? ` · sin verse hace ${sin} semanas` : '';
    const pelea = p.pelea ? ' · PELEA SIN CONVERSAR' : '';
    const sv = p.sinVerificar.length ? ' (confianza sin verificar)' : '';
    const n = p.postergaciones;
    const espera = p.espera ? ` · te espera${n ? ` (${n} ${n === 1 ? 'postergación' : 'postergaciones'})` : ''}` : n ? ` · la postergaste ${n} ${n === 1 ? 'vez' : 'veces'}` : '';
    const callo = p.sinResponder >= r.vinculos.iniciativa.mensajesMax ? ' · dejó de escribirte' : '';
    console.log(`  ${p.nombre}, ${p.rol}: vínculo ${dec(p.vinculo)}, confianza ${dec(p.confianza)}${sv}, desde ${p.desde}${estado[p.estado]}${cuidas}${visto}${pelea}${espera}${callo}`);
  }
  const cerca = cercanas(e, r);
  const prob = probRedTeCuida(e, r);
  console.log(`Cercanas ${cerca.length ? cerca.map((x) => x.nombre).join(', ') : 'nadie'}` +
    (prob > 0 ? ` · si te enfermas, ${prob}% de que alguien te cuide` : cerca.length ? ` · con ${r.vinculos.red.minCercanas} o más cercanas, alguien te puede cuidar si te enfermas` : '') +
    (e.crecimiento.sinCercanas > 0 ? ` · ${e.crecimiento.sinCercanas} mes(es) sin nadie cerca` : ''));
  const d = e.crecimiento.diario;
  if (d.length) {
    const res = resiliencia(e, r);
    console.log(`Diario   ${d.length} entrada(s)${res ? ` · resiliencia ${res}: un fracaso grande te quita ${res} de motivación menos` : ''} · última: ${d.at(-1)!.texto}`);
  }
}

/** Tus canciones (DISENO_CREAR.md, parte A): fase, horas y energía; tu vasija y tu Cuaderno. */
function mostrarCanciones(e: Estado, m: Mundo): void {
  const r = m.reglas;
  const c = e.crear;
  for (const x of c.canciones) {
    const atasco = x.atascada >= r.crear.atascoVeces ? ' · en un loop' : '';
    console.log(`Canción  «${x.nombre}» (${x.estilo}) · ${NOMBRE_FASE[x.fase]} ${dec(x.horas)}/${r.crear.fases[x.fase]} h · energía ${x.energia}${atasco}`);
  }
  const mejores = [...c.vasija].sort((a, b) => b.energia - a.energia).slice(0, 3);
  const rasgo = rasgoCreativo(e, r);
  console.log(`Vasija   ${c.vasija.length === 1 ? '1 idea' : `${c.vasija.length} ideas`}` + (mejores.length ? ` · las más fuertes: ${mejores.map((s) => `${s.origen} (${s.estilo}, ${s.energia})`).join('; ')}` : '') +
    ` · Cuaderno de Rubin ${areasRecorridas(e)}/78` + (rasgo ? ` · eres ${rasgo}` : '') + ' (b = biblioteca y cuaderno)');
  const sd = e.sampledelia;
  if (sd.caja.length || sd.capturas) {
    const sinUsar = sd.caja.filter((d) => !d.usado);
    console.log(`Caja     ${sd.caja.length === 1 ? '1 disco' : `${sd.caja.length} discos`} (${sinUsar.length} sin usar${sinUsar.some((d) => d.comercial) ? ', algunos comerciales' : ''})` +
      ` · ${sd.capturas === 1 ? '1 captura' : `${sd.capturas} capturas`} de campo` +
      (sinUsar.length ? ` · ${sinUsar.slice(0, 3).map((d) => `${d.nombre}${d.prestado ? ', prestado' : ''}`).join('; ')}` : ''));
  }
  const rs = c.resistencia;
  if (rs.ultima) {
    console.log(`Equipo   usas ${enUso(e).map((x) => `${x.apodo} (${dec(e.equipo.dominio[x.id] ?? 0)})`).join(', ') || 'nada'} de ${e.equipo.tengo.length}` +
      (e.equipo.tengo.some((x) => x.averiado) ? ` · averiado: ${e.equipo.tengo.filter((x) => x.averiado).map((x) => x.apodo).join(', ')}` : '') + ' (e = tu equipo)');
    console.log(`Horas    cumpliste ${dec(rs.ultima.cumplidas)} de ${dec(rs.ultima.plan)} h de producción` +
      (rs.profesional ? ' · profesional: te sientas aunque no tengas ganas' : ` · ${rs.seguidas === 1 ? '1 semana cumpliendo' : `${rs.seguidas} semanas seguidas cumpliendo`}`) +
      (e.plan.para ? ` · haces canciones para ${e.plan.para === 'ti' ? 'ti' : 'el algoritmo'}` : '') +
      (c.cartas.length ? ` · cartas del mazo usadas: ${c.cartas.length}/${m.mazo?.length ?? 0}` : ''));
  }
}

/** La Biblioteca del músico y tu Cuaderno de Rubin (DISENO_CREAR.md, parte D). */
function mostrarBiblioteca(e: Estado, m: Mundo): void {
  console.log('\n── Biblioteca del músico ──');
  for (const o of BIBLIOTECA) console.log(`· ${o.autor} (${o.anio}). ${o.titulo}. ${o.edicion}. ${o.enlace}\n    ${o.idea} En el juego: ${o.enElJuego}.`);
  const es = e.estudio;
  console.log(`\n── Lo que aprendiste ──\nDesafíos: ${es.aciertos} de ${es.intentos} acertados · nivel ${nivelAbierto(e, m.reglas)} abierto · ${Object.keys(es.cajas).length} preguntas vistas · tareas reales hechas: ${es.tareasHechas}`);
  for (const nombre of es.fichas) {
    const f = fichaDe(nombre, m.aprender?.fichas ?? []);
    if (!f) continue;
    console.log(`· ${f.estilo}${f.bpm ? ` (${f.bpm[0]}–${f.bpm[1]} bpm)` : ''}: ${f.linaje} ${f.rasgos}`);
    for (const l of grillaEnTexto(f.grilla)) console.log(`    ${l}`);
    console.log(`    Para escuchar: ${f.temas.map((x) => `${x.artista}, «${x.tema}» (${x.anio})${x.nota ? ` [${x.nota}]` : ''}`).join('; ')}`);
  }
  console.log(`\n── Cuaderno de Rubin: ${areasRecorridas(e)} de 78 áreas recorridas ──`);
  console.log('Rubin, Rick (2023). El acto de crear: Una manera de ser. Diana (Planeta). Ideas en palabras del juego; tus citas van en config/citas.local.json.');
  for (const a of m.rubin ?? []) {
    const visto = a.n in e.crear.cuaderno;
    console.log(`${visto ? '✓' : '·'} R${a.n} ${a.titulo} (p. ${a.pagina})${a.mecanica ? ` — ${a.mecanica}` : ''}${visto ? `: ${a.idea}` : ''}${CITAS.rubin[String(a.n)] ? ` «${CITAS.rubin[String(a.n)]}»` : ''}`);
  }
  const usadas = (m.mazo ?? []).filter((x) => e.crear.cartas.includes(x.id));
  if (usadas.length) {
    console.log(`\n── Mazo de desbloqueo: ${usadas.length} de ${m.mazo!.length} cartas usadas ──`);
    for (const x of usadas) console.log(`· «${x.texto}» ${x.tecnica} (inspirada en ${x.inspiracion})`);
  }
}

function mostrarEstado(e: Estado, m: Mundo): void {
  const r = m.reglas;
  const edad = edadEnRonda(e.perfil.persona.edad, e.ronda, r, e.perfil.persona.mesCumpleanos);
  console.log(`\n══ Ronda ${e.ronda} · ${periodoDeRonda(e.ronda, r).texto} · ${edad} años ══`);
  for (const ev of e.registro.eventos.filter((x) => x.ronda === e.ronda - 1 && x.tipo !== 'final')) {
    const icono = ev.tipo === 'hito' ? '★ Hito:' : ev.tipo === 'etapa' ? '▲' : ev.tipo === 'renovacion' ? '✎' : ev.tipo === 'aviso' ? '⚠' : ev.tipo === 'vinculo' ? '♥' : ev.tipo === 'vida' ? '✎' : '◆';
    console.log(`${icono} ${ev.texto}`);
    const area = /^rubin_(\d+)$/.exec(ev.id)?.[1];
    if (area && CITAS.rubin[area]) console.log(`   Tu cita: «${CITAS.rubin[area]}»`);
  }
  const et = r.etapas[e.etapa]!;
  const pend = et.hitos.map((h) => `${h in e.hitos ? '✓' : '·'} ${r.hitos.find((x) => x.id === h)?.nombre ?? h}`);
  const sig = r.etapas[e.etapa + 1];
  const oficio = sig && sig.oficio > 0 ? (() => { const mo = mejorOficio(e, r); return ` · y oficio ${oficioQueFalta(e, e.etapa + 1, r) === 0 ? '✓' : '·'} alguna de ${APTITUDES_CARRERA.join('/')} en ${sig.oficio} (tu mejor: ${mo.aptitud} ${Math.floor(mo.nivel)})`; })() : '';
  console.log(`Etapa ${e.etapa}: ${et.nombre}` + (pend.length ? ` — para avanzar, ${et.requeridos} de: ${pend.join('  ')}${oficio}` : ''));
  console.log(`Oyentes ${e.cantidades.oyentes} · canciones publicadas ${e.cantidades.cancionesPublicadas} · terminadas sin publicar ${e.cantidades.cancionesTerminadas}`);
  mostrarCanciones(e, m);
  mostrarCarrera(e, m);
  const ultimos = e.registro.cambios.filter((c) => c.ronda === e.ronda - 1);
  if (ultimos.length) {
    console.log('Lo que pasó la semana anterior:');
    for (const c of ultimos) console.log(`  ${c.variable}: ${c.antes} → ${c.despues}  (${c.causa})`);
  }
  for (const grupo of ['vida', 'carrera'] as const) {
    const vars = VARIABLES.filter((v) => m.reglas.variables[v].grupo === grupo);
    console.log((grupo === 'vida' ? 'Vida     ' : 'Carrera  ') +
      vars.map((v) => `${m.reglas.variables[v].nombre} ${e.vars[v]}${e.impulso[v] ? ` (+${e.impulso[v]} de impulso)` : ''}${marca(e, m, v)}`).join('  '));
  }
  const notas: string[] = [];
  if (e.fracasosSeguidos >= m.reglas.racha.fracasosParaActivar) notas.push(`racha de ${e.fracasosSeguidos} fracasos`);
  if (e.cuerda.activas.length) notas.push(`en la cuerda: ${e.cuerda.activas.join(', ')}`);
  notas.push(`riesgo si pasa algo: ${repartirRiesgo(Math.min(m.reglas.riesgo.tope, probabilidadRiesgo(e.vars, m.reglas) + riesgoDeInvierno(e, m.reglas)), m.reglas)}%`);
  console.log('         ' + notas.join(' · '));
  mostrarFinanzas(e, m);
  mostrarPlan(e, m);
  mostrarGente(e, m);
}

/** Tu equipo (DISENO_SETUP.md): lo que tienes y usas, sus fichas técnicas, y comprar o vender para esta jugada. */
async function menuEquipo(e: Estado, m: Mundo, compras: { comprar: string[]; vender: string[] }): Promise<{ comprar: string[]; vender: string[] }> {
  const eq = m.equipos;
  const uso = new Set(enUso(e).map((x) => x.id));
  console.log('\n── Tu equipo ──');
  for (const x of e.equipo.tengo) {
    const ficha = eq?.fichas.find((f) => f.id === x.ficha);
    console.log(`${uso.has(x.id) ? '✓' : '·'} ${x.id} ${x.nombre} · ${x.capacidades.map((c) => NOMBRE_CAPACIDAD[c]).join(', ')} · dominio ${dec(e.equipo.dominio[x.id] ?? 0)}` +
      (x.averiado ? ' · AVERIADO' : '') + (x.comprado ? ` · comprado en la ronda ${x.comprado}` : '') + ` · se vende en ${clp(precioVenta(x, eq))}`);
    if (ficha) {
      for (const d of ficha.datos) console.log(`    ${d.estado === 'verificado' ? '·' : d.estado === 'conflicto' ? '≠' : '?'} ${d.dato}: ${d.valor}${d.estado !== 'verificado' ? ` [${d.estado}]` : ''}`);
      for (const doc of ficha.documentacion) console.log(`    ${doc.oficial ? '★' : '·'} ${doc.titulo}: ${doc.url}`);
    }
  }
  const caps = capacidades(e);
  const faltan = (Object.keys(NOMBRE_CAPACIDAD) as (keyof typeof NOMBRE_CAPACIDAD)[]).filter((c) => !caps.has(c));
  if (faltan.length) console.log(`Con lo que usas no puedes: ${faltan.map((c) => NOMBRE_CAPACIDAD[c]).join(', ')}.`);
  if (eq) {
    console.log(`\n── Catálogo (precios de juego, sin verificar) · tienes ${clp(e.finanzas.pesos)} ──`);
    for (const c of eq.catalogo) console.log(`  ${c.id}: ${c.nombre} · ${c.capacidades.map((x) => NOMBRE_CAPACIDAD[x]).join(', ')} · nuevo ${clp(c.precioNuevo)}, usado ${clp(c.precioUsado)}. ${c.descripcion}`);
  }
  if (compras.comprar.length || compras.vender.length) console.log(`\nPara esta jugada: compras ${compras.comprar.join(', ') || '—'}; vendes ${compras.vender.join(', ') || '—'}.`);
  const comprar = lista(await preguntar('¿Qué compras esta semana? (ids del catálogo; Enter para nada)', compras.comprar.join(', '))).filter((x) => eq?.catalogo.some((c) => c.id === x));
  const vender = lista(await preguntar('¿Qué vendes? (ids de tu equipo; Enter para nada)', compras.vender.join(', '))).filter((x) => e.equipo.tengo.some((t) => t.id === x));
  return { comprar, vender };
}

/** El desafío de la semana (si practicas con método) y la tarea real (DISENO_CREAR.md, parte C). */
async function preguntarEstudio(e: Estado, m: Mundo): Promise<{ respuesta?: number; tarea?: boolean }> {
  const a = m.aprender;
  const out: { respuesta?: number; tarea?: boolean } = {};
  if (!a) return out;
  const q = a.preguntas.find((x) => x.id === e.estudio.desafio);
  if (q) {
    console.log(`\n✎ Desafío de ${q.tema} (nivel ${q.nivel}; acertar suma +${m.reglas.estudio.bono} a tu tirada): ${q.pregunta}`);
    for (const l of grillaEnTexto(q.grilla)) console.log(`    ${l}`);
    q.opciones.forEach((o, i) => console.log(`  ${i + 1}) ${o}`));
    const n = Number(await preguntar('  Tu respuesta (1 a 4; Enter para saltar)', '')) - 1;
    if (n >= 0 && n < 4) {
      out.respuesta = n;
      console.log(`  ${n === q.correcta ? '✓ Correcto.' : `✗ Era: ${q.opciones[q.correcta]}.`} ${q.explica}${q.enlace ? ` Más en ${q.enlace}` : ''}`);
    }
  }
  const t = a.tareas.find((x) => x.id === e.estudio.tarea);
  if (t) {
    console.log(`\n✎ Tarea real de esta semana (${t.habilidad}): ${conTuEquipo(t.texto, e)}`);
    const r = (await preguntar('  ¿La hiciste? El juego no lo verifica: es tu bitácora (si/no)', 'no')).toLowerCase();
    if (r === 'si' || r === 'sí') out.tarea = true;
  }
  return out;
}

function mostrarSituacion(e: Estado, m: Mundo): void {
  const s = e.situacion;
  if (!s) {
    console.log(`\nSemana de rutina (${periodoDeRonda(e.ronda, m.reglas).texto}): no pasa nada especial. Sigues con tu plan.`);
    return;
  }
  console.log(`\n${s.persona.nombre}, ${s.persona.rol}:`);
  console.log(`  ${s.texto}\n`);
  s.opciones.forEach((o, i) => {
    const p = probabilidadMostrada(e, o, 0, m);
    const mods = modificadoresDe(e, o, 0, m).map((x) => `${x.valor > 0 ? '+' : ''}${x.valor} ${x.causa}`).join('; ');
    const etiqueta = o.origen === 'recuperacion' ? ' [recuperación]' : o.origen === 'apoyo' ? ' [recurso de apoyo]' : o.origen === 'convenio' ? ' [convenio del Fondo]' : o.origen === 'cuidado' ? ' [tu gente]' : o.origen === 'convocatoria' ? ' [convocatoria]' : o.origen === 'sampledelia' ? ' [reclamo por un sample]' : '';
    const fmt = (ef: Record<string, number | undefined>) => Object.entries(ef).map(([k, v]) => `${k} ${v! > 0 ? '+' : ''}${v}`).join(', ') || 'nada';
    console.log(`  ${i + 1}. ${o.texto}${etiqueta}`);
    const pesos = costoEnPesos(e, o, m.reglas);
    const extra = [pesos ? clp(pesos) : '', o.horas ? `${o.horas} h${o.semanas && o.semanas > 1 ? ` en ${o.semanas} semanas` : ' esta semana'}` : '', o.ingreso ? `ingreso si sale bien ${clp(o.ingreso)}` : ''].filter(Boolean).join(' · ');
    console.log(`     ${p}%${mods ? ` (base ${o.prob}; ${mods})` : ''} · costo: ${fmt(o.costo)} · éxito: ${fmt(o.exito)} · fracaso: ${fmt(o.fracaso)}`);
    if (extra) console.log(`     ${extra}`);
    const escalera = [
      o.fuente ? `abre una fuente: ${o.fuente.nombre}, ${clp(o.fuente.pesosMes)} al mes, ${o.fuente.horasSemana} h a la semana${o.fuente.meses ? `, ${o.fuente.meses} meses` : ''}` : '',
      o.diferido ? `el resultado llega la ${periodoDeRonda(e.ronda + o.diferido.semanas, m.reglas).texto}` : '',
      o.multiplicaOyentes ? `tu próxima publicación ×${o.multiplicaOyentes} oyentes` : '',
    ].filter(Boolean).join(' · ');
    if (escalera) console.log(`     ${escalera}`);
    if (o.consecuencia) console.log(`     Ojo: ${o.consecuencia}`);
  });
  console.log(`  p. Pausa (${Object.entries(m.reglas.pausa.efectos).map(([k, v]) => `${k} +${v}`).join(', ')}, sin dado)`);
  const inv = Math.max(...s.opciones.map((o) => inversionMaxima(e, o, m.reglas)));
  if (inv > 0) console.log(`  Puedes invertir hasta ${inv} punto(s) de ${clp(pesosPorPuntoInversion(e, m.reglas))}: +${m.reglas.inversion.porPunto}% cada uno. Escribe por ejemplo "2+1".`);
}

function mostrarUltimaTirada(e: Estado): void {
  const ronda = e.fin ? e.ronda : e.ronda - 1;
  for (const t of e.registro.tiradas.filter((x) => x.ronda === ronda)) {
    if (t.tipo === 'opcion') {
      const nombres = { exito_grande: 'ÉXITO GRANDE', exito: 'éxito', fracaso: 'fracaso', fracaso_grande: 'FRACASO GRANDE' } as const;
      console.log(`  Dado ${t.dado} contra ${t.umbral}: ${nombres[t.resultado]}`);
    } else if (t.tipo === 'renovacion') {
      const ok = t.resultado === 'exito' || t.resultado === 'exito_grande';
      console.log(`  Renovación de contrato: dado ${t.dado} contra ${t.umbral}: ${ok ? 'renovado' : 'NO renovado'}`);
    } else if (t.tipo === 'riesgo') {
      console.log(`  Riesgo: dado ${t.dado} contra ${t.umbral}%: ${t.resultado === 'evento' ? 'hubo un imprevisto' : 'sin imprevistos'}`);
    }
  }
}

function mostrarImportada(e: Estado, nombre: string, m: Mundo): void {
  const im = e.importado!;
  console.log(`\nPartida importada: ${nombre}`);
  console.log(`Sigues en la ronda ${e.ronda} (${periodoDeRonda(e.ronda, m.reglas).texto}), después de ${im.ronda} rondas jugadas a mano.`);
  console.log(`Etapa: ${m.reglas.etapas[e.etapa]!.nombre}.`);
  if (im.sinVerificar.length) {
    console.log('\n⚠ Sin verificar (reconstruido o supuesto; corrígelo en el snapshot si sabes el valor):');
    for (const x of im.sinVerificar) console.log(`  · ${x}`);
  }
  const conMarca = e.personas.filter((p) => p.origen && /sin verificar/i.test(p.origen));
  if (conMarca.length) console.log(`  · vínculos de ${conMarca.map((p) => p.nombre).join(', ')}`);
  if (im.notas.length) {
    console.log('\nHilos abiertos (notas, todavía sin mecánica):');
    for (const n of im.notas) console.log(`  · ${n.texto}`);
  }
}

// ── Tus citas (config/citas.local.json, ignorado por git) y la Biblioteca (DISENO_CREAR.md §1, parte D) ──
const RUTA_CITAS = new URL('../config/citas.local.json', import.meta.url);
const CITAS: { rubin: Record<string, string> } = (() => {
  try { return existsSync(RUTA_CITAS) ? { rubin: {}, ...JSON.parse(readFileSync(RUTA_CITAS, 'utf8')) } : { rubin: {} }; } catch { return { rubin: {} }; }
})();
const BIBLIOTECA = cargarBiblioteca(new URL('../datos/crear/biblioteca.json', import.meta.url));

// ── DenaviLab (DISENO_GUSTOS.md): tus .denavi se leen al empezar y antes de cada jugada ──
let maquetasActuales: Maqueta[] = [];
let carpetasDenavi: string[] = CARPETAS_POR_DEFECTO;
function releerMaquetas(): void {
  maquetasActuales = leerMaquetas(carpetasDenavi).maquetas;
}

// ── Partida ─────────────────────────────────────────────────────────────────
async function principal(): Promise<void> {
  const m = mundoPorDefecto();
  console.log('Entrar a la música · simulador (H1: motor con catálogo provisional)');
  let perfil: Perfil;
  if (values.perfil) perfil = cargarPerfil(values.perfil);
  else if (values.nueva) perfil = await crearPersona();
  else {
    const r = await preguntar('¿Usar el perfil de ejemplo (ejemplo), crear una persona (nueva) o cargar un archivo (ruta)?', 'ejemplo');
    perfil = r === 'nueva' ? await crearPersona() : cargarPerfil(r === 'ejemplo' ? RUTA_PERFIL_EJEMPLO : r);
  }
  const semilla = values.semilla ?? await preguntar('Semilla de la partida', `partida-${Date.now().toString(36)}`);
  const snap = values.importar ? cargarSnapshot(values.importar) : null;
  let e = snap ? importarPartida(perfil, snap, semilla, m) : nuevaPartida(perfil, semilla, m);
  carpetasDenavi = perfil.musica.denavilab?.carpetas ?? CARPETAS_POR_DEFECTO;
  const leidas = leerMaquetas(carpetasDenavi);
  maquetasActuales = leidas.maquetas;
  console.log(`\nDenaviLab: ${leidas.maquetas.length === 0 ? 'todavía no hay maquetas' : leidas.maquetas.length === 1 ? '1 maqueta' : `${leidas.maquetas.length} maquetas`} en ${carpetasDenavi.join(', ')}` +
    `${leidas.ignoradas ? ` (${leidas.ignoradas} .denavi no se pudieron leer)` : ''}. Descarga tus maquetas del taller («⤓ Descargar la maqueta») y el juego las cuenta.`);
  if (snap) mostrarImportada(e, snap.nombre, m);
  console.log(`\nPartida con semilla "${semilla}". Con la misma semilla y las mismas jugadas, la partida se repite igual.`);

  const guardar = () => {
    const dir = new URL('../partidas/', import.meta.url);
    mkdirSync(dir, { recursive: true });
    writeFileSync(new URL(`${semilla.replace(/[^\w-]+/g, '_')}.json`, dir),
      JSON.stringify({ semilla, perfil, ...(values.importar ? { importar: values.importar } : {}), jugadas: e.jugadas }, null, 2) + '\n');
  };

  let planNuevo: Plan | undefined;
  let estudio: { respuesta?: number; tarea?: boolean; ronda: number } = { ronda: 0 };
  let compras: { comprar: string[]; vender: string[] } = { comprar: [], vender: [] };
  while (!e.fin) {
    releerMaquetas();
    mostrarEstado(e, m);
    if (estudio.ronda !== e.ronda) estudio = { ronda: e.ronda, ...(await preguntarEstudio(e, m)) };
    // Para mostrar las probabilidades con el bono del desafío (responder no tira dados).
    const vista = structuredClone(e);
    responderEstudio(vista, estudio, m.aprender, m.reglas);
    mostrarSituacion(vista, m);
    const rutina = e.situacion === null;
    const r = (await preguntar(rutina
      ? `\nEnter o g = seguir con tu semana${planNuevo ? ' [plan nuevo listo]' : ''}, h = cambiar tu semana, b = biblioteca, e = tu equipo, r = registro, c = cerrar la partida, s = salir y guardar`
      : `\nTu decisión (número, p, h = cambiar tu semana${planNuevo ? ' [plan nuevo listo]' : ''}, b = biblioteca, e = tu equipo, r = registro, c = cerrar la partida, s = salir y guardar)`)).toLowerCase();
    if (r === 'h') { planNuevo = await editarPlan({ ...e, plan: planNuevo ?? e.plan }, m); continue; }
    if (r === 's') { guardar(); console.log('Partida guardada en partidas/.'); break; }
    if (r === 'c') {
      const ok = (await preguntar('¿Cerrar la partida por decisión propia? No se puede deshacer (si/no)', 'no')).toLowerCase();
      if (ok === 'si' || ok === 'sí') { e = cerrarPartida(e, m); guardar(); }
      continue;
    }
    if (r === 'b') { mostrarBiblioteca(e, m); continue; }
    if (r === 'e') { const c = await menuEquipo(e, m, compras); compras = c; continue; }
    if (r === 'r') {
      for (const c of e.registro.cambios.slice(-15)) console.log(`  R${c.ronda} ${c.variable}: ${c.antes} → ${c.despues} (${c.causa})`);
      continue;
    }
    const [eleccion, invTxt] = r.split('+');
    const opcion = rutina ? (eleccion === '' || eleccion === 'g' ? SEGUIR : undefined) : eleccion === 'p' ? PAUSA : e.situacion!.opciones[Number(eleccion) - 1]?.id;
    if (!opcion) { console.log('  No entendí esa opción.'); continue; }
    try {
      releerMaquetas();
      const nuevas = maquetasNuevas(e, maquetasActuales);
      e = jugar(e, {
        opcion, inversion: invTxt ? Number(invTxt) : 0, ...(planNuevo ? { plan: planNuevo } : {}), ...(nuevas.length ? { maquetas: nuevas } : {}),
        ...(estudio.respuesta !== undefined ? { respuesta: estudio.respuesta } : {}), ...(estudio.tarea ? { tarea: true } : {}),
        ...(compras.comprar.length ? { comprar: compras.comprar } : {}), ...(compras.vender.length ? { vender: compras.vender } : {}),
      }, m);
      planNuevo = undefined;
      compras = { comprar: [], vender: [] };
      mostrarUltimaTirada(e);
      guardar();
    } catch (err) {
      if (err instanceof JugadaInvalida) console.log(`  ${err.message}`);
      else throw err;
    }
  }
  if (e.fin) {
    console.log('\n' + '═'.repeat(60));
    for (const l of epilogo(e, m)) console.log(l);
    console.log('═'.repeat(60));
  }
  rl.close();
}

await principal();
