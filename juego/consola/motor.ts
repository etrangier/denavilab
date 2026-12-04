// Consola del motor: primero se define la persona, después se juega ronda a ronda.
// npm run motor -- [--perfil ruta.json] [--semilla texto] [--nueva]
// También acepta las órdenes por la entrada estándar (útil para pruebas):
//   printf 'ejemplo\nsemilla-1\n1\np\ns\n' | npm run -s motor
import { mkdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { cargarPerfil, TIPOS_CONTRATO, zPerfil, type Perfil } from '../config/perfil.ts';
import { HABILIDADES, VARIABLES } from '../config/reglas.ts';
import { mundoPorDefecto, RUTA_PERFIL_EJEMPLO } from '../motor/cargar.ts';
import { cerrarPartida, JugadaInvalida, jugar, modificadoresDe, nuevaPartida, PAUSA, probabilidadMostrada } from '../motor/partida.ts';
import { periodoDeRonda } from '../motor/calendario.ts';
import { epilogo } from '../motor/epilogo.ts';
import { alerta, probabilidadRiesgo } from '../motor/reglas.ts';
import { inversionMaxima } from '../motor/finanzas.ts';
import type { Estado, Mundo } from '../motor/tipos.ts';

const { values } = parseArgs({
  options: { perfil: { type: 'string' }, semilla: { type: 'string' }, nueva: { type: 'boolean', default: false } },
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
  const deuda = await numero('Deuda total en pesos', ej.finanzas.deuda);
  const ahorros = await numero('Ahorros en pesos', ej.finanzas.ahorros);
  const vivienda = await opcionDe('Vivienda', ['arriendo', 'propia', 'familia', 'otra'] as const, ej.finanzas.vivienda);
  const horasMusicaSemana = await numero('Horas a la semana que hoy le dedicas a la música', ej.tiempo.horasMusicaSemana, 0, 80);
  const energia = await numero('Tu energía y salud hoy, de 0 a 10', ej.salud.energia, 0, 10);
  console.log('\nConocimiento musical, de 0 (nada) a 10 (profesional):');
  const conocimiento: Partial<Record<(typeof HABILIDADES)[number], number>> = {};
  for (const h of HABILIDADES) conocimiento[h] = await numero(`  ${h}`, ej.musica.conocimiento[h] ?? 0, 0, 10);
  const estilos = lista(await preguntar('Estilos y géneros que te mueven (separados por coma)', ej.musica.estilos.join(', ')));
  const referentes = lista(await preguntar('Referentes (separados por coma)', ej.musica.referentes.join(', ')));
  const instrumentos = lista(await preguntar('Instrumentos y equipos que tienes (separados por coma)', ej.musica.instrumentos.map((i) => i.nombre).join(', ')))
    .map((nombre) => ({ nombre, tipo: 'otro' as const }));
  const publicaciones: Perfil['musica']['publicaciones'] = [];
  for (;;) {
    const proyecto = await preguntar('Proyecto con música publicada (Enter si no hay más)', publicaciones.length === 0 ? (ej.musica.publicaciones[0]?.proyecto ?? '') : '');
    if (!proyecto) break;
    const canciones = await numero('  Canciones publicadas', 0);
    const oyentesMensuales = await numero('  Oyentes mensuales', 0);
    const colab = await preguntar('  ¿Con quién? Solo el rol, sin nombre real (ej: voz y letras; Enter si fue solo)', '');
    publicaciones.push({ proyecto, canciones, oyentesMensuales, plataformas: [], colaboradores: colab ? [{ rol: colab, interesEnFormalizar: 'medio' }] : [] });
  }
  const perfil = zPerfil.parse({
    persona: { alias, edad, ciudad, region },
    trabajo: { profesion, tipoContrato, ingresoMensual, ingresoEs },
    finanzas: { deuda, ahorros, vivienda },
    tiempo: { horasMusicaSemana },
    salud: { energia },
    musica: { conocimiento, estilos, referentes, instrumentos, publicaciones },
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

function mostrarEstado(e: Estado, m: Mundo): void {
  const r = m.reglas;
  console.log(`\n══ Ronda ${e.ronda} · ${periodoDeRonda(e.ronda, r).texto} ══`);
  for (const ev of e.registro.eventos.filter((x) => x.ronda === e.ronda - 1 && x.tipo !== 'final')) {
    const icono = ev.tipo === 'hito' ? '★ Hito:' : ev.tipo === 'etapa' ? '▲' : ev.tipo === 'renovacion' ? '✎' : '◆';
    console.log(`${icono} ${ev.texto}`);
  }
  const et = r.etapas[e.etapa]!;
  const pend = et.hitos.map((h) => `${h in e.hitos ? '✓' : '·'} ${r.hitos.find((x) => x.id === h)?.nombre ?? h}`);
  console.log(`Etapa ${e.etapa}: ${et.nombre}` + (pend.length ? ` — para avanzar, ${et.requeridos} de: ${pend.join('  ')}` : ''));
  console.log(`Oyentes ${e.cantidades.oyentes} · canciones publicadas ${e.cantidades.cancionesPublicadas} · terminadas sin publicar ${e.cantidades.cancionesTerminadas}`);
  const ultimos = e.registro.cambios.filter((c) => c.ronda === e.ronda - 1);
  if (ultimos.length) {
    console.log('Lo que pasó el trimestre anterior:');
    for (const c of ultimos) console.log(`  ${c.variable}: ${c.antes} → ${c.despues}  (${c.causa})`);
  }
  for (const grupo of ['vida', 'carrera'] as const) {
    const vars = VARIABLES.filter((v) => m.reglas.variables[v].grupo === grupo);
    console.log((grupo === 'vida' ? 'Vida     ' : 'Carrera  ') +
      vars.map((v) => `${m.reglas.variables[v].nombre} ${e.vars[v]}${marca(e, m, v)}`).join('  '));
  }
  const notas: string[] = [];
  if (e.fracasosSeguidos >= m.reglas.racha.fracasosParaActivar) notas.push(`racha de ${e.fracasosSeguidos} fracasos`);
  if (e.cuerda.activas.length) notas.push(`en la cuerda: ${e.cuerda.activas.join(', ')}`);
  notas.push(`riesgo este trimestre: ${probabilidadRiesgo(e.vars, m.reglas)}%`);
  console.log('         ' + notas.join(' · '));
}

function mostrarSituacion(e: Estado, m: Mundo): void {
  const s = e.situacion!;
  console.log(`\n${s.persona.nombre}, ${s.persona.rol}:`);
  console.log(`  ${s.texto}\n`);
  s.opciones.forEach((o, i) => {
    const p = probabilidadMostrada(e, o, 0, m);
    const mods = modificadoresDe(e, o, 0, m).map((x) => `${x.valor > 0 ? '+' : ''}${x.valor} ${x.causa}`).join('; ');
    const etiqueta = o.origen === 'recuperacion' ? ' [recuperación]' : o.origen === 'apoyo' ? ' [recurso de apoyo]' : '';
    const fmt = (ef: Record<string, number | undefined>) => Object.entries(ef).map(([k, v]) => `${k} ${v! > 0 ? '+' : ''}${v}`).join(', ') || 'nada';
    console.log(`  ${i + 1}. ${o.texto}${etiqueta}`);
    console.log(`     ${p}%${mods ? ` (base ${o.prob}; ${mods})` : ''} · costo: ${fmt(o.costo)} · éxito: ${fmt(o.exito)} · fracaso: ${fmt(o.fracaso)}`);
    if (o.consecuencia) console.log(`     Ojo: ${o.consecuencia}`);
  });
  console.log(`  p. Pausa (${Object.entries(m.reglas.pausa.efectos).map(([k, v]) => `${k} +${v}`).join(', ')}, sin dado)`);
  const inv = Math.max(...s.opciones.map((o) => inversionMaxima(e, o, m.reglas)));
  if (inv > 0) console.log(`  Puedes invertir hasta ${inv} punto(s) de caja: +${m.reglas.inversion.porPunto}% cada uno. Escribe por ejemplo "2+1".`);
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
  let e = nuevaPartida(perfil, semilla, m);
  console.log(`\nPartida con semilla "${semilla}". Con la misma semilla y las mismas jugadas, la partida se repite igual.`);

  const guardar = () => {
    const dir = new URL('../partidas/', import.meta.url);
    mkdirSync(dir, { recursive: true });
    writeFileSync(new URL(`${semilla.replace(/[^\w-]+/g, '_')}.json`, dir),
      JSON.stringify({ semilla, perfil, jugadas: e.jugadas }, null, 2) + '\n');
  };

  while (!e.fin) {
    mostrarEstado(e, m);
    mostrarSituacion(e, m);
    const r = (await preguntar('\nTu decisión (número, p, r = registro, c = cerrar la partida, s = salir y guardar)')).toLowerCase();
    if (r === 's') { guardar(); console.log('Partida guardada en partidas/.'); break; }
    if (r === 'c') {
      const ok = (await preguntar('¿Cerrar la partida por decisión propia? No se puede deshacer (si/no)', 'no')).toLowerCase();
      if (ok === 'si' || ok === 'sí') { e = cerrarPartida(e, m); guardar(); }
      continue;
    }
    if (r === 'r') {
      for (const c of e.registro.cambios.slice(-15)) console.log(`  R${c.ronda} ${c.variable}: ${c.antes} → ${c.despues} (${c.causa})`);
      continue;
    }
    const [eleccion, invTxt] = r.split('+');
    const opcion = eleccion === 'p' ? PAUSA : e.situacion!.opciones[Number(eleccion) - 1]?.id;
    if (!opcion) { console.log('  No entendí esa opción.'); continue; }
    try {
      e = jugar(e, { opcion, inversion: invTxt ? Number(invTxt) : 0 }, m);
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
