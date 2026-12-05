// La conexión con DenaviLab (DISENO_GUSTOS.md): lee los .denavi que descargas del taller
// (site/app.html, «Descargar la maqueta») desde tus carpetas. Solo toma la música:
// género, banda, tempo, modo y ánimo. Nunca la letra ni el título.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import type { Maqueta } from '../motor/tipos.ts';

/** Si tu perfil no dice otra cosa, busca donde el navegador descarga. */
export const CARPETAS_POR_DEFECTO = ['~/Downloads'];

const zDenavi = z.object({
  app: z.literal('DenaviLAB'),
  guardado: z.string().optional(),
  musica: z.object({
    genre: z.string(),
    band: z.string().default(''),
    bpm: z.coerce.number().default(0),
    animo: z.string().optional(),
    key: z.object({ mode: z.string().optional() }).partial().optional(),
  }),
});

const expandir = (c: string) => (c.startsWith('~') ? join(homedir(), c.slice(1)) : c);

/** Interpreta un .denavi ya leído. Devuelve null si no es una maqueta de DenaviLab. */
export function maquetaDe(texto: string, archivo: string, fechaArchivo = ''): Maqueta | null {
  let json: unknown;
  try { json = JSON.parse(texto); } catch { return null; }
  const r = zDenavi.safeParse(json);
  if (!r.success) return null;
  const d = r.data;
  const guardado = d.guardado ?? fechaArchivo;
  return {
    id: `${archivo}@${guardado}`,
    guardado,
    genero: d.musica.genre,
    banda: d.musica.band,
    bpm: d.musica.bpm,
    modo: d.musica.key?.mode === 'm' ? 'menor' : 'mayor',
    ...(d.musica.animo && d.musica.animo !== 'Sin definir' ? { animo: d.musica.animo } : {}),
  };
}

/** Todas las maquetas de tus carpetas (y un nivel de subcarpetas), de la más antigua a la más nueva. */
export function leerMaquetas(carpetas: string[] = CARPETAS_POR_DEFECTO): { maquetas: Maqueta[]; ignoradas: number } {
  const maquetas: Maqueta[] = [];
  let ignoradas = 0;
  const visitar = (dir: string, nivel: number) => {
    let nombres: string[];
    try { nombres = readdirSync(dir); } catch { return; }
    for (const n of nombres) {
      const ruta = join(dir, n);
      let st;
      try { st = statSync(ruta); } catch { continue; }
      if (st.isDirectory()) { if (nivel < 1 && !n.startsWith('.')) visitar(ruta, nivel + 1); continue; }
      if (!n.toLowerCase().endsWith('.denavi')) continue;
      const m = maquetaDe(readFileSync(ruta, 'utf8'), n, st.mtime.toISOString());
      if (m) maquetas.push(m); else ignoradas++;
    }
  };
  for (const c of carpetas) visitar(expandir(c), 0);
  maquetas.sort((a, b) => a.guardado.localeCompare(b.guardado) || a.id.localeCompare(b.id));
  return { maquetas, ignoradas };
}
