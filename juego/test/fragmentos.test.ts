// Fragmentos de texto y notas por pasaje (DISENO_FRAGMENTOS.md, aprobado por el dueño el 2026-12-07).
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { prepararRonda } from '../motor/partida.ts';
import { citas, conFragmentos, buscadorDe, falta } from '../motor/texto.ts';
import { estadoCon } from './ayuda.ts';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const m = mundoPorDefecto();
const buscar = buscadorDe([{ id: 'cierre', texto: 'Daniela cierra la caja.' }, { id: 'equipo', texto: 'Guardas {en_vivo} en la mochila.' }]);

describe('conFragmentos (§3)', () => {
  it('pega un fragmento citado con {frag:id}', () => {
    expect(conFragmentos('Tocas una hora. {frag:cierre}', buscar)).toBe('Tocas una hora. Daniela cierra la caja.');
    expect(conFragmentos('{frag:cierre} Te vas.', buscar)).toBe('Daniela cierra la caja. Te vas.');
  });
  it('en medio de una frase baja la primera letra; tras punto, signo o comilla, no', () => {
    expect(conFragmentos('Y al final {frag:cierre}', buscar)).toBe('Y al final daniela cierra la caja.');
    expect(conFragmentos('¿Y después? {frag:cierre}', buscar)).toBe('¿Y después? Daniela cierra la caja.');
    expect(conFragmentos('Pasa esto: {frag:cierre}', buscar)).toBe('Pasa esto: Daniela cierra la caja.');
  });
  it('una cita sin fragmento queda visible como ⟨falta id⟩ y el texto sin citas vuelve igual', () => {
    expect(conFragmentos('Hola {frag:nada}', buscar)).toBe(`Hola ${falta('nada')}`);
    const t = 'Sin citas, con {secuenciar}.';
    expect(conFragmentos(t, buscar)).toBe(t);
    expect(citas('a {frag:x} b {frag:y_2}')).toEqual(['x', 'y_2']);
  });
  it('en la situación preparada el fragmento se pega antes que el equipo: un fragmento puede nombrar tu equipo', () => {
    const mundo = { ...m, fragmentos: [{ id: 'equipo', texto: 'Guardas {en_vivo} en la mochila.' }], catalogo: { ...m.catalogo, situaciones: [{
      ...m.catalogo.situaciones[0]!, id: 'prueba_frag', texto: 'Te ofrecen tocar. {frag:equipo}', condiciones: [], etapaMin: 0, etapaMax: 99, meses: [],
      opciones: m.catalogo.situaciones[0]!.opciones.map((o, i) => (i === 0 ? { ...o, texto: 'Vas y {frag:equipo}', consecuencia: '{frag:equipo} Fin.' } : o)),
    }] } };
    const e = estadoCon(mundo, { caja: 6 });
    const situacion = prepararRonda(e, mundo).situacion!;
    expect(situacion.texto).toMatch(/^Te ofrecen tocar\. Guardas tu .+ en la mochila\.$/);
    expect(situacion.texto).not.toContain('{');
    expect(situacion.opciones[0]!.texto).toMatch(/^Vas y guardas tu .+ en la mochila\.$/);
    expect(situacion.opciones[0]!.consecuencia).toMatch(/^Guardas tu .+ en la mochila\. Fin\.$/);
  });
});

describe('el catálogo de fragmentos (datos/fragmentos.json)', () => {
  it('carga, tiene los doce de partida y ninguno cita otro', () => {
    expect(m.fragmentos!.map((f) => f.id)).toEqual(['declinas', 'postergas', 'duermes', 'sigues_igual', 'vas_de_publico', 'vuelves_en_micro', 'cierre_cafe', 'escuchas_con_atencion', 'gran_exito_en_vivo', 'fracaso_en_vivo', 'el_ferry', 'fin_de_trimestre']);
    for (const f of m.fragmentos!) { expect(f.nota, f.id).toBeTruthy(); expect(citas(f.texto)).toEqual([]); }
  });
  it('toda cita del catálogo de situaciones tiene fragmento (nada queda como ⟨falta …⟩)', () => {
    const ids = new Set(m.fragmentos!.map((f) => f.id));
    const carpeta = `${RAIZ}datos/situaciones/`;
    let total = 0;
    for (const a of readdirSync(carpeta).filter((f) => f.endsWith('.json'))) {
      for (const s of JSON.parse(readFileSync(carpeta + a, 'utf8')).situaciones as { id: string; texto: string; opciones: { id: string; texto: string; consecuencia?: string }[] }[]) {
        const textos = [s.texto, ...s.opciones.flatMap((o) => [o.texto, o.consecuencia ?? ''])];
        for (const t of textos) for (const c of citas(t)) { total++; expect(ids.has(c), `${s.id}: {frag:${c}}`).toBe(true); }
      }
    }
    expect(total).toBeGreaterThan(0); // el catálogo ya usa fragmentos (consecuencias vacías rellenadas, §3)
  });
  it('las siete situaciones de los restoranes llevan nota de autor (§4)', () => {
    const rs = JSON.parse(readFileSync(`${RAIZ}datos/situaciones/restoranes.json`, 'utf8')).situaciones as { id: string; nota?: string }[];
    expect(rs).toHaveLength(7);
    for (const s of rs) expect(s.nota, s.id).toBeTruthy();
  });
});
