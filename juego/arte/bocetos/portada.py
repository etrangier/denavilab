"""Portada del juego, a partir de una imagen de referencia del dueño: alguien de espaldas en una orilla de piedras al
atardecer, mirando un lago con el reflejo del sol, un cerro nevado a la izquierda, la luna arriba y pájaros.
Misma biblioteca isométrica y paleta de las escenas (160 px nativos x4), cuatro cuadros (agua, pájaros, respiración).
Salida: vinetas/portada.gif (sin texto; el título y los créditos los pone la pantalla de entrada del juego) y
../previsualizacion/portada.png (un cuadro con el título, para compartir).
Uso: python3 portada.py
"""
from PIL import Image, ImageDraw, ImageFont
from iso import *  # noqa: F401,F403

HORIZONTE = 78
CIELO_ALTO = (86, 128, 150)
CIELO_MEDIO = (190, 160, 124)
CIELO_BAJO = (236, 196, 128)
SOL = (246, 236, 200)
LUNA = (226, 230, 170)
AGUA = (92, 134, 122)
AGUA_OSC = (70, 108, 104)
AGUA_LUZ = (226, 196, 120)
CERRO = (66, 86, 78)
CERRO_OSC = (48, 64, 60)
NIEVE = (214, 214, 196)
TIERRA = (54, 44, 40)
TIERRA_CLARA = (78, 62, 50)
PIEDRA = ((120, 124, 128), (60, 64, 70), (88, 92, 98))


def mezcla(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def cielo(d, f):
    # bandas de atardecer (sin degradé suave: píxel por píxel en 6 escalones)
    for k in range(6):
        y0, y1 = k * HORIZONTE // 6, (k + 1) * HORIZONTE // 6
        c = mezcla(CIELO_ALTO, CIELO_MEDIO, k / 3) if k < 3 else mezcla(CIELO_MEDIO, CIELO_BAJO, (k - 3) / 3)
        d.rectangle([0, y0, N, y1], fill=c)
    # nubes planas con la panza oscura
    for (x, y, w) in ((30, 24, 16), (108, 16, 10), (126, 50, 14)):
        d.rectangle([x, y, x + w, y + 1], fill=mezcla(CIELO_MEDIO, (255, 255, 255), 0.35))
        d.line([(x + 2, y + 2), (x + w - 2, y + 2)], fill=CERRO_OSC)
    # la luna, chica, arriba a la izquierda
    d.ellipse([38, 6, 44, 12], fill=LUNA)
    # pájaros: 'v' de dos píxeles que se desplazan con el cuadro
    for k, (x, y) in enumerate(((118, 30), (128, 34), (124, 42), (136, 26))):
        x += (f + k) % 2
        d.point([(x, y), (x + 2, y), (x + 1, y + 1)], fill=CERRO_OSC)


def cerros(d):
    # cerro nevado grande a la izquierda y lomas a la derecha; el sol asoma entre medio
    glow = mezcla(CIELO_BAJO, SOL, 0.5)
    d.ellipse([96, 60, 120, 84], fill=glow)
    d.ellipse([101, 62, 115, 76], fill=SOL)
    d.polygon([(0, HORIZONTE), (0, 60), (22, 44), (34, 36), (46, 42), (62, 54), (84, 62), (100, 70), (120, HORIZONTE)], fill=CERRO)
    # nieve: sigue el pico y baja en dientes por las quebradas (referencia del dueño: cumbre nevada, no una nube)
    d.polygon([(30, 39), (34, 36), (38, 39), (42, 42), (41, 45), (38, 43), (36, 47), (33, 44), (30, 46), (28, 43)], fill=NIEVE)
    d.line([(40, 44), (48, 50)], fill=NIEVE); d.line([(44, 46), (56, 54)], fill=NIEVE); d.line([(26, 46), (20, 52)], fill=NIEVE)
    # líneas de cresta y quebradas
    d.line([(34, 36), (26, 52), (16, 62)], fill=CERRO_OSC); d.line([(34, 36), (48, 50), (62, 58)], fill=CERRO_OSC)
    d.line([(44, 46), (40, 60), (36, 70)], fill=CERRO_OSC); d.line([(8, 58), (28, 60), (52, 64), (76, 68)], fill=CERRO_OSC)
    d.polygon([(118, HORIZONTE), (130, 66), (146, 62), (160, 66), (160, HORIZONTE)], fill=CERRO_OSC)
    d.line([(0, HORIZONTE), (N, HORIZONTE)], fill=CERRO_OSC)


def agua(d, f):
    d.rectangle([0, HORIZONTE + 1, N, 128], fill=AGUA)
    # trazos horizontales del agua, desplazados con el cuadro; dorados bajo el sol (columna que se abre hacia el que mira)
    for k in range(34):
        y = HORIZONTE + 3 + k * 1.4
        y = int(y)
        if y > 128: break
        x = (k * 29 + f * 2) % N
        ancho = 4 + (k % 3) * 2
        d.line([(x, y), (x + ancho, y)], fill=AGUA_OSC)
        cx = 108
        medio = 6 + (y - HORIZONTE) // 2
        x2 = cx - medio + ((k * 13 + f * 3) % max(1, medio * 2))
        d.line([(x2, y), (x2 + 3 + (k % 2) * 3, y)], fill=AGUA_LUZ)


def orilla(im, d, f):
    # la orilla: tierra oscura que sube desde abajo a la derecha, piedras hacia la izquierda, pasto
    d.polygon([(0, 150), (28, 140), (60, 128), (96, 118), (124, 112), (N, 110), (N, N), (0, N)], fill=TIERRA)
    d.polygon([(100, 118), (124, 112), (N, 110), (N, 122), (128, 126), (104, 130)], fill=TIERRA_CLARA)
    for (x, y, w) in ((8, 148, 6), (22, 142, 4), (40, 134, 5), (56, 130, 4), (70, 126, 3), (90, 122, 4), (150, 134, 6), (134, 150, 5)):
        d.ellipse([x, y, x + w, y + w * 0.7], fill=PIEDRA[2], outline=LINEA)
        d.point((x + 1, y + 1), fill=PIEDRA[0])
    for (x, y) in ((16, 156), (34, 150), (48, 144), (110, 130), (144, 128)):
        d.point([(x, y), (x + 2, y)], fill=PIEDRA[1])
    for (x, y) in ((100, 120), (132, 118), (146, 116)):
        d.line([(x, y), (x - 1, y - 3)], fill=(90, 116, 72)); d.line([(x + 1, y), (x + 2, y - 3)], fill=(90, 116, 72))


def portada(f):
    im, d = lienzo(CIELO_ALTO)
    cielo(d, f); cerros(d); agua(d, f); orilla(im, d, f)
    q = cuadro(f)
    sp = pose_de_espaldas(respira(persona('yo', q['cerrado']), q['bob']))
    im.alpha_composite(sp, (122 - 16, 128 - 32))   # de pie en la orilla, a la derecha, mirando el agua
    return im


def main():
    frames = [portada(f) for f in range(4)]
    guardar('portada', frames, AQUI / 'vinetas', png=True)
    # un cuadro con el título y los créditos, para compartir (la pantalla del juego los pone con CSS)
    g = frames[0].resize((N * ESCALA, N * ESCALA), Image.NEAREST).convert('RGBA')
    d = ImageDraw.Draw(g)
    fuente = AQUI.parent.parent / 'twine' / 'fuentes' / 'pixelify-sans.ttf'
    grande = ImageFont.truetype(str(fuente), 64); chica = ImageFont.truetype(str(fuente), 20)
    sombra = (20, 24, 34)
    for dx, dy in ((2, 2), (3, 3), (0, 2), (2, 0)):
        d.text((40 + dx, 40 + dy), 'Denavi: Life', font=grande, fill=sombra)
    d.text((40, 40), 'Denavi: Life', font=grande, fill=(244, 234, 200))
    lineas = ['Escrito y programado por Rolando Chaparro Gehren', 'Música original de Rolando Chaparro Gehren',
              'Versión prototipo en desarrollo · diciembre 2026']
    for i, t in enumerate(lineas):
        y = N * ESCALA - 84 + i * 24
        d.text((41, y + 1), t, font=chica, fill=sombra); d.text((40, y), t, font=chica, fill=(236, 226, 196))
    g.convert('RGB').save(AQUI.parent / 'previsualizacion' / 'portada.png')
    print('listo vinetas/portada.gif y previsualizacion/portada.png')


if __name__ == '__main__':
    main()
