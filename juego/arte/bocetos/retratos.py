"""Retratos para el cuadro de diálogo: las caras dibujadas por el dueño (arte/retratos/fuente/caras-*.png), recortadas y
adaptadas a píxel para que convivan con la escena isométrica: 48x48, paleta reducida, contorno oscuro y fondo transparente.
Salida: arte/retratos/<nombre>.png (48x48) y arte/retratos/hoja.png para revisar.
Uso: python3 retratos.py
"""
from PIL import Image, ImageDraw, ImageFilter
from iso import AQUI, LINEA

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
    'schair': ('caras-3-schair.png', (0, 0, 144, 150)),           # neutro
    'schair-habla': ('caras-3-schair.png', (144, 0, 288, 150)),
    'schair-molesto': ('caras-3-schair.png', (288, 0, 432, 150)),
    'schair-triste': ('caras-3-schair.png', (432, 0, 576, 150)),
}


def adaptar(im):
    im = im.convert('RGBA')
    # el blanco del fondo pasa a transparente (solo el conectado a los bordes, para no perder los blancos de los ojos)
    fondo = Image.new('L', im.size, 0)
    ImageDraw.floodfill(im, (0, 0), (0, 0, 0, 0), thresh=40)
    ImageDraw.floodfill(im, (im.width - 1, 0), (0, 0, 0, 0), thresh=40)
    ImageDraw.floodfill(im, (0, im.height - 1), (0, 0, 0, 0), thresh=40)
    ImageDraw.floodfill(im, (im.width - 1, im.height - 1), (0, 0, 0, 0), thresh=40)
    chica = im.resize((LADO, LADO), Image.LANCZOS)
    # paleta reducida sobre un fondo neutro y luego de vuelta el alfa
    alfa = chica.split()[3].point(lambda a: 255 if a > 96 else 0)
    plano = Image.new('RGB', chica.size, (120, 120, 120)); plano.paste(chica, mask=alfa)
    pal = plano.quantize(colors=20, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    salida = Image.new('RGBA', chica.size, (0, 0, 0, 0)); salida.paste(pal, mask=alfa)
    # contorno de un píxel alrededor de la silueta
    borde = alfa.filter(ImageFilter.MaxFilter(3))
    px, pa, pb = salida.load(), alfa.load(), borde.load()
    for y in range(LADO):
        for x in range(LADO):
            if pb[x, y] and not pa[x, y]:
                px[x, y] = (*LINEA, 255)
    return salida


def main():
    hoja = Image.new('RGB', (len(RETRATOS) * (LADO * 4 + 8), LADO * 4 + 8), (236, 232, 224))
    for i, (nombre, (archivo, caja)) in enumerate(RETRATOS.items()):
        im = Image.open(FUENTE / archivo).crop(caja)
        r = adaptar(im)
        r.save(SALIDA / f'{nombre}.png')
        g = r.resize((LADO * 4, LADO * 4), Image.NEAREST)
        hoja.paste(g, (i * (LADO * 4 + 8) + 4, 4), g)
    hoja.save(SALIDA / 'hoja.png')
    print('listo', ', '.join(RETRATOS))


if __name__ == '__main__':
    main()
