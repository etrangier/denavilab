// DISENO_PUBLICO.md fase 1: el juego para cualquiera (como prototipo en Twine).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { zPerfil } from '../config/perfil.ts';
import { nuevaPartida } from '../motor/partida.ts';
import { mundoPorDefecto } from '../motor/cargar.ts';
import { leerTwee } from '../twine/twee.ts';

const RAIZ = join(import.meta.dirname, '..');
const ARQ = join(RAIZ, 'config/perfiles/arquetipos');
const arquetipos = readdirSync(ARQ).filter((f) => f.endsWith('.json')).sort();

describe('arquetipos de inicio (§3)', () => {
  it('hay cuatro (tres en reserva y el protagonista único), válidos contra el esquema del perfil, cada uno con nombre y descripción, y sin carrera previa', () => {
    expect(arquetipos).toEqual(['con_plata.json', 'con_tiempo.json', 'protagonista.json', 'volver.json']);
    for (const f of arquetipos) {
      const json = JSON.parse(readFileSync(join(ARQ, f), 'utf8'));
      expect(json._arquetipo.nombre.length).toBeGreaterThan(3);
      expect(json._arquetipo.descripcion.length).toBeGreaterThan(20);
      const p = zPerfil.parse(json);
      expect(p.musica.publicaciones).toEqual([]);
      const e = nuevaPartida(p, 'prueba', mundoPorDefecto());
      expect(e.cantidades.oyentes).toBe(0);
      expect(Object.keys(e.hitos)).toEqual([]);
    }
  });
  it('los tres de reserva parten distinto en tiempo libre y plata (son elecciones de verdad)', () => {
    const m = mundoPorDefecto();
    const reserva = arquetipos.filter((f) => f !== 'protagonista.json');
    const horas = reserva.map((f) => nuevaPartida(zPerfil.parse(JSON.parse(readFileSync(join(ARQ, f), 'utf8'))), 'p', m)).map((e) => [e.vars.trabajo, e.finanzas.pesos]);
    expect(new Set(horas.map((x) => x[0])).size).toBe(3);
    expect(new Set(horas.map((x) => x[1])).size).toBe(3);
  });
  it('el protagonista único (§14): hombre de 40, sin hijos, trabajo estable, endeudado y sabe poco o nada', () => {
    const p = zPerfil.parse(JSON.parse(readFileSync(join(ARQ, 'protagonista.json'), 'utf8')));
    expect(p.persona.edad).toBe(40);
    expect(p.persona.hijos).toBe(0);
    expect(p.trabajo.tipoContrato).toBe('indefinido');
    expect(p.trabajo.cargo).toMatch(/profesor de Historia/i);   // §13k: «Sí, profesor» (dueño, 2026-12-06)
    expect(p.finanzas.deuda).toBeGreaterThan(p.trabajo.ingresoMensual * 6);
    expect(Math.max(...Object.values(p.musica.conocimiento))).toBeLessThanOrEqual(1);
  });
});

describe('prototipo en Twine (§3, §6, §7)', () => {
  const juego = readFileSync(join(RAIZ, 'twine/denavi-prototipo/src/juego.twee'), 'utf8');
  const script = leerTwee(juego).find((p) => p.etiquetas.includes('script'))!.texto;
  it('la pantalla de inicio elige arquetipo y DenaviLab es opcional, oculto por defecto', () => {
    expect(script).toContain("D.arquetipos()");
    expect(script).toContain("if (State.variables.denavilab) item('Maquetas'");
  });
  it('la fuente va empaquetada con su licencia y el juego no carga nada de la red', () => {
    for (const f of ['lato-400.woff2', 'lato-700.woff2', 'lato-400-italic.woff2', 'OFL.txt', 'pixelify-sans.ttf', 'OFL-pixelify-sans.txt']) expect(existsSync(join(RAIZ, 'twine/fuentes', f))).toBe(true);
    expect(juego).not.toMatch(/https?:\/\/fonts\./);
    expect(leerTwee(juego).some((p) => p.nombre === 'Créditos' && /BSD-2|Open Font License/.test(p.texto))).toBe(true);
  });
});

describe('textos sin referencias reconocibles (§4)', () => {
  it('ninguna situación menciona el instituto del dueño ni instituciones reales', () => {
    const textos = ['provisional', 'escalera'].map((f) => readFileSync(join(RAIZ, `datos/situaciones/${f}.json`), 'utf8')).join('\n');
    expect(textos).not.toMatch(/del instituto|Corporación Cultural de Magallanes|CFT/);
  });
});

describe('situaciones del trabajo: transversales y acotadas (DISENO_PUBLICO.md §4b)', () => {
  const TRABAJO = ['acreditacion', 'mostrar_tema', 'aniversario_instituto'];
  const situaciones = ['provisional', 'escalera'].flatMap((f) => JSON.parse(readFileSync(join(RAIZ, `datos/situaciones/${f}.json`), 'utf8')).situaciones as { id: string; texto: string; persona?: { rol: string } }[]);
  it('toda situación del trabajo está en la lista acotada y habla de música', () => {
    const delTrabajo = situaciones.filter((s) => /jefa|jefe|colega|del trabajo|donde trabajas/.test(`${s.persona?.rol ?? ''} ${s.texto}`));
    expect(delTrabajo.map((s) => s.id).sort()).toEqual([...TRABAJO].sort());
    for (const s of delTrabajo) expect(s.texto).toMatch(/tema|música|mezcla|tocar|sonido|produc/);
  });
  it('ninguna situación del trabajo depende de un oficio concreto', () => {
    for (const s of situaciones.filter((x) => TRABAJO.includes(x.id))) expect(s.texto).not.toMatch(/asignatura|acreditaci|alumn|estudiant|oficina|turno|paciente|cliente/);
  });
});

describe('retratos del cuadro de diálogo', () => {
  const retratos = JSON.parse(readFileSync(join(RAIZ, 'arte', 'retratos.json'), 'utf8')) as { retratos: { id: string; imagen: string; personas: string[] }[] };
  it('cada retrato tiene su imagen en el repo y sus personas existen en las situaciones', () => {
    const nombres = new Set<string>();
    for (const f of ['provisional.json', 'escalera.json', 'etapas.json', 'restoranes.json']) {
      const txt = readFileSync(join(RAIZ, 'datos', 'situaciones', f), 'utf8');
      for (const m of txt.matchAll(/"nombre":\s*"([^"]+)"/g)) nombres.add(m[1]!);
    }
    for (const r of retratos.retratos) {
      expect(existsSync(join(RAIZ, r.imagen)), r.imagen).toBe(true);
      for (const p of r.personas) expect(nombres.has(p), p).toBe(true);
    }
  });
  it('los dibujos originales del dueño están junto a los retratos adaptados', () => {
    expect(existsSync(join(RAIZ, 'arte', 'retratos', 'fuente', 'caras-1.png'))).toBe(true);
    expect(existsSync(join(RAIZ, 'arte', 'retratos', 'fuente', 'caras-2.png'))).toBe(true);
  });
});
