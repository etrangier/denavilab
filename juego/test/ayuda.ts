import { cargarPerfil, type Perfil } from '../config/perfil.ts';
import { reglasPorDefecto, type Reglas, type VarId } from '../config/reglas.ts';
import { mundoPorDefecto, RUTA_PERFIL_EJEMPLO } from '../motor/cargar.ts';
import { nuevaPartida } from '../motor/partida.ts';
import type { Estado, Mundo, OpcionPreparada } from '../motor/tipos.ts';

export function perfilEjemplo(): Perfil {
  return cargarPerfil(RUTA_PERFIL_EJEMPLO);
}

export function mundo(cambios: (r: Reglas) => void = () => {}): Mundo {
  const m = mundoPorDefecto();
  const r = structuredClone(m.reglas);
  cambios(r);
  return { ...m, reglas: r };
}

export function reglas(cambios: (r: Reglas) => void = () => {}): Reglas {
  const r = reglasPorDefecto();
  cambios(r);
  return r;
}

/** Un estado de prueba con valores elegidos a mano. */
export function estadoCon(m: Mundo, vars: Partial<Record<VarId, number>> = {}, extra: Partial<Estado> = {}): Estado {
  const e = nuevaPartida(perfilEjemplo(), 'prueba', m);
  return { ...e, vars: { ...e.vars, ...vars }, ...extra };
}

export function opcion(parcial: Partial<OpcionPreparada> = {}): OpcionPreparada {
  return { id: 'x', texto: 'Opción de prueba', prob: 50, costo: {}, exito: {}, fracaso: {}, origen: 'situacion', ...parcial };
}

/** Congela un objeto en profundidad: si el motor lo modifica, falla. */
export function congelar<T>(o: T): T {
  if (o && typeof o === 'object') {
    Object.freeze(o);
    for (const v of Object.values(o)) congelar(v);
  }
  return o;
}

/** Un d100 que devuelve los valores dados, en orden (para fijar resultados). */
export function dadosFijos(valores: number[]): NonNullable<Mundo['d100']> {
  const cola = [...valores];
  return (e) => {
    const v = cola.shift();
    if (v === undefined) throw new Error('Se acabaron los dados fijos');
    return { valor: v, estado: e };
  };
}
