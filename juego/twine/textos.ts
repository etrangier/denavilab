/**
 * Todos los textos del juego, leídos de sus fuentes, para editarlos en local (pedido del dueño, 2026-12-13):
 * el motor, la consola y las pantallas (.ts y el código de juego.twee), los pasajes de juego.twee y los catálogos
 * JSON. Cambiar un texto reescribe el original, así que llega a la consola, a Twine y al sitio.
 * Los demás src/*.twee se generan desde el JSON (`npm run twine:exportar`) y no se leen aquí.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseAst } from 'rolldown/parseAst';
import { esComentario } from './twee.ts';

export type Clase = 'simple' | 'plantilla' | 'pasaje' | 'json';
export interface Lugar { archivo: string; inicio: number; fin: number; clase: Clase; comilla?: string; grupo?: string }
export interface Texto { texto: string; grupo: string; lugares: Lugar[] }

const PRINCIPAL = 'twine/denavi-prototipo/src/juego.twee';
const CODIGO = ['motor', 'consola/motor.ts', 'twine/motor-web/entrada.ts', 'config/reglas.ts'];
const DATOS = ['datos', 'config/perfiles/arquetipos', 'config/perfiles/ejemplo.json'];
/** Llaves cuyo valor no es un texto que se lea en el juego. */
const LLAVES_TECNICAS = /^(id|tipo|url|archivo|fuente_url|consultado|estado|escena|grupo|variable|formula|especial|version|estilo|estilos|hito|hitos|llave|pide|requiere|capacidad|capacidades|ficha|equipo|vende|suelta|semana|campo|oficio|sonido|habilidad|modo|icono|color|imagen|musica)$/;
/** Llamadas cuyos argumentos de texto son de la página, no del jugador: índices que se saltan ('*' = todos). */
const LLAMADAS_TECNICAS: Record<string, number[] | '*'> = {
  el: [0, 1], wiki: [0, 1], conIcono: [1], createElement: '*', createElementNS: '*', setAttribute: '*', setProperty: '*',
  removeProperty: '*', getElementById: '*', querySelector: '*', querySelectorAll: '*', addEventListener: '*',
  removeEventListener: '*', getItem: '*', setItem: [0, 1], add: '*', remove: '*', toggle: '*', contains: '*', has: '*',
  get: '*', fetch: '*', getAttribute: '*', d100En: '*', elegirEn: '*', dadoEn: '*', anotar: [1, 2], split: '*', join: '*',
  replace: '*', indexOf: '*', includes: '*', startsWith: '*', endsWith: '*', test: '*', match: '*',
  play: '*', icono: '*', ruta: '*', enum: '*', literal: '*', regex: '*',
};

const palabras = /[A-Za-zÁÉÍÓÚÑáéíóúñü]{2}/;
/** ¿Parece algo que alguien lee? Descarta identificadores, rutas, colores y formatos. */
function legible(t: string, enPantalla: boolean): boolean {
  const s = t.replace(/\$\{[^}]*\}/g, ' ').trim();
  if (!palabras.test(s)) return false;
  if (/^use strict$|@font-face|font-weight|font-style|url\(|format\(/.test(s)) return false;
  if (/^(https?:|data:|\.{0,2}\/|#[0-9a-f]{3,8}$|rgb)/i.test(s)) return false;
  if (/^[\w.-]+\.(ts|js|json|twee|png|gif|css|woff2|ttf|mp3|html)$/i.test(s)) return false;
  if (/\s/.test(s)) return true;
  if (/^[A-ZÁÉÍÓÚÑ¿¡«]/.test(s) && !/^[A-Z0-9_]+$/.test(s)) return true;
  if (/[áéíóúñ,.:;!?…»]$|[áéíóúñ]/.test(s)) return true;
  return enPantalla && !/[_\-./]/.test(s);
}

type Nodo = { type: string; start: number; end: number; [k: string]: any };

function nombreDeLlamada(n: Nodo): string {
  const e = n.callee as Nodo;
  return e.type === 'MemberExpression' ? (e.property.name ?? '') : (e.name ?? '');
}

/** El literal está donde el código lo usa como clave, comparación, clase CSS o nombre interno. */
function tecnico(n: Nodo, p: Nodo | undefined): boolean {
  if (!p) return false;
  if (p.type === 'Property' && p.key === n) return true;
  if (p.type === 'Property' && LLAVES_TECNICAS.test(p.key.name ?? p.key.value ?? '')) return true;
  if (p.type === 'MemberExpression' && p.property === n) return true;
  if (p.type === 'SwitchCase') return true;
  if (p.type === 'BinaryExpression' && ['===', '!==', '==', '!=', 'in'].includes(p.operator)) return true;
  if (p.type === 'AssignmentExpression' && p.left.type === 'MemberExpression' && /^(className|type|href|src|accept|rel|name)$/.test(p.left.property.name ?? '')) return true;
  if (p.type === 'CallExpression' || p.type === 'NewExpression') {
    const nombre = nombreDeLlamada(p);
    const salta = Object.hasOwn(LLAMADAS_TECNICAS, nombre) ? LLAMADAS_TECNICAS[nombre] : undefined;
    const i = (p.arguments as Nodo[]).indexOf(n);
    if (salta === '*' || (salta && salta.includes(i))) return true;
  }
  return false;
}

/** El literal va directo a la pantalla: ahí una palabra suelta y en minúscula también es un texto («seguro», «sube»). */
function enPantalla(pila: Nodo[]): boolean {
  let k = pila.length - 2;
  while (k >= 0 && (['ConditionalExpression', 'ParenthesizedExpression'].includes(pila[k]!.type) || (pila[k]!.type === 'BinaryExpression' && pila[k]!.operator === '+'))) k--;
  const p = pila[k];
  if (!p) return false;
  if (p.type === 'CallExpression') return ['el', 'wiki', 'createTextNode', 'fila', 'dialogo', 'item', 'conDado'].includes(nombreDeLlamada(p));
  return p.type === 'AssignmentExpression' && p.left.type === 'MemberExpression' && /^(textContent|title|alt|placeholder|innerText)$/.test(p.left.property.name ?? '');
}

/** Los textos de un archivo (o trozo) de TypeScript o JavaScript; `base` es donde empieza el trozo en el archivo. */
export function textosDeCodigo(codigo: string, archivo: string, base = 0): { texto: string; lugar: Lugar }[] {
  const salida: { texto: string; lugar: Lugar }[] = [];
  const pila: Nodo[] = [];
  const visitar = (n: Nodo): void => {
    // Los tipos de TypeScript no son textos del juego (sí las expresiones que van dentro de `as`, `!` o `satisfies`).
    if (/^(Import|ExportAll)/.test(n.type) || (n.type.startsWith('TS') && !/^TS(As|NonNull|Satisfies|Instantiation)/.test(n.type))) return;
    pila.push(n);
    const plantilla = n.type === 'TemplateLiteral';
    if ((plantilla || (n.type === 'Literal' && typeof n.value === 'string')) && !tecnico(n, pila[pila.length - 2])) {
      const comilla = codigo[n.start]!;
      const texto = plantilla ? codigo.slice(n.start + 1, n.end - 1) : (n.value as string);
      if (legible(texto, enPantalla(pila))) {
        salida.push({ texto, lugar: { archivo, inicio: base + n.start + 1, fin: base + n.end - 1, clase: plantilla ? 'plantilla' : 'simple', comilla } });
      }
    }
    // Dentro de `${…}` puede haber más textos, pero ya van en la plantilla entera.
    if (!plantilla) {
      for (const [llave, v] of Object.entries(n)) {
        if (llave === 'type') continue;
        for (const hijo of Array.isArray(v) ? v : [v]) if (hijo && typeof hijo.type === 'string') visitar(hijo as Nodo);
      }
    }
    pila.pop();
  };
  visitar(parseAst(codigo, { lang: archivo.endsWith('.ts') ? 'ts' : 'js' }) as unknown as Nodo);
  return salida;
}

/** juego.twee: cada línea visible de sus pasajes y cada texto de su código. */
export function textosDeTwee(contenido: string, archivo: string): { texto: string; lugar: Lugar }[] {
  const salida: { texto: string; lugar: Lugar }[] = [];
  let posicion = 0;
  for (const bloque of contenido.split(/^(?=:: )/m)) {
    const salto = bloque.indexOf('\n');
    const inicioCuerpo = posicion + salto + 1;
    const cuerpo = bloque.slice(salto + 1);
    const cabecera = bloque.slice(0, salto);
    posicion += bloque.length;
    if (!bloque.startsWith(':: ') || /\[[^\]]*stylesheet[^\]]*\]|^:: (StoryData|StoryTitle)/.test(cabecera)) continue;
    if (/\[[^\]]*script[^\]]*\]/.test(cabecera)) { salida.push(...textosDeCodigo(cuerpo, `${archivo}.js`, inicioCuerpo).map((x) => ({ texto: x.texto, lugar: { ...x.lugar, archivo } }))); continue; }
    const grupo = /^:: (Portada|Inicio|Prólogo)\b/.test(cabecera) ? GRUPO_INTRO : undefined;
    let p = inicioCuerpo;
    for (const linea of cuerpo.split('\n')) {
      if (linea.trim() && !esComentario(linea)) {
        // Cada tramo visible por separado: el marcado (macros y etiquetas) no se ofrece; el énfasis queda en la frase.
        let desde = 0;
        const tramos: [number, number][] = [];
        for (const m of linea.matchAll(/<<(?:[^>]|>(?!>))*>>|<(?!\/?(?:em|strong|b|i)\b)[^>]*>/g)) { tramos.push([desde, m.index]); desde = m.index + m[0].length; }
        tramos.push([desde, linea.length]);
        for (const [a, b] of tramos) {
          const t = linea.slice(a, b).replace(/^\s*(?:!{1,3}|\*(?=\s))?\s*/, '').trimEnd();
          if (!palabras.test(t)) continue;
          const ini = p + a + linea.slice(a, b).indexOf(t);
          salida.push({ texto: t, lugar: { archivo, inicio: ini, fin: ini + t.length, clase: 'pasaje', ...(grupo ? { grupo } : {}) } });
        }
      }
      p += linea.length + 1;
    }
  }
  return salida;
}

/** Los valores de texto de un JSON, con su posición (sin las comillas). Las llaves «_…» son notas internas. */
export function textosDeJson(contenido: string, archivo: string): { texto: string; lugar: Lugar }[] {
  const salida: { texto: string; lugar: Lugar }[] = [];
  const re = /"(?:[^"\\]|\\.)*"/g;
  let llave = '';
  for (let m = re.exec(contenido); m; m = re.exec(contenido)) {
    const despues = contenido.slice(re.lastIndex).trimStart();
    const valor = JSON.parse(m[0]) as string;
    if (despues.startsWith(':')) { llave = valor; continue; }
    if (llave.startsWith('_') || LLAVES_TECNICAS.test(llave) || !legible(valor, false)) continue;
    salida.push({ texto: valor, lugar: { archivo, inicio: m.index + 1, fin: re.lastIndex - 1, clase: 'json' } });
  }
  return salida;
}

function archivos(raiz: string, ruta: string, ext: string): string[] {
  const completa = join(raiz, ruta);
  if (statSync(completa).isFile()) return [ruta];
  return readdirSync(completa).sort().flatMap((n) => {
    const hijo = join(ruta, n);
    return statSync(join(raiz, hijo)).isDirectory() ? archivos(raiz, hijo, ext) : n.endsWith(ext) && !n.includes('.local.') ? [hijo] : [];
  });
}

const GRUPO_INTRO = 'Intro, portada y prólogo';
const GRUPOS: [RegExp, string][] = [
  [/juego\.twee$/, 'Pantallas, menú e instrucciones'], [/^motor\/|entrada\.ts$/, 'Mensajes del juego'], [/^consola/, 'Consola'],
  [/^config\/reglas/, 'Nombres de variables, pasos y etapas'], [/^config\/perfiles/, 'Personajes de inicio'],
  [/^datos\/situaciones/, 'Situaciones y opciones'], [/^datos/, 'Otros catálogos'],
];

/** Todos los textos bajo `raiz` (la carpeta juego/), juntando los idénticos: cambiar uno los cambia todos. */
export function indexar(raiz: string): Texto[] {
  const sueltos: { texto: string; lugar: Lugar }[] = [];
  const leer = (r: string) => readFileSync(join(raiz, r), 'utf8');
  sueltos.push(...textosDeTwee(leer(PRINCIPAL), PRINCIPAL));
  for (const r of CODIGO.flatMap((c) => archivos(raiz, c, '.ts'))) sueltos.push(...textosDeCodigo(leer(r), r));
  for (const r of DATOS.flatMap((d) => archivos(raiz, d, '.json'))) sueltos.push(...textosDeJson(leer(r), r));
  const porTexto = new Map<string, Texto>();
  for (const { texto, lugar } of sueltos) {
    const t = porTexto.get(texto);
    if (t) t.lugares.push(lugar);
    else porTexto.set(texto, { texto, grupo: lugar.grupo ?? GRUPOS.find(([re]) => re.test(lugar.archivo))?.[1] ?? relative(raiz, lugar.archivo), lugares: [lugar] });
  }
  // La intro primero: es lo que se busca al abrir el editor.
  return [...porTexto.values()].sort((a, b) => Number(b.grupo === GRUPO_INTRO) - Number(a.grupo === GRUPO_INTRO));
}

/** Lo que un texto nuevo tiene que conservar: huecos ${…}, llaves {…}, enlaces [[…]] y macros <<…>>. */
export function marcas(texto: string): string[] {
  return (texto.match(/\$\{(?:[^{}]|\{[^{}]*\})*\}|\{[^{}$]*\}|\[\[[^\]]*\|[^\]]*\]\]|<<[^>]*>>/g) ?? [])
    .map((m) => (m.startsWith('[[') ? m.slice(m.indexOf('|')) : m)).sort();
}

function codificar(nuevo: string, lugar: Lugar): string {
  if (lugar.clase === 'json') return JSON.stringify(nuevo).slice(1, -1);
  if (lugar.clase === 'simple') return nuevo.replace(/\\/g, '\\\\').replaceAll(lugar.comilla!, `\\${lugar.comilla}`).replace(/\n/g, '\\n');
  if (lugar.clase === 'plantilla') {
    if (/(^|[^\\])`/.test(nuevo)) throw new Error('Este texto no puede llevar el acento grave (`)');
    return nuevo;
  }
  if (/\n/.test(nuevo) || nuevo.startsWith('::')) throw new Error('Este texto va en una sola línea y no puede empezar con «::»');
  return nuevo;
}

/**
 * Los contenidos nuevos de cada archivo tras cambiar `antes` por `despues` en todos sus lugares. Con `enTodo`,
 * además reemplaza `antes` donde aparezca dentro de otros textos (un nombre, por ejemplo). No escribe nada.
 */
export function cambiar(raiz: string, antes: string, despues: string, enTodo = false): { archivos: Map<string, string>; veces: number } {
  // Por palabra entera: renombrar «Eli» no toca «Elige».
  const palabra = new RegExp(`(?<![\\p{L}\\p{N}_])${antes.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}_])`, 'gu');
  if (!antes || !despues.trim()) throw new Error('El texto no puede quedar vacío');
  if (antes === despues) throw new Error('No hay cambios');
  const afectados: { nuevo: string; lugar: Lugar }[] = [];
  for (const t of indexar(raiz)) {
    let nuevo: string | null = null;
    if (t.texto === antes) nuevo = despues;
    else if (enTodo && t.texto.search(palabra) >= 0) nuevo = t.texto.replace(palabra, () => despues);
    if (nuevo === null) continue;
    if (marcas(t.texto).join('\u0000') !== marcas(nuevo).join('\u0000')) throw new Error(`Hay que conservar tal cual los huecos ${marcas(t.texto).join(' ') || '(ninguno)'}`);
    for (const lugar of t.lugares) afectados.push({ nuevo, lugar });
  }
  if (!afectados.length) throw new Error('Ese texto ya no está: recarga la página');
  const salida = new Map<string, string>();
  // De atrás hacia adelante, para que las posiciones anteriores sigan valiendo.
  for (const { nuevo, lugar } of afectados.sort((a, b) => a.lugar.archivo.localeCompare(b.lugar.archivo) || b.lugar.inicio - a.lugar.inicio)) {
    const actual = salida.get(lugar.archivo) ?? readFileSync(join(raiz, lugar.archivo), 'utf8');
    salida.set(lugar.archivo, actual.slice(0, lugar.inicio) + codificar(nuevo, lugar) + actual.slice(lugar.fin));
  }
  return { archivos: salida, veces: afectados.length };
}
