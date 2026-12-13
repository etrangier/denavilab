import { describe, expect, it } from 'vitest';
import { buscarEstilo, evolucionar, identidad, modificadoresDeEstilo, principal } from '../motor/direccion.ts';
import { epilogo } from '../motor/epilogo.ts';
import { horasDeLaSemana } from '../motor/horas.ts';
import { cerrarPartida, jugar, nuevaPartida, prepararRonda } from '../motor/partida.ts';
import type { Estado, Estilo } from '../motor/tipos.ts';
import { dadosFijos, estadoCon, mundo, opcion, perfilEjemplo } from './ayuda.ts';

const m = mundo();
const r = m.reglas;
// Perfil de ejemplo: Electrónica 8, Synth pop 7, Indie 6, Ambient 5.
const nueva = (): Estado => structuredClone(nuevaPartida(perfilEjemplo(), 'direccion', m));
const af = (e: Estado, nombre: string) => buscarEstilo(e.direccion, nombre)?.afinidad;
const estilos = (xs: [string, number][]): Estilo[] => xs.map(([nombre, afinidad]) => ({ nombre, afinidad, desde: 0, ultima: 0, tuyo: true }));

describe('qué mueve la afinidad', () => {
  it('cada canción terminada sube 0,5 el estilo en que produces (por defecto, el principal)', () => {
    const b = nueva();
    evolucionar(b, 2, r);
    expect(af(b, 'Electrónica')).toBe(9);
  });

  it('producir en un estilo que no tenías lo trae a tu música en exploración', () => {
    const b = nueva();
    b.plan = { ...b.plan, estiloProduccion: 'French touch' };
    evolucionar(b, 1, r);
    const ft = buscarEstilo(b.direccion, 'french touch')!;
    expect(ft.afinidad).toBe(r.direccion.afinidadNuevo + 0.5);
    expect(ft.tuyo).toBe(false);
    expect(b.registro.eventos.some((x) => x.id === 'nuevo_estilo')).toBe(true);
  });

  it('escuchar con atención: cada 10 horas acumuladas semana a semana, +0,25 a ese estilo, y enseña teoría a la mitad', () => {
    const b = nueva();
    b.plan = { ...b.plan, escucha: { horas: 3, estilo: 'Ambient' } };
    for (let i = 0; i < 4; i++) evolucionar(b, 0, r);
    expect(af(b, 'Ambient')).toBe(5.25); // 12 horas → 1 paso
    expect(b.direccion.restoEscucha).toBe(2);
    expect(horasDeLaSemana(b, r).teoria).toBe(1.5);
  });

  it('elegir una opción con estilo le suma 0,25', () => {
    const mm = { ...mundo(), d100: dadosFijos([40, 100]) };
    const e = estadoCon(mm, {}, {
      situacion: { id: 'p', persona: { nombre: 'P', rol: 't' }, texto: 'p', opciones: [opcion({ id: 'a', estilo: 'Cumbia' })] },
    });
    const d = jugar(e, { opcion: 'a', inversion: 0 }, mm);
    expect(af(d, 'Cumbia')).toBe(r.direccion.afinidadNuevo + 0.25);
  });

  it('un estilo que no tocas en 52 semanas baja 0,085 al cierre de cada mes, sin bajar de 1', () => {
    const b = nueva();
    b.plan = { ...b.plan, produccion: 0 };
    b.ronda = 47; // cierra octubre de 2027, pero Indie lleva solo 47 semanas sin tocarse
    evolucionar(b, 0, r);
    expect(af(b, 'Indie')).toBe(6);
    b.ronda = 53; // 52 semanas o más, pero no cierra mes
    evolucionar(b, 0, r);
    expect(af(b, 'Indie')).toBe(6);
    b.ronda = 56; // cierra diciembre
    evolucionar(b, 0, r);
    expect(af(b, 'Indie')).toBe(6 - r.direccion.olvidoPorMes);
    buscarEstilo(b.direccion, 'Indie')!.afinidad = 1.05;
    b.ronda = 61;
    evolucionar(b, 0, r);
    expect(af(b, 'Indie')).toBe(1);
  });

  it('un estilo en exploración que llega a 5 pasa a ser tuyo, y se anota', () => {
    const b = nueva();
    b.direccion.estilos.push({ nombre: 'Lo-fi', afinidad: 4.75, desde: 1, ultima: 1, tuyo: false });
    b.plan = { ...b.plan, estiloProduccion: 'Lo-fi' };
    evolucionar(b, 1, r);
    expect(buscarEstilo(b.direccion, 'Lo-fi')!.tuyo).toBe(true);
    expect(b.registro.eventos.some((x) => x.id === 'estilo_tuyo' && x.texto.includes('Lo-fi'))).toBe(true);
  });

  it('si cambia tu estilo principal, queda como evento', () => {
    const b = nueva();
    b.plan = { ...b.plan, estiloProduccion: 'Synth pop' };
    evolucionar(b, 3, r);
    expect(principal(b.direccion)!.nombre).toBe('Synth pop');
    expect(b.registro.eventos.some((x) => x.id === 'principal')).toBe(true);
  });
});

describe('identidad', () => {
  const d = (xs: [string, number][]) => ({ ...nueva().direccion, estilos: estilos(xs) });

  it('clara: principal con 7 o más y como máximo otro estilo con 6', () => {
    expect(identidad(d([['A', 8], ['B', 6], ['C', 4]]), r)).toBe('clara');
    expect(identidad(d([['A', 8], ['B', 6], ['C', 6]]), r)).not.toBe('clara');
  });

  it('versátil: 4 o más estilos con 5 o más', () => {
    expect(identidad(d([['A', 8], ['B', 7], ['C', 6], ['D', 5]]), r)).toBe('versatil');
  });

  it('en búsqueda: ninguna de las dos', () => {
    expect(identidad(d([['A', 6], ['B', 5], ['C', 3]]), r)).toBe('busqueda');
  });
});

describe('situaciones con estilo', () => {
  it('la afinidad modifica la probabilidad: (afinidad − 5) × 1', () => {
    const e = nueva();
    expect(modificadoresDeEstilo(e, { estilo: 'Synth pop' }, r)).toEqual([{ causa: 'Synth pop: cuánto es tuyo (7 de 10)', valor: 2 }]);
    expect(modificadoresDeEstilo(e, { estilo: 'Trap' }, r)[0]!.valor).toBe(-5);
  });

  it('con dirección clara, las opciones de tu estilo principal ganan +3', () => {
    const e = nueva();
    e.direccion.estilos = estilos([['Techno', 8], ['Ambient', 4]]);
    const mods = modificadoresDeEstilo(e, { estilo: 'techno' }, r);
    expect(mods.map((x) => x.valor)).toEqual([3, 3]);
  });

  it('siendo versátil, las opciones versátiles ganan +3', () => {
    const e = nueva(); // 8, 7, 6, 5: versátil
    expect(modificadoresDeEstilo(e, { versatil: true }, r)).toEqual([{ causa: 'Haces de todo: sabes de varios estilos', valor: 3 }]);
  });
});

describe('la edad', () => {
  it('una situación con edad mínima no aparece antes de tiempo', () => {
    const mm = mundo();
    const base = mm.catalogo.situaciones[0]!;
    const cat = { ...mm.catalogo, situaciones: [{ ...base, id: 'mentoria', edadMin: 50 }, { ...base, id: 'otra' }] };
    const m2 = { ...mm, catalogo: cat };
    for (let i = 0; i < 20; i++) {
      expect(nuevaPartida(perfilEjemplo(), `edad-${i}`, m2).situacion!.id).toBe('otra');
    }
    const viejo = structuredClone(perfilEjemplo());
    viejo.persona.edad = 52;
    const vistas = new Set(Array.from({ length: 20 }, (_, i) => prepararRonda(nuevaPartida(viejo, `e-${i}`, m2), m2).situacion!.id));
    expect(vistas.has('mentoria')).toBe(true);
  });

  it('el epílogo elige la pregunta según tu edad', () => {
    const e = cerrarPartida(nueva(), m); // 38 años
    const pregunta = epilogo(e, m).at(-1)!.replace('Para pensar: ', '');
    expect(r.direccion.preguntasPorEdad.menos40).toContain(pregunta);
  });
});

describe('el relato', () => {
  it('cada diciembre, una línea sobre tu año musical, y una foto en el historial', () => {
    const b = nueva();
    b.ronda = 52; // cierra noviembre de 2027: la semana siguiente empieza diciembre
    b.direccion.anio = { 'Electrónica': 2 };
    evolucionar(b, 1, r);
    const linea = b.registro.eventos.find((x) => x.id === 'anio')!;
    expect(linea.texto).toMatch(/terminaste 3 canciones, sobre todo de Electrónica/);
    expect(b.direccion.historial).toHaveLength(2);
    expect(b.direccion.anio).toEqual({});
  });

  it('el epílogo cuenta de dónde partiste y dónde terminas', () => {
    const b = nueva();
    b.direccion.estilos = estilos([['Ambient', 9], ['Instrumental', 8]]);
    const lineas = epilogo(cerrarPartida(b, m), m);
    expect(lineas.some((l) => l.includes('partiste haciendo Electrónica y Synth pop') && l.includes('Ambient y Instrumental'))).toBe(true);
  });
});
