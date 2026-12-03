// Carga el mundo por defecto desde los archivos del proyecto.
import { cargarReglas } from '../config/reglas.ts';
import { cargarCatalogo, cargarRedes } from '../datos/esquema.ts';
import type { Mundo } from './tipos.ts';

const raiz = new URL('../', import.meta.url);

export function mundoPorDefecto(): Mundo {
  return {
    reglas: cargarReglas(new URL('config/reglas.json', raiz)),
    catalogo: cargarCatalogo(new URL('datos/situaciones/provisional.json', raiz)),
    redes: cargarRedes(new URL('datos/redes.json', raiz)),
  };
}

export const RUTA_PERFIL_EJEMPLO = new URL('config/perfiles/ejemplo.json', raiz);
