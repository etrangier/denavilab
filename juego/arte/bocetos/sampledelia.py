# Viñetas de sampledelia (ESCENAS.md 43–53, prototipo de 4): tienda de vinilos, costanera con viento,
# chopeando en el EP-133 con el vinilo al lado, la aguja sobre el disco.
from PIL import ImageDraw
from vinetas import (W, H, P, FONDO, TEXTO, ENLACE, NEGRO, GRISO, PLATA, AMBAR, CREMA, BLANCO, TEAL, ROJO, AMAR, VERDE,
                     PIEL, MESA, MESA_OSC, MESA_CLARA, audifonos, nota, gota, mini_ep133, base, pegar, mesa, manos,
                     sentado_a_la_mesa, generar)
from tanda1 import sp, ventana, nota_chueca, corazon, exclamacion

CIELO_GRIS = (58, 74, 96)
MAR = (34, 58, 84)
VIENTO = (110, 130, 160)


# --- objetos ---
def vinilo(d, x, y, r=4, etiqueta=AMBAR):
    d.ellipse([x - r, y - r, x + r, y + r], fill=NEGRO, outline=GRISO)
    d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=etiqueta); d.point((x, y), fill=NEGRO)
    d.point((x - r + 2, y - 1), fill=GRISO)

def caja_discos(d, x, y, w=14):
    """Caja de cartón vista de frente con lomos de discos asomando."""
    d.rectangle([x, y + 3, x + w, y + 9], fill=MESA_OSC, outline=NEGRO)
    cols = [AMBAR, TEAL, ROJO, CREMA, VERDE, PLATA, AMAR]
    for i in range(1, w - 1, 2):
        d.rectangle([x + i, y + 1 - (i % 3 == 0), x + i, y + 3], fill=cols[(i // 2) % len(cols)])
    d.line([(x + 1, y + 6), (x + w - 1, y + 6)], fill=NEGRO)

def tornamesa(d, x, y):
    d.rectangle([x, y, x + 12, y + 7], fill=(59, 56, 70), outline=NEGRO)
    vinilo(d, x + 5, y + 3, 3)
    d.line([(x + 10, y + 1), (x + 7, y + 3)], fill=PLATA); d.point((x + 10, y + 1), fill=CREMA)  # brazo y aguja

def grabador(d, x, y):
    """Grabador de mano: cuerpo gris con rejilla arriba y luz roja."""
    d.rectangle([x, y, x + 2, y + 5], fill=GRISO, outline=NEGRO)
    d.point((x + 1, y + 1), fill=PLATA); d.point((x + 1, y + 4), fill=ROJO)

def viento(d, y0, n=4):
    for i in range(n):
        y = y0 + i * 5; x = 2 + (i * 7) % 11
        d.line([(x, y), (x + 9, y)], fill=VIENTO); d.point((x + 11, y + 1), fill=VIENTO)

def ojos_cerrados(s):
    return s  # el cuadro "cerrado" ya trae los ojos cerrados: se usa sp(True)


# --- escenas ---
def e43_tienda(c):
    im, d = base(); d.rectangle([0, 0, W, 40], fill=(44, 36, 40))
    # estantes al fondo con discos
    for yy in (6, 16):
        d.rectangle([2, yy, 61, yy + 1], fill=MESA_OSC)
        for i in range(3, 60, 3): d.rectangle([i, yy - 5, i + 1, yy - 1], fill=[AMBAR, TEAL, CREMA, ROJO, PLATA][(i // 3) % 5])
    pegar(im, sp(c), 10, 8)
    mesa(d, 2, 61, 32); caja_discos(d, 26, 23, 20)
    d.rectangle([24, 27, 25, 28], fill=PIEL); d.rectangle([33, 26, 34, 27], fill=PIEL)  # manos en la caja
    nota(d, 46, 8); return im

def e46_costanera(c):
    im, d = base(CIELO_GRIS); d.rectangle([0, 26, W, 40], fill=MAR); d.rectangle([0, 40, W, H], fill=(96, 86, 80))
    d.line([(0, 26), (W, 26)], fill=(70, 100, 130))
    for x in range(4, W, 9): d.point((x + (c * 3), 30), fill=(90, 120, 150))
    viento(d, 4 + (2 if c else 0))
    pegar(im, sp(c, audifonos), 18, 8)
    grabador(d, 46, 22); d.rectangle([44, 26, 45, 27], fill=PIEL)
    nota(d, 54, 8); return im

def e47_chopeando(c):
    im, d = base(); ventana(d, 3, 4, noche=True, w=10, h=8)
    sentado_a_la_mesa(im, d, sp(c, audifonos), 12, mini_ep133, 24)
    vinilo(d, 48, 29, 4); d.rectangle([44, 32, 60, 33], fill=CREMA)  # funda apoyada
    # notas "chopeadas": trozos cortos de distinto color, como cortes
    for i, col in enumerate((TEAL, AMBAR, ROJO, VERDE)):
        d.rectangle([42 + i * 5, 8 + (i % 2) * 4 + (c and 1), 44 + i * 5, 9 + (i % 2) * 4 + (c and 1)], fill=col)
    return im

def e48_aguja(c):
    im, d = base(); sentado_a_la_mesa(im, d, sp(True, audifonos), 16, tornamesa, 26, -8)
    d.rectangle([24, 25, 25, 26], fill=PIEL)
    nota(d, 46, 6); nota(d, 52, 14, AMBAR) if not c else nota(d, 52, 12, AMBAR)
    return im


SAMPLEDELIA = [
    ('43-tienda-vinilos', '43 Tienda de vinilos, revisando la caja', e43_tienda),
    ('46-costanera-viento', '46 Costanera, grabando el viento', e46_costanera),
    ('47-chopeando-ep133', '47 Chopeando en el EP-133', e47_chopeando),
    ('48-aguja-vinilo', '48 La aguja sobre el disco', e48_aguja),
]

if __name__ == '__main__':
    generar(SAMPLEDELIA, 'vinetas/sampledelia', 'sampledelia-hoja.png', columnas=2)
