import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { abrirEnAseprite, firmaDeMejoras, volverAlOriginal } from '../twine/editor.ts';
import { ajustarEscena, cambiarEscena, cambiarPersona, cambiarTexto, deshacer, JUEGO, renombrar, reparto, textos } from '../twine/editor.ts';
import { esPropio } from '../twine/servir.ts';
import { marcas, textosDeCodigo } from '../twine/textos.ts';

// Una copia de las fuentes (sin motor/cargar.ts ni reparto.py, para no tocar las del repo).
let raiz = '';
const leer = (r: string) => readFileSync(join(raiz, r), 'utf8');
beforeAll(() => {
  raiz = mkdtempSync(join(tmpdir(), 'editor-'));
  for (const r of ['datos', 'config', 'motor', 'consola', 'twine/motor-web', 'twine/denavi-prototipo/src/juego.twee', 'arte/retratos.json', 'arte/reparto.json', 'arte/escenas.json', 'arte/figuras.json']) {
    cpSync(join(JUEGO, r), join(raiz, r), { recursive: true, filter: (o) => !o.endsWith('.local.json') && !o.endsWith('cargar.ts') });
  }
});
afterAll(() => rmSync(raiz, { recursive: true, force: true }));

describe('el editor local (npm run editor)', () => {
  it('encuentra los textos del menú, las instrucciones, los mensajes y las situaciones', () => {
    const t = textos(raiz);
    const hay = (x: string) => t.some((y) => y.texto.includes(x));
    expect(hay('Cómo se juega')).toBe(true);
    expect(hay('Palabras del oficio')).toBe(true);
    expect(hay('Esta semana nada pide decidir: sigue tu plan.')).toBe(true);
    // Los relatos se reescriben: se busca el que esté hoy en el catálogo, no una frase fija.
    const relato = (JSON.parse(leer('datos/situaciones/provisional.json')) as { situaciones: { texto: string }[] }).situaciones[0]!.texto;
    expect(hay(relato.split('. ')[0]!)).toBe(true);
    expect(new Set(t.map((x) => x.grupo)).size).toBeGreaterThanOrEqual(6);
  });

  it('pone primero la intro, sin el código que la rodea', () => {
    const intro = textos(raiz).filter((x) => x.grupo === 'Intro, portada y prólogo');
    expect(textos(raiz)[0]!.grupo).toBe('Intro, portada y prólogo');
    // La frase de la intro la edita el dueño: se toma la que haya en el pasaje Inicio.
    const inicio = /^:: Inicio[^\n]*\n([\s\S]*?)\n:: /m.exec(leer('twine/denavi-prototipo/src/juego.twee'))![1]!;
    const frase = inicio.split('\n').find((l) => l.length > 60 && !/[<>\[]/.test(l))!;
    expect(intro.some((x) => x.texto === frase.trim())).toBe(true);
    // El prólogo también lo edita el dueño: se toma su último párrafo tal como esté.
    const prologo = /<div class="prologo situacion">([\s\S]*?)<\/div>/.exec(leer('twine/denavi-prototipo/src/juego.twee'))![1]!;
    const ultimo = prologo.trim().split('\n\n').at(-1)!.slice(0, 30);
    expect(intro.some((x) => x.texto.includes(ultimo))).toBe(true);
    expect(intro.filter((x) => /<|tres meses/.test(x.texto))).toEqual([]);
  });

  it('no ofrece claves, clases ni comparaciones del código', () => {
    const t = textosDeCodigo("const x = el('div', 'ronda bajo', 'Tu semana'); if (a === 'Modo raro') o['Clave rara'] = 'Se guardó.';", 'a.js').map((y) => y.texto);
    expect(t).toEqual(['Tu semana', 'Se guardó.']);
  });

  it('cambia un texto en su archivo fuente, en todos sus lugares, y se puede deshacer', () => {
    const antes = leer('datos/situaciones/provisional.json');
    const primero = (JSON.parse(antes) as { situaciones: { texto: string }[] }).situaciones[0]!.texto;
    const t = textos(raiz).find((x) => x.texto === primero)!;
    expect(cambiarTexto(raiz, t.texto, 'Hay un cartel en el pasillo. «Comillas» y "otras".')).toBe(t.veces);
    expect(JSON.parse(leer('datos/situaciones/provisional.json')).situaciones.some((s: { texto: string }) => s.texto === 'Hay un cartel en el pasillo. «Comillas» y "otras".')).toBe(true);
    deshacer(raiz);
    expect(leer('datos/situaciones/provisional.json')).toBe(antes);
  });

  it('no deja perder los huecos ni las macros de un texto', () => {
    expect(marcas('Cuesta ${n} y {samplear} <<run 1>>')).toEqual(['${n}', '<<run 1>>', '{samplear}'].sort());
    const t = textos(raiz).find((x) => /\$\{/.test(x.texto))!;
    expect(() => cambiarTexto(raiz, t.texto, 'sin huecos')).toThrow(/conservar/);
  });

  it('renombra a una persona por palabra entera en todo el juego', () => {
    const elige = () => textos(raiz).filter((x) => /(^|\W)Elige/.test(x.texto)).length;
    const n = elige();
    expect(renombrar(raiz, 'Eli', 'Elisa')).toBeGreaterThan(0);
    const r = reparto(raiz);
    expect(r.personas.find((p) => p.nombre === 'Elisa')?.cara).toBe('rizada');
    expect(r.personas.some((p) => p.nombre === 'Eli')).toBe(false);
    expect(elige()).toBe(n);
    deshacer(raiz);
    expect(reparto(raiz).personas.some((p) => p.nombre === 'Eli')).toBe(true);
  });

  it('cambia el rostro, el sprite, el dibujo de una situación y la figura de una escena', () => {
    cambiarPersona(raiz, 'Eli', 'morena', 'rubia');
    expect(reparto(raiz).personas.find((p) => p.nombre === 'Eli')).toMatchObject({ cara: 'morena', sprite: 'rubia', spriteEfectivo: 'rubia' });
    cambiarEscena(raiz, 'aniversario_instituto', 'escena_55');
    expect(reparto(raiz).situaciones.find((s) => s.id === 'aniversario_instituto')?.escena).toBe('escena_55');
    ajustarEscena(raiz, 'escena_55', { x: 40.4, y: 100 });
    expect(reparto(raiz).escenas.find((e) => e.id === 'escena_55')?.ajuste).toEqual({ x: 40, y: 100 });
    expect(() => cambiarEscena(raiz, 'aniversario_instituto', 'escena_999')).toThrow();
    for (let i = 0; i < 3; i++) deshacer(raiz);
    expect(reparto(raiz).personas.find((p) => p.nombre === 'Eli')).toMatchObject({ cara: 'rizada', sprite: '' });
  });

  it('el juego pide la escena con el nombre del sprite, no con el del archivo del rostro', () => {
    const codigo = readFileSync(join(JUEGO, 'twine/denavi-prototipo/src/juego.twee'), 'utf8');
    const literal = /var m = \/(.+?)\/i\.exec\(l\.ruta\)/.exec(codigo)![1]!;
    const { retratos } = JSON.parse(readFileSync(join(JUEGO, 'arte/retratos.json'), 'utf8')) as { retratos: { id: string; imagen: string }[] };
    for (const r of retratos) expect(new RegExp(literal, 'i').exec(r.imagen)?.[1], r.imagen).toBe(r.id);
  });

  it('abre un dibujo para Aseprite en arte/mejorados y vuelve al original sin dejar rastro', () => {
    const emote = readFileSync(join(JUEGO, 'arte/bocetos/vinetas/emotes/pausa.png'));
    const firma = firmaDeMejoras(JUEGO);
    const ruta = abrirEnAseprite(JUEGO, 'emotes', 'pausa', false);
    try {
      expect(ruta.endsWith('arte/mejorados/emotes/pausa.aseprite')).toBe(true);
      expect(firmaDeMejoras(JUEGO)).not.toBe(firma);
      const estado = JSON.parse(execFileSync('python3', ['aseprite.py', '--estado'], { cwd: join(JUEGO, 'arte/bocetos') }).toString()) as { mejorados: unknown[] };
      expect(estado.mejorados).toContainEqual({ tipo: 'emotes', nombre: 'pausa' });
    } finally {
      volverAlOriginal(JUEGO, 'emotes', 'pausa');
    }
    expect(firmaDeMejoras(JUEGO)).toBe(firma);
    expect(readFileSync(join(JUEGO, 'arte/bocetos/vinetas/emotes/pausa.png')).equals(emote)).toBe(true);
  }, 120_000);

  it('no abre nada que no sea un dibujo del juego', () => {
    expect(() => abrirEnAseprite(JUEGO, 'emotes', '../../x', false)).toThrow();
    expect(() => abrirEnAseprite(JUEGO, 'otros', 'pausa', false)).toThrow();
  });

  it('solo atiende pedidos de su propia página, en este computador', () => {
    expect(esPropio('localhost:8765', 'http://localhost:8765', 8765)).toBe(true);
    expect(esPropio('localhost:8765', undefined, 8765)).toBe(true);
    expect(esPropio('localhost:8765', 'https://otro.sitio', 8765)).toBe(false);
    expect(esPropio('192.168.1.5:8765', undefined, 8765)).toBe(false);
  });
});
