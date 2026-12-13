"""Emotes sueltos, con fondo transparente, para la pantalla «Qué pasó» (DISENO_ORIENTACION, pedido del dueño 2026-12-06):
se superponen con CSS a la escena de la situación recién jugada, según cómo salió el dado.
  python3 arte/bocetos/emotes_resultado.py  →  arte/bocetos/vinetas/emotes/*.png (escala 4)
"""
from pathlib import Path
from PIL import Image, ImageDraw
import iso

SALIDA = Path(__file__).resolve().parent / 'vinetas' / 'emotes'
ESCALA = 4

def dibujar(nombre, trazos):
    im = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for fn, x, y in trazos:
        fn(d, x, y)
    caja = im.getbbox()
    im = im.crop(caja)
    # margen de 1 px alrededor
    marco = Image.new('RGBA', (im.width + 2, im.height + 2), (0, 0, 0, 0))
    marco.paste(im, (1, 1))
    marco = iso.con_mejora(nombre, [marco], 'emotes')[0]                               # arte/mejorados/<nombre>.aseprite manda
    grande = marco.resize((marco.width * ESCALA, marco.height * ESCALA), Image.NEAREST)
    SALIDA.mkdir(parents=True, exist_ok=True)
    grande.save(SALIDA / f'{nombre}.png')
    print(nombre, grande.size)

dibujar('bien', [(iso.nota, 14, 14)])
dibujar('muy_bien', [(iso.nota, 10, 16), (iso.nota_chueca, 20, 12)])
dibujar('mal', [(iso.gota, 14, 14)])
dibujar('muy_mal', [(iso.nube, 14, 12), (iso.rayo, 16, 20)])
dibujar('roto', [(iso.exclamacion, 14, 14)])
dibujar('pausa', [(iso.zeta, 12, 16), (iso.zeta, 18, 10)])
