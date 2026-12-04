// Epílogo: se arma solo con lo que pasó (registro y estado), sin inventar nada.
import { CANTIDADES, HABILIDADES, VARIABLES } from '../config/reglas.ts';
import { semillaDesdeTexto, siguiente } from './azar.ts';
import { periodoDeRonda } from './calendario.ts';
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
  lineas.push(jugadas === 0 ? 'Cerraste antes de jugar el primer trimestre.' : `Jugaste ${jugadas} trimestre${jugadas === 1 ? '' : 's'}: de ${desde} a ${hasta}.`);
  lineas.push(`Llegaste a la etapa "${r.etapas[e.etapa]!.nombre}".`);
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
  const aprendiste = HABILIDADES.filter((h) => e.habilidades[h] !== e.inicio.habilidades[h]);
  lineas.push(aprendiste.length
    ? 'Lo que aprendiste: ' + aprendiste.map((h) => `${h} ${e.inicio.habilidades[h]} → ${e.habilidades[h]}`).join(', ')
    : 'Habilidades: todavía no suben por horas (llega en H4).');

  const preguntas = r.finales.preguntas;
  if (preguntas.length) {
    const i = siguiente(semillaDesdeTexto(`${e.semilla}/epilogo`)).valor % preguntas.length;
    lineas.push('');
    lineas.push(`Para pensar: ${preguntas[i]}`);
  }
  return lineas;
}
