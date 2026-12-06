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
from iso import _colores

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
ARENA_NEGRA = (60, 56, 58)          # arena volcánica bajo la luz del atardecer: gris muy oscuro, con un dejo frío
ARENA_LUZ = (84, 74, 66)            # la arena que mira al sol, más tibia
ARENA_CLARA = (76, 70, 70)
ARENA_OSC = (44, 40, 44)
ARENA_MOJADA = (78, 80, 84)         # la franja que moja el agua, más clara y con brillos del sol
BRILLO = (170, 150, 110)
AGUA_BAJA = (112, 148, 136)         # el agua baja junto a la orilla, más clara
ESPUMA = (206, 210, 194)
SOMBRA = (30, 27, 32)
PASTO_SECO = (112, 112, 70)
PIEDRA = ((126, 128, 130), (62, 66, 72), (92, 96, 100))
PIEDRA_OSC = ((96, 98, 100), (46, 50, 56), (70, 74, 78))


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
# borde de arriba a la derecha (el agua entra en lengüetas): por cada ix desde 31, en qué iy empieza la arena
TOPE = {31 + k: 10 + v for k, v in enumerate([0, 0, 1, 1, 2, 2, 2, 1, 1, 0, 0, 1, 2, 3, 3, 2, 2, 1, 1, 1, 2, 2, 3, 3, 3, 2, 1, 1, 2, 2, 3, 4, 4, 3, 3, 2, 2, 3, 3, 4])}


def orilla(d, f=0):
    """Arena negra (pedido del dueño): la losa escalonada en casi negro con grano de dos tonos, la franja mojada del
    borde con brillos del sol, rizos de arena en diagonal iso, piedritas de varios tonos (más cerca del agua) y las
    sombras largas de las piedras y del personaje cayendo hacia quien mira, porque el sol está al frente."""
    for iy, ix in BORDE.items():
        losa(d, ix + 1, iy, 0, 90, 1, ARENA_NEGRA)
    # el borde de arriba a la derecha no es una recta: el agua entra en lengüetas (TOPE: desde qué iy hay arena por cada ix)
    for ix, tope in TOPE.items():
        if tope > 10: losa(d, ix, 10, 0, 1, tope - 10, AGUA)
    # agua baja y espuma alrededor de toda la orilla; la espuma se mueve con el cuadro
    def costa(ix, iy, lado):
        # lado: celda de agua vecina a la arena, en (ix-1, iy) para el borde izquierdo o (ix, iy-1) para el de arriba
        ax, ay = (ix - 1, iy) if lado == 'izq' else (ix, iy - 1)
        bx, by = (ix - 2, iy) if lado == 'izq' else (ix, iy - 2)
        losa(d, bx, by, 0, 1, 1, mezcla(AGUA, AGUA_BAJA, 0.5))
        losa(d, ax, ay, 0, 1, 1, AGUA_BAJA)
        losa(d, ix, iy, 0, 1, 1, ARENA_MOJADA if (ix + iy) % 4 else mezcla(ARENA_MOJADA, BRILLO, 0.5))
        X, Y = iso(ax, ay)
        fase = (ix + iy + f) % 4
        if fase == 0: d.point([(X, Y + 1), (X + 1, Y + 1)], fill=ESPUMA)
        elif fase == 1: d.point([(X - 1, Y + 1), (X + 2, Y + 1)], fill=ESPUMA)
        elif fase == 2: d.point((X + 1, Y), fill=ESPUMA)
        if (ix * 3 + iy) % 7 == 0: d.point((X + 1, Y + 1), fill=mezcla(ESPUMA, BRILLO, 0.5))   # destello
    for iy, ix in BORDE.items():
        costa(ix, iy, 'izq')
        if iy % 5 == 2: X, Y = iso(ix, iy); d.point((X + 1, Y), fill=BRILLO)
    for ix, tope in TOPE.items():
        costa(ix, tope, 'arriba')
    # grano de la arena: tablero fino en dos tonos, solo sobre la arena (píxeles del color base)
    px = d._image.load()
    for y in range(HOR, N):
        t = min(1.0, (y - HOR) / 70)                                        # arriba (cerca del sol) más tibia; abajo, más fría y oscura
        base = mezcla(ARENA_LUZ, ARENA_NEGRA, t)
        for x in range(N):
            if px[x, y][:3] == ARENA_NEGRA:
                h = (x * 5 + y * 11) % 17
                px[x, y] = (*(ARENA_CLARA if h == 0 else ARENA_OSC if h == 7 else mezcla(base, ARENA_CLARA, 0.3) if h == 12 else base), 255)
    # rizos de arena: líneas claras cortas en diagonal iso, como las deja el viento
    for (ix, iy, n) in ((24, 18, 4), (28, 24, 5), (16, 34, 4), (22, 38, 6), (10, 46, 4), (30, 42, 5), (14, 54, 5), (26, 50, 4)):
        for k in range(n):
            a, b = iso(ix + k * 2, iy + k), iso(ix + k * 2 + 1, iy + k)
            d.line([a, b], fill=ARENA_CLARA)
            d.point((a[0], a[1] + 1), fill=ARENA_OSC)
    # manchas más oscuras (arena húmeda que quedó de una ola)
    for (ix, iy, w, h) in ((22, 21, 5, 2), (13, 33, 4, 3), (27, 31, 6, 2), (9, 45, 5, 2)):
        losa(d, ix, iy, 0, w, h, ARENA_OSC)
    # piedras grandes con su sombra larga hacia quien mira (hacia +iy en iso: abajo a la izquierda en pantalla)
    piedras = ((27, 13, 1, 1, 1, PIEDRA), (24, 17, 2, 1, 1, PIEDRA_OSC), (20, 22, 1, 1, 2, PIEDRA), (17, 29, 2, 2, 2, PIEDRA),
               (12, 36, 1, 1, 1, PIEDRA_OSC), (11, 42, 2, 1, 1, PIEDRA), (6, 47, 1, 1, 2, PIEDRA_OSC), (30, 26, 1, 1, 1, PIEDRA_OSC),
               (14, 34, 1, 1, 1, PIEDRA), (22, 14, 1, 1, 1, PIEDRA_OSC), (28, 39, 1, 1, 2, PIEDRA), (33, 46, 2, 1, 1, PIEDRA),
               (19, 52, 1, 1, 1, PIEDRA_OSC), (8, 56, 2, 2, 2, PIEDRA))
    for (ix, iy, w, h, alt, mat) in piedras:
        losa(d, ix, iy + h, 0, w, 2 + alt, SOMBRA)                          # la sombra: tan larga como alta la piedra, y un poco más
        losa(d, ix + w, iy + h, 0, 1, 1 + alt, SOMBRA)
    # la sombra del personaje, larga, antes de dibujarlo
    losa(d, 21, 26, 0, 2, 9, SOMBRA); losa(d, 22, 28, 0, 1, 8, SOMBRA)
    for (ix, iy, w, h, alt, mat) in piedras:
        prisma(d, ix, iy, 0, w, h, alt, mat)
        X, Y = iso(ix, iy); d.point((X + 1, Y + 1), fill=mezcla(mat[0], BRILLO, 0.5))     # el borde que mira al sol
    # piedritas: puntos sueltos de varios tonos, más cerca del agua
    tonos = ((120, 118, 112), (84, 82, 80), (96, 84, 70), (66, 64, 64), (138, 128, 110))
    for k in range(140):
        ix = (k * 7) % 36; iy = 12 + (k * 11) % 50
        borde = BORDE.get(iy, 0)
        if ix < borde + 1: continue
        if (k * 13) % 7 > 4 and ix > borde + 6: continue                     # lejos del agua, menos piedritas
        X, Y = iso(ix, iy); X += (k % 3); Y += (k % 2)
        if 0 <= X < N and HOR < Y < N:
            d.point((X, Y), fill=tonos[k % len(tonos)])
            if k % 4 == 0: d.point((X + 1, Y), fill=tonos[(k + 1) % len(tonos)]); d.point((X, Y + 1), fill=SOMBRA)
            elif k % 4 == 1: d.point((X + 1, Y), fill=SOMBRA)
    # piedras que asoman del agua
    for (ix, iy) in ((13, 26), (7, 40), (18, 19), (3, 50)):
        prisma(d, ix, iy, 0, 1, 1, 1, PIEDRA_OSC)
        X, Y = iso(ix, iy); d.line([(X - 3, Y + 1), (X + 4, Y + 1)], fill=AGUA_CLARA)
    # un tronco varado con su sombra
    X, Y = iso(27, 34); d.line([(X - 1, Y + 3), (X + 9, Y + 6)], fill=SOMBRA, width=2)
    d.line([(X, Y), (X + 10, Y + 3)], fill=(84, 60, 44), width=2); d.line([(X, Y + 1), (X + 10, Y + 4)], fill=LINEA)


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
    """La mochila vista por detrás: cuadrada sobre la espalda, con el bolsillo; el sampler no va aquí."""
    s = sp.copy(); d = ImageDraw.Draw(s)
    d.rectangle([12, 18, 19, 26], fill=(60, 90, 80), outline=LINEA)
    d.line([(13, 23), (18, 23)], fill=(44, 68, 60))                       # el bolsillo
    return s


def ep133_bajo_el_brazo(sp):
    """El EP-133 chico, del tamaño de una tablet (24 cm ≈ 6 px), apretado bajo el brazo derecho: se ve de canto por
    detrás, una placa crema con el borde oscuro y el bracito encima (pedido del dueño)."""
    s = sp.copy(); d = ImageDraw.Draw(s)
    c = _colores(s)
    d.rectangle([21, 20, 25, 27], fill=P['crema'], outline=LINEA)          # la placa (24 cm ≈ 7 px), vertical, asomando por fuera del torso
    d.line([(22, 21), (22, 26)], fill=P['crema_osc'])                       # el canto en sombra
    d.point((24, 22), fill=P['coral']); d.point((24, 24), fill=P['coral_osc'])   # pads que asoman
    d.rectangle([20, 19, 22, 21], fill=c['manga'])                          # el brazo que lo aprieta, por encima
    d.rectangle([21, 22, 22, 23], fill=c['piel'])                           # la mano
    return s


def portada(f):
    im, d = lienzo(CIELO_ALTO)
    cielo(d, f); cerros(d); agua(d, f); orilla(d, f)
    q = cuadro(f)
    sp = ep133_bajo_el_brazo(mochila_espalda(pose_de_espaldas(respira(persona('yo', q['cerrado']), q['bob']))))
    poner(im, sp, 22, 25)                                                   # de pie en la orilla, mirando el agua y el sol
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
