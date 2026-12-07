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
    expect(pasajes.length).toBe(368);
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
