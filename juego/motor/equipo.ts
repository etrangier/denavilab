// Tu setup (DISENO_SETUP.md): los equipos que tienes, cuáles usas, cuánto dominas cada uno,
// comprar y vender, averías. El juego mira capacidades (samplear, secuenciar, grabar…), no marcas,
// y los textos nombran tu equipo en vez de un EP-133 fijo. Tira de su propio flujo de azar ('equipo').
import type { Perfil } from '../config/perfil.ts';
import type { Reglas } from '../config/reglas.ts';
import type { Capacidad, Equipos, TipoEquipo } from '../datos/esquema.ts';
import { d100En, dadoEn } from './azar.ts';
import { mesAbsoluto, tocaCierreDeMes } from './calendario.ts';
import { guardarSemilla, tocarArea } from './crear.ts';
import { gastarEnMusica, ingresarDeMusica } from './finanzas.ts';
import { nivelDe } from './horas.ts';
import type { Equipo, Estado, EstadoEquipo, Modificador, OpcionPreparada } from './tipos.ts';

/** Capacidades que trae cada tipo cuando el perfil no las dice. */
export const CAPACIDADES_POR_TIPO: Record<TipoEquipo, Capacidad[]> = {
  sampler: ['samplear', 'secuenciar', 'en_vivo'],
  sintetizador: ['sintetizar', 'en_vivo'],
  teclado: ['teclas', 'en_vivo'],
  controlador: ['teclas'],
  guitarra: ['cuerdas', 'en_vivo'],
  bajo: ['cuerdas', 'en_vivo'],
  cuerdas: ['cuerdas', 'en_vivo'],
  bateria: ['secuenciar', 'en_vivo'],
  voz: [],
  consola: ['mezclar', 'en_vivo'],
  software: ['grabar', 'mezclar', 'secuenciar'],
  otro: [],
};

export const NOMBRE_CAPACIDAD: Record<Capacidad, string> = {
  // Frases llanas: se leen como «algo para armar ritmos» cuando no tienes el equipo (REVISION_LENGUAJE.md).
  samplear: 'recortar sonidos', secuenciar: 'armar ritmos', sintetizar: 'hacer sonidos', teclas: 'tocar teclas', cuerdas: 'tocar cuerdas',
  grabar: 'grabar', mezclar: 'mezclar', monitorear: 'escuchar bien lo que haces', en_vivo: 'tocar en vivo', amplificar: 'que te escuchen en el local',
};

/** Las capacidades de producción que cuentan para el sonido: producir es samplear, secuenciar o sintetizar. */
const PRODUCCION: Capacidad[][] = [['samplear', 'secuenciar', 'sintetizar'], ['grabar'], ['mezclar'], ['monitorear']];

const apodoDe = (nombre: string) => nombre.replace(/\s*\(.*\)\s*/g, '').trim();

/** Tu setup de partida, desde el perfil (con la ficha técnica si la nombra). */
export function equipoInicial(p: Perfil, equipos: Equipos | undefined): EstadoEquipo {
  const tengo: Equipo[] = p.musica.instrumentos.map((i, k) => {
    const ficha = i.ficha ? equipos?.fichas.find((f) => f.id === i.ficha) : undefined;
    return {
      id: `e${k + 1}`, nombre: i.nombre, apodo: i.apodo ?? ficha?.apodo ?? apodoDe(i.nombre), tipo: i.tipo,
      capacidades: i.capacidades ?? ficha?.capacidades ?? CAPACIDADES_POR_TIPO[i.tipo],
      ...(ficha ? { ficha: ficha.id } : {}), ultimoUso: 0, averiado: false,
    };
  });
  return { tengo, dominio: Object.fromEntries(tengo.map((e) => [e.id, 0])), compras: [], ventas: [], siguienteId: tengo.length + 1 };
}

/** Los equipos que usas: los del plan, o todos si no elegiste. Nunca los averiados. */
export function enUso(e: Pick<Estado, 'equipo' | 'plan'>): Equipo[] {
  const ids = e.plan.equipo;
  return e.equipo.tengo.filter((x) => !x.averiado && (!ids || ids.includes(x.id)));
}

/** Las capacidades que cubres con lo que usas. */
export function capacidades(e: Pick<Estado, 'equipo' | 'plan'>): Set<Capacidad> {
  return new Set(enUso(e).flatMap((x) => x.capacidades));
}

export function tienes(e: Pick<Estado, 'equipo' | 'plan'>, c: Capacidad): boolean {
  return capacidades(e).has(c);
}

/** Lo que el equipo en uso suma al sonido: capacidades de producción cubiertas (con tope) y dominio medio. */
export function bonoEquipo(e: Pick<Estado, 'equipo' | 'plan'>, r: Reglas): number {
  const d = r.derivadas;
  const caps = capacidades(e);
  const cubiertas = PRODUCCION.filter((grupo) => grupo.some((c) => caps.has(c))).length;
  const uso = enUso(e);
  const dominio = uso.length ? uso.reduce((s, x) => s + (e.equipo.dominio[x.id] ?? 0), 0) / uso.length : 0;
  return Math.min(d.equipoMax, cubiertas * d.equipoPorCapacidad) + dominio * d.equipoPorDominio;
}

/** El equipo en uso que cubre una capacidad, para nombrarlo en los textos. */
export function equipoPara(e: Pick<Estado, 'equipo' | 'plan'>, c: Capacidad): Equipo | undefined {
  return enUso(e).find((x) => x.capacidades.includes(c));
}

/**
 * Reemplaza `{capacidad}` en un texto por tu equipo: "{secuenciar}" → "tu K.O. II".
 * Sin equipo para eso, queda el nombre de la capacidad ("algo para secuenciar").
 */
export function conTuEquipo(texto: string, e: Pick<Estado, 'equipo' | 'plan'>): string {
  return texto.replace(/\{(\w+)\}/g, (todo, c: string) => {
    if (!(c in NOMBRE_CAPACIDAD)) return todo;
    const eq = equipoPara(e, c as Capacidad);
    return eq ? `tu ${eq.apodo}` : `algo para ${NOMBRE_CAPACIDAD[c as Capacidad]}`;
  });
}

/** Una opción que pide una capacidad que no usas: la pides prestada (menos probabilidad, más horas). */
export function conPrestado(o: OpcionPreparada, e: Pick<Estado, 'equipo' | 'plan'>, r: Reglas): OpcionPreparada {
  const texto = conTuEquipo(o.texto, e);
  if (!o.pide || tienes(e, o.pide)) return texto === o.texto ? o : { ...o, texto };
  const p = r.equipo.prestado;
  return {
    ...o, texto: `Pides prestado algo para ${NOMBRE_CAPACIDAD[o.pide]} y ${texto.charAt(0).toLowerCase()}${texto.slice(1)}`,
    prob: Math.max(1, o.prob + p.prob), horas: (o.horas ?? 0) + p.horas, prestado: true,
  };
}

/**
 * La preparación cuenta en vivo (DISENO_RESTORANES.md §3): en una opción que pide `en_vivo`, el dominio del equipo con
 * que tocas suma (no si es prestado), ensayar `directo` cada semana suma, un equipo recién comprado resta,
 * y tocar con el sonido del local (`sonido: "local"`) resta mientras nada tuyo amplifique. Las sumas tienen tope.
 */
export function modificadoresDePreparacion(
  e: Pick<Estado, 'equipo' | 'plan' | 'ronda'>, o: Pick<OpcionPreparada, 'pide' | 'prestado' | 'sonido'>, r: Reglas,
): Modificador[] {
  if (o.pide !== 'en_vivo') return [];
  const c = r.enVivo.preparacion;
  const bonos: Modificador[] = [];
  const mods: Modificador[] = [];
  const vivo = enUso(e).filter((x) => x.capacidades.includes('en_vivo'));
  const mejor = vivo.sort((a, b) => (e.equipo.dominio[b.id] ?? 0) - (e.equipo.dominio[a.id] ?? 0))[0];
  if (mejor && !o.prestado) {
    const d = e.equipo.dominio[mejor.id] ?? 0;
    if (mejor.comprado !== undefined && e.ronda - mejor.comprado < (mejor.aprendizaje?.semanas ?? r.equipo.curvaSemanas)) {
      mods.push({ causa: `Todavía no conoces tu ${mejor.apodo}`, valor: c.castigoCurva });
    } else if (d >= c.dominioAlto) {
      bonos.push({ causa: `Conoces bien tu ${mejor.apodo} (${Math.floor(d)} de 10)`, valor: c.bonoDominioAlto });
    } else if (d >= c.dominioMin) {
      bonos.push({ causa: `Conoces bien tu ${mejor.apodo} (${Math.floor(d)} de 10)`, valor: c.bonoDominio });
    }
  }
  if ((e.plan.practica.directo ?? 0) >= c.horasEnsayo) bonos.push({ causa: 'Ensayas cada semana', valor: c.bonoEnsayo });
  let suma = 0;
  for (const b of bonos) {
    const cabe = Math.max(0, Math.min(b.valor, c.tope - suma));
    if (cabe > 0) { mods.push({ ...b, valor: cabe }); suma += cabe; }
  }
  if (o.sonido === 'local' && !tienes(e, 'amplificar')) mods.push({ causa: 'El sonido del local zumba', valor: c.sinAmplificar });
  return mods;
}

/**
 * Cómo tocas el set (DISENO_SAMPLER_EN_VIVO.md §3b): en una opción en vivo con `toque`, los efectos encima piden conocer
 * el sampler (desde `toque.efectosDesde` del equipo, o la regla general) y suman con oficio de mezcla; combinar dos ritmos
 * a la vez pide más dominio y suma con oficio de directo. Tal cual no mueve nada.
 */
export function modificadoresDeToque(
  e: Pick<Estado, 'equipo' | 'plan' | 'ronda' | 'habilidades' | 'perfil'>, o: Pick<OpcionPreparada, 'pide' | 'prestado' | 'toque'>, r: Reglas,
): Modificador[] {
  if (o.pide !== 'en_vivo' || !o.toque || o.toque === 'tal_cual') return [];
  const vivo = enUso(e).filter((x) => x.capacidades.includes('en_vivo'));
  const mejor = vivo.sort((a, b) => (e.equipo.dominio[b.id] ?? 0) - (e.equipo.dominio[a.id] ?? 0))[0];
  const d = mejor && !o.prestado ? (e.equipo.dominio[mejor.id] ?? 0) : 0;
  const apodo = mejor?.apodo ?? 'equipo';
  if (o.toque === 'efectos') {
    const c = r.enVivo.toque.efectos;
    const desde = mejor?.toque?.efectosDesde ?? c.dominioMin;
    if (d < desde) return [{ causa: `Todavía no le sacas los efectos a tu ${apodo}`, valor: c.castigo }];
    return nivelDe(e, 'mezcla', r) >= c.oficio ? [{ causa: 'Sabes de mezcla: los efectos suman', valor: c.bono }] : [];
  }
  const c = r.enVivo.toque.combinar;
  if (d < c.dominioMin) return [{ causa: 'Combinar pide más manos de las que tienes', valor: c.castigo }];
  return nivelDe(e, 'directo', r) >= c.oficio ? [{ causa: 'Sabes tocar en vivo: combinar suma', valor: c.bono }] : [];
}

/** Vende desde una opción del relato (§4, «dos máquinas»): el equipo por id del catálogo o de la ficha. Si no lo tienes, nada. */
export function venderPorCatalogo(b: Estado, id: string, equipos: Equipos | undefined, r: Reglas): void {
  const eq = b.equipo.tengo.find((x) => x.catalogo === id || x.ficha === id);
  if (eq) vender(b, [eq.id], equipos, r);
}

const redondear = (x: number) => Math.round(x * 1000) / 1000;

/**
 * Al cierre: las horas de producción se reparten entre lo que usas y suben su dominio (del nivel n al n+1
 * cuestan horasPorNivel × (n + 1)); lo que no usas pierde dominio de a poco. Devuelve las horas que rinden
 * (la curva de aprendizaje de un equipo recién comprado las baja).
 */
export function usarEquipo(b: Estado, horas: number, r: Reglas): number {
  const c = r.equipo;
  const uso = enUso(b);
  let rinde = horas;
  if (uso.length && horas > 0) {
    const porEquipo = horas / uso.length;
    for (const x of uso) {
      const d = b.equipo.dominio[x.id] ?? 0;
      b.equipo.dominio[x.id] = redondear(Math.min(10, d + porEquipo / (c.dominio.horasPorNivel * (x.aprendizaje?.horasPorNivel ?? 1) * (Math.floor(d) + 1))));
      x.ultimoUso = b.ronda;
      // Curva de aprendizaje: las primeras semanas rinden menos; un equipo con curva propia (catálogo) la alarga y la hace más honda.
      if (x.comprado !== undefined && b.ronda - x.comprado < (x.aprendizaje?.semanas ?? c.curvaSemanas)) rinde -= porEquipo * (x.aprendizaje?.curva ?? c.curva);
    }
  }
  for (const x of b.equipo.tengo) {
    if (uso.includes(x) || x.ultimoUso === 0 || b.ronda - x.ultimoUso < c.dominio.olvidoTrasSemanas) continue;
    b.equipo.dominio[x.id] = redondear(Math.max(0, (b.equipo.dominio[x.id] ?? 0) - c.dominio.olvidoPorSemana));
  }
  // Luna de miel: el equipo nuevo trae ideas al cierre de los primeros meses (R38 Reglas provisionales: una restricción nueva).
  if (tocaCierreDeMes(b.ronda, r)) {
    for (const x of uso) {
      if (x.comprado !== undefined && mesAbsoluto(b.ronda, r) - mesAbsoluto(x.comprado, r) < c.lunaDeMielMeses) {
        guardarSemilla(b, `tu ${x.apodo} recién llegado`, b.plan.estiloProduccion ?? b.direccion.estilos[0]?.nombre ?? 'Sin estilo', r, 38);
      }
    }
  }
  return redondear(rinde);
}

export class EquipoInvalido extends Error {}

/** Compras de la semana: pesos de tu caja, y el equipo queda en uso si elegías equipos. */
export function comprar(b: Estado, ids: string[], equipos: Equipos | undefined, r: Reglas, cobrar = true): void {
  for (const id of ids) {
    const def = equipos?.catalogo.find((x) => x.id === id);
    if (!def) throw new EquipoInvalido(`No existe el equipo "${id}" en el catálogo.`);
    if (cobrar && b.finanzas.pesos < def.precioNuevo) throw new EquipoInvalido(`No te alcanza para ${def.nombre} ($${def.precioNuevo.toLocaleString('es-CL')}).`);
    const eq: Equipo = {
      id: `e${b.equipo.siguienteId++}`, nombre: def.nombre, apodo: apodoDe(def.nombre), tipo: def.tipo, capacidades: [...def.capacidades],
      catalogo: def.id, comprado: b.ronda, ultimoUso: 0, averiado: false, ...(def.aprendizaje ? { aprendizaje: def.aprendizaje } : {}), ...(def.toque ? { toque: def.toque } : {}),
    };
    // Desde una situación (opción con `compra`) el precio ya se cobró como costo de la opción (DISENO_SETUP.md §8).
    if (cobrar) gastarEnMusica(b, def.precioNuevo, `Compra: ${def.nombre}`, r);
    b.equipo.tengo.push(eq);
    b.equipo.dominio[eq.id] = 0;
    b.equipo.compras.push({ ronda: b.ronda, id: eq.id, nombre: def.nombre });
    if (b.plan.equipo) b.plan.equipo = [...b.plan.equipo, eq.id];
    const semanas = def.aprendizaje?.semanas ?? r.equipo.curvaSemanas;
    const curva = `Las primeras ${semanas} semanas rinde menos`;
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'musica', id: 'compra', texto: `Compraste ${def.nombre}: ${def.descripcion} ${curva} mientras lo aprendes; después trae ideas.` });
  }
}

/** Precio al que se vende un equipo: el usado de su entrada del catálogo, o de otro de su tipo. */
export function precioVenta(eq: Equipo, equipos: Equipos | undefined): number {
  const cat = equipos?.catalogo.find((x) => x.id === eq.catalogo) ?? equipos?.catalogo.find((x) => x.tipo === eq.tipo);
  if (!cat) return 0;
  return eq.tipo === 'software' ? 0 : cat.precioUsado;
}

/** Ventas de la semana: recibes el precio usado, pierdes sus capacidades y te queda una semilla. */
export function vender(b: Estado, ids: string[], equipos: Equipos | undefined, r: Reglas): void {
  for (const id of ids) {
    const eq = b.equipo.tengo.find((x) => x.id === id);
    if (!eq) throw new EquipoInvalido(`No tienes el equipo "${id}".`);
    const precio = precioVenta(eq, equipos);
    ingresarDeMusica(b, precio, `Venta: ${eq.nombre}`, r);
    b.equipo.tengo = b.equipo.tengo.filter((x) => x !== eq);
    delete b.equipo.dominio[eq.id];
    if (b.plan.equipo) b.plan.equipo = b.plan.equipo.filter((x) => x !== eq.id);
    b.equipo.ventas.push({ ronda: b.ronda, nombre: eq.nombre });
    guardarSemilla(b, `lo último que hiciste con tu ${eq.apodo}`, b.plan.estiloProduccion ?? b.direccion.estilos[0]?.nombre ?? 'Sin estilo', r, 72);
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'musica', id: 'venta', texto: `Vendiste ${eq.nombre}${precio ? ` por $${precio.toLocaleString('es-CL')}` : ''}.` });
  }
}

/** Averías (flujo 'equipo'), al cierre de mes: un equipo se echa a perder; se repara solo cuando te alcanza, el mes siguiente. */
export function averias(b: Estado, equipos: Equipos | undefined, r: Reglas): void {
  const c = r.equipo.averia;
  // Primero, lo que estaba averiado: si te alcanza, lo reparas.
  for (const eq of b.equipo.tengo.filter((x) => x.averiado)) {
    const costo = Math.round(precioVenta(eq, equipos) * c.reparar);
    if (b.finanzas.pesos < costo) continue;
    gastarEnMusica(b, costo, `Reparación: ${eq.nombre}`, r);
    eq.averiado = false;
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'musica', id: 'reparado', texto: `Reparaste tu ${eq.apodo}${costo ? ` ($${costo.toLocaleString('es-CL')})` : ''}.` });
  }
  const sanos = b.equipo.tengo.filter((x) => !x.averiado && x.tipo !== 'software');
  if (!sanos.length) return;
  const t = d100En(b, 'equipo');
  b.registro.tiradas.push({ ronda: b.ronda, tipo: 'eleccion', etiqueta: `avería de equipo (${c.prob}%)`, elegido: String(t) });
  if (t > c.prob) return;
  const eq = sanos[dadoEn(b, 'equipo', sanos.length) - 1]!;
  eq.averiado = true;
  tocarArea(b, 59);
  b.registro.eventos.push({ ronda: b.ronda, tipo: 'aviso', id: 'averia', texto: `Se te echó a perder tu ${eq.apodo}: no cuenta hasta que lo repares (lo pagas solo cuando te alcance).` });
}

/** Para "Tu año en la vida": compras, ventas y lo que no tocas. */
export function equipoDelAnio(b: Estado, desde: number, r: Reglas): string[] {
  const c = r.equipo;
  const frases: string[] = [];
  const compras = b.equipo.compras.filter((x) => x.ronda >= desde);
  if (compras.length >= c.patronCompras) {
    const canciones = b.crear.terminadas.filter((x) => x.ronda >= desde).length;
    frases.push(`Este año compraste ${compras.length} equipos (${compras.map((x) => x.nombre).join(', ')}) y terminaste ${canciones} ${canciones === 1 ? 'canción' : 'canciones'}. ¿Compras en vez de terminar?`);
    tocarArea(b, 59);
  }
  const olvidados = b.equipo.tengo.filter((x) => x.ultimoUso > 0 && b.ronda - x.ultimoUso >= c.sinUsarSemanas);
  if (olvidados.length) {
    frases.push(`${olvidados.map((x) => `Tu ${x.apodo}`).join(' y ')} ${olvidados.length === 1 ? 'lleva' : 'llevan'} un año sin uso: ¿lo vendes, lo prestas o lo guardas?`);
  }
  return frases;
}
