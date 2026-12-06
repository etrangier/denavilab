// npm run comparar -- antes.json despues.json [--circuito 2]
// Compara dos corridas de `npm run sim -- --detalle archivo.json` partida por partida.
// Las dos usan las mismas semillas (sim/<política>/<i>), así que la diferencia se mide en pares:
// solo cuentan las partidas que cambiaron de resultado. Intervalo de 95% con aproximación normal
// sobre las diferencias pareadas (con 500 pares y ~5% de partidas que cambian, ±2 puntos).
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { positionals, values } = parseArgs({ allowPositionals: true, options: { circuito: { type: 'string', default: '2' } } });
if (positionals.length !== 2) throw new Error('Uso: npm run comparar -- antes.json despues.json');
type Detalle = Record<string, [number, number][]>;
const leer = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as Detalle;
const [a, b] = positionals.map(leer) as [Detalle, Detalle];
const circuito = Number(values.circuito);

/** Diferencia pareada (en puntos porcentuales) con su intervalo de 95%. */
export function pareada(x: number[], y: number[]): { dif: number; ic: number; cambian: number } {
  const n = Math.min(x.length, y.length);
  const d = Array.from({ length: n }, (_, i) => y[i]! - x[i]!);
  const media = d.reduce((s, v) => s + v, 0) / n;
  const varianza = d.reduce((s, v) => s + (v - media) ** 2, 0) / Math.max(1, n - 1);
  return { dif: 100 * media, ic: 100 * 1.96 * Math.sqrt(varianza / n), cambian: d.filter((v) => v !== 0).length };
}

const fmt = (p: { dif: number; ic: number; cambian: number }) =>
  `${p.dif >= 0 ? '+' : '−'}${Math.abs(p.dif).toFixed(1)} ± ${p.ic.toFixed(1)} (${p.cambian} cambian)`.padStart(26);

console.log(`Comparación pareada (mismas semillas) · Circuito = etapa ${circuito} o más · puntos porcentuales, IC 95%`);
console.log('Política          Game Over                   Circuito o más');
for (const pol of Object.keys(a)) {
  if (!b[pol]) continue;
  const go = pareada(a[pol]!.map((x) => x[0]), b[pol]!.map((x) => x[0]));
  const ci = pareada(a[pol]!.map((x) => (x[1] >= circuito ? 1 : 0)), b[pol]!.map((x) => (x[1] >= circuito ? 1 : 0)));
  console.log(pol.padEnd(15), fmt(go), fmt(ci));
}
