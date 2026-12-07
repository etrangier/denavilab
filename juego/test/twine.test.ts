// Twine como fuente de textos (twine/README.md): exportar y volver a importar no cambia nada, y el lector de
// twee entiende los pasajes que el compilador y el juego usan.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { leerTwee } from '../twine/twee.ts';
import { leerSituaciones } from '../twine/twee_a_situaciones.ts';
import { leerEscena } from '../twine/twee_a_escenas.ts';
import { leerLugar } from '../twine/twee_a_lugares.ts';

const RAIZ = join(import.meta.dirname, '..');
const corre = (script: string) => execFileSync(process.execPath, [join(RAIZ, 'twine', script)], { encoding: 'utf8' });

describe('twee', () => {
  it('lee cabeceras con etiquetas y metadatos', () => {
    const p = leerTwee(':: Uno [a b] {"position":"1,2"}\nhola\n\n:: Dos\nchao\n');
    expect(p).toEqual([
      { nombre: 'Uno', etiquetas: ['a', 'b'], texto: 'hola', meta: { position: '1,2' } },
      { nombre: 'Dos', etiquetas: [], texto: 'chao' },
    ]);
  });

  it('exportar e importar situaciones y escenas no cambia nada (ida y vuelta limpia)', () => {
    corre('situaciones_a_twee.ts');
    corre('escenas_a_twee.ts');
    corre('lugares_a_twee.ts');
    expect(corre('twee_a_situaciones.ts').trim()).toBe('sin cambios');
    expect(corre('twee_a_escenas.ts').trim()).toBe('sin cambios');
    expect(corre('twee_a_lugares.ts').trim()).toBe('sin cambios');
  });

  it('los pasajes del juego tienen la forma que lee el puente de SugarCube', () => {
    const twee = readFileSync(join(RAIZ, 'twine/denavi-prototipo/src/situaciones.twee'), 'utf8');
    const lector = leerSituaciones(twee);
    const s = lector.situacion('microfono_abierto')!;
    expect(s.texto.length).toBeGreaterThan(20);
    expect(s.texto).not.toContain('/*');
    expect(s.escena).toMatch(/^escena_\d\d$/); // cada situación tiene su escena (fase 2, tanda de arte)
    const pasajes = leerTwee(twee).filter((p) => p.etiquetas.includes('opcion'));
    expect(pasajes.length).toBe(400);
    const esc = leerEscena(leerTwee(readFileSync(join(RAIZ, 'twine/denavi-prototipo/src/escenas.twee'), 'utf8')).find((p) => p.nombre === 'pieza')!.texto);
    expect(esc.campos.imagen).toBe('arte/previsualizacion/img/pieza-sentado.gif');
    const juego = leerTwee(readFileSync(join(RAIZ, 'twine/denavi-prototipo/src/juego.twee'), 'utf8'));
    expect(juego.map((p) => p.nombre)).toEqual(expect.arrayContaining(['StoryTitle', 'StoryData', 'Inicio', 'Ronda', 'Resultado', 'Semana', 'Fin']));
    expect(juego.find((p) => p.etiquetas.includes('script'))!.texto).toContain("Macro.add('denavi'");
    const lugares = leerTwee(readFileSync(join(RAIZ, 'twine/denavi-prototipo/src/lugares.twee'), 'utf8')).filter((p) => p.etiquetas.includes('lugar'));
    expect(lugares.length).toBe(10);
    expect(leerLugar(lugares[0]!.texto).nombre).toBe('una tienda de vinilos en Punta Arenas');
  });
});

describe('estructura para editar en la app de Twine (colores, etiquetas, grafo, plantillas)', () => {
  const src = (n: string) => readFileSync(join(RAIZ, 'twine', 'denavi-prototipo', 'src', n), 'utf8');

  it('StoryData trae los colores de las seis familias de etiquetas', () => {
    const data = leerTwee(src('juego.twee')).find((p) => p.nombre === 'StoryData')!;
    expect(JSON.parse(data.texto)['tag-colors']).toEqual({ situacion: 'green', opcion: 'blue', escena: 'purple', lugar: 'yellow', hub: 'orange', plantilla: 'red' });
  });

  it('cada situación y cada opción llevan catálogo, etapa y escena tipo; cada escena, su tipo corto', () => {
    const sits = leerTwee(src('situaciones.twee'));
    const catalogos = ['provisional', 'escalera', 'etapas', 'momentos', 'restoranes'];
    for (const p of sits.filter((x) => x.etiquetas.includes('situacion') || x.etiquetas.includes('opcion'))) {
      expect(p.etiquetas.filter((e) => catalogos.includes(e)), p.nombre).toHaveLength(1);
      expect(p.etiquetas.some((e) => e.startsWith('etapa-') || e === 'toda-etapa'), p.nombre).toBe(true);
      expect(p.etiquetas.filter((e) => e.startsWith('tipo-')), p.nombre).toHaveLength(1);
    }
    const sit = sits.find((p) => p.nombre === 'bar_viernes')!;
    expect(sit.etiquetas).toEqual(['situacion', 'escalera', 'etapa-escena-local', 'etapa-circuito', 'etapa-media-jornada', 'etapa-vivir', 'tipo-en-vivo']);
    expect(sits.find((p) => p.nombre === 'noche_de_discos')!.etiquetas).toContain('toda-etapa');
    for (const p of leerTwee(src('escenas.twee')).filter((x) => x.etiquetas.includes('escena'))) expect(p.etiquetas.filter((e) => e.startsWith('tipo-')), p.nombre).toHaveLength(1);
    // Índices por tipo y por etapa, con todas las situaciones.
    const porTipo = sits.find((p) => p.nombre === 'Por tipo')!.texto;
    const porEtapa = sits.find((p) => p.nombre === 'Por etapa')!.texto;
    for (const p of sits.filter((x) => x.etiquetas.includes('situacion'))) { expect(porTipo).toContain(`[[${p.nombre}]]`); expect(porEtapa).toContain(`[[${p.nombre}]]`); }
  });

  it('las plantillas (tres situaciones con sus cuatro opciones) no son situaciones del juego y vuelven a situaciones.twee', async () => {
    const { destino } = await import('../twine/partir_twee.ts');
    const plantillas = leerTwee(src('situaciones.twee')).filter((p) => p.etiquetas.includes('plantilla'));
    expect(plantillas.filter((p) => !p.nombre.includes('/')).map((p) => p.nombre)).toEqual(['plantilla_en_vivo', 'plantilla_persona', 'plantilla_momento']);
    expect(plantillas.filter((p) => p.nombre.includes('/'))).toHaveLength(12);
    for (const p of plantillas) { expect(p.etiquetas).not.toContain('situacion'); expect(p.etiquetas).not.toContain('opcion'); expect(destino(p)).toBe('situaciones.twee'); }
    expect(destino({ nombre: 'Plantillas', etiquetas: ['hub'], texto: '' })).toBe('situaciones.twee');
  });

  it('el twee juntado ordena el grafo por familias: catálogos en columnas con las opciones a la derecha, escenas aparte', async () => {
    const { juntar } = await import('../twine/juntar_twee.ts');
    const { PASO } = await import('../twine/posiciones.ts');
    const ps = leerTwee(juntar());
    const xy = (n: string) => (ps.find((p) => p.nombre === n)!.meta!.position as string).split(',').map(Number) as [number, number];
    expect(ps.filter((p) => p.meta?.position).length).toBe(ps.length - 4); // todos menos StoryTitle, StoryData, Estilos y Puente
    const [sx, sy] = xy('microfono_abierto');
    expect(xy('microfono_abierto/tocar_pista')).toEqual([sx + PASO, sy]);
    expect(xy('microfono_abierto/no_ir')).toEqual([sx + 4 * PASO, sy]);
    expect(xy('bar_viernes')[0]).toBeGreaterThan(sx + 4 * PASO);           // la escalera, en otra columna
    expect(xy('escena_01')[0]).toBeGreaterThan(xy('plantilla_en_vivo')[0]); // las escenas, a la derecha de todo
    expect(xy('Portada')[1]).toBeLessThan(sy);                              // las pantallas y hubs, en la fila de arriba
    expect(new Set(ps.filter((p) => p.meta?.position).map((p) => p.meta!.position)).size).toBe(ps.length - 4); // sin cajas encimadas
  });
});

describe('twee único para la app de Twine', () => {
  it('juntar y partir devuelve los mismos archivos de src/, aunque Twine agregue posiciones y renombre el guion', async () => {
    const { juntar, ORDEN } = await import('../twine/juntar_twee.ts');
    const { partir } = await import('../twine/partir_twee.ts');
    const juntado = juntar();
    const comoTwine = juntado
      .replace(/^:: (\S+ \[(?:situacion|opcion|escena|lugar)[^\]]*\])$/gm, ':: $1 {"position":"100,200","size":"100,100"}')
      .replace(/^:: Puente \[script\]$/m, ':: Story JavaScript [script]')
      .replace(/^:: Estilos \[stylesheet\]$/m, ':: Story Stylesheet [stylesheet]');
    const partes = partir(comoTwine);
    expect([...partes.keys()].sort()).toEqual([...ORDEN].sort());
    for (const nombre of ORDEN) {
      const original = readFileSync(join(RAIZ, 'twine', 'denavi-prototipo', 'src', nombre), 'utf8');
      expect(partes.get(nombre)!.replace(/\n+$/, '')).toBe(original.replace(/\n+$/, ''));
    }
  });
});
