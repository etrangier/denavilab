/**
 * Las operaciones del editor local (npm run editor): textos, personas, rostros, sprites y escenas.
 * Cada cambio escribe la fuente, comprueba que el juego siga cargando (si no, lo revierte) y se puede deshacer.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cambiar, indexar } from './textos.ts';

export const JUEGO = fileURLToPath(new URL('..', import.meta.url));
const REPARTO = 'arte/reparto.json', RETRATOS = 'arte/retratos.json', ESCENAS = 'arte/escenas.json', FIGURAS = 'arte/figuras.json';
const SITUACIONES = 'datos/situaciones';

type Retrato = { id: string; imagen: string; personas: string[] };
export type Reparto = { nota: string; personas: Record<string, string>; escenas: Record<string, { reemplaza: string } | { x: number; y: number }> };

const historial: { titulo: string; previos: Map<string, string> }[] = [];

/** El juego carga con los catálogos y las reglas de la carpeta; si no, lanza el error. */
export function comprobar(raiz: string): void {
  if (!existsSync(join(raiz, 'motor', 'cargar.ts'))) return;
  execFileSync(process.execPath, ['--input-type=module', '-e', "const m = await import('./motor/cargar.ts'); m.mundoPorDefecto(); const p = await import('./config/perfil.ts'); p.cargarPerfil(m.RUTA_PERFIL_EJEMPLO)"], { cwd: raiz, stdio: 'pipe' });
}

function escribir(raiz: string, titulo: string, nuevos: Map<string, string>): void {
  const previos = new Map<string, string>();
  for (const [archivo, contenido] of nuevos) {
    previos.set(archivo, readFileSync(join(raiz, archivo), 'utf8'));
    writeFileSync(join(raiz, archivo), contenido);
  }
  try {
    comprobar(raiz);
  } catch (e) {
    for (const [archivo, contenido] of previos) writeFileSync(join(raiz, archivo), contenido);
    const detalle = String((e as { stderr?: Buffer }).stderr ?? (e as Error).message).split('\n').find((l) => /Error|error/.test(l)) ?? '';
    throw new Error(`Con ese cambio el juego no carga, así que no se guardó. ${detalle.slice(0, 200)}`);
  }
  historial.push({ titulo, previos });
}

export function deshacer(raiz: string): string {
  const ultimo = historial.pop();
  if (!ultimo) throw new Error('No hay nada que deshacer');
  for (const [archivo, contenido] of ultimo.previos) writeFileSync(join(raiz, archivo), contenido);
  if ([...ultimo.previos.keys()].some((a) => a.startsWith('arte/') || a.startsWith(SITUACIONES))) redibujar(raiz);
  return ultimo.titulo;
}

const leerJson = <T>(raiz: string, archivo: string): T => JSON.parse(readFileSync(join(raiz, archivo), 'utf8')) as T;
const aJson = (valor: unknown) => `${JSON.stringify(valor, null, 2)}\n`;

export function textos(raiz = JUEGO) {
  return indexar(raiz).map((t) => ({ texto: t.texto, grupo: t.grupo, veces: t.lugares.length, archivos: [...new Set(t.lugares.map((l) => l.archivo))] }));
}

export function cambiarTexto(raiz: string, antes: string, despues: string): number {
  const c = cambiar(raiz, antes, despues);
  escribir(raiz, `texto «${antes.slice(0, 40)}»`, c.archivos);
  return c.veces;
}

type Situacion = { id: string; persona?: { nombre: string; rol: string }; escena?: string; texto: string };
function situaciones(raiz: string): (Situacion & { archivo: string })[] {
  return readdirSync(join(raiz, SITUACIONES)).filter((a) => a.endsWith('.json')).sort()
    .flatMap((a) => leerJson<{ situaciones: Situacion[] }>(raiz, `${SITUACIONES}/${a}`).situaciones.map((s) => ({ ...s, archivo: `${SITUACIONES}/${a}` })));
}

/** Personas, rostros, sprites, escenas y situaciones, como los muestra la pestaña «Personajes». */
export function reparto(raiz = JUEGO) {
  const r = leerJson<Reparto>(raiz, REPARTO);
  const { retratos } = leerJson<{ retratos: Retrato[] }>(raiz, RETRATOS);
  const { escenas } = leerJson<{ escenas: { id: string; titulo: string; imagen: string | null; variantes?: Record<string, string> }[] }>(raiz, ESCENAS);
  const figuras = existsSync(join(raiz, FIGURAS)) ? leerJson<{ propios: string[]; genericos: string[]; escenas: Record<string, string[]> }>(raiz, FIGURAS) : { propios: [], genericos: [], escenas: {} };
  const lista = situaciones(raiz);
  const nombres = [...new Set([...lista.flatMap((s) => (s.persona ? [s.persona.nombre] : [])), ...retratos.flatMap((x) => x.personas)])].sort((a, b) => a.localeCompare(b, 'es'));
  const sprites = [...figuras.propios, ...figuras.genericos];
  return {
    personas: nombres.map((nombre) => {
      const cara = retratos.find((x) => x.personas.includes(nombre))?.id ?? '';
      return { nombre, cara, sprite: r.personas[nombre] ?? '', spriteEfectivo: r.personas[nombre] ?? (sprites.includes(cara) ? cara : ''), situaciones: lista.filter((s) => s.persona?.nombre === nombre).length };
    }),
    caras: retratos.map((x) => ({ id: x.id, imagen: x.imagen, personas: x.personas })),
    sprites: sprites.map((id) => ({ id, imagen: `arte/bocetos/vinetas/reparto/figura-${id}.png`, propio: figuras.propios.includes(id) })),
    escenas: escenas.filter((e) => e.imagen).map((e) => ({ id: e.id, titulo: e.titulo, imagen: e.imagen!, variantes: e.variantes ?? {}, figuras: figuras.escenas[e.id] ?? [], ajuste: r.escenas[e.id] ?? null, dibujable: e.id in figuras.escenas })),
    situaciones: lista.filter((s) => s.persona).map((s) => ({ id: s.id, nombre: s.persona!.nombre, rol: s.persona!.rol, escena: s.escena ?? '', texto: s.texto })),
  };
}

/** Vuelve a dibujar las variantes, para que el cambio se vea en el editor sin esperar a «Aplicar». */
export function redibujar(raiz: string): string {
  const script = join(raiz, 'arte', 'bocetos', 'reparto.py');
  if (!existsSync(script)) return '';
  return execFileSync('python3', ['reparto.py'], { cwd: join(raiz, 'arte', 'bocetos'), stdio: 'pipe' }).toString().trim();
}

/** Cambia el rostro y/o el sprite de una persona ('' = ninguno / el de su rostro). */
export function cambiarPersona(raiz: string, nombre: string, cara: string | undefined, sprite: string | undefined): void {
  const nuevos = new Map<string, string>();
  if (cara !== undefined) {
    const datos = leerJson<{ retratos: Retrato[] }>(raiz, RETRATOS);
    if (cara && !datos.retratos.some((x) => x.id === cara)) throw new Error(`No hay un rostro «${cara}»`);
    for (const x of datos.retratos) x.personas = x.personas.filter((p) => p !== nombre);
    datos.retratos.find((x) => x.id === cara)?.personas.push(nombre);
    nuevos.set(RETRATOS, aJson(datos));
  }
  if (sprite !== undefined) {
    const r = leerJson<Reparto>(raiz, REPARTO);
    if (sprite) r.personas[nombre] = sprite; else delete r.personas[nombre];
    nuevos.set(REPARTO, aJson(r));
  }
  if (nuevos.size) { escribir(raiz, `rostro o sprite de ${nombre}`, nuevos); redibujar(raiz); }
}

/** Cambia el nombre de una persona en todo el juego (por palabra entera). */
export function renombrar(raiz: string, antes: string, despues: string): number {
  const limpio = despues.trim();
  if (!limpio || /["\\`\n{}$]/.test(limpio)) throw new Error('Ese nombre no sirve');
  let textosCambiados = 0, nuevos = new Map<string, string>();
  try {
    const c = cambiar(raiz, antes, limpio, true);
    nuevos = c.archivos; textosCambiados = c.veces;
  } catch (e) {
    if (!/ya no está/.test((e as Error).message)) throw e;
  }
  const datos = leerJson<{ retratos: Retrato[] }>(raiz, RETRATOS);
  for (const x of datos.retratos) x.personas = x.personas.map((p) => (p === antes ? limpio : p));
  nuevos.set(RETRATOS, aJson(datos));
  const r = leerJson<Reparto>(raiz, REPARTO);
  if (r.personas[antes]) { r.personas[limpio] = r.personas[antes]!; delete r.personas[antes]; }
  nuevos.set(REPARTO, aJson(r));
  escribir(raiz, `nombre ${antes} → ${limpio}`, nuevos);
  redibujar(raiz);
  return textosCambiados;
}

/** Cambia el dibujo de una situación. */
export function cambiarEscena(raiz: string, id: string, escena: string): void {
  const s = situaciones(raiz).find((x) => x.id === id);
  if (!s) throw new Error(`No hay una situación «${id}»`);
  if (!leerJson<{ escenas: { id: string }[] }>(raiz, ESCENAS).escenas.some((e) => e.id === escena)) throw new Error(`No hay una escena «${escena}»`);
  const contenido = readFileSync(join(raiz, s.archivo), 'utf8');
  const desde = contenido.search(new RegExp(`"id":\\s*"${id}"`));
  const campo = /("escena":\s*")[^"]*(")/g;
  campo.lastIndex = desde;
  const m = campo.exec(contenido);
  if (desde < 0 || !m) throw new Error('No encontré el campo «escena» de esa situación');
  escribir(raiz, `escena de ${id}`, new Map([[s.archivo, contenido.slice(0, m.index) + `${m[1]}${escena}${m[2]}` + contenido.slice(m.index + m[0].length)]]));
  redibujar(raiz);
}

/** En una escena: qué figura toma el sprite de quien habla, o en qué punto se lo agrega (null = lo automático). */
export function ajustarEscena(raiz: string, escena: string, ajuste: { reemplaza?: string; x?: number; y?: number } | null): void {
  const r = leerJson<Reparto>(raiz, REPARTO);
  if (!ajuste) delete r.escenas[escena];
  else if (typeof ajuste.reemplaza === 'string' && ajuste.reemplaza) r.escenas[escena] = { reemplaza: ajuste.reemplaza };
  else if (Number.isFinite(ajuste.x) && Number.isFinite(ajuste.y)) r.escenas[escena] = { x: Math.round(ajuste.x!), y: Math.round(ajuste.y!) };
  else throw new Error('Falta la figura o el punto');
  escribir(raiz, `reparto de ${escena}`, new Map([[REPARTO, aJson(r)]]));
  redibujar(raiz);
}

/** Lleva los cambios al juego local: reglas, rostros, escenas redibujadas, pasajes y compilado. No publica. */
export function aplicar(raiz = JUEGO): string {
  const node = (args: string[]) => execFileSync(process.execPath, args, { cwd: raiz, stdio: 'pipe' }).toString().trim().split('\n').pop() ?? '';
  const pasos: string[] = [];
  node(['--input-type=module', '-e', "import {reglasPorDefecto} from './config/reglas.ts'; import {writeFileSync} from 'node:fs'; writeFileSync('config/reglas.json', JSON.stringify(reglasPorDefecto(), null, 2) + '\\n');"]);
  node(['twine/retratos_a_twee.ts']);
  pasos.push(redibujar(raiz));
  for (const x of ['situaciones_a_twee', 'fragmentos_a_twee', 'escenas_a_twee', 'lugares_a_twee', 'juntar_twee']) node([`twine/${x}.ts`]);
  pasos.push(node(['twine/construir.ts']));
  return pasos.join('\n');
}

// ── Aseprite (arte/ASEPRITE.md): abrir un dibujo, traer lo guardado y volver al original ──

const TIPOS_DE_DIBUJO = ['escenas', 'portada', 'sprites', 'retratos', 'emotes'];
const ase = (raiz: string, args: string[]) => execFileSync('python3', ['aseprite.py', ...args], { cwd: join(raiz, 'arte', 'bocetos'), stdio: 'pipe' }).toString().trim();
const validar = (tipo: string, nombre: string) => { if (!TIPOS_DE_DIBUJO.includes(tipo) || !/^[\w-]+$/.test(nombre)) throw new Error('Ese dibujo no existe'); };

/** Lo que cambia cuando el dueño guarda en Aseprite: nombre, tamaño y fecha de cada archivo de arte/mejorados. */
export function firmaDeMejoras(raiz: string): string {
  const base = join(raiz, 'arte', 'mejorados');
  if (!existsSync(base)) return '';
  const ver = (carpeta: string): string[] => readdirSync(carpeta).sort().flatMap((n) => {
    const ruta = join(carpeta, n), s = statSync(ruta);
    return s.isDirectory() ? ver(ruta) : /\.(aseprite|ase|gif|png)$/.test(n) ? [`${ruta}:${s.size}:${s.mtimeMs}`] : [];
  });
  return ver(base).join('|');
}

/** Después de traer mejoras: si cambió un sprite, todas las escenas se vuelven a dibujar con él. */
function redibujarTodo(raiz: string, conSprites: boolean): void {
  const py = (script: string, args: string[] = []) => execFileSync('python3', [script, ...args], { cwd: join(raiz, 'arte', 'bocetos'), stdio: 'pipe' });
  if (conSprites) { py('tanda2_iso.py', ['--json']); py('tanda3_iso.py', ['--json']); }
  redibujar(raiz);
}

let firmaVista: string | null = null;
let estadoVisto: { firma: string; estado: { mejorados: { tipo: string; nombre: string }[]; dibujos: { tipo: string; nombre: string }[] } } | null = null;
/** Trae al juego lo guardado en Aseprite si algo cambió desde la última vez. Lo llama el editor cada pocos segundos. */
export function traerMejoras(raiz = JUEGO): { importado: boolean; registro: string; mejorados: { tipo: string; nombre: string }[]; dibujos: { tipo: string; nombre: string }[] } {
  const firma = firmaDeMejoras(raiz);
  let importado = false, registro = '';
  if (firmaVista !== null && firma !== firmaVista) {
    try { registro = ase(raiz, ['--importar']); }
    catch (e) { registro = String((e as { stdout?: Buffer }).stdout ?? (e as Error).message).trim(); }
    redibujarTodo(raiz, /sprites\//.test(registro));
    importado = true;
  }
  firmaVista = firma;
  // El inventario abre todos los dibujos: se vuelve a pedir solo si algo cambió.
  if (!estadoVisto || estadoVisto.firma !== firma) estadoVisto = { firma, estado: JSON.parse(ase(raiz, ['--estado'])) };
  return { importado, registro, ...estadoVisto.estado };
}

/** Deja el archivo en arte/mejorados/<tipo>/ y lo abre en Aseprite. */
export function abrirEnAseprite(raiz: string, tipo: string, nombre: string, abrir = true): string {
  validar(tipo, nombre);
  const ruta = ase(raiz, ['--abrir', tipo, nombre]).split('\n').pop()!;
  firmaVista = firmaDeMejoras(raiz);   // el archivo recién creado es igual al del juego: no hay nada que traer
  if (abrir) execFileSync('open', ['-a', 'Aseprite', ruta], { stdio: 'pipe' });
  return ruta;
}

/** Quita la mejora y vuelve al dibujo que había antes de abrirlo. */
export function volverAlOriginal(raiz: string, tipo: string, nombre: string): void {
  validar(tipo, nombre);
  ase(raiz, ['--restaurar', tipo, nombre]);
  firmaVista = firmaDeMejoras(raiz);
  redibujarTodo(raiz, tipo === 'sprites');
}
