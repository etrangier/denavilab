import { describe, expect, it } from 'vitest';
import { cargarSnapshot, importarPartida, reconstruirImportada, zSnapshot } from '../motor/importar.ts';
import { PAUSA, jugar } from '../motor/partida.ts';
import { periodoDeRonda } from '../motor/calendario.ts';
import type { Estado } from '../motor/tipos.ts';
import { mundo, perfilEjemplo } from './ayuda.ts';

const m = mundo();
const r = m.reglas;
const snap = cargarSnapshot(new URL('./datos/snapshot_inventado.json', import.meta.url));
const importada = (): Estado => importarPartida(perfilEjemplo(), snap, 'importada', m);

describe('importador de una partida a mano', () => {
  it('rechaza un snapshot que no se declara ficticio', () => {
    expect(zSnapshot.safeParse({ ...snap, ficticio: false }).success).toBe(false);
  });

  it('el trimestre 20 del snapshot cerró en la semana 260: sigue en la 261, con su situación preparada', () => {
    const e = importada();
    expect(e.ronda).toBe(13 * 20 + 1);
    expect(e.situacion).not.toBeNull();
    expect(e.fin).toBeNull();
    expect(periodoDeRonda(e.ronda, r).texto).toContain('2031');
  });

  it('trae variables, habilidades, cantidades y pesos; la caja sale de los pesos', () => {
    const e = importada();
    expect(e.vars.motivacion).toBe(8);
    expect(e.vars.contactos).toBe(7);
    expect(e.habilidades.produccion).toBe(5.5);
    expect(e.aprendizaje.piso.produccion).toBe(5);
    expect(e.cantidades.oyentes).toBe(1500);
    expect(e.carrera.oyentesMax).toBe(1500);
    expect(e.finanzas.pesos).toBe(3000000);
    expect(e.finanzas.sueldo).toBe(900000);
    expect(e.finanzas.deudas[0]!.tasaSinVerificar).toBe(true);
  });

  it('los hitos llevan la primera semana de su trimestre y la etapa se calcula con ellos y los umbrales', () => {
    const e = importada();
    expect(e.hitos.nota_en_medio).toBe(13 * 15 - 12);
    expect(e.hitos.colaborador).toBe(0);
    expect('oyentes_1000' in e.hitos).toBe(true);
    expect('canciones_publicadas_5' in e.hitos).toBe(true);
    expect(e.etapa).toBe(1); // Maquetas cumplida; Escena local pide sus cinco pasos y aquí van cuatro
  });

  it('un hito desconocido es un error', () => {
    expect(() => importarPartida(perfilEjemplo(), { ...snap, hitos: [{ id: 'no_existe' }] }, 's', m)).toThrow(/no_existe/);
  });

  it('tu gente viene del snapshot, no del perfil; la nota entra a su historia', () => {
    const e = importada();
    expect(e.personas.map((p) => p.id)).toEqual(['ana', 'beto', 'cata']);
    expect(e.personas.find((p) => p.id === 'beto')!.historia[0]!.texto).toBe('Una cena pendiente');
    expect(e.personas.find((p) => p.id === 'cata')!.estado).toBe('cerrado');
    expect(e.plan.cuidar).not.toContain('cata');
    expect(e.personas.every((p) => p.ultimoContacto === 260)).toBe(true);
  });

  it('quien te espera: postergaciones, mensajes sin responder e invitación pendiente', () => {
    const e = importada();
    const beto = e.personas.find((p) => p.id === 'beto')!;
    expect(beto).toMatchObject({ postergaciones: 6, postergacionesTotal: 6, sinResponder: 2 });
    expect(beto.espera).toMatchObject({ tipo: 'invitacion', texto: 'La cena con Beto' });
  });

  it('dirección musical, fuentes y rescates usados', () => {
    const e = importada();
    expect(e.direccion.estilos.find((x) => x.nombre === 'Ambient con voz')!.tuyo).toBe(false);
    expect(e.direccion.rumbo).toBe('Ambient con voces');
    expect(e.carrera.fuentes[0]).toMatchObject({ id: 'taller_inventado', desde: 260, restantes: 6, meses: 6 }); // 2 trimestres = 6 meses
    expect(e.cuerda.usos.reputacion).toBe(1);
  });

  it('las ventanas de convocatorias que dejaste cerrar (para "avisar a tiempo")', () => {
    expect(importada().carrera.ventanasPerdidas).toBe(2);
  });

  it('la historia entra como eventos: tramos desconocidos, tiradas y renovaciones en su semana', () => {
    const e = importada();
    const ev = e.registro.eventos;
    expect(ev.some((x) => x.tipo === 'historia' && x.texto.includes('1 a 5'))).toBe(true);
    expect(ev.some((x) => x.ronda === 13 * 6 - 12 && x.texto.includes('dado 40 contra 55'))).toBe(true);
    const ren = ev.filter((x) => x.tipo === 'renovacion');
    expect(ren.map((x) => x.ronda)).toEqual([52, 104]); // se tiran al cierre de noviembre de 2027 y 2028, como en el juego
    expect(e.importado).toMatchObject({ ronda: 260, sinVerificar: ['cantidades.cancionesPublicadas', 'vars.trabajo'] });
    expect(e.registro.tiradas.every((t) => t.ronda === 261)).toBe(true); // solo la elección de la situación nueva
  });

  it('snapshot + semilla + jugadas reproduce la misma partida', () => {
    let e = importada();
    const jugadas = [];
    for (let i = 0; i < 6 && !e.fin; i++) {
      const j = i % 2 === 0 ? { opcion: PAUSA, inversion: 0 } : { opcion: e.situacion!.opciones[0]!.id, inversion: 0 };
      jugadas.push(j);
      e = jugar(e, j, m);
    }
    expect(reconstruirImportada(perfilEjemplo(), snap, 'importada', jugadas, m)).toEqual(e);
  });
});
