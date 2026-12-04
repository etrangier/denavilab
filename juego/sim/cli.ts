// npm run sim -- [--partidas 2000] [--rondas 40] [--dificultad suave|realista|extrema] [--perfil ruta.json] [--json]
import { parseArgs } from 'node:util';
import { cargarPerfil } from '../config/perfil.ts';
import { DIFICULTADES, type Dificultad } from '../config/reglas.ts';
import { mundoPorDefecto, RUTA_PERFIL_EJEMPLO } from '../motor/cargar.ts';
import { POLITICAS, simular } from './simular.ts';

const { values } = parseArgs({
  options: {
    partidas: { type: 'string', default: '2000' },
    rondas: { type: 'string', default: '40' },
    dificultad: { type: 'string', default: 'suave' },
    perfil: { type: 'string' },
    json: { type: 'boolean', default: false },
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

if (values.json) {
  console.log(JSON.stringify(resumenes, null, 2));
} else {
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`.padStart(6);
  console.log(`Simulación · ${partidas} partidas por política · hasta ${maxRondas} rondas (${maxRondas / 4} años) · dificultad ${dificultad}`);
  console.log('Sin referencia real todavía: el catálogo es provisional (H1). Estos números calibran el motor, no la vida real.\n');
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
  console.log('\nQué es esto: una simulación de Montecarlo. Repetir el juego miles de veces muestra la distribución de resultados, no un caso suelto.');
}
