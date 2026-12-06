"""Portada del juego, a partir de una imagen de referencia del dueño: alguien de espaldas en una orilla de piedras al
atardecer, mirando un lago con el reflejo del sol, un cerro nevado a la izquierda, la luna arriba y pájaros.
Segunda versión (pedido del dueño: más detalle, aire nostálgico, isométrica de verdad): la orilla es una losa isométrica
con borde escalonado, piedras como prismas, un muelle de tablas, la mochila con el sampler asomando y la bolsa de los
equipos a los pies; el cielo va en bandas con tramado (degradé retro), los cerros se reflejan en el agua, hay un bote
lejano, grano y viñeta. Paleta desaturada y cálida, como una impresión vieja. Cuatro cuadros: agua, pájaros, respiración.
Salida: vinetas/portada.gif (sin texto: el título lo pone el pasaje Portada) y ../previsualizacion/portada.png (con texto).
Uso: python3 portada.py
"""
from PIL import Image, ImageDraw, ImageFont
from iso import *  # noqa: F401,F403

HOR = 70                                   # línea del horizonte en pantalla
CIELO_ALTO = (96, 122, 136)
CIELO_MEDIO = (182, 154, 122)
CIELO_BAJO = (226, 190, 132)
SOL = (244, 232, 196)
LUNA = (222, 224, 172)
AGUA = (86, 122, 114)
AGUA_OSC = (66, 100, 96)
AGUA_CLARA = (108, 144, 132)
AGUA_LUZ = (218, 182, 112)
CERRO = (70, 88, 80)
CERRO_OSC = (50, 66, 62)
NIEVE = (212, 210, 192)
TIERRA = (64, 52, 44)
TIERRA_OSC = (50, 40, 36)
ARENA = (124, 108, 84)
ARENA_OSC = (98, 84, 66)
PASTO_SECO = (112, 112, 70)
PIEDRA = ((126, 128, 130), (62, 66, 72), (92, 96, 100))
PIEDRA_OSC = ((96, 98, 100), (46, 50, 56), (70, 74, 78))
MUELLE = ((150, 118, 84), (76, 56, 40), (112, 84, 60))


def mezcla(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def tramado(d, y0, y1, a, b):
    """Dos filas de tablero entre dos bandas: el degradé retro de las consolas de 16 bits."""
    for y in (y0, y1):
        for x in range(0, N, 2):
            d.point((x + (y % 2), y), fill=b if y == y0 else a)


def cielo(d, f):
    bandas = [mezcla(CIELO_ALTO, CIELO_MEDIO, k / 3) for k in range(4)] + [mezcla(CIELO_MEDIO, CIELO_BAJO, k / 3) for k in (1, 2, 3)]
    alto = HOR // len(bandas)
    for k, c in enumerate(bandas):
        d.rectangle([0, k * alto, N, (k + 1) * alto + 2], fill=c)
        if k:
            tramado(d, k * alto, k * alto + 1, bandas[k - 1], c)
    # estrellas que todavía se ven, la luna con halo
    for k in range(9):
        d.point(((k * 41 + 7) % N, (k * 17 + 3) % 26), fill=mezcla(CIELO_ALTO, (255, 255, 240), 0.5 if (k + f) % 3 else 0.2))
    d.ellipse([34, 7, 44, 17], fill=mezcla(CIELO_ALTO, LUNA, 0.25))
    d.ellipse([36, 9, 42, 15], fill=LUNA); d.point((38, 11), fill=mezcla(LUNA, (255, 255, 255), 0.6))
    # nubes largas y bajas, panza oscura, con un tramado en el borde
    for (x, y, w) in ((18, 30, 30), (96, 20, 16), (112, 46, 26), (58, 38, 14)):
        claro = mezcla(CIELO_MEDIO, (255, 255, 255), 0.3)
        d.rectangle([x + 2, y, x + w - 2, y + 1], fill=claro); d.rectangle([x, y + 1, x + w, y + 2], fill=claro)
        d.line([(x + 3, y + 3), (x + w - 3, y + 3)], fill=mezcla(claro, CERRO_OSC, 0.6))
        for xx in range(x + 4, x + w - 4, 2): d.point((xx, y + 4), fill=mezcla(claro, CERRO_OSC, 0.6))
    # pájaros en bandada, que se desplazan
    for k, (x, y) in enumerate(((112, 26), (120, 31), (116, 37), (128, 23), (134, 33), (124, 42))):
        x += (f + k) % 3 - 1; y += (f + k) % 2
        d.point([(x, y), (x + 2, y), (x + 1, y + 1)], fill=CERRO_OSC)


def cerros(d):
    glow = mezcla(CIELO_BAJO, SOL, 0.45)
    d.ellipse([92, 54, 122, 84], fill=glow); d.ellipse([98, 58, 116, 76], fill=SOL)
    d.point((107, 63), fill=(255, 250, 230))
    # cerro grande a la izquierda, con crestas y nieve dentada; lomas a la derecha más oscuras
    d.polygon([(0, HOR), (0, 56), (14, 46), (30, 34), (42, 40), (56, 50), (74, 58), (92, 64), (112, HOR)], fill=CERRO)
    d.polygon([(26, 37), (30, 34), (34, 37), (38, 40), (37, 43), (34, 41), (32, 45), (29, 42), (26, 44), (24, 41)], fill=NIEVE)
    d.line([(36, 42), (44, 48)], fill=NIEVE); d.line([(40, 44), (52, 52)], fill=NIEVE); d.line([(22, 44), (16, 50)], fill=NIEVE)
    d.line([(30, 34), (22, 50), (12, 60)], fill=CERRO_OSC); d.line([(30, 34), (44, 48), (60, 56)], fill=CERRO_OSC)
    d.line([(40, 44), (36, 58), (32, HOR - 1)], fill=CERRO_OSC); d.line([(4, 58), (24, 60), (48, 64), (74, 68)], fill=CERRO_OSC)
    d.polygon([(110, HOR), (122, 62), (136, 58), (150, 60), (160, 64), (160, HOR)], fill=CERRO_OSC)
    d.line([(136, 58), (140, 66)], fill=CERRO); d.line([(150, 60), (146, 68)], fill=CERRO)


def agua(d, f):
    d.rectangle([0, HOR, N, N], fill=AGUA)
    # reflejo de los cerros, invertido y roto por el agua (una fila sí, una no)
    ref = mezcla(AGUA, CERRO, 0.45)
    d.polygon([(0, HOR), (0, HOR + 14), (14, HOR + 24), (30, HOR + 36), (42, HOR + 30), (56, HOR + 20), (74, HOR + 12), (92, HOR + 6), (112, HOR)], fill=ref)
    d.polygon([(110, HOR), (122, HOR + 8), (136, HOR + 12), (150, HOR + 10), (160, HOR + 6), (160, HOR)], fill=mezcla(AGUA, CERRO_OSC, 0.4))
    for y in range(HOR + 1, HOR + 38, 2):
        d.line([(0, y), (N, y)], fill=AGUA)
    d.line([(0, HOR), (N, HOR)], fill=CERRO_OSC)
    # ondas: trazos cortos que corren con el cuadro; más claros cerca, más juntos lejos
    for k in range(60):
        y = HOR + 2 + int(k * 1.5)
        if y > N: break
        x = (k * 37 + f * 2 + (k % 2) * 9) % N
        d.line([(x, y), (x + 3 + (k % 3) * 2, y)], fill=AGUA_OSC if k % 3 else AGUA_CLARA)
    # el camino del sol: columna dorada que se abre hacia el que mira
    for k in range(40):
        y = HOR + 2 + int(k * 1.35)
        medio = 4 + (y - HOR) // 2
        for j in range(2 if k % 2 else 1):
            x = 107 - medio + ((k * 11 + j * 7 + f * 3) % max(1, medio * 2))
            d.line([(x, y), (x + 2 + (k % 2) * 3, y)], fill=AGUA_LUZ if (k + j) % 4 else mezcla(AGUA_LUZ, SOL, 0.5))
    # un bote lejano, a la izquierda del sol
    bx, by = 64 + (f % 2), HOR + 7
    d.line([(bx, by), (bx + 6, by)], fill=CERRO_OSC); d.point((bx + 1, by + 1), fill=CERRO_OSC); d.point((bx + 5, by + 1), fill=CERRO_OSC)
    d.line([(bx + 3, by - 5), (bx + 3, by - 1)], fill=CERRO_OSC); d.polygon([(bx + 3, by - 5), (bx + 6, by - 1), (bx + 3, by - 1)], fill=SOL)


# la orilla en coordenadas iso: para cada fila iy, desde qué ix empieza la tierra (borde escalonado, como un piso iso)
_BORDE = [30, 29, 28, 27, 27, 26, 25, 24, 24, 23, 22, 21, 21, 20, 19, 18, 18, 17, 16, 16, 15, 14, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3]
BORDE = {10 + k: ix for k, ix in enumerate(_BORDE)}
BORDE.update({60 + k: 3 - (k + 1) // 3 for k in range(40)})               # la tierra sigue hasta el borde de abajo


def orilla(d):
    for iy, ix in BORDE.items():
        losa(d, ix + 1, iy, 0, 90, 1, TIERRA)                              # tierra hacia adentro, hasta fuera del cuadro
        losa(d, ix, iy, 0, 1, 1, ARENA if iy % 3 else ARENA_OSC)           # la franja de arena mojada en el borde
        X, Y = iso(ix, iy)
        d.point((X - 2, Y + 1), fill=AGUA_CLARA); d.point((X - 3, Y + 1), fill=AGUA_CLARA)   # espuma del borde
    # manchas de tierra más oscura y pasto seco
    for (ix, iy, w, h) in ((22, 20, 6, 3), (14, 32, 5, 4), (26, 30, 8, 3), (10, 44, 6, 3)):
        losa(d, ix, iy, 0, w, h, TIERRA_OSC)
    for (ix, iy) in ((26, 16), (31, 19), (18, 27), (24, 33), (15, 40), (31, 36), (9, 48)):
        X, Y = iso(ix, iy)
        d.line([(X, Y), (X - 1, Y - 3)], fill=PASTO_SECO); d.line([(X + 1, Y), (X + 2, Y - 3)], fill=PASTO_SECO); d.point((X + 1, Y - 2), fill=PASTO_SECO)
    # piedras: prismas chicos en la orilla y algunas en el agua, mojadas
    for (ix, iy, w, h, alt, mat) in ((27, 13, 1, 1, 1, PIEDRA), (24, 17, 2, 1, 1, PIEDRA_OSC), (20, 22, 1, 1, 2, PIEDRA), (17, 29, 2, 2, 2, PIEDRA),
                                      (12, 36, 1, 1, 1, PIEDRA_OSC), (11, 42, 2, 1, 1, PIEDRA), (6, 47, 1, 1, 2, PIEDRA_OSC), (30, 26, 1, 1, 1, PIEDRA_OSC),
                                      (14, 34, 1, 1, 1, PIEDRA), (22, 14, 1, 1, 1, PIEDRA_OSC), (28, 39, 1, 1, 2, PIEDRA)):
        prisma(d, ix, iy, 0, w, h, alt, mat)
    for (ix, iy) in ((13, 26), (7, 40), (18, 19), (3, 50)):                 # piedras que asoman del agua
        prisma(d, ix, iy, 0, 1, 1, 1, PIEDRA_OSC)
        X, Y = iso(ix, iy); d.line([(X - 3, Y + 1), (X + 4, Y + 1)], fill=AGUA_CLARA)
    # un tronco varado
    X, Y = iso(27, 34); d.line([(X, Y), (X + 10, Y + 3)], fill=(84, 60, 44), width=2); d.line([(X, Y + 1), (X + 10, Y + 4)], fill=LINEA)


def muelle(d):
    """Muelle de tablas que entra al agua hacia la izquierda, sobre postes."""
    for (ix, iy) in ((4, 31), (4, 33), (9, 31), (9, 33)):
        prisma(d, ix, iy, 0, 1, 1, 3, MUELLE)
    pts = losa(d, 3, 31, 3, 11, 3, MUELLE[0], contorno=LINEA)
    for k in range(1, 11):                                                 # juntas de las tablas
        a, b = iso(3 + k, 31), iso(3 + k, 34)
        d.line([(a[0], a[1] - 3), (b[0], b[1] - 3)], fill=MUELLE[1])
    a, b = iso(14, 34), iso(3, 34)
    d.line([(a[0], a[1] - 3), (a[0], a[1]), (b[0], b[1]), (b[0], b[1] - 3)], fill=MUELLE[1])   # canto delantero
    return pts


def grano_y_vineta(im, f):
    px = im.load()
    for y in range(N):
        for x in range(N):
            r, g, b, a = px[x, y]
            dx, dy = (x - 80) / 80, (y - 80) / 80
            v = (dx * dx + dy * dy) * 0.22                                  # viñeta suave hacia las esquinas
            h = (x * 7 + y * 13 + f * 5) % 23
            g_ = -6 if h == 0 else (4 if h == 11 else 0)                    # grano: puntos apenas más oscuros o claros
            px[x, y] = (max(0, min(255, int(r * (1 - v)) + g_)), max(0, min(255, int(g * (1 - v)) + g_)), max(0, min(255, int(b * (1 - v)) + g_)), a)


def mochila_espalda(sp):
    """La mochila vista por detrás: cuadrada sobre la espalda, con el sampler asomando arriba y las correas a los lados."""
    s = sp.copy(); d = ImageDraw.Draw(s)
    d.rectangle([12, 19, 19, 26], fill=(60, 90, 80), outline=LINEA)
    d.line([(13, 23), (18, 23)], fill=(44, 68, 60))                       # el bolsillo
    d.rectangle([14, 17, 17, 19], fill=P['crema'], outline=LINEA)          # el EP-133 asomando
    d.point((15, 18), fill=P['coral'])
    return s


def portada(f):
    im, d = lienzo(CIELO_ALTO)
    cielo(d, f); cerros(d); agua(d, f); orilla(d); muelle(d)
    q = cuadro(f)
    sp = mochila_espalda(pose_de_espaldas(respira(persona('yo', q['cerrado']), q['bob'])))
    poner(im, sp, 22, 25)                                                   # de pie en la orilla, mirando el agua y el sol
    d = ImageDraw.Draw(im)
    equipo(d, 17, 28, 0, 'bolsa')                                           # la bolsa de los equipos, a un lado
    grano_y_vineta(im, f)
    return im


def main():
    frames = [portada(f) for f in range(4)]
    guardar('portada', frames, AQUI / 'vinetas', png=True)
    g = frames[0].resize((N * ESCALA, N * ESCALA), Image.NEAREST).convert('RGBA')
    d = ImageDraw.Draw(g)
    fuente = AQUI.parent.parent / 'twine' / 'fuentes' / 'pixelify-sans.ttf'
    grande = ImageFont.truetype(str(fuente), 38); chica = ImageFont.truetype(str(fuente), 15)
    sombra = (20, 24, 34)
    d.text((26, 26), 'Denavi: Life', font=grande, fill=sombra); d.text((24, 24), 'Denavi: Life', font=grande, fill=(238, 228, 196))
    lineas = ['Escrito y programado por Rolando Chaparro Gehren', 'Música original de Rolando Chaparro Gehren', 'Versión prototipo en desarrollo · diciembre 2026']
    for i, t in enumerate(lineas):
        y = N * ESCALA - 66 + i * 18
        d.text((25, y + 1), t, font=chica, fill=sombra); d.text((24, y), t, font=chica, fill=(214, 204, 176))
    g.convert('RGB').save(AQUI.parent / 'previsualizacion' / 'portada.png')
    print('listo vinetas/portada.gif y previsualizacion/portada.png')


if __name__ == '__main__':
    main()
