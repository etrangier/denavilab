// Trae de vuelta al motor los textos editados en Twine, sin tocar las reglas.
// Lee twine/denavi-prototipo/src/situaciones.twee y actualiza solo `texto` (de la situación y de sus opciones)
// y `consecuencia`, buscando por id. Muestra qué cambió. Con --escribir guarda los JSON.
// Uso: node twine/twee_a_situaciones.ts [--escribir]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const CARPETA = join(AQUI, '..', 'datos', 'situaciones');
const TWEE = join(AQUI, 'denavi-prototipo', 'src', 'situaciones.twee');
const escribir = process.argv.includes('--escribir');

const pasajes = new Map<string, string>();
for (const bloque of readFileSync(TWEE, 'utf8').split(/^:: /m).slice(1)) {
  const [cabecera, ...resto] = bloque.split('\n');
  const nombre = cabecera.replace(/\s*\[.*$/, '').replace(/\s*\{.*$/, '').trim();
  pasajes.set(nombre, resto.join('\n').trim());
}

const textoSituacion = (cuerpo: string) => {
  const lineas = cuerpo.split('\n');
  const inicio = lineas[0]?.startsWith("''") ? 2 : 0;
  const fin = lineas.findIndex(l => l.startsWith('> [['));
  return lineas.slice(inicio, fin < 0 ? undefined : fin).join('\n').trim();
};
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const textoOpcion = (cuerpo: string, idSituacion: string, idOpcion: string) => {
  const m = cuerpo.match(new RegExp(`> \\[\\[(.+?)->${escapar(idSituacion)}/${escapar(idOpcion)}\\]\\]`));
  return m?.[1];
};
const consecuencia = (cuerpo: string) => cuerpo.split('\n')[0]?.trim();

let cambios = 0;
for (const archivo of readdirSync(CARPETA).filter(f => f.endsWith('.json'))) {
  const ruta = join(CARPETA, archivo);
  const datos = JSON.parse(readFileSync(ruta, 'utf8'));
  let cambiosArchivo = 0;
  for (const s of datos.situaciones) {
    const cuerpo = pasajes.get(s.id);
    if (!cuerpo) continue;
    const t = textoSituacion(cuerpo);
    if (t && t !== s.texto) { console.log(`${s.id}.texto:\n  - ${s.texto}\n  + ${t}`); s.texto = t; cambiosArchivo++; }
    for (const o of s.opciones) {
      const to = textoOpcion(cuerpo, s.id, o.id);
      if (to && to !== o.texto) { console.log(`${s.id}/${o.id}.texto:\n  - ${o.texto}\n  + ${to}`); o.texto = to; cambiosArchivo++; }
      const hijo = pasajes.get(`${s.id}/${o.id}`);
      const c = hijo ? consecuencia(hijo) : undefined;
      if (c && !c.startsWith('(sin consecuencia') && c !== o.consecuencia) {
        console.log(`${s.id}/${o.id}.consecuencia:\n  - ${o.consecuencia ?? ''}\n  + ${c}`); o.consecuencia = c; cambiosArchivo++;
      }
    }
  }
  if (escribir && cambiosArchivo) writeFileSync(ruta, JSON.stringify(datos, null, 2) + '\n');
  cambios += cambiosArchivo;
}
console.log(cambios ? `${cambios} cambio(s)${escribir ? ' guardados' : ' (pasa --escribir para guardarlos)'}` : 'sin cambios');
