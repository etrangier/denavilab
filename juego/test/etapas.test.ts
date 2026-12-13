// Fase 2, tanda 1 (DISENO_PUBLICO.md §13): situaciones por etapa con condiciones, y personas con arco.
import { describe, expect, it } from 'vitest';
import { rondaConFecha } from '../motor/calendario.ts';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { cumpleCondiciones, nuevaPartida } from '../motor/partida.ts';
import { estadoCon, mundo, perfilEjemplo } from './ayuda.ts';

const m = mundoPorDefecto();
const r = m.reglas;
const s = (id: string) => m.catalogo.situaciones.find((x) => x.id === id)!;
const TANDA_1 = [
  'hugo_caja', 'comentario_lejano', 'vecino_ruido', 'nota_medio', 'francisca_arreglo', 'rodrigo_mezcla',
  'matias_festival_cerveza', 'carolina_estreno', 'hugo_cierra', 'valentina_podcast',
];
const TANDA_2 = [
  'hugo_sesion', 'rodrigo_estudio_cierra', 'francisca_disco', 'matias_jingle', 'ignacio_despedida', 'carolina_serie',
  'valentina_critica', 'agencia_management', 'derechos_autor', 'taller_produccion',
];
const TANDA_3 = [
  'tema_que_no_terminas', 'jam_garage', 'tutorial_nocturno', 'nombre_artistico', 'telonear_banda_nacional', 'matrimonio_dj',
  'sala_ensayo_colectivo', 'video_que_se_comparte', 'fonda_fiestas_patrias', 'musico_mayor',
];
const TANDA_4 = [
  'vinilo_corto', 'festival_nacional', 'remix_para_otro', 'nicolas_manager', 'prensa_nacional', 'lanzamiento_en_vivo',
  'distribuidora_digital', 'intercambio_fechas', 'manos_cansadas', 'sello_mediano',
];
const TODAS = [...TANDA_1, ...TANDA_2, ...TANDA_3, ...TANDA_4];
const hitos = new Set(m.reglas.hitos.map((h) => h.id));

describe('tanda 1 de la fase 2', () => {
  it('las cuarenta situaciones están en el catálogo, con cuatro opciones que declaran su oficio y hitos que existen', () => {
    for (const id of TODAS) {
      const x = s(id);
      expect(x, id).toBeDefined();
      expect(x.opciones, id).toHaveLength(4);
      for (const o of x.opciones) {
        expect(Object.hasOwn(o, 'habilidad'), `${id}/${o.id}`).toBe(true);
        for (const h of [...o.hitos.alElegir, ...o.hitos.exito]) expect(hitos.has(h), `${id}/${o.id}: hito ${h}`).toBe(true);
      }
    }
  });

  it('cada situación nueva tiene etapa acotada o una condición: el catálogo cambia con la vida', () => {
    for (const id of TODAS) {
      const x = s(id);
      const acotada = x.etapaMin > 0 || x.etapaMax < 99 || x.condiciones.length > 0;
      expect(acotada, id).toBe(true);
    }
    const exclusivas = (etapa: number) => m.catalogo.situaciones.filter((x) => x.etapaMin === etapa).length;
    expect(exclusivas(0)).toBeGreaterThanOrEqual(5);
    expect(exclusivas(1)).toBeGreaterThanOrEqual(8);
    expect(exclusivas(2)).toBeGreaterThanOrEqual(6);
    expect(exclusivas(3)).toBeGreaterThanOrEqual(7);
  });

  // Tanda 3 (§13c): Maquetas y Escena local con al menos 12 situaciones exclusivas cada una (meta de §5).
  it('Maquetas y Escena local tienen al menos 12 situaciones exclusivas cada una, y la fonda solo sale en septiembre', () => {
    const todas = m.catalogo.situaciones;
    expect(todas.filter((x) => x.etapaMin === 0 && x.etapaMax <= 1).length).toBeGreaterThanOrEqual(12);
    expect(todas.filter((x) => x.etapaMin === 1 && x.etapaMax <= 2).length).toBeGreaterThanOrEqual(12);
    const fonda = s('fonda_fiestas_patrias');
    expect(fonda.meses).toEqual([9]);
    const e = { ...estadoCon(mundo()), etapa: 1 };
    expect(cumpleCondiciones(fonda, { ...e, ronda: 1 }, m.reglas)).toBe(false); // diciembre
    expect(cumpleCondiciones(fonda, { ...e, ronda: rondaConFecha(2027, 9, 13, r) }, m.reglas)).toBe(true); // una semana de septiembre
    expect(cumpleCondiciones(fonda, { ...e, ronda: rondaConFecha(2027, 10, 11, r) }, m.reglas)).toBe(false); // octubre
  });

  // Tanda 4 (§13c): Circuito con al menos 12 exclusivas; lo grande pide reputación; Nicolás vuelve como manager.
  it('Circuito tiene al menos 12 situaciones exclusivas; el sello y el festival piden reputación', () => {
    expect(m.catalogo.situaciones.filter((x) => x.etapaMin === 2 && x.etapaMax <= 3).length).toBeGreaterThanOrEqual(12);
    expect(s('sello_mediano').condiciones).toEqual([{ variable: 'reputacion', min: 5 }]);
    expect(s('festival_nacional').condiciones).toEqual([{ variable: 'reputacion', min: 4 }]);
    expect(s('sello_mediano').opciones.filter((o) => o.hitos.exito.includes('lanzamiento_con_sello'))).toHaveLength(2);
    expect(s('carrete').persona.id).toBe('nicolas');
    expect(s('nicolas_manager').persona.nombre).toBe(s('carrete').persona.nombre);
    expect(s('manos_cansadas').repetible).toBe(true);
  });

  // Tanda 2 (§13c): cada arco cierra con tres situaciones y el cierre pide haber conocido a la persona.
  it('los siete arcos tienen al menos tres situaciones y su cierre pide a la persona en tu red', () => {
    const cierres: Record<string, string> = {
      rodrigo: 'rodrigo_estudio_cierra', francisca: 'francisca_disco', matias: 'matias_jingle', carolina: 'carolina_serie',
      valentina: 'valentina_critica', hugo: 'hugo_cierra', ignacio: 'ignacio_despedida',
    };
    for (const [id, cierre] of Object.entries(cierres)) {
      expect(m.catalogo.situaciones.filter((x) => x.persona.id === id).length, id).toBeGreaterThanOrEqual(3);
      const c = s(cierre);
      expect(c.condiciones.some((k) => k.persona === id && k.min !== undefined), cierre).toBe(true);
      const base = estadoCon(mundo());
      const e = { ...base, etapa: 3, personas: base.personas.filter((p) => p.id !== id) }; // el perfil de ejemplo ya trae a Matías
      expect(cumpleCondiciones(c, e, m.reglas), `${cierre} sin conocerla`).toBe(false);
    }
  });

  it('Media jornada trae fuentes de ingreso propias: derechos, taller, serie', () => {
    const fuentes = TANDA_2.flatMap((id) => s(id).opciones.map((o) => o.fuente?.id).filter(Boolean));
    expect(fuentes).toEqual(expect.arrayContaining(['derechos', 'taller', 'serie', 'programador_bar']));
    for (const id of ['agencia_management', 'derechos_autor', 'taller_produccion']) expect(s(id).etapaMin, id).toBe(3);
    expect(s('agencia_management').condiciones).toEqual([{ variable: 'contactos', min: 5 }]);
  });

  it('las situaciones de Maquetas aparecen al empezar y las de Circuito no', () => {
    const e = nuevaPartida(perfilEjemplo(), 'etapas', m);
    expect(cumpleCondiciones(s('hugo_caja'), e, m.reglas)).toBe(true);
    expect(cumpleCondiciones(s('comentario_lejano'), e, m.reglas)).toBe(true);
    expect(cumpleCondiciones(s('carolina_estreno'), e, m.reglas)).toBe(false);
    expect(cumpleCondiciones(s('valentina_podcast'), e, m.reglas)).toBe(false);
    // En Circuito, lo exclusivo de Maquetas ya no sale.
    const c = { ...e, etapa: 2 };
    expect(cumpleCondiciones(s('comentario_lejano'), c, m.reglas)).toBe(false);
    expect(cumpleCondiciones(s('valentina_podcast'), c, m.reglas)).toBe(true);
  });

  it('la nota en un medio pide reputación 1 y marca el hito solo si sale bien', () => {
    const x = s('nota_medio');
    expect(x.condiciones).toEqual([{ variable: 'reputacion', min: 1 }]);
    expect(x.opciones.filter((o) => o.hitos.exito.includes('nota_en_medio'))).toHaveLength(3);
    expect(x.opciones.find((o) => o.id === 'no')!.hitos.exito).toEqual([]);
    // La primera crítica externa cuenta si la tomas, no si cierras la pestaña.
    const c = s('comentario_lejano');
    expect(c.opciones.filter((o) => o.hitos.alElegir.includes('critica_externa'))).toHaveLength(3);
    expect(c.opciones.find((o) => o.id === 'cerrar')!.hitos.alElegir).toEqual([]);
  });

  it('los arcos: una misma persona con el mismo id y nombre en todas sus situaciones, y la condición de vínculo pide haberla conocido', () => {
    const porId = new Map<string, Set<string>>();
    for (const x of m.catalogo.situaciones) if (x.persona.id) porId.set(x.persona.id, (porId.get(x.persona.id) ?? new Set()).add(x.persona.nombre));
    for (const id of ['rodrigo', 'francisca', 'matias', 'carolina', 'valentina', 'hugo', 'ignacio']) {
      expect(porId.get(id)?.size, id).toBe(1);
      const veces = m.catalogo.situaciones.filter((x) => x.persona.id === id).length;
      expect(veces, id).toBeGreaterThanOrEqual(2);
    }
    // El amigo del carrete ya no se llama como el productor.
    expect(s('carrete').persona.nombre).not.toBe(s('productor_opinion').persona.nombre);
    const e = { ...estadoCon(mundo()), etapa: 2 };
    expect(cumpleCondiciones(s('hugo_cierra'), e, m.reglas)).toBe(false); // Hugo no está en tu red: el cierre del arco no llega sin haberlo conocido
    const conHugo = { ...e, personas: [...e.personas, { ...e.personas[0]!, id: 'hugo', nombre: 'Hugo Ampuero', vinculo: 2, estado: 'abierto' as const }] };
    expect(cumpleCondiciones(s('hugo_cierra'), conHugo, m.reglas)).toBe(false);
    const cercano = { ...e, personas: [...e.personas, { ...e.personas[0]!, id: 'hugo', nombre: 'Hugo Ampuero', vinculo: 6, estado: 'abierto' as const }] };
    expect(cumpleCondiciones(s('hugo_cierra'), cercano, m.reglas)).toBe(true);
  });

  it('quien no es persona (internet, el edificio) no entra a tu red; Hugo y Valentina sí pueden', () => {
    expect(s('comentario_lejano').persona.institucion).toBe(true);
    expect(s('vecino_ruido').persona.institucion).toBe(true);
    expect(s('hugo_caja').persona.institucion).toBeUndefined();
    expect(s('nota_medio').persona.institucion).toBeUndefined();
  });
});
