# Primera tanda de viñetas (ESCENAS.md 1–17): tocar y practicar, aprender de verdad.
# Reutiliza las piezas de vinetas.py y agrega cama, ventana, taza, cables, libreta, un segundo personaje y emotes.
from PIL import Image, ImageDraw
from vinetas import (W, H, P, FONDO, TEXTO, ENLACE, NEGRO, GRISO, PLATA, AMBAR, CREMA, BLANCO, TEAL, AZUL, ROJO, AMAR,
                     VERDE, PIEL, MESA, MESA_OSC, MESA_CLARA, ABIERTO, CERRADO, audifonos, nota, pregunta, gota, zeta,
                     mini_ep133, mini_d1, mini_b1, mini_mpk, mini_xenyx, mini_notebook, bajo_en_mano, ukelele_en_mano, base, pegar,
                     mesa, manos, sentado_a_la_mesa, generar)

NOCHE = (10, 14, 24)
ROSA = (214, 126, 140)


# --- piezas nuevas ---
def ventana(d, x, y, noche=False, w=12, h=10):
    cielo = (24, 34, 60) if noche else (140, 190, 220)
    d.rectangle([x, y, x + w, y + h], fill=cielo, outline=MESA_OSC)
    d.line([(x + w // 2, y), (x + w // 2, y + h)], fill=MESA_OSC); d.line([(x, y + h // 2), (x + w, y + h // 2)], fill=MESA_OSC)
    if noche:
        d.point([(x + 3, y + 2), (x + 8, y + 7), (x + 10, y + 3)], fill=CREMA)
    else:
        d.point([(x + 3, y + 2), (x + 4, y + 2)], fill=BLANCO)

def taza(d, x, y, vapor=True):
    d.rectangle([x, y, x + 3, y + 3], fill=CREMA); d.point((x + 4, y + 1), fill=CREMA); d.point((x + 4, y + 2), fill=CREMA)
    d.line([(x, y + 4), (x + 3, y + 4)], fill=GRISO)
    if vapor: d.point([(x + 1, y - 2), (x + 2, y - 3)], fill=GRISO)

def cama(d, x, y, w=26):
    """Cama vista de frente: colchón claro, frazada de color, almohada, base de madera."""
    d.rectangle([x, y + 4, x + w, y + 9], fill=MESA_OSC)
    d.rectangle([x, y, x + w, y + 4], fill=(86, 132, 126))
    d.rectangle([x + 1, y - 1, x + w - 1, y], fill=CREMA)
    d.rectangle([x + 1, y - 3, x + 7, y], fill=BLANCO)

def cable(d, puntos, color=NEGRO):
    d.line(puntos, fill=color)

def libreta(d, x, y):
    d.rectangle([x, y, x + 7, y + 5], fill=CREMA, outline=GRISO)
    for i in range(3): d.point((x + 2 + i * 2, y + 2), fill=NEGRO)
    d.line([(x + 1, y + 4), (x + 6, y + 4)], fill=GRISO)

def lapiz(d, x, y):
    d.line([(x, y), (x + 3, y)], fill=AMBAR); d.point((x + 4, y), fill=PIEL)

def partitura(d, x, y):
    d.rectangle([x, y, x + 9, y + 7], fill=CREMA, outline=GRISO)
    for i in range(3): d.line([(x + 1, y + 2 + i * 2), (x + 8, y + 2 + i * 2)], fill=GRISO)
    d.point([(x + 2, y + 2), (x + 4, y + 4), (x + 6, y + 6), (x + 8, y + 4)], fill=NEGRO)

def lengua(sp):
    s = sp.copy(); d = ImageDraw.Draw(s); d.rectangle([16, 15, 17, 16], fill=ROSA); return s

def boca_abierta(sp):
    s = sp.copy(); d = ImageDraw.Draw(s); d.rectangle([15, 14, 17, 15], fill=(58, 28, 30)); return s

def mano_arriba(d, x, y, dedos):
    d.rectangle([x, y, x + 2, y + 2], fill=PIEL)
    for i in range(dedos): d.point((x + i, y - 1), fill=PIEL)

def otra_persona(sp):
    """Segundo personaje a partir del protagonista: pelo castaño claro, polerón azul."""
    s = sp.copy(); px = s.load()
    mapa = {(43, 27, 46): (120, 80, 50), (74, 52, 80): (160, 112, 70), (110, 79, 116): (196, 150, 100),
            (79, 46, 52): (34, 58, 96), (120, 70, 63): (52, 86, 136), (156, 96, 80): (80, 120, 176)}
    for y in range(s.height):
        for x in range(s.width):
            r, g, b, a = px[x, y]
            if (r, g, b) in mapa: px[x, y] = (*mapa[(r, g, b)], a)
    return s

# --- emotes nuevos ---
def nota_chueca(d, x, y, c=GRISO):
    d.line([(x + 3, y + 1), (x + 4, y + 5)], fill=c); d.line([(x + 3, y + 1), (x + 5, y + 2)], fill=c)
    d.rectangle([x + 1, y + 4, x + 3, y + 6], fill=c)

def rayo(d, x, y, c=AMAR):
    d.line([(x + 3, y), (x + 1, y + 3), (x + 3, y + 3), (x + 1, y + 7)], fill=c)

def nube(d, x, y, c=GRISO):
    d.rectangle([x + 1, y + 1, x + 6, y + 3], fill=c); d.rectangle([x + 2, y, x + 4, y + 1], fill=c); d.point((x, y + 2), fill=c); d.point((x + 7, y + 2), fill=c)

def reloj(d, x, y, c=CREMA):
    d.ellipse([x, y, x + 6, y + 6], outline=c); d.line([(x + 3, y + 1), (x + 3, y + 3), (x + 5, y + 3)], fill=c)

def corazon(d, x, y, c=ROJO):
    d.point([(x + 1, y), (x + 2, y), (x + 4, y), (x + 5, y)], fill=c); d.rectangle([x, y + 1, x + 6, y + 2], fill=c)
    d.line([(x + 1, y + 3), (x + 5, y + 3)], fill=c); d.line([(x + 2, y + 4), (x + 4, y + 4)], fill=c); d.point((x + 3, y + 5), fill=c)

def exclamacion(d, x, y, c=AMBAR):
    d.line([(x, y), (x, y + 4)], fill=c); d.point((x, y + 6), fill=c)


def sp(cerrado, *mods):
    s = CERRADO if cerrado else ABIERTO
    for m in mods: s = m(s)
    return s


# ---------- Tocar y practicar ----------
def e01_ep133_noche(c):
    im, d = base(NOCHE); ventana(d, 46, 6, noche=True)
    sentado_a_la_mesa(im, d, sp(c, audifonos), 14, mini_ep133, 26)
    nota(d, 38, 8); nota(d, 46, 20, AMBAR); return im

def e02_d1_lengua(c):
    im, d = base(); sentado_a_la_mesa(im, d, sp(c, lengua), 16, mini_d1, 28)
    nota(d, 42, 4, ROJO); nota(d, 50, 10, VERDE); nota(d, 46, 18, AMAR); return im

def e03_bajo_pie(c):
    im, d = base(); pegar(im, sp(c, audifonos), 20, 8)
    bajo_en_mano(d, 12, 20)
    if c: d.rectangle([32, 38, 34, 39], fill=P['zapatilla'] if 'zapatilla' in P else (194, 153, 95))  # pie que marca
    nota(d, 50, 4); nota(d, 56, 12, AMBAR); return im

def e04_ukelele_cama(c):
    im, d = base(); ventana(d, 42, 4, w=10, h=8)
    cama(d, 30, 30); pegar(im, sp(c), 8, 8); ukelele_en_mano(d, 14, 26)
    partitura(d, 46, 20); nota(d, 34, 4); return im

def e05_b1_perilla(c):
    im, d = base(); sentado_a_la_mesa(im, d, sp(c), 16, mini_b1, 28)
    pregunta(d, 44, 6); return im

def e06_xenyx_cable(c):
    im, d = base(); sentado_a_la_mesa(im, d, sp(c), 14, mini_xenyx, 29, -7)
    cable(d, [(35, 30), (44, 30), (48, 36), (50, 44)]); d.point((50, 44), fill=PLATA)
    gota(d, 36, 12); nota_chueca(d, 44, 4); return im

def e07_logic_taza(c):
    im, d = base(NOCHE); ventana(d, 48, 4, noche=True, w=10, h=8)
    sentado_a_la_mesa(im, d, sp(c, audifonos), 16, mini_notebook, 28, -10)
    taza(d, 46, 26); nota(d, 6, 10, AZUL); return im

def e08_dormido_d1(c):
    im, d = base(); sentado_a_la_mesa(im, d, sp(True, audifonos), 16, mini_d1, 30)
    zeta(d, 42, 6); zeta(d, 48, 2); zeta(d, 54, -2); return im

def e09_vecino(c):
    im, d = base(); d.rectangle([58, 0, 63, 40], fill=(46, 64, 87))
    sentado_a_la_mesa(im, d, sp(c, audifonos), 12, mini_ep133, 24)
    nota(d, 36, 6); nota(d, 42, 14, AMBAR)
    exclamacion(d, 52, 6); exclamacion(d, 55, 4)
    if c: exclamacion(d, 49, 9)
    return im

def e10_setup_completo(c):
    im, d = base(); sentado_a_la_mesa(im, d, sp(c), 18, mini_ep133, 8)
    mini_xenyx(d, 48, 25); mini_notebook(d, 32, 22)
    cable(d, [(16, 31), (16, 36), (30, 36)]); cable(d, [(46, 32), (44, 37), (40, 37)]); cable(d, [(52, 33), (54, 38), (60, 38)])
    rayo(d, 10, 4); return im

# ---------- Aprender de verdad ----------
def e11_mpk_perdido(c):
    im, d = base(); sentado_a_la_mesa(im, d, sp(c), 14, mini_mpk, 24, -6)
    pregunta(d, 40, 2); pregunta(d, 48, 6); return im

def e12_compases(c):
    im, d = base(); pegar(im, sp(c), 16, 8)
    mano_arriba(d, 36, 22, 3 if not c else 4); reloj(d, 46, 6); nota(d, 6, 10); return im

def e13_ahi_esta(c):
    im, d = base(); sentado_a_la_mesa(im, d, sp(c, boca_abierta), 16, mini_mpk, 24, -6)
    rayo(d, 44, 2); nota(d, 52, 10, VERDE); return im

def e14_repetir(c):
    im, d = base(); pegar(im, sp(c), 16, 8); ukelele_en_mano(d, 22, 26)
    nota_chueca(d, 40, 4); nota_chueca(d, 47, 8); nota_chueca(d, 54, 3); gota(d, 38, 14); return im

def e15_tutorial(c):
    im, d = base(); mesa(d, 2, 30, 30); mini_notebook(d, 10, 20)
    d.polygon([(13, 23), (13, 26), (16, 24)], fill=BLANCO)  # play
    pegar(im, sp(c), 32, 8); ukelele_en_mano(d, 38, 26)
    pregunta(d, 56, 6); return im

def e16_clase(c):
    im, d = base(); pegar(im, sp(c, otra_persona), 0, 8); pegar(im, sp(c), 34, 8)
    bajo_en_mano(d, 32, 22)
    mano_arriba(d, 26, 21, 1); nota(d, 57, 1); return im

def e17_libreta(c):
    im, d = base(); sentado_a_la_mesa(im, d, sp(c), 16, libreta, 28)
    lapiz(d, 30, 15 if not c else 16); d.text((42, 22), '', fill=TEXTO)
    d.point([(44, 24), (46, 24), (48, 24)], fill=AMBAR)  # Do Re Mi como tres puntos
    return im


TANDA1 = [
    ('01-ep133-noche', '1 EP-133 con audífonos de noche', e01_ep133_noche),
    ('02-d1-lengua', '2 Pads del D1, lengua afuera', e02_d1_lengua),
    ('03-bajo-pie', '3 Bajo con audífonos, pie marcando', e03_bajo_pie),
    ('04-ukelele-cama', '4 Ukelele en la cama con partitura', e04_ukelele_cama),
    ('05-b1-perilla', '5 ¿Qué hace esta perilla? (B1)', e05_b1_perilla),
    ('06-xenyx-cable', '6 Xenyx con cable desenchufado', e06_xenyx_cable),
    ('07-logic-taza', '7 Trasnochando en Logic', e07_logic_taza),
    ('08-dormido-d1', '8 Dormido frente al D1', e08_dormido_d1),
    ('09-vecino', '9 Vecino golpea la pared', e09_vecino),
    ('10-setup-completo', '10 Setup completo, cables', e10_setup_completo),
    ('11-mpk-perdido', '11 Perdido con el MPK', e11_mpk_perdido),
    ('12-compases', '12 Contando compases', e12_compases),
    ('13-ahi-esta', '13 ¡Ahí está! (acorde)', e13_ahi_esta),
    ('14-repetir', '14 Repitiendo lo mismo', e14_repetir),
    ('15-tutorial', '15 Tutorial en el notebook', e15_tutorial),
    ('16-clase', '16 Clase con alguien que sabe', e16_clase),
    ('17-libreta', '17 Libreta con Do Re Mi', e17_libreta),
]

if __name__ == '__main__':
    generar(TANDA1, 'vinetas/tanda1', 'tanda1-hoja.png', columnas=3)
