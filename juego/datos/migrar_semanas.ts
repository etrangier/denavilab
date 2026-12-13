// Migración de una sola vez (DISENO_SEMANAS.md §8.10): los catálogos contaban en trimestres y el motor ahora
// cuenta en semanas y meses. `fuente.rondas` → `fuente.meses` (×3), `diferido.rondas` → `diferido.semanas` (×13),
// `aprendizaje.rondas` → `aprendizaje.semanas` (×13), condición `ronda` → `mes` (min/max ×3, el trimestre n = meses 3n−2 a 3n).
// Uso: node datos/migrar_semanas.ts   (idempotente: no toca lo que ya está en semanas o meses).
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url);
type Json = Record<string, unknown>;

function migrarOpcion(o: Json): void {
  const f = o.fuente as Json | undefined;
  if (f && 'rondas' in f) { f.meses = (f.rondas as number) * 3; delete f.rondas; }
  const d = o.diferido as Json | undefined;
  if (d && 'rondas' in d) { d.semanas = (d.rondas as number) * 13; delete d.rondas; }
}

function migrarSituacion(s: Json): void {
  for (const o of (s.opciones as Json[]) ?? []) migrarOpcion(o);
  for (const c of (s.condiciones as Json[]) ?? []) {
    if (c.ronda === true) {
      delete c.ronda;
      c.mes = true;
      if (typeof c.min === 'number') c.min = c.min * 3 - 2;
      if (typeof c.max === 'number') c.max = c.max * 3;
    }
  }
}

function escribir(ruta: string, datos: unknown, indent: number): void {
  writeFileSync(new URL(ruta, dir), JSON.stringify(datos, null, indent) + '\n');
}

for (const [ruta, indent] of [['situaciones/provisional.json', 2], ['situaciones/escalera.json', 2], ['situaciones/etapas.json', 2], ['situaciones/momentos.json', 1], ['situaciones/restoranes.json', 1]] as const) {
  const datos = JSON.parse(readFileSync(new URL(ruta, dir), 'utf8'));
  const lista: Json[] = Array.isArray(datos) ? datos : datos.situaciones;
  for (const s of lista) migrarSituacion(s);
  escribir(ruta, datos, indent);
  console.log(`${ruta}: ${lista.length} situaciones`);
}
const eq = JSON.parse(readFileSync(new URL('equipos/catalogo.json', dir), 'utf8'));
for (const e of (eq.equipos as Json[])) {
  const a = e.aprendizaje as Json | undefined;
  if (a && 'rondas' in a) { a.semanas = (a.rondas as number) * 13; delete a.rondas; }
}
escribir('equipos/catalogo.json', eq, 1);
console.log('equipos/catalogo.json listo');
