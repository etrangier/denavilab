// npm run sim -- [--partidas 200] [--rondas 520] [--dificultad suave|realista|extrema] [--perfil ruta.json] [--json] [--detalle ruta.json]
// Una ronda es una semana (DISENO_SEMANAS.md): 520 rondas son diez años.
// --detalle guarda cada partida (Game Over y etapa) para comparar dos versiones con `npm run comparar -- antes.json despues.json`.
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { cargarPerfil } from '../config/perfil.ts';
import { DIFICULTADES, type Dificultad } from '../config/reglas.ts';
import { mundoPorDefecto, RUTA_PERFIL_EJEMPLO } from '../motor/cargar.ts';
import { POLITICAS, simular } from './simular.ts';

const { values } = parseArgs({
  options: {
    partidas: { type: 'string', default: '200' },
    rondas: { type: 'string', default: '520' },
    dificultad: { type: 'string', default: 'suave' },
    perfil: { type: 'string' },
    json: { type: 'boolean', default: false },
    detalle: { type: 'string' },
  },
});

const dificultad = values.dificultad as Dificultad;
if (!DIFICULTADES.includes(dificultad)) throw new Error(`Dificultad desconocida: ${dificultad}`);
const base = mundoPorDefecto();
const mundo = { ...base, reglas: { ...base.reglas, dificultad } };
const perfil = cargarPerfil(values.perfil ?? RUTA_PERFIL_EJEMPLO);
const partidas = Number(values.partidas);
const maxRondas = Number(values.rondas);

const resumenes = POLITICAS.map((politica) => simular({ perfil, mundo, politica, partidas, maxRondas }));

if (values.detalle) {
  writeFileSync(values.detalle, JSON.stringify(Object.fromEntries(resumenes.map((x) => [x.politica, x.detalle.map((d) => [d.go ? 1 : 0, d.etapa])]))) + '\n');
}

if (values.json) {
  console.log(JSON.stringify(resumenes.map(({ detalle: _, ...x }) => x), null, 2));
} else {
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`.padStart(6);
  console.log(`Simulación · ${partidas} partidas por política · hasta ${maxRondas} semanas (${Math.round(maxRondas / 52 * 10) / 10} años) · dificultad ${dificultad}`);
  console.log('Sin referencia real todavía: catálogo provisional con escalera y precios de juego sin_verificar. Estos números calibran el motor, no la vida real.\n');
  console.log('Política        Game Over  Mediana GO  Éxito tiradas  Riesgo/ronda  Usos cuerda  Causa principal');
  for (const r of resumenes) {
    const causa = Object.entries(r.causas).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0];
    console.log(
      r.politica.padEnd(15),
      pct(r.tasaGameOver).padStart(9),
      String(r.medianaRondaGameOver ?? '—').padStart(11),
      pct(r.tasaExito).padStart(14),
      pct(r.eventosRiesgoPorRonda).padStart(13),
      r.usosCuerdaPromedio.toFixed(2).padStart(12),
      ' ' + (causa ? `${causa[0]} (${pct((causa[1] ?? 0) / Math.max(1, r.gameOver)).trim()})` : '—'),
    );
  }
  console.log('\nSigue en juego al final de cada año:');
  console.log('Política        ' + resumenes[0]!.supervivenciaPorAnio.map((_, i) => `Año ${i + 1}`.padStart(7)).join(''));
  for (const r of resumenes) console.log(r.politica.padEnd(15) + r.supervivenciaPorAnio.map((x) => pct(x).padStart(7)).join(''));
  console.log('\nEtapa de la carrera al final (o al Game Over):');
  console.log('Política       ' + mundo.reglas.etapas.map((e) => e.nombre.slice(0, 12).padStart(14)).join(''));
  for (const r of resumenes) console.log(r.politica.padEnd(15) + r.etapaFinal.map((x) => pct(x).padStart(14)).join(''));
  console.log('\nContratos renovados: ' + resumenes.map((r) => `${r.politica} ${pct(r.tasaRenovacion).trim()}`).join(' · '));
  console.log('\nPromedio de las variables al final:');
  const vars = Object.keys(resumenes[0]!.promedioFinal);
  console.log('Política       ' + vars.map((v) => v.slice(0, 6).padStart(8)).join(''));
  for (const r of resumenes) console.log(r.politica.padEnd(15) + vars.map((v) => r.promedioFinal[v as keyof typeof r.promedioFinal].toFixed(1).padStart(8)).join(''));
  const clp = (n: number) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-CL');
  console.log('\nPlata y aprendizaje al final (promedios):');
  console.log('Política               Saldo          Deuda   Neto música  Habilidad media  Canciones  Meta');
  for (const r of resumenes) {
    console.log(r.politica.padEnd(15), clp(r.saldoFinal).padStart(13), clp(r.deudaFinal).padStart(14), clp(r.netoMusicalTotal).padStart(13),
      r.habilidadMedia.toFixed(2).padStart(16), r.cancionesTerminadas.toFixed(1).padStart(10), pct(r.tasaMeta).padStart(6));
  }
  console.log('\nEtapa al cerrar el año 3:');
  console.log('Política       ' + mundo.reglas.etapas.map((e) => e.nombre.slice(0, 12).padStart(14)).join(''));
  for (const r of resumenes) console.log(r.politica.padEnd(15) + r.etapaAnio3.map((x) => pct(x).padStart(14)).join(''));
  console.log('\nEscalera al final (promedios):');
  console.log('Política        Oyentes  Publicadas  Fuentes  Fondo ganado  Música/gasto último año');
  for (const r of resumenes) {
    console.log(r.politica.padEnd(15), Math.round(r.oyentesFinal).toLocaleString('es-CL').padStart(7), r.publicadasFinal.toFixed(1).padStart(11),
      r.fuentesFinal.toFixed(2).padStart(8), pct(r.tasaFondo).padStart(13), pct(r.coberturaUltimoAnio).padStart(24));
  }
  console.log('\nConvocatorias (promedios por partida):');
  console.log('Política        Postulaciones al Fondo  Ventanas perdidas  Inadmisibles  Lo que dejaste pasar');
  for (const r of resumenes) {
    console.log(r.politica.padEnd(15), r.postulacionesFondo.toFixed(2).padStart(22), r.ventanasPerdidas.toFixed(2).padStart(18), r.inadmisibles.toFixed(2).padStart(13), r.dejadas.toFixed(1).padStart(21));
  }
  console.log('\nTu gente y tu crecimiento (promedios por partida):');
  console.log('Política        GO motivación o salud  Peleas  Rupturas  Diario  Cercanas al final');
  for (const r of resumenes) {
    console.log(r.politica.padEnd(15), pct(r.tasaGOMotivacionSalud).padStart(21), r.peleas.toFixed(2).padStart(7), r.rupturas.toFixed(2).padStart(9),
      r.diarioFinal.toFixed(1).padStart(7), r.cercanasFinal.toFixed(1).padStart(18));
  }
  console.log('\nDirección musical al final:');
  console.log('Política        Dirección clara  Versátil  En búsqueda  Otro estilo principal');
  for (const r of resumenes) {
    console.log(r.politica.padEnd(15), pct(r.identidad.clara ?? 0).padStart(15), pct(r.identidad.versatil ?? 0).padStart(9), pct(r.identidad.busqueda ?? 0).padStart(12), pct(r.cambioPrincipal).padStart(22));
  }
  console.log('\nQué es esto: una simulación de Montecarlo. Repetir el juego miles de veces muestra la distribución de resultados, no un caso suelto.');
}
