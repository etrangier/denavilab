import { describe, expect, it } from 'vitest';
import { tocaCierreDeMes } from '../motor/calendario.ts';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { descanso, efectosDelMes } from '../motor/horas.ts';
import { repartirRiesgo } from '../motor/reglas.ts';
import { jugar, nuevaPartida, PAUSA, reconstruir, SEGUIR } from '../motor/partida.ts';
import { seguirRutina } from '../motor/rutina.ts';
import type { Estado, Mundo } from '../motor/tipos.ts';
import { mundo, perfilEjemplo } from './ayuda.ts';

/** Un mundo donde el dado de la semana nunca trae situación: solo las que tienen fecha. */
const tranquilo = (): Mundo => mundo((r) => { r.semanas.probSituacion = 0; r.semanas.porContacto = 0; r.semanas.porEtapa = 0; r.semanas.tope = 0; });

/** La primera semana siempre trae situación: tras tomarse la pausa, la segunda es de rutina. */
const enRutina = (m: Mundo, semilla = 'rutina'): Estado => jugar(nuevaPartida(perfilEjemplo(), semilla, m), { opcion: PAUSA, inversion: 0 }, m);

describe('seguir hasta que pase algo (DISENO_SEMANAS.md)', () => {
  it('junta las semanas de rutina y se detiene al cerrar el mes', () => {
    const m = tranquilo();
    const e = enRutina(m);
    expect(e.situacion).toBeNull();
    const { estado, resumen } = seguirRutina(e, m);
    expect(resumen).toMatchObject({ desde: 2, parada: 'mes' });
    expect(resumen.semanas).toBe(resumen.hasta - 1);
    expect(tocaCierreDeMes(resumen.hasta, m.reglas)).toBe(true);
    expect(estado.ronda).toBe(resumen.hasta + 1);
  });

  it('la primera semana entra el sueldo del mes anterior, y un mes sin sorpresas no deja en sobregiro', () => {
    const m = tranquilo();
    let e = enRutina(m, 'sueldo');
    expect(e.registro.pesos.filter((x) => x.concepto === 'Sueldo del mes anterior')).toEqual([{ ronda: 1, concepto: 'Sueldo del mes anterior', monto: e.finanzas.sueldo }]);
    while (e.ronda <= 26 && !e.fin) {
      expect(e.finanzas.pesos).toBeGreaterThanOrEqual(0);
      e = seguirRutina(e, m, {}, true).estado;
    }
  });

  it('una noche larga se absorbe; sostenerla todo el mes baja la salud al cerrarlo', () => {
    const r = tranquilo().reglas;
    const cierre = (deficit: number) => {
      const b = nuevaPartida(perfilEjemplo(), 'sueno', tranquilo());
      b.mesEnCurso = { semanas: 4, descanso: 4 * r.horas.descansoMin, deficit };
      const antes = b.vars.salud;
      efectosDelMes(b, r);
      return antes - b.vars.salud;
    };
    expect(cierre(r.horas.sobreLibrePorSalud * 2)).toBe(0); // unas horas en una sola semana
    expect(cierre(r.horas.sobreLibrePorSalud * 4)).toBe(1); // en promedio, cada semana
    expect(cierre(r.horas.sobreLibrePorSalud * 8)).toBe(2);
  });

  it('el imprevisto de un trimestre se reparte entre las semanas con situación', () => {
    const r = mundoPorDefecto().reglas;
    expect(r.riesgo.repartirEn).toBe(4);
    expect(repartirRiesgo(10, r)).toBe(3);
    expect(repartirRiesgo(25, r)).toBe(7);
    expect(repartirRiesgo(0, r)).toBe(0);
  });

  it('con «semana a semana» juega una sola', () => {
    const m = tranquilo();
    const { resumen } = seguirRutina(enRutina(m), m, {}, true);
    expect(resumen).toEqual({ semanas: 1, desde: 2, hasta: 2, parada: 'semana' });
  });

  it('se detiene en cuanto una semana trae una situación', () => {
    const m = tranquilo();
    const e = enRutina(m);
    const siempre = mundo();
    const { estado, resumen } = seguirRutina(e, siempre);
    expect(resumen.semanas).toBe(1);
    expect(resumen.parada).toBe('situacion');
    expect(estado.situacion).not.toBeNull();
  });

  it('se detiene si una variable crítica entra en alerta', () => {
    const m = tranquilo();
    const e = enRutina(m);
    // Seis horas sacadas del sueño cada semana: al cerrar el mes, salud −1 o más.
    e.plan = { ...e.plan, produccion: e.plan.produccion + descanso(e, m.reglas) + 6 };
    const { estado, resumen } = seguirRutina({ ...e, vars: { ...e.vars, salud: m.reglas.alertas.amarilla + 1 } }, m);
    expect(resumen.parada).toBe('alerta');
    expect(estado.vars.salud).toBeLessThanOrEqual(m.reglas.alertas.amarilla);
  });

  it('no modifica el estado recibido y la partida se reconstruye igual', () => {
    const m = tranquilo();
    const e = enRutina(m, 'igual');
    const copia = structuredClone(e);
    const { estado } = seguirRutina(e, m);
    expect(e).toEqual(copia);
    expect(estado.jugadas.at(-1)!.opcion).toBe(SEGUIR);
    expect(reconstruir(perfilEjemplo(), 'igual', estado.jugadas, m)).toEqual(estado);
  });
});
