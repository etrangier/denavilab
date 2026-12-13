// Dirección musical: tus estilos con su afinidad. La mueve lo que haces
// (producir, escuchar, las opciones que tomas), no un menú. Ver DISENO_DIRECCION_MUSICAL.md.
import type { Perfil } from '../config/perfil.ts';
import type { Reglas } from '../config/reglas.ts';
import { tocaCierreDeMes, tocaRenovacion } from './calendario.ts';
import type { Direccion, Estado, Estilo, Identidad, Modificador } from './tipos.ts';

const clave = (s: string) => s.trim().toLowerCase();
const redondear = (x: number) => Math.round(x * 1e4) / 1e4;

export function direccionInicial(p: Perfil): Direccion {
  const estilos: Estilo[] = [
    ...p.musica.estilos.map((nombre, i) => ({ nombre, afinidad: Math.max(5, 8 - i), desde: 0, ultima: 0, tuyo: true })),
    ...p.musica.explorando
      .filter((x) => !p.musica.estilos.some((y) => clave(y) === clave(x)))
      .map((nombre) => ({ nombre, afinidad: 3, desde: 0, ultima: 0, tuyo: false })),
  ];
  const rumbo = p.musica.direccion ?? null;
  return { estilos, rumbo, historial: [{ ronda: 0, estilos: foto(estilos), rumbo }], anio: {}, restoEscucha: 0 };
}

function foto(estilos: Estilo[]) {
  return estilos.map(({ nombre, afinidad }) => ({ nombre, afinidad }));
}

export function buscarEstilo(d: Direccion, nombre: string): Estilo | undefined {
  return d.estilos.find((x) => clave(x.nombre) === clave(nombre));
}

/** Tu estilo principal: el de mayor afinidad (a igualdad, el que traías primero). */
export function principal(d: Direccion): Estilo | undefined {
  return d.estilos.reduce<Estilo | undefined>((a, b) => (!a || b.afinidad > a.afinidad ? b : a), undefined);
}

export function identidad(d: Direccion, r: Reglas): Identidad {
  const c = r.direccion;
  const p = principal(d);
  if (p && p.afinidad >= c.claraMin) {
    const otros = d.estilos.filter((x) => x !== p && x.afinidad >= c.claraOtrosMin).length;
    if (otros <= c.claraOtros) return 'clara';
  }
  if (d.estilos.filter((x) => x.afinidad >= c.versatilMin).length >= c.versatilCantidad) return 'versatil';
  return 'busqueda';
}

export const NOMBRE_IDENTIDAD: Record<Identidad, string> = { clara: 'sabes lo que haces', versatil: 'haces de todo', busqueda: 'todavía buscas' };

/** Sube la afinidad de un estilo (si no lo tenías, entra en exploración). Marca cuándo pasa a ser tuyo. */
export function tocarEstilo(b: Estado, nombre: string, sube: number, r: Reglas): void {
  const d = b.direccion;
  let e = buscarEstilo(d, nombre);
  if (!e) {
    e = { nombre: nombre.trim(), afinidad: r.direccion.afinidadNuevo, desde: b.ronda, ultima: b.ronda, tuyo: false };
    d.estilos.push(e);
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'musica', id: 'nuevo_estilo', texto: `Empiezas a explorar ${e.nombre}.` });
  }
  e.afinidad = redondear(Math.min(r.escala.max, e.afinidad + sube));
  e.ultima = b.ronda;
  if (!e.tuyo && e.afinidad >= r.direccion.pasaATuyo) {
    e.tuyo = true;
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'musica', id: 'estilo_tuyo', texto: `${e.nombre} ya es parte de tu sonido.` });
  }
}

/** Modificadores de una opción con estilo: tu afinidad y el bono de identidad. */
export function modificadoresDeEstilo(e: Pick<Estado, 'direccion'>, o: { estilo?: string; versatil?: boolean }, r: Reglas): Modificador[] {
  const c = r.direccion;
  const mods: Modificador[] = [];
  const id = identidad(e.direccion, r);
  if (o.estilo) {
    const af = buscarEstilo(e.direccion, o.estilo)?.afinidad ?? 0;
    const v = Math.round((Math.floor(af) - c.nivelMedio) * c.porNivel);
    if (v !== 0) mods.push({ causa: `${o.estilo}: cuánto es tuyo (${Math.floor(af)} de 10)`, valor: v });
    const p = principal(e.direccion);
    if (id === 'clara' && p && clave(p.nombre) === clave(o.estilo)) {
      mods.push({ causa: `Se sabe lo que haces: ${p.nombre}`, valor: c.bonoIdentidad });
    }
  }
  if (o.versatil && id === 'versatil') mods.push({ causa: 'Haces de todo: sabes de varios estilos', valor: c.bonoIdentidad });
  return mods;
}

/**
 * Al cierre de la semana: las canciones terminadas suben el estilo en que produjiste,
 * la escucha sube el suyo; al cierre de mes, lo que no tocas se olvida lento. Cada diciembre, una línea del año.
 */
export function evolucionar(b: Estado, cancionesTerminadas: number, r: Reglas, factorAfinidad = 1): void {
  const c = r.direccion;
  const d = b.direccion;
  const antes = principal(d)?.nombre;
  const estiloProd = b.plan.estiloProduccion ?? principal(d)?.nombre;
  if (estiloProd && cancionesTerminadas > 0) {
    tocarEstilo(b, estiloProd, cancionesTerminadas * c.porCancion * factorAfinidad, r);
    const k = buscarEstilo(d, estiloProd)!.nombre;
    d.anio[k] = (d.anio[k] ?? 0) + cancionesTerminadas;
  } else if (estiloProd && b.plan.produccion > 0) {
    // Producir sin terminar todavía igual es tocar ese estilo: no se olvida.
    const e = buscarEstilo(d, estiloProd);
    if (e) e.ultima = b.ronda; else tocarEstilo(b, estiloProd, 0, r);
  }
  const esc = b.plan.escucha;
  if (esc.estilo && esc.horas > 0) {
    d.restoEscucha += esc.horas;
    const pasos = Math.floor(d.restoEscucha / c.escuchaHoras);
    d.restoEscucha -= pasos * c.escuchaHoras;
    tocarEstilo(b, esc.estilo, pasos * c.porEscucha, r);
  }
  if (tocaCierreDeMes(b.ronda, r)) {
    for (const e of d.estilos) {
      if (b.ronda - e.ultima >= c.olvidoTrasSemanas && e.afinidad > c.piso) {
        e.afinidad = redondear(Math.max(c.piso, e.afinidad - c.olvidoPorMes));
      }
    }
  }
  const despues = principal(d)?.nombre;
  if (despues && antes && despues !== antes) {
    b.registro.eventos.push({ ronda: b.ronda, tipo: 'musica', id: 'principal', texto: `Tu estilo principal pasa a ser ${despues}.` });
  }
  if (tocaRenovacion(b.ronda, r)) cerrarAnio(b, r);
}

/** La línea del año musical, armada solo con lo que pasó. */
function cerrarAnio(b: Estado, r: Reglas): void {
  const d = b.direccion;
  const total = Object.values(d.anio).reduce((s, x) => s + x, 0);
  const masHecho = Object.entries(d.anio).sort((x, y) => y[1] - x[1])[0]?.[0];
  const nuevos = b.registro.eventos.filter((x) => x.tipo === 'musica' && x.id === 'estilo_tuyo' && x.ronda > b.ronda - 52).length;
  const partes = [total === 0
    ? 'Este año no terminaste canciones.'
    : `Este año terminaste ${total} ${total === 1 ? 'canción' : 'canciones'}, sobre todo de ${masHecho}.`];
  if (nuevos) partes.push(nuevos === 1 ? 'Sumaste un estilo a tu sonido.' : `Sumaste ${nuevos} estilos a tu sonido.`);
  const p = principal(d);
  if (p) partes.push(`Tu centro: ${p.nombre} (${NOMBRE_IDENTIDAD[identidad(d, r)]}).`);
  b.registro.eventos.push({ ronda: b.ronda, tipo: 'musica', id: 'anio', texto: partes.join(' ') });
  d.historial.push({ ronda: b.ronda, estilos: foto(d.estilos), rumbo: d.rumbo });
  d.anio = {};
}

/** Los dos estilos más fuertes de una foto, para contar el antes y el después. */
export function cabeza(estilos: { nombre: string; afinidad: number }[], n = 2): string[] {
  return [...estilos].sort((a, b) => b.afinidad - a.afinidad).slice(0, n).map((x) => x.nombre);
}
