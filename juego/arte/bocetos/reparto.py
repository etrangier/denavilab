# El reparto de las escenas: que el sprite de la escena sea el de quien habla (pedido del dueño, 2026-12-13).
# Lee arte/reparto.json, arte/retratos.json y las situaciones; dibuja solo las variantes que hacen falta en
# vinetas/reparto/, las anota en arte/escenas.json y deja en arte/figuras.json a quién dibuja cada escena.
# Uso: python3 reparto.py
import glob
import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw

import iso
import tanda2_iso as t2
import tanda3_iso as t3

AQUI = Path(__file__).parent
ARTE = AQUI.parent
SALIDA = AQUI / 'vinetas' / 'reparto'


def leer(ruta):
    return json.loads(ruta.read_text())


FUNCIONES = {nombre: (fn, 4, None) for nombre, fn in t2.ESCENAS.items()}
FUNCIONES.update({nombre: (v[0], getattr(v[0], 'cuadros', 4), getattr(v[0], 'duraciones', None)) for nombre, v in t3.ESCENAS.items()})

# Las figuras que se pueden elegir: los sprites propios y las personas genéricas (recolores del protagonista).
PROPIOS = sorted(p.name[:-8] for p in (AQUI / 'sprite').glob('*-001.png') if p.name != 'base-001.png')
GENERICOS = sorted(iso.OTROS)


def figuras_de(fn):
    """A quién dibuja una escena, en orden: se anotan las llamadas a persona() que no son el protagonista."""
    vistos, real = [], iso.persona

    def espia(quien='yo', cerrado=False):
        if quien != 'yo':
            vistos.append(quien)
        return real(quien, cerrado)

    modulos = [m for m in (iso, t2, t3) if getattr(m, 'persona', None) is real]
    for m in modulos:
        m.persona = espia
    try:
        fn(0)
    finally:
        for m in modulos:
            m.persona = real
    return list(dict.fromkeys(vistos))


def dibujar(nombre, sprite, ajuste, figuras):
    fn, cuadros, duraciones = FUNCIONES[nombre]
    if 'x' not in ajuste:
        iso.SUSTITUIR[ajuste['reemplaza']] = sprite
    try:
        frames = [fn(f) for f in range(cuadros)]
    finally:
        iso.SUSTITUIR.clear()
    if 'x' in ajuste:
        for f, im in enumerate(frames):
            q = iso.cuadro(f % 4)
            sp = iso.respira(iso.persona(sprite, q['cerrado']), q['bob'])
            x, y = int(ajuste['x']), int(ajuste['y'])
            capa = Image.new('RGBA', im.size, (0, 0, 0, 0))
            ImageDraw.Draw(capa).ellipse([x - 6, y - 2, x + 6, y + 1], fill=(0, 0, 0, 64))
            im.alpha_composite(capa)
            im.alpha_composite(sp, (max(0, x - sp.width // 2), max(0, y - sp.height)))
    iso.guardar(f'{nombre}--{sprite}', frames, SALIDA, duraciones=duraciones)


def main():
    reparto = leer(ARTE / 'reparto.json')
    retratos = leer(ARTE / 'retratos.json')['retratos']
    cara = {p: r['id'] for r in retratos for p in r['personas']}
    figuras = {nombre: figuras_de(fn) for nombre, (fn, _, _) in FUNCIONES.items()}

    pares = set()
    for archivo in sorted(glob.glob(str(ARTE.parent / 'datos' / 'situaciones' / '*.json'))):
        for s in leer(Path(archivo))['situaciones']:
            persona, escena = s.get('persona'), s.get('escena')
            if not persona or escena not in FUNCIONES:
                continue
            sprite = reparto['personas'].get(persona['nombre']) or cara.get(persona['nombre'])
            if sprite in PROPIOS or sprite in GENERICOS:
                pares.add((escena, sprite))

    if SALIDA.exists():
        shutil.rmtree(SALIDA)
    SALIDA.mkdir(parents=True)

    datos = leer(ARTE / 'escenas.json')
    por_id = {e['id']: e for e in datos['escenas']}
    # Se parte de las variantes dibujadas por las tandas.
    for nombre, e in por_id.items():
        if nombre not in FUNCIONES:
            continue
        variantes = {k: v for k, v in e.get('variantes', {}).items() if '/reparto/' not in v}
        for tanda in ('tanda2', 'tanda3'):
            for gif in sorted((AQUI / 'vinetas' / tanda).glob(f'{nombre}--*.gif')):
                variantes[gif.stem.split('--')[1]] = f'arte/bocetos/vinetas/{tanda}/{gif.name}'
        if variantes:
            e['variantes'] = variantes
        else:
            e.pop('variantes', None)

    hechas = 0
    for escena, sprite in sorted(pares):
        e = por_id[escena]
        ajuste = reparto['escenas'].get(escena)
        if ajuste is None:
            # Sin ajuste: si la escena ya tiene su versión o ya dibuja a esa persona, está bien; si dibuja a otra,
            # la primera figura toma su lugar; si no hay nadie más (un correo, un mensaje), queda como está.
            if sprite in e.get('variantes', {}) or sprite in figuras[escena] or not figuras[escena]:
                continue
            ajuste = {'reemplaza': figuras[escena][0]}
        elif ajuste.get('reemplaza') == sprite:
            e.get('variantes', {}).pop(sprite, None)
            continue
        dibujar(escena, sprite, ajuste, figuras)
        e.setdefault('variantes', {})[sprite] = f'arte/bocetos/vinetas/reparto/{escena}--{sprite}.gif'
        hechas += 1

    for quien in PROPIOS + GENERICOS:  # el catálogo del editor
        im = iso.persona(quien)
        im.resize((im.width * 4, im.height * 4), Image.NEAREST).save(SALIDA / f'figura-{quien}.png')

    (ARTE / 'escenas.json').write_text(json.dumps(datos, ensure_ascii=False, indent=2) + '\n')
    (ARTE / 'figuras.json').write_text(json.dumps({'propios': PROPIOS, 'genericos': GENERICOS, 'escenas': figuras}, ensure_ascii=False, indent=1) + '\n')
    print(f'reparto: {hechas} escenas redibujadas, {len(PROPIOS) + len(GENERICOS)} figuras')


if __name__ == '__main__':
    main()
