"""Retratos para el cuadro de diálogo: las caras dibujadas por el dueño (arte/retratos/fuente/caras-*.png), recortadas y
adaptadas a píxel para que convivan con la escena isométrica: 48x48, colores planos (moda por bloque), líneas oscuras
solo donde el dibujo las tiene, contorno y fondo transparente.
Salida: arte/retratos/<nombre>.png (48x48) y arte/retratos/hoja.png para revisar.
Uso: python3 retratos.py
"""
from collections import Counter
from PIL import Image, ImageDraw, ImageFilter
from iso import con_mejora, AQUI, LINEA

FUENTE = AQUI.parent / 'retratos' / 'fuente'
SALIDA = AQUI.parent / 'retratos'
LADO = 48

# nombre: (archivo, recuadro en la hoja original)
RETRATOS = {
    'pelirroja': ('caras-1.png', (288, 0, 432, 144)),
    'morena': ('caras-1.png', (430, 0, 574, 144)),
    'rizada': ('caras-1.png', (2, 146, 146, 290)),
    'molly': ('caras-2.png', (2, 0, 146, 144)),
    'alejandra': ('caras-2.png', (146, 146, 290, 290)),
    'rubia': ('caras-2.png', (290, 146, 434, 290)),
    'alex': ('caras-2.png', (290, 0, 434, 144)),
    'daniela': ('caras-2.png', (434, 0, 578, 144)),             # pelo negro, vincha y aro grande: la dueña del café (DISENO_RESTORANES.md)
    'schair': ('caras-3-schair.png', (0, 0, 144, 150)),           # neutro
    'schair-habla': ('caras-3-schair.png', (144, 0, 288, 150)),
    'schair-molesto': ('caras-3-schair.png', (288, 0, 432, 150)),
    'schair-triste': ('caras-3-schair.png', (432, 0, 576, 150)),
}


def adaptar(im, umbral_linea=0.45):
    """Cada píxel de salida resume un bloque 3x3 de la fuente: línea (LINEA) si al menos la mitad del bloque es oscuro,
    si no el color más común del bloque (colores planos, sin el ruido que dejaba el LANCZOS + cuantización). Después se
    quitan los píxeles de color sin ningún vecino igual y las líneas sueltas, y se dibuja el contorno de la silueta.
    Referencia: retratos de diálogo 48x48 clásicos (plantilla de Charles Gabriel en OpenGameArt): áreas planas, contorno
    de un píxel, ojos grandes con blanco visible."""
    im = im.convert('RGBA')
    # el blanco del fondo pasa a transparente (solo el conectado a los bordes, para no perder los blancos de los ojos)
    for esquina in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)]:
        ImageDraw.floodfill(im, esquina, (0, 0, 0, 0), thresh=40)
    g = im.resize((LADO * 3, LADO * 3), Image.NEAREST)
    alfa_g = g.split()[3]
    plano = Image.new('RGB', g.size, (120, 120, 120)); plano.paste(g, mask=alfa_g)
    plano = plano.quantize(colors=24, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    pp, pa = plano.load(), alfa_g.load()
    salida = Image.new('RGBA', (LADO, LADO), (0, 0, 0, 0)); px = salida.load()
    es_linea = [[False] * LADO for _ in range(LADO)]
    for y in range(LADO):
        for x in range(LADO):
            opacos, oscuros = [], 0
            for dy in range(3):
                for dx in range(3):
                    if pa[x * 3 + dx, y * 3 + dy] > 96:
                        c = pp[x * 3 + dx, y * 3 + dy]; opacos.append(c)
                        if sum(c) < 150: oscuros += 1
            if len(opacos) < 4:
                continue
            if oscuros / len(opacos) >= umbral_linea:
                px[x, y] = (*LINEA, 255); es_linea[y][x] = True
            else:
                # el color más común del bloque, sin preferir los claros: así la piel y las sombras quedan como en el
                # dibujo del dueño (antes salían demasiado claras, 2026-12-06)
                px[x, y] = (*Counter(opacos).most_common(1)[0][0], 255)

    def vecinos(x, y, diag=False):
        pasos = [(1, 0), (-1, 0), (0, 1), (0, -1)] + ([(1, 1), (-1, -1), (1, -1), (-1, 1)] if diag else [])
        return [(x + dx, y + dy) for dx, dy in pasos if 0 <= x + dx < LADO and 0 <= y + dy < LADO]

    # píxel de color sin ningún vecino de su color -> el color más común de los vecinos de color (dos pasadas)
    for _ in range(2):
        cambios = []
        for y in range(LADO):
            for x in range(LADO):
                if px[x, y][3] == 0 or es_linea[y][x]:
                    continue
                vec = [px[X, Y][:3] for X, Y in vecinos(x, y) if px[X, Y][3] and not es_linea[Y][X]]
                if vec and px[x, y][:3] not in vec:
                    cambios.append((x, y, Counter(vec).most_common(1)[0][0]))
        for x, y, c in cambios:
            px[x, y] = (*c, 255)
    # una pasada de mayoría: cada píxel de color toma el color más común de su vecindad 3x3 (sin contar líneas), para
    # que las áreas queden planas y no moteadas (el dueño las veía borrosas, 2026-12-06)
    cambios = []
    for y in range(LADO):
        for x in range(LADO):
            if px[x, y][3] == 0 or es_linea[y][x]:
                continue
            vec = [px[X, Y][:3] for X, Y in vecinos(x, y, diag=True) + [(x, y)] if px[X, Y][3] and not es_linea[Y][X]]
            c, n = Counter(vec).most_common(1)[0]
            if n >= 5 and c != px[x, y][:3]:
                cambios.append((x, y, c))
    for x, y, c in cambios:
        px[x, y] = (*c, 255)
    # línea suelta (sin otra línea alrededor) -> color vecino
    for y in range(LADO):
        for x in range(LADO):
            if es_linea[y][x] and not any(es_linea[Y][X] for X, Y in vecinos(x, y, diag=True)):
                vec = [px[X, Y][:3] for X, Y in vecinos(x, y) if px[X, Y][3]]
                if vec:
                    px[x, y] = (*Counter(vec).most_common(1)[0][0], 255)
    # contorno de un píxel alrededor de la silueta
    alfa = salida.split()[3]
    borde = alfa.filter(ImageFilter.MaxFilter(3))
    pa2, pb = alfa.load(), borde.load()
    for y in range(LADO):
        for x in range(LADO):
            if pb[x, y] and not pa2[x, y]:
                px[x, y] = (*LINEA, 255)
    return salida


def main():
    hoja = Image.new('RGB', (len(RETRATOS) * (LADO * 4 + 8), LADO * 4 + 8), (236, 232, 224))
    for i, (nombre, (archivo, caja)) in enumerate(RETRATOS.items()):
        im = Image.open(FUENTE / archivo).crop(caja)
        r = adaptar(im)
        r = con_mejora(nombre, [r], 'retratos')[0]                                  # arte/mejorados/<nombre>.aseprite manda
        g = r.resize((LADO * 4, LADO * 4), Image.NEAREST)
        g.save(SALIDA / f'{nombre}.png')   # a 4x (192 px): el navegador lo muestra a 96 px sin tener que agrandarlo, y queda nítido en pantallas Retina
        r.save(SALIDA / f'{nombre}-48.png')  # el original de 48 px, por si hace falta
        hoja.paste(g, (i * (LADO * 4 + 8) + 4, 4), g)
    hoja.save(SALIDA / 'hoja.png')
    print('listo', ', '.join(RETRATOS))


if __name__ == '__main__':
    main()
