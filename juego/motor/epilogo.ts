// Epílogo: se arma solo con lo que pasó (registro y estado), sin inventar nada.
import { CANTIDADES, HABILIDADES, VARIABLES } from '../config/reglas.ts';
import { semillaDesdeTexto, siguiente } from './azar.ts';
import { edadEnRonda, periodoDeRonda } from './calendario.ts';
import { deudaTotal } from './finanzas.ts';
import { cabeza, identidad, NOMBRE_IDENTIDAD } from './direccion.ts';
import type { Estado, Mundo } from './tipos.ts';

const NOMBRE_CANTIDAD = { oyentes: 'Oyentes mensuales', cancionesPublicadas: 'Canciones publicadas', cancionesTerminadas: 'Canciones terminadas' } as const;

export function epilogo(e: Estado, m: Mundo): string[] {
  const r = m.reglas;
  const fin = e.fin;
  const lineas: string[] = [];
  // Con Game Over la ronda del final se jugó; al cerrar o en curso, la última jugada es la anterior.
  const jugadas = fin?.tipo === 'game_over' ? fin.ronda : e.ronda - 1;
  const desde = periodoDeRonda(1, r).texto;
  const hasta = periodoDeRonda(Math.max(1, jugadas), r).texto;
  lineas.push(fin ? `${fin.final.toUpperCase()}` : 'PARTIDA EN CURSO');
  if (fin) lineas.push(fin.texto);
  lineas.push('');
  const anios = jugadas / 52;
  const anos = anios < 1 ? '' : ` (${anios < 1.5 ? 'un año' : `${Math.round(anios * 10) / 10} años`.replace('.', ',')})`;
  lineas.push(jugadas === 0 ? 'Cerraste antes de jugar la primera semana.' : `Jugaste ${jugadas} semana${jugadas === 1 ? '' : 's'}${anos}: de la ${desde} a la ${hasta}.`);
  const p = e.perfil.persona;
  const edadFin = edadEnRonda(p.edad, Math.max(1, jugadas), r, p.mesCumpleanos);
  lineas.push(edadFin === p.edad ? `Tenías ${p.edad} años.` : `Partiste a los ${p.edad} años; terminas con ${edadFin}.`);
  lineas.push(`Llegaste a la etapa "${r.etapas[e.etapa]!.nombre}".`);
  const d = e.direccion;
  const ini = cabeza(d.historial[0]?.estilos ?? []);
  const ahora = cabeza(d.estilos);
  const y = (xs: string[]) => xs.join(' y ');
  if (ini.length && ahora.length) {
    lineas.push(y(ini) === y(ahora)
      ? `Tu música: partiste en ${y(ini)} y ahí seguiste (${NOMBRE_IDENTIDAD[identidad(d, r)]}).`
      : `Tu música: partiste haciendo ${y(ini)} a los ${p.edad}; terminas, a los ${edadFin}, en ${y(ahora)}.`);
  }
  for (const ev of e.registro.eventos.filter((x) => x.tipo === 'musica' && (x.id === 'principal' || x.id === 'estilo_tuyo'))) {
    lineas.push(`  · ${periodoDeRonda(ev.ronda, r).texto}: ${ev.texto}`);
  }
  if (e.meta.lograda) lineas.push(`Viviste de la música desde ${periodoDeRonda(e.meta.rondaLograda!, r).texto}.`);

  const hitos = Object.entries(e.hitos).sort((a, b) => a[1] - b[1]);
  lineas.push('');
  lineas.push(hitos.length ? 'Hitos:' : 'Hitos: ninguno.');
  for (const [id, ronda] of hitos) {
    const nombre = r.hitos.find((h) => h.id === id)?.nombre ?? id;
    lineas.push(`  · ${nombre} — ${ronda === 0 ? 'ya lo traías' : periodoDeRonda(ronda, r).texto}`);
  }

  const renov = e.registro.eventos.filter((x) => x.tipo === 'renovacion');
  if (renov.length) {
    const si = renov.filter((x) => x.id === 'renovado').length;
    lineas.push('');
    lineas.push(`Contrato: ${si} de ${renov.length} renovaciones.`);
  }

  lineas.push('');
  lineas.push('Cómo partiste y cómo terminas:');
  for (const v of VARIABLES) {
    const a = e.inicio.vars[v], b = e.vars[v];
    lineas.push(`  ${r.variables[v].nombre.padEnd(13)} ${String(a).padStart(2)} → ${String(b).padStart(2)}`);
  }
  for (const c of CANTIDADES) {
    lineas.push(`  ${NOMBRE_CANTIDAD[c].padEnd(22)} ${e.inicio.cantidades[c]} → ${e.cantidades[c]}`);
  }
  const clp = (n: number) => '$' + Math.round(n).toLocaleString('es-CL');
  lineas.push(`  ${'Saldo'.padEnd(22)} ${clp(e.inicio.pesos)} → ${clp(e.finanzas.pesos)}`);
  lineas.push(`  ${'Deuda'.padEnd(22)} ${clp(e.inicio.deuda)} → ${clp(deudaTotal(e.finanzas))}`);
  const musica = e.finanzas.historial.reduce((s, h) => s + h.neto, 0);
  lineas.push(`  ${'Neto de la música'.padEnd(22)} ${clp(musica)} en total`);
  const dec = (x: number) => (Math.round(x * 10) / 10).toLocaleString('es-CL');
  const aprendiste = HABILIDADES.filter((h) => Math.abs(e.habilidades[h] - e.inicio.habilidades[h]) >= 0.05);
  lineas.push(aprendiste.length
    ? 'Lo que aprendiste: ' + aprendiste.map((h) => `${h} ${dec(e.inicio.habilidades[h])} → ${dec(e.habilidades[h])}`).join(', ')
    : 'Lo que aprendiste: tus habilidades quedaron donde estaban.');

  // Convocatorias (DISENO_CONVOCATORIAS.md, partes C y D).
  const cartas = e.registro.eventos.filter((x) => x.id === 'carta').length;
  const cartasCuidado = e.registro.eventos.filter((x) => x.id === 'carta_cuidado').length;
  const inadmisibles = e.registro.eventos.filter((x) => x.id === 'inadmisible').length;
  const perdidas = e.carrera.ventanasPerdidas;
  const dejadas = e.carrera.dejadas.length;
  if (cartas || cartasCuidado || inadmisibles || perdidas || dejadas) {
    const partes: string[] = [];
    if (cartas) partes.push(`${cartas} ${cartas === 1 ? 'vez' : 'veces'} empezaste por la carta`);
    if (cartasCuidado) partes.push(`${cartasCuidado} ${cartasCuidado === 1 ? 'carta te llegó' : 'cartas te llegaron'} de alguien que cuidabas`);
    if (inadmisibles) partes.push(`${inadmisibles} ${inadmisibles === 1 ? 'postulación quedó inadmisible' : 'postulaciones quedaron inadmisibles'}`);
    if (perdidas) partes.push(`${perdidas} ${perdidas === 1 ? 'ventana se cerró' : 'ventanas se cerraron'} sin postular`);
    if (dejadas) partes.push(`dejaste pasar ${dejadas} ${dejadas === 1 ? 'oportunidad' : 'oportunidades'}`);
    lineas.push(`Tus convocatorias: ${partes.join('; ')}.`);
  }

  if (e.personas.length) {
    const anioFin = periodoDeRonda(e.ronda, r).anio;
    lineas.push('');
    lineas.push('Tu gente:');
    for (const p of [...e.personas].sort((a, b) => b.confianza - a.confianza)) {
      const anios = anioFin - p.desde;
      const estado = p.estado === 'cerrado' ? ', la relación se rompió' : p.estado === 'pausa' ? ', en silencio' : '';
      const esperas = p.postergacionesTotal ? ` La hiciste esperar ${p.postergacionesTotal} ${p.postergacionesTotal === 1 ? 'vez' : 'veces'}.` : '';
      lineas.push(`  · ${p.nombre} (${p.rol}): ${anios} años de historia, confianza ${dec(p.confianza)}, vínculo ${dec(p.vinculo)}${estado}.${esperas}`);
    }
    // Tus patrones (DISENO_PERSONAS_INICIATIVA.md, parte D), a lo largo de toda la partida.
    const total = e.personas.reduce((s, p) => s + p.postergacionesTotal, 0);
    const controlar = e.registro.eventos.filter((x) => x.tipo === 'vinculo' && x.id === 'patron_controlar').length;
    const rompiste = e.crecimiento.diario.filter((x) => x.texto.includes('después de hacerla esperar') || x.texto.includes('sin justificarte')).length;
    if (total || controlar || rompiste) {
      const partes: string[] = [];
      if (total) partes.push(`hiciste esperar ${total} ${total === 1 ? 'vez' : 'veces'} a alguien que te esperaba`);
      if (controlar) partes.push(`${controlar} ${controlar === 1 ? 'vez' : 'veces'} algo salió muy mal con alguien que quieres`);
      if (rompiste) partes.push(`${rompiste} ${rompiste === 1 ? 'vez' : 'veces'} rompiste el patrón`);
      lineas.push(`Tus patrones: ${partes.join('; ')}.`);
    }
    const d = e.crecimiento.diario;
    lineas.push(d.length
      ? `Tu diario de crecimiento: ${d.length} entradas. ${d.filter((x) => x.tipo === 'procesar').length} veces enfrentaste una pelea o una ruptura; ${d.filter((x) => x.tipo === 'ayuda').length} veces pediste ayuda.`
      : 'Tu diario de crecimiento quedó en blanco.');
  }

  const pe = r.direccion.preguntasPorEdad;
  const porEdad = edadFin < 40 ? pe.menos40 : edadFin < 50 ? pe.de40a49 : pe.desde50;
  const preguntas = porEdad.length ? porEdad : r.finales.preguntas;
  if (preguntas.length) {
    const i = siguiente(semillaDesdeTexto(`${e.semilla}/epilogo`)).valor % preguntas.length;
    lineas.push('');
    lineas.push(`Para pensar: ${preguntas[i]}`);
  }
  return lineas;
}
