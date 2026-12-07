// Carga el mundo por defecto desde los archivos del proyecto.
import { cargarReglas } from '../config/reglas.ts';
import { cargarAprender, cargarCatalogo, cargarEquipos, cargarFragmentos, cargarLugares, cargarRedes, cargarMazo, cargarRubin, type Catalogo } from '../datos/esquema.ts';
import type { Mundo } from './tipos.ts';

const raiz = new URL('../', import.meta.url);

// La base de Maquetas y la escalera por etapas (DISENO_ESCALERA.md §3).
const CATALOGOS = ['provisional.json', 'escalera.json', 'etapas.json', 'momentos.json', 'restoranes.json'];

export function unirCatalogos(cs: Catalogo[]): Catalogo {
  const situaciones = cs.flatMap((c) => c.situaciones);
  const ids = new Set<string>();
  for (const s of situaciones) {
    if (ids.has(s.id)) throw new Error(`Situación repetida en el catálogo: ${s.id}`);
    ids.add(s.id);
  }
  return { nombre: cs.map((c) => c.nombre).join(' + '), ficticio: true, provisional: cs.some((c) => c.provisional), situaciones };
}

export function mundoPorDefecto(): Mundo {
  return {
    reglas: cargarReglas(new URL('config/reglas.json', raiz)),
    catalogo: unirCatalogos(CATALOGOS.map((c) => cargarCatalogo(new URL(`datos/situaciones/${c}`, raiz)))),
    redes: cargarRedes(new URL('datos/redes.json', raiz)),
    rubin: cargarRubin(new URL('datos/crear/rubin.json', raiz)),
    mazo: cargarMazo(new URL('datos/crear/mazo.json', raiz)),
    aprender: cargarAprender(new URL('datos/aprender/', raiz)),
    equipos: cargarEquipos(new URL('datos/equipos/', raiz)),
    lugares: cargarLugares(new URL('datos/sampledelia/lugares.json', raiz)),
    fragmentos: cargarFragmentos(new URL('datos/fragmentos.json', raiz)),
  };
}

export const RUTA_PERFIL_EJEMPLO = new URL('config/perfiles/ejemplo.json', raiz);
