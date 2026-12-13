# Biblioteca isométrica para las escenas del juego (tanda 2): todo en la misma proyección que la pieza
# (2:1, unidades de 2x1 px), lienzo nativo de 160x160 escalado x4, paleta propia Noche austral.
# Mejoras respecto de pieza.py: prismas con contorno y tres tonos, piso embaldosado, muros con zócalo,
# utilería reutilizable (cama, escritorio, parlantes, escenario, mesón, poste, micro, tornamesa...),
# otras personas a partir del sprite del protagonista, emotes, y animación de cuatro cuadros
# (respiración, pestañeo, emote que flota y utilería que se mueve: lluvia, viento, olas, pantallas).
from pathlib import Path
from PIL import Image, ImageDraw

AQUI = Path(__file__).parent
ESCALA = 4
N = 160
OX, OY = 80, 64        # esquina trasera del piso en pantalla
LADO = 30              # lado del piso en unidades iso
ALTO = 52              # alto de los muros en px

# Paleta Noche austral (pieza.py) más algunos tonos de sombra; nada de la paleta de Nanopesos.
FONDO = (20, 28, 43)
NOCHE = (10, 14, 24)
TEXTO = (232, 220, 192)
ENLACE = (111, 211, 199)
LINEA = (14, 18, 28)
P = {
    'muro_izq': (46, 64, 87), 'muro_der': (59, 81, 114), 'muro_borde': (92, 118, 152), 'zocalo': (30, 40, 56),
    'piso_a': (74, 59, 53), 'piso_b': (66, 52, 47), 'piso_linea': (52, 40, 36),
    'coral': (242, 180, 90), 'coral_osc': (186, 124, 58), 'crema': (232, 220, 192), 'crema_osc': (176, 160, 132),
    'blanco': (246, 242, 230), 'madera': (132, 92, 66), 'madera_osc': (92, 62, 46), 'madera_clara': (164, 118, 86),
    'negro': (14, 18, 28), 'rosa': (86, 132, 126), 'teal': (73, 179, 163), 'azul': (63, 114, 214),
    'rojo': (224, 72, 72), 'amarillo': (255, 210, 74), 'verde': (67, 197, 110), 'gris': (86, 81, 95),
    'gris_osc': (59, 56, 70), 'plata': (179, 185, 195), 'piel': (240, 184, 138), 'pantalla': (29, 43, 77),
    'mar': (36, 62, 96), 'mar_claro': (62, 98, 140), 'cielo_dia': (74, 110, 142), 'cielo_tarde': (214, 150, 110),
    'pasto': (62, 94, 70), 'vereda': (96, 96, 104), 'vereda_b': (84, 84, 92), 'tela': (122, 70, 84),
    'tela_osc': (86, 48, 60), 'metal': (120, 126, 138),
}
# Materiales: (cara superior, cara izquierda, cara derecha)
MADERA = (P['madera_clara'], P['madera_osc'], P['madera'])
MADERA_OSC = (P['madera'], (70, 46, 34), P['madera_osc'])
NEGRO = ((70, 68, 82), (24, 24, 32), (44, 42, 54))
GRIS = ((150, 154, 164), P['gris_osc'], P['gris'])
CREMA = (P['blanco'], P['crema_osc'], P['crema'])
TELA = ((150, 92, 108), P['tela_osc'], P['tela'])
ROSA = ((120, 170, 160), (58, 92, 88), P['rosa'])
METAL = ((200, 206, 214), (84, 90, 100), P['metal'])
PASTO = ((82, 120, 90), (44, 70, 52), P['pasto'])

# El protagonista (ojos abiertos y cerrados), dibujado a mano: persona('yo') lo devuelve tal cual y de él sale también el
# cuerpo de todos los demás personajes (personajes.py). Decisión del dueño: el protagonista se queda con este sprite;
# el generado desde la cara de Alex está aparte en sprite/alex-00x.png.
ABIERTO = Image.open(AQUI / 'sprite/base-001.png').convert('RGBA')
CERRADO = Image.open(AQUI / 'sprite/base-002.png').convert('RGBA')
# colores del sprite: pelo (3), ropa (3), pantalón (2)
PELO = [(43, 27, 46), (74, 52, 80), (110, 79, 116)]
ROPA = [(79, 46, 52), (120, 70, 63), (156, 96, 80)]
PANTALON = [(46, 62, 98), (72, 96, 140)]
OTROS = {  # otras personas: pelo, ropa, pantalón
    'amiga': ([(120, 80, 50), (160, 112, 70), (196, 150, 100)], [(34, 58, 96), (52, 86, 136), (80, 120, 176)], [(40, 40, 50), (70, 70, 84)]),
    'musico': ([(24, 24, 30), (50, 50, 60), (90, 90, 100)], [(40, 90, 80), (60, 130, 118), (96, 170, 156)], [(46, 40, 60), (80, 70, 100)]),
    'mayor': ([(170, 170, 170), (205, 205, 205), (235, 235, 235)], [(96, 70, 50), (140, 104, 72), (180, 140, 100)], [(60, 50, 44), (96, 80, 70)]),
    'barman': ([(60, 30, 20), (110, 60, 36), (150, 90, 60)], [(30, 30, 36), (52, 52, 62), (84, 84, 96)], [(30, 30, 36), (52, 52, 62)]),
    'publico': ([(90, 40, 30), (150, 70, 50), (200, 110, 80)], [(44, 44, 52), (78, 78, 90), (112, 112, 126)], [(40, 48, 70), (64, 78, 110)]),
    'publico2': ([(200, 170, 90), (230, 200, 120), (245, 225, 160)], [(40, 80, 60), (60, 120, 90), (90, 160, 120)], [(30, 30, 36), (52, 52, 62)]),
    'publico3': ([(24, 24, 30), (50, 50, 60), (90, 90, 100)], [(120, 60, 90), (160, 90, 130), (200, 130, 170)], [(46, 40, 60), (80, 70, 100)]),
}


# ---------- proyección y prismas ----------
def iso(ix, iy, ox=OX, oy=OY):
    return ox + round((ix - iy) * 2), oy + round(ix + iy)


def prisma(d, x0, y0, z0, w, h, alt, mat, ox=OX, oy=OY, contorno=LINEA, aristas=True):
    """Prisma isométrico con contorno. (x0,y0) esquina trasera en el piso (unidades iso), z0 alto de la base en px,
    w hacia la derecha-abajo, h hacia la izquierda-abajo, alt en px. mat = (top, izq, der)."""
    top, izq, der = mat
    def p(ix, iy, z):
        X, Y = iso(ix, iy, ox, oy)
        return X, Y - z
    A, B, C, D = p(x0, y0, z0), p(x0 + w, y0, z0), p(x0 + w, y0 + h, z0), p(x0, y0 + h, z0)
    At, Bt, Ct, Dt = p(x0, y0, z0 + alt), p(x0 + w, y0, z0 + alt), p(x0 + w, y0 + h, z0 + alt), p(x0, y0 + h, z0 + alt)
    if alt > 0:
        d.polygon([Dt, Ct, C, D], fill=izq)
        d.polygon([Ct, Bt, B, C], fill=der)
    d.polygon([At, Bt, Ct, Dt], fill=top)
    if contorno:
        d.line([At, Bt, B, C, D, Dt, At], fill=contorno)
        if aristas and alt > 0:
            d.line([Dt, Ct, Bt], fill=contorno)
            d.line([Ct, C], fill=contorno)
    return dict(A=A, B=B, C=C, D=D, At=At, Bt=Bt, Ct=Ct, Dt=Dt)


def celda(At, c, r):
    """Pantalla de la celda (c, r) de la cara superior de un prisma cuyo vértice trasero es At:
    c avanza hacia la derecha-abajo, r hacia la izquierda-abajo. Devuelve el píxel izquierdo del par."""
    return At[0] + 2 * c - 2 * r, At[1] + c + r + 1


def par(d, At, c, r, color, color2=None):
    x, y = celda(At, c, r)
    d.point((x, y), fill=color); d.point((x + 1, y), fill=color2 or color)


def losa(d, x0, y0, z0, w, h, color, ox=OX, oy=OY, contorno=None):
    """Rombo plano (sin alto)."""
    pts = [iso(x0, y0, ox, oy), iso(x0 + w, y0, ox, oy), iso(x0 + w, y0 + h, ox, oy), iso(x0, y0 + h, ox, oy)]
    pts = [(x, y - z0) for x, y in pts]
    d.polygon(pts, fill=color, outline=contorno)
    return pts


def en_muro(d, muro, a, z, w, alt, color, contorno=None, ox=OX, oy=OY):
    """Paralelogramo pegado a un muro: muro 'izq' (corre por iy) o 'der' (corre por ix); a = desde la esquina,
    z = alto desde el piso, w = ancho en unidades iso, alt = alto en px. Devuelve los cuatro puntos."""
    if muro == 'der':
        p0, p1 = iso(a, 0, ox, oy), iso(a + w, 0, ox, oy)
    else:
        p0, p1 = iso(0, a, ox, oy), iso(0, a + w, ox, oy)
    pts = [(p0[0], p0[1] - z - alt), (p1[0], p1[1] - z - alt), (p1[0], p1[1] - z), (p0[0], p0[1] - z)]
    d.polygon(pts, fill=color, outline=contorno)
    return pts


# ---------- escenarios ----------
def lienzo(fondo=FONDO):
    im = Image.new('RGBA', (N, N), fondo)
    return im, ImageDraw.Draw(im)


def piso(d, lado=LADO, a=None, b=None, baldosa=3, ox=OX, oy=OY):
    a, b = a or P['piso_a'], b or P['piso_b']
    for i in range(0, lado, baldosa):
        for j in range(0, lado, baldosa):
            losa(d, i, j, 0, min(baldosa, lado - i), min(baldosa, lado - j), a if (i // baldosa + j // baldosa) % 2 == 0 else b, ox, oy)
    A, B, C, D = iso(0, 0, ox, oy), iso(lado, 0, ox, oy), iso(lado, lado, ox, oy), iso(0, lado, ox, oy)
    d.line([D, C, B], fill=LINEA)
    return A, B, C, D


def muros(d, lado=LADO, alto=ALTO, izq=None, der=None, ox=OX, oy=OY):
    izq, der = izq or P['muro_izq'], der or P['muro_der']
    A, B, D = iso(0, 0, ox, oy), iso(lado, 0, ox, oy), iso(0, lado, ox, oy)
    d.polygon([(A[0], A[1] - alto), (B[0], B[1] - alto), B, A], fill=der)
    d.polygon([(A[0], A[1] - alto), (D[0], D[1] - alto), D, A], fill=izq)
    # zócalo
    d.line([(D[0], D[1] - 3), (A[0], A[1] - 3), (B[0], B[1] - 3)], fill=P['zocalo'])
    d.line([(D[0], D[1] - 2), (A[0], A[1] - 2), (B[0], B[1] - 2)], fill=P['zocalo'])
    # aristas
    d.line([D, A, B], fill=LINEA)
    d.line([(A[0], A[1] - alto), A], fill=LINEA)
    d.line([(D[0], D[1] - alto), (A[0], A[1] - alto), (B[0], B[1] - alto)], fill=P['muro_borde'])
    d.line([(D[0], D[1] - alto), D], fill=LINEA)
    d.line([(B[0], B[1] - alto), B], fill=LINEA)


def ventana(d, muro='der', a=12, z=24, w=9, alt=18, noche=False, abierta=False, lluvia=False, f=0, ox=OX, oy=OY):
    cielo = NOCHE if noche else P['cielo_dia']
    pts = en_muro(d, muro, a, z, w, alt, cielo, P['madera_osc'], ox, oy)
    (x0, y0), (x1, y1) = pts[0], pts[2]
    # travesaños
    mx = (x0 + x1) // 2
    d.line([(mx, (pts[0][1] + pts[1][1]) // 2), (mx, (pts[3][1] + pts[2][1]) // 2)], fill=P['madera_osc'])
    d.line([(x0, y0 + alt // 2), (pts[1][0], pts[1][1] + alt // 2)], fill=P['madera_osc'])
    (x0, y0), dy = borde_superior(pts)                                   # desde la esquina izquierda, con la pendiente del muro
    if not noche and not lluvia:                                         # de día pasa un pájaro: dos alas que aletean, un píxel más allá por cuadro
        bx = 3 + f + (w * 2 - 10) * (a % 2); by = 3 + (f % 2)
        ala = (0, -1, 0, -1)[f]
        for sx, sy in ((bx, by + 1 + ala), (bx + 1, by), (bx + 2, by + 1 + ala)):
            if 1 <= sx < w * 2 - 1:
                d.point((x0 + sx, y0 + sy + int(sx * dy)), fill=P['madera_osc'])
    if noche:
        for k, (sx, sy) in enumerate(((2, 3), (w * 2 - 3, 5), (4, 11), (w * 2 - 5, 13))):
            if (k + f) % 4 != 1:
                d.point((x0 + sx, y0 + sy + int(sx * dy)), fill=P['crema'])
    elif abierta:
        d.line([(x0 + 2, y0 + 2 + int(2 * dy)), (x0 + 4, y0 + 2 + int(4 * dy))], fill=P['blanco'])
    if lluvia:
        for k in range(3):
            sx = 2 + k * 5 + (f * 2) % 5
            sy = 2 + (f * 3 + k * 4) % (alt - 6)
            if sx < w * 2 - 1:
                d.line([(x0 + sx, y0 + sy + int(sx * dy)), (x0 + sx, y0 + sy + 3 + int(sx * dy))], fill=(150, 190, 220))
    return pts


def borde_superior(pts):
    """La esquina superior izquierda en pantalla de un paralelogramo de en_muro y la pendiente de su borde superior,
    cualquiera sea el muro (en el izquierdo los puntos vienen al revés)."""
    (x0, y0), (x1, y1) = sorted([pts[0], pts[1]])
    return (x0, y0), (y1 - y0) / max(1, x1 - x0)


def afiche(d, muro='izq', a=4, z=26, w=6, alt=14, color=None, ox=OX, oy=OY):
    pts = en_muro(d, muro, a, z, w, alt, color or P['rosa'], P['coral_osc'], ox, oy)
    (x0, y0) = pts[0]
    dy = 1 if muro == 'der' else -1
    cx, cy = sum(p[0] for p in pts) // 4, sum(p[1] for p in pts) // 4
    d.line([(cx + 1, cy - 4), (cx + 1, cy + 1)], fill=P['crema']); d.line([(cx + 1, cy - 4), (cx + 3, cy - 3)], fill=P['crema'])
    d.rectangle([cx - 1, cy, cx + 1, cy + 2], fill=P['crema'])  # una nota grande
    (bx0, by0), (bx1, by1) = pts[3], pts[2]
    d.line([(bx0 + (2 if bx1 > bx0 else -2), by0 - 3), (bx1 - (2 if bx1 > bx0 else -2), by1 - 3)], fill=P['crema_osc'])  # texto del afiche
    return pts


def repisa(d, muro='izq', a=12, z=36, w=8, ox=OX, oy=OY):
    """Tabla en el muro con libros de lomos de colores y una planta chica."""
    pts = en_muro(d, muro, a, z, w, 2, P['madera_osc'], LINEA, ox, oy)
    (x0, y0), (x1, y1) = sorted([pts[3], pts[2]])
    n = (x1 - x0) // 2 - 1
    for k in range(n):
        t = (k * 2 + 2) / max(1, x1 - x0); x = x0 + 2 + k * 2; y = round(y0 + (y1 - y0) * t)
        c = (P['coral'], P['teal'], P['crema'], P['tela'], P['azul'], P['amarillo'], P['verde'])[(k * 5) % 7]
        alto = 7 + (k % 3)
        d.line([(x, y - 2), (x, y - alto)], fill=c); d.point((x, y - alto), fill=LINEA)
    d.rectangle([x1 - 3, y1 - 5, x1 - 1, y1 - 3], fill=P['coral_osc'])        # macetero
    d.point([(x1 - 3, y1 - 7), (x1 - 1, y1 - 7), (x1 - 2, y1 - 6), (x1 - 2, y1 - 8)], fill=P['pasto'])


def planta(d, x, y, alto=14, ox=OX, oy=OY, f=0):
    """Planta de piso en un macetero."""
    # macetero redondo de greda: base, cuerpo, borde y tierra
    X, Y = iso(x, y, ox, oy); X += 0; Y += 3                       # centro de la base en el piso
    d.ellipse([X - 4, Y - 2, X + 4, Y + 2], fill=(120, 80, 50), outline=LINEA)
    d.rectangle([X - 4, Y - 6, X + 4, Y], fill=(160, 110, 70)); d.line([(X - 4, Y - 6), (X - 4, Y)], fill=LINEA); d.line([(X + 4, Y - 6), (X + 4, Y)], fill=LINEA)
    d.line([(X - 2, Y - 5), (X - 2, Y - 1)], fill=(200, 140, 90))  # luz
    d.ellipse([X - 4, Y - 8, X + 4, Y - 4], fill=(200, 140, 90), outline=LINEA)
    d.ellipse([X - 2, Y - 7, X + 2, Y - 5], fill=(60, 44, 36))      # tierra
    Y -= 6
    d.line([(X, Y), (X, Y - alto)], fill=(44, 70, 52))
    mece = (0, 1, 1, 0)[f % 4]                                      # las dos hojas de arriba se mecen un píxel
    for k, (dx, dy) in enumerate(((-4, -6), (4, -8), (-3, -11), (3 + mece, -13), (mece, -alto - 2))):
        d.ellipse([X + dx - 2, Y + dy - 1, X + dx + 2, Y + dy + 1], fill=P['pasto'] if k % 2 else (82, 120, 90), outline=(44, 70, 52))


def cortinas(d, pts, color=None):
    """Dos paños a los lados de una ventana (pts: los cuatro puntos de la ventana)."""
    color = color or P['tela']
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = pts
    if x1 < x0:                                                     # en el muro izquierdo los puntos vienen al revés: la barra se iba al techo
        (x0, y0), (x1, y1), (x2, y2), (x3, y3) = (x1, y1), (x0, y0), (x3, y3), (x2, y2)
    dy = (y1 - y0) / max(1, (x1 - x0))
    for sx in (-3, x1 - x0 + 1):
        x = x0 + sx; yt = y0 + int(sx * dy) - 2; yb = y3 + int(sx * dy) + 3
        d.rectangle([x - 1, yt, x + 1, yb], fill=color, outline=P['tela_osc'])
    d.line([(x0 - 4, y0 - 3), (x1 + 3, y1 - 3)], fill=P['madera_osc'])  # barra


def lampara(d, x, y, z, encendida=True, ox=OX, oy=OY, f=0):
    X, Y = iso(x, y, ox, oy); Y -= z
    d.line([(X, Y), (X, Y - 6)], fill=P['metal'])
    d.polygon([(X - 3, Y - 6), (X + 3, Y - 6), (X + 2, Y - 10), (X - 2, Y - 10)], fill=P['coral'] if encendida else P['crema_osc'], outline=LINEA)
    if encendida:
        d.point([(X - 4, Y - 4), (X + 4, Y - 4), (X, Y - 2)], fill=P['amarillo'])
        im = getattr(d, '_image', None)                                     # halo cálido (afinado de 2026-12-07)
        if im is not None and im.mode == 'RGBA':
            capa = Image.new('RGBA', im.size, (0, 0, 0, 0)); dc = ImageDraw.Draw(capa)
            r = (0, 1, 1, 0)[f % 4]                                             # el halo respira un píxel
            dc.ellipse([X - 14 - r, Y - 18 - r, X + 14 + r, Y + 2 + r], fill=(255, 200, 120, 22)); dc.ellipse([X - 8, Y - 14, X + 8, Y - 2], fill=(255, 210, 140, 26))
            px, pc = im.load(), capa.load()                                 # el halo no sale de la pieza: nada sobre el fondo del lienzo
            for yy in range(max(0, Y - 18), min(im.height, Y + 3)):
                for xx in range(max(0, X - 14), min(im.width, X + 15)):
                    if px[xx, yy][:3] in (FONDO, NOCHE): pc[xx, yy] = (0, 0, 0, 0)
            im.alpha_composite(capa)


def estante(d, x=4, w=6, alto=26, ox=OX, oy=OY):
    """Estante de piso contra el muro del fondo derecho (corre por ix desde x, w de ancho, 2 de fondo), lleno de libros
    de lomos de colores en la cara visible, la del frente."""
    r = prisma(d, x, 0, 0, w, 2, alto, MADERA_OSC, ox, oy)
    (bx, by), (cx, cy) = sorted([r['D'], r['C']])      # borde inferior de la cara del frente, de izquierda a derecha
    repisas = 3
    for k in range(1, repisas + 1):                     # tablas
        z = alto * k // (repisas + 1)
        d.line([(bx, by - z), (cx, cy - z)], fill=P['madera_clara'])
        d.line([(bx, by - z + 1), (cx, cy - z + 1)], fill=LINEA)
    n = (cx - bx) // 2
    for k in range(repisas + 1):                        # libros sobre cada tabla (y sobre el piso del estante)
        z0 = alto * k // (repisas + 1) + 2
        for i in range(1, n):
            if (i * 7 + k * 3) % 5 == 0: continue        # un hueco de vez en cuando
            X = bx + i * 2; Y = by + (cy - by) * (X - bx) // max(1, cx - bx) - z0
            c = (P['coral'], P['teal'], P['crema'], P['tela'], P['azul'], P['amarillo'], P['verde'])[(i * 3 + k) % 7]
            h_libro = 5 + (i + k) % 3
            d.line([(X, Y), (X, Y - h_libro)], fill=c); d.point((X, Y - h_libro), fill=LINEA)
    return r


def velador(d, x, y, noche=False, ox=OX, oy=OY, f=0):
    """Mesa de noche angosta (3 × 1) con cajón y lámpara encima (encendida de noche)."""
    r = prisma(d, x, y, 0, 3, 1, 7, MADERA, ox, oy)
    (bx, by), (cx, cy) = sorted([r['B'], r['C']])
    d.line([(bx + 1, by - 4), (cx - 1, cy - 4)], fill=LINEA)         # el cajón
    d.point(((bx + cx) // 2, (by + cy) // 2 - 3), fill=P['coral'])    # el tirador
    lampara(d, x + 1, y, 7, encendida=noche, ox=ox, oy=oy, f=f)
    return r


def alfombra(d, x, y, w, h, ox=OX, oy=OY):
    """Alfombra con borde claro y rombos tejidos."""
    losa(d, x, y, 0, w, h, P['crema_osc'], ox, oy, contorno=P['piso_linea'])
    losa(d, x + 1, y + 1, 0, w - 2, h - 2, (86, 108, 112), ox, oy)
    for i in range(2, w - 2, 3):
        for j in range(2, h - 2, 3):
            losa(d, x + i, y + j, 0, 1, 1, (120, 140, 140), ox, oy)


def zapatillas(d, x, y, ox=OX, oy=OY):
    """Un par de zapatillas en el piso, una al lado de la otra."""
    for k in (0, 1):
        # suela crema abajo, empeine oscuro con una franja coral: se lee como zapatilla y no como un papel
        prisma(d, x + k * 3, y, 0, 2, 4, 1, (P['crema'], (200, 196, 180), (214, 210, 196)), ox, oy)
        prisma(d, x + k * 3, y, 1, 2, 3, 2, ((60, 62, 80), (44, 46, 60), (76, 78, 98)), ox, oy)
        X, Y = iso(x + k * 3 + 1, y + 2, ox, oy); d.line([(X - 1, Y - 2), (X + 1, Y - 1)], fill=P['coral'])


def pieza(noche=False, f=0, ventana_en='der', lluvia=False, ox=OX, oy=OY):
    im, d = lienzo(NOCHE if noche else FONDO)
    muros(d, izq=(32, 44, 62) if noche else None, der=(42, 58, 84) if noche else None, ox=ox, oy=oy)
    piso(d, a=(58, 46, 42) if noche else None, b=(52, 41, 37) if noche else None, ox=ox, oy=oy)
    if ventana_en:
        pts = ventana(d, ventana_en, 14, 22, 9, 18, noche=noche, lluvia=lluvia, f=f, ox=ox, oy=oy)
        cortinas(d, pts)
    afiche(d, 'izq', 3, 22, 6, 14, ox=ox, oy=oy)
    repisa(d, 'izq', 11, 34, 9, ox=ox, oy=oy)
    alfombra(d, 8, 14, 9, 8, ox=ox, oy=oy)                      # al centro de la pieza, antes de los muebles
    estante(d, 10, 4, ox=ox, oy=oy)                              # contra el muro del fondo, corrido a la derecha para no quedar detrás de la cabeza en el escritorio
    velador(d, LADO - 3, 0, noche=noche, ox=ox, oy=oy, f=f)           # en el rincón derecho, junto a la cabecera de la cama
    zapatillas(d, LADO - 8, 18, ox=ox, oy=oy)                    # a los pies de la cama
    planta(d, 1, LADO - 5, ox=ox, oy=oy, f=f)
    im.info['noche'] = noche
    return im, d


def sala_ensayo(f=0):
    im, d = lienzo((16, 20, 30))
    muros(d, izq=(54, 50, 62), der=(66, 62, 76))
    # paneles de espuma en los muros
    for a in range(2, LADO - 4, 6):
        en_muro(d, 'der', a, 20, 5, 10, (52, 48, 60), (40, 36, 46))
        en_muro(d, 'izq', a, 20, 5, 10, (44, 40, 52), (36, 32, 42))
    piso(d, a=(60, 58, 66), b=(54, 52, 60))
    alfombra(d, 10, 12, 10, 8)                                     # alfombra vieja al centro, como en todo garage de ensayo
    afiche(d, 'der', 20, 36, 6, 12, color=P['teal'])              # afiche de un toque sobre los paneles
    return im, d


def bar(f=0):
    im, d = lienzo((18, 14, 22))
    muros(d, izq=(70, 40, 48), der=(86, 50, 58))
    piso(d, a=(50, 36, 34), b=(44, 32, 30))
    # guirnalda de ampolletas en el muro derecho
    for k in range(6):
        x, y = iso(3 + k * 4, 0)
        c = P['amarillo'] if (k + f) % 3 else P['coral_osc']
        d.point((x, y - ALTO + 8 + (k % 2) * 2), fill=c)
        d.line([(x, y - ALTO + 5), (x, y - ALTO + 7 + (k % 2) * 2)], fill=LINEA)
    botellas(d, 'der', 18, 30, 8); botellas(d, 'der', 18, 20, 8)      # repisas de botellas sobre la barra
    return im, d


def oficina(f=0):
    im, d = lienzo((26, 30, 40))
    muros(d, izq=(78, 84, 98), der=(96, 104, 120))
    piso(d, a=(110, 112, 118), b=(100, 102, 108))
    # persiana en el muro derecho
    pts = en_muro(d, 'der', 10, 20, 12, 22, (140, 150, 160), (90, 96, 106))
    for k in range(2, 22, 3):
        d.line([(pts[0][0], pts[0][1] + k), (pts[1][0], pts[1][1] + k)], fill=(96, 104, 116))
    # detalle de oficina según referencias: archivador contra el muro del fondo, reloj y calendario en el muro
    # izquierdo, planta en el rincón
    r = prisma(d, LADO - 6, 1, 0, 4, 3, 16, GRIS)
    for k in (5, 10):
        d.line([(r['D'][0] + 1, r['D'][1] - k), (r['C'][0] - 1, r['C'][1] - k)], fill=(70, 74, 86))
    X, Y = iso(0, 16); Y -= 38
    d.ellipse([X - 4, Y - 4, X + 4, Y + 4], fill=P['crema'], outline=LINEA)
    d.line([(X, Y), (X, Y - 3)], fill=LINEA); d.line([(X, Y), (X + 2, Y + 1)], fill=LINEA)
    pts = en_muro(d, 'izq', 22, 30, 5, 7, P['crema'], LINEA)
    d.line([pts[0], pts[1]], fill=P['rojo'], width=2)
    planta(d, 1, LADO - 5, f=f)
    return im, d


def tienda(f=0):
    im, d = lienzo((22, 20, 30))
    muros(d, izq=(70, 58, 56), der=(88, 72, 68))
    piso(d, a=(80, 66, 56), b=(70, 58, 50))
    # repisas con discos en ambos muros
    for muro in ('izq', 'der'):
        for z in (14, 32):
            pts = en_muro(d, muro, 2, z, LADO - 6, 2, P['madera_osc'], LINEA)
            (x0, y0), (x1, y1) = sorted([pts[3], pts[2]])        # en el muro izquierdo los puntos vienen al revés y no se dibujaba ningún disco
            n = (x1 - x0) // 2
            for k in range(n):
                t = k / max(1, n)
                x = x0 + k * 2
                y = round(y0 + (y1 - y0) * t)
                c = (P['coral'], P['teal'], P['crema'], P['tela'], P['azul'], P['amarillo'])[(k * 7 + z) % 6]
                d.line([(x, y - 2), (x, y - 10)], fill=c)
                d.point((x, y - 10), fill=LINEA)
    planta(d, 1, LADO - 5, f=f)
    return im, d


def arbol(d, x, y, noche=False, alto=10, ox=OX, oy=OY):
    """Árbol chico de dos tonos (referencias de plazas isométricas): tronco y copa redonda con brillo arriba."""
    X, Y = iso(x, y, ox, oy)
    d.rectangle([X - 1, Y - alto, X + 1, Y], fill=(70, 46, 34), outline=LINEA)
    claro, osc = ((82, 120, 90), (44, 70, 52)) if not noche else ((40, 62, 48), (22, 36, 28))
    d.ellipse([X - 8, Y - alto - 12, X + 8, Y - alto + 2], fill=osc, outline=LINEA)
    d.ellipse([X - 6, Y - alto - 12, X + 4, Y - alto - 5], fill=claro)


def arbusto(d, x, y, noche=False, ox=OX, oy=OY):
    X, Y = iso(x, y, ox, oy)
    claro, osc = ((82, 120, 90), (44, 70, 52)) if not noche else ((40, 62, 48), (22, 36, 28))
    d.ellipse([X - 5, Y - 5, X + 5, Y + 1], fill=osc, outline=LINEA)
    d.ellipse([X - 3, Y - 5, X + 2, Y - 2], fill=claro)


def pavimento(d, y0, a=(96, 98, 108), b=(84, 86, 96), paso=10):
    """Suelo pavimentado que llena el cuadro desde y0: dos familias de juntas en las diagonales iso."""
    d.rectangle([0, y0, N, N], fill=a)
    for c in range(-2 * N, 3 * N, paso):
        d.line([(c, y0), (c + 2 * (N - y0), N)], fill=b); d.line([(c, y0), (c - 2 * (N - y0), N)], fill=b)


def baranda(d, y, color=(70, 110, 130), postes=16):
    """Baranda de costanera o terminal: dos barras y postes, a lo ancho del cuadro."""
    for x in range(4, N, postes): d.line([(x, y - 9), (x, y)], fill=color); d.point((x, y - 10), fill=(120, 160, 176))
    d.line([(0, y - 8), (N, y - 8)], fill=color); d.line([(0, y - 4), (N, y - 4)], fill=color)


def fachada(d, y0, alto=38, noche=False, color=(150, 120, 100), vitrina=None):
    """Una fachada de calle a lo ancho del cuadro, vista de frente detrás de la vereda: muro con ventanas (con luz de
    noche), una puerta y una cornisa; vitrina=(x, w) deja un ventanal iluminado para una tienda."""
    osc = tuple(max(0, c - 40) for c in color)
    d.rectangle([0, y0 - alto, N, y0], fill=color); d.rectangle([0, y0 - alto - 3, N, y0 - alto], fill=osc)
    for x in range(8, N, 12):                                                   # líneas de ladrillo/estuco
        d.line([(x, y0 - alto + 2), (x, y0 - 2)], fill=osc) if x % 24 == 8 else None
    luz = (240, 200, 120) if noche else (120, 150, 170)
    for x in range(6, N - 8, 22):
        d.rectangle([x, y0 - alto + 8, x + 7, y0 - alto + 17], fill=luz if (x // 22) % 3 else (60, 70, 90), outline=LINEA)
        d.line([(x + 3, y0 - alto + 8), (x + 3, y0 - alto + 17)], fill=LINEA)
    d.rectangle([N - 30, y0 - 16, N - 22, y0], fill=P['madera_osc'], outline=LINEA); d.point((N - 24, y0 - 8), fill=P['amarillo'])   # la puerta
    if vitrina:
        x, w = vitrina
        d.rectangle([x, y0 - alto + 6, x + w, y0 - 2], fill=(90, 110, 130) if noche else (120, 150, 170), outline=P['madera_osc'])
        d.rectangle([x, y0 - alto + 4, x + w, y0 - alto + 6], fill=P['coral'])                                    # el letrero
    d.line([(0, y0), (N, y0)], fill=osc)


def vapor(d, X, Y, f=0, c=(214, 214, 222)):
    """Vapor que sube de una tetera o una taza: tres puntos que suben y se corren con el cuadro."""
    for k in range(3):
        y = Y - 2 - ((k * 3 + f * 2) % 9); x = X + ((k + f + (y // 3)) % 3) - 1
        d.point((x, y), fill=c)


def exterior(cielo=None, suelo=None, f=0, mar=False, noche=False, lluvia=False, arboles=True, calle=False, vitrina=None):
    """Al aire libre, con el cuadro entero (crítica del dueño, 2026-12-07: nada de losa flotando): cielo con bandas o
    estrellas y luna; al fondo cerros nevados, el mar con baranda, o una fachada de calle; el suelo llega hasta el
    borde: pasto con un sendero y árboles a los lados, o pavimento con juntas iso (calle, terminal). Los objetos y la
    gente siguen en coordenadas iso; el suelo del plano iso empieza en la línea del horizonte (y ≈ 52)."""
    cielo = cielo or (NOCHE if noche else P['cielo_dia'])
    im, d = lienzo(cielo)
    if noche and not lluvia:
        for k in range(14):
            d.point(((k * 37 + 11) % N, (k * 23 + 5) % 40), fill=(150, 160, 190) if (k + f) % 4 else (90, 100, 130))
        d.ellipse([128, 14, 138, 24], fill=(226, 222, 200)); d.ellipse([131, 12, 140, 21], fill=cielo)
    if not noche:
        for k, m in enumerate((0.9, 0.82, 0.74)):
            d.rectangle([0, 14 + k * 8, N, 22 + k * 8], fill=tuple(int(c * m) for c in cielo))
    cerro = (40, 58, 70) if not noche else (18, 24, 36); nieve = (200, 206, 214) if not noche else (70, 80, 100)
    if calle:
        pav = ((70, 72, 82), (58, 60, 70)) if noche else (P['vereda'], P['vereda_b'])
        fachada(d, 56, noche=noche, vitrina=vitrina); pavimento(d, 56, *pav)
        d.rectangle([0, 56, N, 58], fill=(120, 122, 132) if not noche else (90, 92, 104))                          # el zócalo de la fachada
        d.rectangle([0, 124, N, 126], fill=(150, 152, 160) if not noche else (110, 112, 124))                      # la solera
        d.rectangle([0, 127, N, N], fill=(70, 72, 80) if not noche else (40, 42, 52))                               # la calle
        for x in range(-8, N + 8, 12): d.line([(x, 142), (x + 5, 142)], fill=(190, 180, 120) if not noche else (120, 112, 80))
    elif mar:
        d.polygon([(0, 44), (30, 30), (62, 40), (98, 26), (130, 38), (160, 32), (160, 48), (0, 48)], fill=cerro)
        for (x, y) in ((30, 30), (98, 26)): d.polygon([(x - 4, y + 3), (x, y), (x + 4, y + 3)], fill=nieve)
        d.rectangle([0, 46, N, 56], fill=P['mar'] if not noche else (20, 34, 56))
        for k in range(9): x = (k * 19 + f * 2) % N; d.line([(x, 48 + (k * 5) % 8), (x + 5, 48 + (k * 5) % 8)], fill=P['mar_claro'] if not noche else (50, 74, 110))
        pavimento(d, 56, *(suelo or ((96, 98, 108), (84, 86, 96)))); baranda(d, 56)
    else:
        d.polygon([(0, 46), (34, 30), (70, 42), (104, 28), (136, 40), (160, 34), (160, 52), (0, 52)], fill=cerro)
        for (x, y) in ((34, 30), (104, 28)): d.polygon([(x - 4, y + 3), (x, y), (x + 4, y + 3)], fill=nieve)
        pasto = (48, 74, 56) if not noche else (20, 32, 30); mata = (62, 96, 66) if not noche else (28, 44, 40)
        d.rectangle([0, 50, N, N], fill=pasto)
        for k in range(60): x = (k * 37 + 5) % N; y = 54 + (k * 23) % 104; d.point([(x, y), (x + 1, y - 1)], fill=mata)
        if suelo:                                                                     # una explanada pisada (maicillo) donde pasa la escena
            a, b = suelo; d.polygon([(0, 150), (0, 118), (60, 70), (150, 70), (160, 76), (60, 160), (0, 160)], fill=a)
            for c in range(-2 * N, 3 * N, 10): d.line([(c, 70), (c - 180, 160)], fill=b)
        else:
            d.polygon([(0, 142), (0, 126), (96, 60), (116, 60), (26, 160), (0, 160)], fill=(150, 136, 104) if not noche else (60, 60, 56))
            d.line([(0, 126), (96, 60)], fill=(176, 160, 124) if not noche else (74, 74, 70))
        if arboles:
            for (x, y) in ((-12, 2), (34, -8), (-16, 24), (38, 14)): arbol(d, x, y, noche, alto=12)
            arbusto(d, 36, 26, noche); arbusto(d, -14, 36, noche)
    if lluvia:
        for k in range(26):
            x = (k * 13 + f * 4) % N
            y = (k * 29 + f * 9) % N
            d.line([(x, y), (x - 1, y + 4)], fill=(150, 180, 210))
    return im, d


# ---------- utilería ----------
def escritorio(d, x, y, w=12, h=6, alt=11, mat=MADERA):
    prisma(d, x, y, 0, w, h, alt, mat)
    # patas visibles como sombra: nada más (el prisma macizo lee bien a esta escala)


def mesa_chica(d, x, y, w=6, h=6, alt=9):
    prisma(d, x, y, alt - 2, w, h, 2, MADERA)
    for px, py in ((x, y), (x + w - 1, y), (x, y + h - 1), (x + w - 1, y + h - 1)):
        prisma(d, px, py, 0, 1, 1, alt - 2, MADERA_OSC, contorno=None)


def silla(d, x, y, mirando='der', ox=OX, oy=OY):
    """Silla chica y negra (decisión del dueño): asiento 3×3 y respaldo delgado. 'der': respaldo al lado izquierdo (mira
    a la derecha); 'frente': respaldo hacia la pieza (mira al muro del fondo); otro: respaldo atrás (mira al frente)."""
    prisma(d, x, y, 0, 4, 3, 6, NEGRO, ox, oy)
    if mirando == 'der':
        prisma(d, x, y, 6, 1, 3, 9, NEGRO, ox, oy)
    elif mirando == 'frente':
        prisma(d, x, y + 2, 6, 4, 1, 9, NEGRO, ox, oy)
    else:
        prisma(d, x, y, 6, 4, 1, 9, NEGRO, ox, oy)


def cama(d, x, y, w=9, h=15, mat=TELA):
    prisma(d, x, y, 0, w, 1, 14, MADERA_OSC)         # respaldo en la cabecera
    prisma(d, x, y, 0, w, h, 5, MADERA_OSC)
    prisma(d, x, y, 5, w, h, 3, CREMA)
    prisma(d, x, y + 5, 8, w, h - 5, 2, mat)        # frazada
    if mat is TELA:                                   # colcha a cuadros (como las colchas de retazos de las referencias)
        for i in range(0, w, 2):
            for j in range(0, h - 5, 2):
                if (i // 2 + j // 2) % 2:
                    losa(d, x + i, y + 5 + j, 10, min(2, w - i), min(2, h - 5 - j), (134, 100, 120))
        A, B, C, D = [iso(px_, py_) for px_, py_ in ((x, y + 5), (x + w, y + 5), (x + w, y + h), (x, y + h))]
        d.line([(A[0], A[1] - 10), (B[0], B[1] - 10), (C[0], C[1] - 10), (D[0], D[1] - 10), (A[0], A[1] - 10)], fill=LINEA)
    prisma(d, x + 1, y + 1, 8, w - 2, 3, 2, CREMA)   # almohada


def parlante(d, x, y, alt=16, w=4, h=4, f=0):
    r = prisma(d, x, y, 0, w, h, alt, NEGRO)
    # cono en la cara derecha (frente)
    cx = (r['Ct'][0] + r['Bt'][0]) // 2
    cy = (r['C'][1] + r['Ct'][1]) // 2 + 1
    d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=(28, 28, 36), outline=P['gris'])
    d.point((cx, cy), fill=P['plata'])
    d.point((cx, cy - 6), fill=P['verde'] if f % 4 != 3 else (40, 90, 60))   # el led respira con el cuadro


def amplificador(d, x, y):
    r = prisma(d, x, y, 0, 6, 4, 9, NEGRO)
    cx = (r['Ct'][0] + r['Bt'][0]) // 2
    cy = (r['C'][1] + r['Ct'][1]) // 2 + 1
    d.rectangle([cx - 3, cy - 1, cx + 3, cy + 2], fill=(50, 48, 60))
    for k in range(3):
        d.point((cx - 2 + k * 2, cy - 4), fill=P['plata'])
    d.point((cx + 3, cy - 4), fill=P['rojo'])


def microfono(d, x, y, alt=24, z=0):
    """Pie de micro: base en el piso (o sobre la tarima, z), caña de metal y cápsula gris con la rejilla oscura."""
    X, Y = iso(x, y); Y -= z
    d.line([(X - 3, Y), (X + 3, Y)], fill=LINEA)
    d.line([(X, Y), (X, Y - alt)], fill=P['metal'])
    d.rectangle([X - 1, Y - alt - 4, X + 1, Y - alt], fill=P['gris'], outline=LINEA)
    d.point((X, Y - alt - 3), fill=(40, 40, 50))


def telon(d, muro, a, w, alt=ALTO - 8, ox=OX, oy=OY):
    """Cortina oscura detrás del escenario (como en los bares de las referencias): paño granate con pliegues verticales."""
    pts = en_muro(d, muro, a, 0, w, alt, (72, 30, 44), (40, 18, 26), ox, oy)
    (tx0, ty0), (tx1, ty1), (bx1, by1), (bx0, by0) = pts
    n = abs(tx1 - tx0) // 3
    for k in range(1, n):
        t = k / n
        d.line([(round(tx0 + (tx1 - tx0) * t), round(ty0 + (ty1 - ty0) * t)),
                (round(bx0 + (bx1 - bx0) * t), round(by0 + (by1 - by0) * t))], fill=(54, 22, 34) if k % 2 else (84, 38, 52))


def botellas(d, muro='der', a=18, z=30, w=8, ox=OX, oy=OY):
    """Repisa con botellas detrás de la barra."""
    pts = en_muro(d, muro, a, z, w, 2, P['madera_osc'], LINEA, ox, oy)
    (x0, y0), (x1, y1) = sorted([pts[3], pts[2]])
    for k in range((x1 - x0) // 3):
        x = x0 + 2 + k * 3; y = round(y0 + (y1 - y0) * (x - x0) / max(1, x1 - x0))
        c = (P['verde'], P['teal'], P['amarillo'], P['coral_osc'], P['crema'])[k % 5]
        d.line([(x, y - 2), (x, y - 6)], fill=c); d.point((x, y - 7), fill=LINEA)
        d.point((x, y - 3), fill=P['crema'])


def escenario(d, x, y, w, h, alt=6):
    r = prisma(d, x, y, 0, w, h, alt, MADERA_OSC)
    # borde delantero iluminado, como las tarimas de las referencias
    d.line([r['Dt'], r['Ct'], r['Bt']], fill=(150, 112, 80))


def meson(d, x, y, w, h=4, alt=12):
    prisma(d, x, y, 0, w, h, alt, MADERA)
    X, Y = iso(x + 1, y + 1)
    for k, c in enumerate((P['teal'], P['coral'], P['verde'], P['crema'])):
        d.line([(X + k * 4, Y - alt - 4), (X + k * 4, Y - alt - 1)], fill=c)


def poste(d, x, y, alt=46, luz=True):
    X, Y = iso(x, y)
    prisma(d, x, y, 0, 1, 1, alt, METAL)
    if luz:
        d.rectangle([X - 3, Y - alt - 4, X + 3, Y - alt - 1], fill=P['amarillo'], outline=LINEA)
    return X, Y


TAMANOS = {  # celdas (ancho, fondo) de la cara superior de cada equipo, a la escala del cuerpo (ESCENAS.md: ~27 px por metro)
    'ep133': (3, 3), 'd1': (4, 2), 'b1': (4, 2), 'mpk': (6, 3), 'xenyx': (3, 3), 'notebook': (4, 3), 'libreta': (4, 3),
    'taza': (2, 2), 'tornamesa': (6, 6), 'radio': (5, 3), 'grabador': (2, 3), 'celular': (2, 1), 'sp404': (4, 5), 'sp404sx': (4, 5),
}


def equipo(d, x, y, z, tipo):
    """Equipos chicos sobre una superficie (z = alto de la superficie), a la escala del cuerpo (TAMANOS)."""
    if tipo.endswith('_chico'): tipo = tipo[:-6]               # nombres viejos de las versiones a escala
    if tipo == 'ep133':
        # sampler de bolsillo (24 cm ≈ 3 celdas): caja crema, pantalla y luz atrás, 2x3 pads naranjos, perilla
        r = prisma(d, x, y, z, 3, 3, 1, CREMA)
        A = r['At']
        d.point(celda(A, 0, 0), fill=P['pantalla']); d.point(celda(A, 1, 0), fill=P['teal'])
        for rr in (1, 2):
            for c in range(3): d.point(celda(A, c, rr), fill=P['coral'] if (c + rr) % 2 else P['coral_osc'])
        d.point(celda(A, 2, 0), fill=P['negro'])
    elif tipo == 'sp404':
        # sampler de mesa (18 x 28 cm, 7 cm de alto; se dibuja algo más grande, 4 x 5 celdas, para que se lea; referencia:
        # roland.com/global/products/sp-404mk2/media): cuerpo grafito, cuatro perillas atrás, la pantalla al centro entre los
        # botones de efectos, y adelante la grilla de pads con luces celestes y rosadas más la columna de botones a la derecha
        r = prisma(d, x, y, z, 4, 5, 2, NEGRO)
        A = r['At']
        for c in range(4): d.point(celda(A, c, 0), fill=P['plata'])                                        # las perillas
        d.point(celda(A, 0, 1), fill=P['gris']); d.point(celda(A, 3, 1), fill=P['gris'])                   # botones de efectos
        for c in (1, 2): d.point(celda(A, c, 1), fill=P['blanco'])                                          # la pantalla
        for rr in (2, 3, 4):
            for c in range(3): d.point(celda(A, c, rr), fill=(120, 220, 240) if (c + rr) % 2 else (236, 110, 200))  # los pads
            d.point(celda(A, 3, rr), fill=P['gris_osc'])                                                    # botones de la derecha
    elif tipo == 'sp404sx':
        # el SP-404SX de segunda mano (18 x 26 cm; referencia: roland.com/global/products/sp-404sx, foto superior): cuerpo
        # plateado, cuatro perillas negras atrás, pantalla roja de tres dígitos al centro entre botones grises, y adelante
        # doce pads naranjos y grises alternados más la columna de botones a la derecha
        r = prisma(d, x, y, z, 4, 5, 2, METAL)
        A = r['At']
        for c in range(4): d.point(celda(A, c, 0), fill=P['negro'])                                         # las perillas
        d.point(celda(A, 0, 1), fill=P['gris_osc']); d.point(celda(A, 3, 1), fill=P['gris_osc'])           # botones de efectos
        for c in (1, 2): d.point(celda(A, c, 1), fill=(226, 60, 50))                                        # la pantalla roja
        for rr in (2, 3, 4):
            for c in range(3): d.point(celda(A, c, rr), fill=(236, 150, 90) if (c + rr) % 2 else (205, 205, 200))  # los pads
            d.point(celda(A, 3, rr), fill=P['gris'])                                                        # botones de la derecha
    elif tipo == 'notebook':
        # notebook de 13" (30 cm ≈ 4 celdas): base con teclado y trackpad, pantalla levantada sobre el borde de atrás
        r = prisma(d, x, y, z, 4, 3, 1, METAL)
        A, B = r['At'], r['Bt']
        for c in range(3): d.point(celda(A, c, 1), fill=P['gris_osc'])
        d.point(celda(A, 1, 2), fill=P['gris'])
        pts = [(A[0], A[1]), (B[0], B[1]), (B[0], B[1] - 7), (A[0], A[1] - 7)]
        d.polygon(pts, fill=P['pantalla'], outline=LINEA)
        d.line([(A[0] + 2, A[1] - 5), (B[0] - 2, B[1] - 5)], fill=(70, 110, 170))       # una ventana abierta
        d.line([(A[0] + 2, A[1] - 3), (B[0] - 3, B[1] - 3)], fill=(52, 84, 140))
        return pts
    elif tipo == 'd1':
        # groovebox negra (27 cm ≈ 4 celdas): 2x3 pads de colores y perillas a la derecha
        r = prisma(d, x, y, z, 4, 2, 1, NEGRO)
        A = r['At']
        cols = (P['rojo'], P['amarillo'], P['verde'], P['teal'])
        for rr in range(2):
            for c in range(3): d.point(celda(A, c, rr), fill=cols[(c + rr) % 4])
        d.point(celda(A, 3, 0), fill=P['gris']); d.point(celda(A, 3, 1), fill=P['pantalla'])
    elif tipo == 'mpk':
        # controlador de 25 teclas (45 cm ≈ 6 celdas): teclado blanco con teclas negras, pads y perillas atrás
        r = prisma(d, x, y, z, 6, 3, 1, NEGRO)
        A = r['At']
        for c in range(6):
            px_, py_ = celda(A, c, 2); d.point((px_, py_), fill=P['blanco']); d.point((px_ + 1, py_), fill=P['blanco'] if c % 2 else P['negro'])
        for c in range(6): d.point(celda(A, c, 1), fill=P['blanco'])
        for c in range(2): d.point(celda(A, c, 0), fill=P['coral'] if c else P['coral_osc'])        # pads
        for c in range(3, 6): d.point(celda(A, c, 0), fill=P['gris'])                               # perillas
    elif tipo == 'b1':
        # groovebox de bajos (32 cm ≈ 4 celdas): pads naranjos y verdes en dos filas, perilla grande a la derecha
        r = prisma(d, x, y, z, 4, 2, 1, NEGRO)
        A = r['At']
        for rr in range(2):
            for c in range(3): d.point(celda(A, c, rr), fill=P['coral'] if (c + rr) % 2 else P['verde'])
        d.point(celda(A, 3, 0), fill=P['plata']); d.point(celda(A, 3, 1), fill=P['gris'])
    elif tipo == 'xenyx':
        # mezcladora chica (19 cm ≈ 3 celdas): perillas en dos filas, faders adelante y luz de encendido
        r = prisma(d, x, y, z, 3, 3, 1, METAL)
        A = r['At']
        for c in range(3): d.point(celda(A, c, 0), fill=P['gris_osc']); d.point(celda(A, c, 1), fill=P['gris'])
        for c in range(3): d.point(celda(A, c, 2), fill=P['negro']); d.point((celda(A, c, 2)[0] + 1, celda(A, c, 2)[1]), fill=P['plata'])
        d.point(celda(A, 2, 0), fill=P['teal'])
    elif tipo == 'tornamesa':
        r = prisma(d, x, y, z, 6, 6, 2, GRIS)
        X, Y = r['At']
        cx, cy = X + 5, Y + 6
        d.ellipse([cx - 4, cy - 2, cx + 4, cy + 2], fill=(24, 24, 30), outline=LINEA)
        d.point((cx, cy), fill=P['coral'])
        d.line([(X + 10, Y + 4), (cx + 2, cy - 1)], fill=P['plata'])
    elif tipo == 'radio':
        r = prisma(d, x, y, z, 5, 3, 4, MADERA_OSC)
        X, Y = r['Ct']
        d.ellipse([X + 1, Y - 2, X + 4, Y + 1], fill=P['crema'], outline=LINEA)
        d.line([(r['At'][0], r['At'][1]), (r['At'][0] + 4, r['At'][1] - 8)], fill=P['plata'])
    elif tipo == 'grabador':
        r = prisma(d, x, y, z, 2, 3, 2, NEGRO)
        d.point((r['At'][0], r['At'][1] - 1), fill=P['rojo'])
    elif tipo == 'celular':
        prisma(d, x, y, z, 2, 1, 0, NEGRO)
    elif tipo == 'taza':
        r = prisma(d, x, y, z, 2, 2, 3, CREMA)
        d.point((r['Bt'][0] + 1, r['Bt'][1] + 1), fill=P['crema_osc'])
    elif tipo == 'libreta':
        r = prisma(d, x, y, z, 4, 3, 1, CREMA)
        X, Y = r['At']
        for k in range(3):
            d.point((X + 2 + k * 2, Y + 2 + k), fill=LINEA)
    elif tipo == 'caja_discos':
        r = prisma(d, x, y, z, 8, 5, 6, MADERA_OSC)
        X, Y = r['At']
        for k in range(7):
            c = (P['coral'], P['teal'], P['crema'], P['tela'], P['azul'], P['amarillo'], P['verde'])[k]
            d.line([(X + 2 + k * 2, Y + 1 + k), (X + 2 + k * 2 + 6, Y - 2 + k)], fill=c)
    elif tipo == 'vinilo':
        X, Y = iso(x, y)
        Y -= z
        d.ellipse([X - 4, Y - 2, X + 4, Y + 2], fill=(24, 24, 30), outline=LINEA)
        d.point((X, Y), fill=P['coral'])
    elif tipo == 'cassettes':
        r = prisma(d, x, y, z, 5, 3, 3, MADERA_OSC)
        X, Y = r['At']
        for k in range(4):
            d.line([(X + 1 + k * 2, Y + 1 + k), (X + 1 + k * 2 + 4, Y - 1 + k)], fill=(P['crema'], P['gris'])[k % 2])
    elif tipo == 'bolsa':
        prisma(d, x, y, z, 3, 3, 7, (P['gris'], (40, 40, 48), P['gris_osc']))
    elif tipo == 'caja':
        prisma(d, x, y, z, 5, 4, 5, ((190, 150, 100), (120, 90, 56), (160, 120, 78)))
    elif tipo == 'billetera':
        prisma(d, x, y, z, 2, 2, 1, MADERA_OSC)
    elif tipo == 'formulario':
        r = prisma(d, x, y, z, 4, 5, 0, CREMA)
        X, Y = r['At']
        for k in range(3):
            d.line([(X - 1 - k * 2, Y + 2 + k), (X + 4 - k * 2, Y + 5 + k)], fill=P['gris'])


def pantalla_encendida(d, pts, f=0, tipo='logic'):
    """Dibuja regiones de Logic (o un correo, o un video) dentro de la pantalla chica de un notebook (8 px de ancho)."""
    (x0, y0) = pts[3]
    if tipo == 'logic':
        for k, c in enumerate((P['verde'], P['amarillo'], P['rojo'], P['teal'])):
            x = x0 + 1 + (k % 2) * 2; y = y0 + 1 + k + (k % 2)
            d.line([(x, y), (x + 2 + (f % 2), y + 1)], fill=c)
        cx = x0 + 3 + (f % 4); d.line([(cx, y0 + 1 + cx - x0 - 2), (cx, y0 + 4 + (cx - x0) // 2)], fill=P['crema_osc'])
    elif tipo == 'correo':
        d.rectangle([x0 + 1, y0 + 1, x0 + 5, y0 + 4], fill=P['crema'])
        d.line([(x0 + 1, y0 + 1), (x0 + 3, y0 + 3), (x0 + 5, y0 + 1)], fill=P['gris'])
        d.point((x0 + 5, y0 + 1), fill=P['rojo'] if f % 2 else P['gris'])
    elif tipo == 'video':
        d.rectangle([x0 + 1, y0 + 1, x0 + 5, y0 + 4], fill=(40, 60, 90))
        d.polygon([(x0 + 2, y0 + 2), (x0 + 2, y0 + 4), (x0 + 4, y0 + 3)], fill=P['blanco'])
        d.line([(x0 + 1, y0 + 6), (x0 + 2 + (f % 2), y0 + 6)], fill=P['coral'])  # barra de avance


def cables(d, puntos, color=None):
    d.line(puntos, fill=color or LINEA)


# ---------- personas ----------
def recolorear(sp, pelo, ropa, pantalon):
    s = sp.copy()
    px = s.load()
    mapa = {**dict(zip(PELO, pelo)), **dict(zip(ROPA, ropa)), **dict(zip(PANTALON, pantalon)),
            (176, 64, 68): ropa[0], (126, 42, 50): ropa[0]}   # la polera roja del protagonista: en los demás, el tono oscuro de su ropa
    for yy in range(s.height):
        for xx in range(s.width):
            r, g, b, a = px[xx, yy]
            if (r, g, b) in mapa:
                px[xx, yy] = (*mapa[(r, g, b)], a)
    return s


_SPRITES = {}


SUSTITUIR = {}  # reparto.py: la figura que una escena dibuja → el sprite de quien habla (editor local)


def persona(quien='yo', cerrado=False):
    # Siempre una copia: los modificadores (manos, gorro, audífonos) dibujan encima y no deben tocar el sprite original.
    quien = SUSTITUIR.get(quien, quien)
    if quien == 'yo':
        return (CERRADO if cerrado else ABIERTO).copy()
    if quien not in OTROS:
        # personajes con sprite propio (arte/bocetos/sprite/<quien>-001.png y -002.png, ver personajes.py)
        clave = (quien, cerrado)
        if clave not in _SPRITES:
            _SPRITES[clave] = Image.open(AQUI / 'sprite' / f"{quien}-{'002' if cerrado else '001'}.png").convert('RGBA')
        return _SPRITES[clave].copy()
    return recolorear(CERRADO if cerrado else ABIERTO, *OTROS[quien])


def audifonos(sp):
    s = sp.copy()
    d = ImageDraw.Draw(s)
    d.line([(9, 4), (10, 2), (12, 0), (19, 0), (21, 2), (22, 4)], fill=LINEA, width=2)
    d.line([(12, 1), (19, 1)], fill=P['plata'])
    for x in (6, 23):
        d.rectangle([x, 7, x + 2, 12], fill=LINEA)
        d.rectangle([x + 1, 8, x + 1, 11], fill=P['plata'])
    d.line([(8, 4), (8, 7)], fill=LINEA)
    d.line([(23, 4), (23, 7)], fill=LINEA)
    return s


def lengua(sp):
    s = sp.copy()
    ImageDraw.Draw(s).rectangle([16, 15, 17, 16], fill=(214, 126, 140))
    return s


def boca_abierta(sp):
    s = sp.copy()
    ImageDraw.Draw(s).rectangle([15, 14, 17, 15], fill=(58, 28, 30))
    return s


def gorro(sp, color=(60, 60, 72)):
    s = sp.copy()
    d = ImageDraw.Draw(s)
    d.rectangle([8, 0, 23, 4], fill=color)
    d.line([(8, 5), (23, 5)], fill=LINEA)
    return s


def gorra(sp, color=(58, 84, 110), visera=None):
    """Una gorra con visera sobre el pelo (pedido del dueño): la copa tapa la parte alta de la cabeza en dos tonos,
    con botón arriba, y la visera sale hacia donde mira la cara (la derecha). El flequillo sigue asomando debajo."""
    s = sp.copy(); d = ImageDraw.Draw(s); px = s.load()
    osc = tuple(max(0, c - 26) for c in color); visera = visera or osc
    for y in range(0, 6):                                                   # la copa: solo donde ya había pelo
        for x in range(32):
            if px[x, y][3]:
                px[x, y] = (*(color if y < 3 else osc), 255)
    d.line([(9, 6), (22, 6)], fill=LINEA)                                   # el borde de la copa
    d.rectangle([15, 0, 16, 0], fill=osc)                                   # el botón
    d.rectangle([17, 6, 26, 7], fill=visera, outline=LINEA)                 # la visera, hacia la derecha
    d.line([(18, 6), (25, 6)], fill=color)
    return s


def mochila(sp):
    s = sp.copy()
    d = ImageDraw.Draw(s)
    d.rectangle([4, 17, 7, 25], fill=(60, 90, 80), outline=LINEA)
    d.rectangle([5, 15, 6, 17], fill=P['crema'])   # el EP-133 asomando
    return s


def respira(sp, b=0):
    """Respiración sin saltar: con b=1 la cabeza (filas 0-17) sube un píxel y la fila del cuello se repite, así los pies
    no se despegan del piso (convención del pixel art para el idle)."""
    if not b:
        return sp
    s = sp.copy()
    s.paste(sp.crop((0, 0, sp.width, 18)), (0, -b))
    return s


def poner(im, sp, ix, iy, dz=0, dx=0, ox=OX, oy=OY):
    """Pega un sprite con los pies en (ix, iy)."""
    X, Y = iso(ix, iy, ox, oy)
    im.alpha_composite(sp, (X - sp.width // 2 + dx, Y - sp.height - dz))
    return X, Y


def acostado(sp):
    return sp.rotate(90, expand=True)


# ---------- poses ----------
# Todas parten del sprite de pie (32x32: cabeza filas 0-16, torso 17-26 con las manos en 23-24, piernas 27-31) y
# redibujan piernas y brazos con los colores del propio sprite, así sirven para el protagonista y para los personajes
# con sprite propio. TRAZO es el contorno de los sprites.
TRAZO = (29, 25, 34)


def _colores(sp):
    px = sp.load()
    return dict(pant_cla=px[12, 28][:3], pant_osc=px[13, 28][:3], zap_cla=px[12, 30][:3], zap_osc=px[13, 30][:3],
                manga=px[11, 20][:3], piel=px[11, 23][:3], ropa=px[15, 21][:3])


def _borrar(sp, caja):
    sp.paste((0, 0, 0, 0), caja)


def _pierna(d, c, x0, y0, largo, zapato=True):
    """Una pierna vertical de 4 de ancho desde (x0, y0): contorno, dos tonos de pantalón y zapato al final."""
    d.rectangle([x0, y0, x0 + 3, y0 + largo], fill=c['pant_cla'], outline=TRAZO)
    d.line([(x0 + 2, y0), (x0 + 2, y0 + largo - 1)], fill=c['pant_osc'])
    if zapato:
        d.rectangle([x0, y0 + largo - 1, x0 + 3, y0 + largo], fill=c['zap_cla'], outline=TRAZO)
        d.point((x0 + 2, y0 + largo - 1), fill=c['zap_osc'])


def pose_de_espaldas(sp):
    """De espaldas, según las hojas de sprites de 4 direcciones miradas como referencia: por detrás la cabeza es una
    cúpula de pelo que baja hasta el cuello (la silueta de la cabeza entera, mentón incluido, pasa a ser pelo), con la
    parte de abajo más oscura siguiendo la curva y un reflejo en la coronilla; del cuello asoma apenas una línea de piel
    sobre el cuello de la ropa. Sin flequillo, raya ni rasgos. Si el pelo es largo (en el sprite sigue bajo los
    hombros), cae como una masa sobre la espalda hasta la cintura, tapando la parte alta del torso."""
    s = sp.copy(); px = s.load()
    from collections import Counter
    opaco = lambda x, y: 0 <= x < 32 and 0 <= y < 32 and px[x, y][3] > 0
    colores_pelo = Counter(px[x, y][:3] for y in range(1, 5) for x in range(32) if opaco(x, y) and px[x, y][:3] != TRAZO)
    pelo = colores_pelo.most_common(1)[0][0] if colores_pelo else (80, 60, 70)
    paleta = set(colores_pelo)
    osc = tuple(int(c * 0.84) for c in pelo)                      # sombra suave: más oscura se leía como barba
    brillo = tuple(min(255, int(c * 1.16) + 6) for c in pelo)
    largo = any(opaco(x, 18) and px[x, 18][:3] in paleta for x in list(range(4, 11)) + list(range(21, 28)))
    cabeza = {(x, y) for y in range(0, 17) for x in range(32) if opaco(x, y)}
    borde = lambda x, y: not all((x + dx, y + dy) in cabeza for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    for (x, y) in cabeza:
        if px[x, y][:3] == TRAZO and borde(x, y):
            continue                                              # el contorno exterior se conserva
        # banda oscura abajo, siguiendo la curva de la cúpula: lo que está a 3 px o menos del borde inferior
        abajo = not all((x, y + k) in cabeza for k in (1, 2))
        px[x, y] = (osc if (abajo and y >= 11) else pelo) + (255,)
    for x, y in ((12, 3), (13, 2), (14, 2), (15, 2), (16, 2), (17, 3)):   # reflejo en la coronilla
        if (x, y) in cabeza and px[x, y][:3] != TRAZO:
            px[x, y] = brillo + (255,)
    # la sombra en V del cuello de la ropa (filas 17-20) es del frente: por detrás se rellena con la ropa, si no queda
    # una mancha negra bajo la nuca (pedido del dueño)
    ropa = _colores(s)['ropa']
    for y in range(17, 21):
        for x in range(10, 22):
            if opaco(x, y) and px[x, y][:3] != TRAZO and sum(px[x, y][:3]) < 200 and sum(ropa) >= 200:
                px[x, y] = ropa + (255,)
    if largo:
        # el pelo largo cae por el centro de la espalda como una cola angosta, sin tapar la chaqueta (pedido del dueño)
        for y in range(17, 22):
            w = 3 if y < 21 else 2
            for x in range(16 - w, 16 + w):
                px[x, y] = ((osc if y >= 20 else pelo) if 16 - w < x < 15 + w else TRAZO) + (255,)
        for x in range(14, 18):
            px[x, 22] = TRAZO + (255,)
    return s


def pose_sentado(sp):
    """Sentado de frente: los muslos vienen hacia el que mira y las canillas bajan con los zapatos adelante."""
    s = sp.copy(); c = _colores(s); d = ImageDraw.Draw(s)
    _borrar(s, (0, 27, 32, 32))
    d.rectangle([10, 26, 21, 28], fill=c['pant_cla'], outline=TRAZO)        # los muslos
    d.line([(15, 27), (16, 27)], fill=c['pant_osc']); d.line([(11, 28), (20, 28)], fill=c['pant_osc'])
    _pierna(d, c, 11, 28, 3); _pierna(d, c, 17, 28, 3)                      # canillas cortas y zapatos
    return s


def pose_caminando(sp, paso=0):
    """Caminando: una pierna adelante (entera) y la otra atrás (más corta), brazos que se cruzan al revés. Quien la usa
    debe oscilar en el lugar (dx -1, 0, 1, 0) y subir 1 px en los cuadros de paso (dz 0, 1, 0, 1): en un ciclo de 4
    cuadros no se puede avanzar sin saltar al volver al primero (convención de las hojas de ciclo de caminata)."""
    s = sp.copy(); c = _colores(s); d = ImageDraw.Draw(s)
    _borrar(s, (0, 27, 32, 32))
    if paso % 2 == 0:
        _pierna(d, c, 10, 27, 4); _pierna(d, c, 18, 27, 3)
    else:
        _pierna(d, c, 11, 27, 3); _pierna(d, c, 17, 27, 4)
    # las manos: una sube y la otra baja
    for lado, arriba in ((11, paso % 2 == 0), (19, paso % 2 == 1)):
        d.rectangle([lado, 23, lado + 1, 24], fill=c['manga'])
        d.rectangle([lado, 22 if arriba else 24, lado + 1, 23 if arriba else 25], fill=c['piel'])
    return s


def pose_bailando(sp, tiempo=0):
    """Bailando: un brazo arriba, el pie contrario levantado y el cuerpo un poco inclinado."""
    s = sp.copy(); c = _colores(s); d = ImageDraw.Draw(s)
    izq = tiempo % 2 == 0
    _borrar(s, (0, 27, 32, 32))
    if izq:
        _pierna(d, c, 11, 27, 4); _pierna(d, c, 17, 26, 2)        # pie derecho levantado
    else:
        _pierna(d, c, 11, 26, 2); _pierna(d, c, 17, 27, 4)
    x = 8 if izq else 22
    d.rectangle([x + (1 if izq else -1), 23, x + (2 if izq else 0), 24], fill=c['ropa'])  # borra la mano que sube
    d.rectangle([x, 12, x + 1, 19], fill=c['manga'], outline=None)                       # el brazo arriba
    d.rectangle([x, 10, x + 1, 11], fill=c['piel'])                                      # la mano
    d.line([(x - 1 if izq else x + 2, 10), (x - 1 if izq else x + 2, 19)], fill=TRAZO)   # contorno exterior del brazo
    return s


def pose_cantando(sp, f=0):
    """Cantando: la boca abre y cierra cuadro por medio, y el micrófono en la mano, a la altura de la boca."""
    s = boca_abierta(sp) if f % 2 == 0 else sp.copy(); c = _colores(s); d = ImageDraw.Draw(s)
    d.rectangle([22, 17, 23, 22], fill=c['manga'])                 # el antebrazo sube por fuera del torso
    d.rectangle([22, 14, 24, 16], fill=c['piel'], outline=None)   # la mano
    d.rectangle([20, 12, 21, 14], fill=P['gris'], outline=TRAZO)  # la cabeza del micrófono, frente a la boca
    d.line([(22, 15), (24, 17)], fill=TRAZO)
    return s


def manos_tocando(d, sp, X, Y, f=0):
    """Las manos sobre los pads: dos cuadrados de piel que alternan de pad con el cuadro. (X, Y) es el centro de la cara
    superior del equipo en pantalla."""
    piel = _colores(sp)['piel']
    dx = (0, 2, 2, 0)[f % 4]
    d.rectangle([X - 5 + dx, Y - 1, X - 3 + dx, Y], fill=piel, outline=None)
    d.rectangle([X + 2 - dx, Y - 2, X + 4 - dx, Y - 1], fill=piel, outline=None)


def cabeza_perfil(sp, pano=False):
    """La cabeza del sprite para alguien acostado boca arriba. La cámara isométrica mira desde arriba, así que a quien está
    boca arriba se le ve la cara de frente (de perfil se vería a alguien de lado): se usa la cabeza frontal del propio
    sprite con los ojos cerrados, un cuello de piel que entra en la frazada y la cabeza reclinada hacia la almohada."""
    px = sp.load()
    piel = px[12, 13][:3]
    cab = sp.crop((0, 0, 32, 17)).copy()                       # la cabeza hasta el mentón
    d = ImageDraw.Draw(cab)
    # (el paño en la frente se probó y el dueño lo quitó: a esta escala era una línea blanca sobre el pelo)
    # el cuello: piel bajo el mentón, con contorno, para que se vea que la cabeza sale de la frazada
    base = Image.new('RGBA', (32, 21), (0, 0, 0, 0))
    base.alpha_composite(cab, (0, 0))
    q = base.load()
    for y in range(17, 19):
        for x in range(13, 19):
            q[x, y] = (*TRAZO, 255) if x in (13, 18) else (*tuple(int(v * 0.85) for v in piel), 255)
    base = base.crop((0, 0, 32, 19))
    # inclinación hacia la coronilla (arriba a la derecha), como en las referencias de pixel art: un píxel cada dos filas
    W, H = base.size
    inc = Image.new('RGBA', (W + H // 2 + 1, H), (0, 0, 0, 0))
    for y in range(H):
        inc.paste(base.crop((0, y, W, y + 1)), ((H - 1 - y) // 2, y))
    return inc.crop(inc.getbbox())


def acostado_en_cama(im, x, y, w, h, sp, dz=0, mat=TELA, pano=False):
    """Acostado en una cama dibujada con cama(x, y, w, h): el cuerpo es un bulto bajo la frazada con los pies al final y
    la cabeza va de perfil, boca arriba, apoyada en la almohada, con el cuello saliendo de la frazada.
    Devuelve el centro de la cabeza en pantalla para colgar emotes."""
    d = ImageDraw.Draw(im)
    r = prisma(d, x + 2, y + 4, 8, w - 4, h - 5, 4, mat)      # el cuerpo bajo la frazada: un solo bulto, de los hombros a los pies
    (ax, ay), (bx, by) = r['At'], r['Bt']                     # la sábana doblada sobre el borde de la frazada
    d.polygon([(ax, ay), (bx, by), (bx, by + 3), (ax, ay + 3)], fill=P['crema'])
    d.line([(ax, ay + 3), (bx, by + 3)], fill=LINEA)
    cab = cabeza_perfil(sp, pano)
    X, Y = iso(x + w // 2, y + 4)                             # donde empieza la frazada, al centro de la cama
    ox, oy = X - cab.width // 2, Y - 7 - dz - cab.height      # el cuello entra en la frazada; la cabeza, sobre la almohada
    im.alpha_composite(cab, (ox, oy))
    return ox + cab.width // 2, oy + cab.height // 2


def sentado(sp):
    """El sprite sin las piernas (de la cintura para abajo transparente): queda detrás de un escritorio o sobre una silla."""
    s = sp.copy()
    s.paste((0, 0, 0, 0), (0, 27, s.width, s.height))
    return s


def mano(d, X, Y, w=2):
    d.rectangle([X, Y, X + w - 1, Y + 1], fill=P['piel'])


# ---------- instrumentos en mano ----------
def bajo(d, X, Y):
    """Bajo cruzado al cuerpo: (X, Y) es el clavijero, arriba a la izquierda del personaje."""
    largo = 20
    for k in range(largo):
        px, py = X + k, Y + k // 2
        d.point((px, py), fill=LINEA)
        d.point((px, py + 1), fill=(235, 225, 205) if k % 3 else (120, 100, 80))
        d.point((px, py + 2), fill=LINEA)
    # El cuerpo negro con borde claro y un brillo, más grande que antes, para que se note contra el piso oscuro
    # (pedido del dueño, 2026-12-06).
    cx, cy = X + largo + 3, Y + largo // 2 + 2
    d.ellipse([cx - 6, cy - 4, cx + 6, cy + 6], fill=(24, 24, 32), outline=(150, 150, 164))
    d.line([(cx - 3, cy - 3), (cx + 1, cy - 3)], fill=(90, 90, 104))          # brillo del barniz
    d.rectangle([cx - 2, cy - 1, cx + 2, cy], fill=P['gris'])                 # pastilla
    d.rectangle([cx - 2, cy + 2, cx + 2, cy + 2], fill=P['gris_osc'])         # pastilla del puente
    d.point((cx + 4, cy + 3), fill=P['plata'])                                # perilla
    d.rectangle([X - 4, Y - 2, X - 1, Y + 2], fill=(24, 24, 32), outline=(150, 150, 164))  # clavijero
    mano(d, X + 6, Y + 3)
    mano(d, cx - 2, cy - 2)


def bajo_colgado(d, a=23, z=44, ox=OX, oy=OY):
    """Bajo eléctrico colgado del muro izquierdo: clavijero arriba, mástil con cuerdas y cuerpo negro abajo."""
    X, Y = iso(0, a, ox, oy); Y -= z
    d.rectangle([X - 1, Y - 1, X + 1, Y], fill=P['gris'])                     # el gancho
    d.rectangle([X - 2, Y + 1, X + 1, Y + 4], fill=(40, 32, 28), outline=LINEA)  # clavijero
    for k in range(4): d.point((X - 2 + (k % 2) * 3, Y + 1 + k // 2 * 2), fill=P['plata'])  # clavijas
    d.rectangle([X - 1, Y + 5, X, Y + 18], fill=(120, 92, 66), outline=None)   # mástil
    d.line([(X - 2, Y + 5), (X - 2, Y + 18)], fill=LINEA); d.line([(X + 1, Y + 5), (X + 1, Y + 18)], fill=LINEA)
    for yy in range(7, 18, 3): d.point((X - 1, yy + Y), fill=(170, 140, 100))  # trastes
    d.ellipse([X - 5, Y + 16, X + 4, Y + 28], fill=(24, 24, 32), outline=P['gris'])   # cuerpo
    d.rectangle([X - 2, Y + 20, X + 1, Y + 21], fill=P['gris_osc']); d.rectangle([X - 2, Y + 24, X + 1, Y + 24], fill=P['gris_osc'])  # pastillas
    d.line([(X - 1, Y + 5), (X - 1, Y + 26)], fill=(190, 190, 200))               # cuerdas
    d.point((X + 2, Y + 25), fill=P['plata'])                                     # perilla


def ukelele(d, X, Y):
    largo = 8
    cx, cy = X + largo + 2, Y + largo // 2 + 1
    d.ellipse([cx - 2, cy - 3, cx + 3, cy + 3], fill=P['madera'], outline=LINEA)
    d.point((cx, cy), fill=LINEA)
    for k in range(largo):
        px, py = X + k, Y + k // 2
        d.point((px, py), fill=LINEA)
        d.point((px, py + 1), fill=(220, 200, 170))
        d.point((px, py + 2), fill=LINEA)
    d.rectangle([X - 2, Y - 1, X - 1, Y + 2], fill=LINEA)
    mano(d, X + 3, Y + 1)
    d.point((cx + 1, cy - 2), fill=P['piel'])


# ---------- emotes (a la altura de la cabeza, flotan con f) ----------
def nota(d, x, y, c=ENLACE):
    d.line([(x + 3, y), (x + 3, y + 5)], fill=c)
    d.line([(x + 3, y), (x + 5, y + 1)], fill=c)
    d.rectangle([x, y + 4, x + 2, y + 6], fill=c)


def nota_chueca(d, x, y, c=None):
    c = c or P['gris']
    d.line([(x + 3, y + 1), (x + 4, y + 5)], fill=c)
    d.line([(x + 3, y + 1), (x + 5, y + 2)], fill=c)
    d.rectangle([x + 1, y + 4, x + 3, y + 6], fill=c)


def pregunta(d, x, y, c=None):
    c = c or P['coral']
    d.line([(x, y + 1), (x + 1, y), (x + 3, y), (x + 4, y + 1), (x + 4, y + 2), (x + 2, y + 4)], fill=c)
    d.point((x + 2, y + 6), fill=c)


def exclamacion(d, x, y, c=None):
    c = c or P['coral']
    d.line([(x, y), (x, y + 4)], fill=c)
    d.point((x, y + 6), fill=c)


def gota(d, x, y, c=ENLACE):
    d.point((x, y), fill=c)
    d.rectangle([x - 1, y + 1, x + 1, y + 3], fill=c)


def zeta(d, x, y, c=TEXTO):
    d.line([(x, y), (x + 3, y), (x, y + 3), (x + 3, y + 3)], fill=c)


def rayo(d, x, y, c=None):
    c = c or P['amarillo']
    d.line([(x + 3, y), (x + 1, y + 3), (x + 3, y + 3), (x + 1, y + 7)], fill=c)


def nube(d, x, y, c=None):
    c = c or P['gris']
    d.rectangle([x + 1, y + 1, x + 6, y + 3], fill=c)
    d.rectangle([x + 2, y, x + 4, y + 1], fill=c)
    d.point((x, y + 2), fill=c)
    d.point((x + 7, y + 2), fill=c)


def reloj(d, x, y, c=None, f=0):
    c = c or P['crema']
    d.ellipse([x, y, x + 6, y + 6], outline=c)
    d.line([(x + 3, y + 1), (x + 3, y + 3)], fill=c)
    d.line([(x + 3, y + 3), ((x + 5, y + 3), (x + 3, y + 5), (x + 1, y + 3), (x + 3, y + 1))[f % 4]], fill=c)


def corazon(d, x, y, c=None):
    c = c or P['rojo']
    d.point([(x + 1, y), (x + 2, y), (x + 4, y), (x + 5, y)], fill=c)
    d.rectangle([x, y + 1, x + 6, y + 2], fill=c)
    d.line([(x + 1, y + 3), (x + 5, y + 3)], fill=c)
    d.line([(x + 2, y + 4), (x + 4, y + 4)], fill=c)
    d.point((x + 3, y + 5), fill=c)


def _claro(c):
    return tuple(min(255, int(v * 1.25) + 24) for v in c)


def _con_contorno(fn, brillo=None):
    """Envuelve un emote: lo dibuja ocho veces en LINEA alrededor (contorno de 1 px, como los iconos RPG de 16x16 que
    sirvieron de referencia) y después en su color; brillo = (dx, dy) de un píxel más claro."""
    def envuelta(d, x, y, *a, **k):
        if a:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    if dx or dy: fn(d, x + dx, y + dy, LINEA, *a[1:], **k)
            fn(d, x, y, *a, **k); c = a[0]
        else:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    if dx or dy: fn(d, x + dx, y + dy, **dict(k, c=LINEA))
            fn(d, x, y, **k); c = k.get('c')
        if brillo and c is not None:
            d.point((x + brillo[0], y + brillo[1]), fill=_claro(c))
    envuelta.__name__ = fn.__name__
    return envuelta


def _colores_por_defecto(fn, c):
    def envuelta(d, x, y, *a, **k):
        if not a and k.get('c') is None: k['c'] = c
        return fn(d, x, y, *a, **k)
    envuelta.__name__ = fn.__name__
    return envuelta


# los emotes con contorno; el color por defecto se resuelve antes para que el brillo sepa de qué color es
nota = _con_contorno(nota, brillo=(1, 5))
nota_chueca = _con_contorno(_colores_por_defecto(nota_chueca, P['gris']))
pregunta = _con_contorno(_colores_por_defecto(pregunta, P['coral']))
exclamacion = _con_contorno(_colores_por_defecto(exclamacion, P['coral']))
gota = _con_contorno(gota, brillo=(-1, 1))
zeta = _con_contorno(zeta)
rayo = _con_contorno(_colores_por_defecto(rayo, P['amarillo']))
nube = _con_contorno(_colores_por_defecto(nube, P['gris']), brillo=(2, 1))
reloj = _con_contorno(_colores_por_defecto(reloj, P['crema']))
corazon = _con_contorno(_colores_por_defecto(corazon, P['rojo']), brillo=(1, 1))


def _moneda_sin_contorno(d, x, y, tachada=False):
    d.ellipse([x, y, x + 5, y + 5], fill=P['amarillo'], outline=P['coral_osc'])
    d.point((x + 2, y + 2), fill=P['coral_osc'])
    if tachada:
        d.line([(x - 1, y + 6), (x + 6, y - 1)], fill=P['rojo'])


def moneda(d, x, y, tachada=False):
    d.ellipse([x - 1, y - 1, x + 6, y + 6], outline=LINEA)
    _moneda_sin_contorno(d, x, y, tachada)
    d.point((x + 1, y + 1), fill=_claro(P['amarillo']))


def viento(d, X, Y, f=0, n=3):
    for k in range(n):
        x = X + ((k * 9 + f * 3) % 18) - 4
        y = Y + k * 5
        d.line([(x, y), (x + 5, y)], fill=P['crema_osc'])


# ---------- animación ----------
# cuadros casi parejos: los ciclos (caminar, bailar, manos, emote) no tartamudean; el 2 es el pestañeo, un poco más corto
DURACIONES = [400, 400, 250, 400]


def con_mejora(nombre, frames, tipo=None):
    """Los cuadros del dueño para ese nombre (arte/mejorados/), si existen y calzan en tamaño y cantidad; si no, los dados."""
    try:
        from aseprite import mejorado, _ajustar
        m = mejorado(nombre, tipo)
        if m is None: return frames
        out = _ajustar(m[0], frames[0].size, len(frames), nombre)
        print(f'  {nombre}: versión mejorada del dueño')
        return out
    except Exception as e:  # una mejora mal hecha no debe romper la tanda: se avisa y se usa el dibujo por código
        print(f'  {nombre}: no se pudo usar la mejora ({e})')
        return frames


def cuadro(f):
    """Parámetros del cuadro f: respiración del personaje, pestañeo, flote del emote."""
    return dict(bob=(0, 1, 1, 0)[f], cerrado=(f == 2), fl=(0, -1, -2, -1)[f])  # el emote flota 2 px, en onda


def guardar(nombre, frames, carpeta, escala=ESCALA, png=False, duraciones=None):
    """GIF animado (y PNG del primer cuadro si png=True) escalado sin suavizar. Si el dueño dejó una versión mejorada
    en arte/mejorados/ (aseprite.py), se guarda esa en vez de la dibujada por código."""
    carpeta.mkdir(parents=True, exist_ok=True)
    frames = con_mejora(nombre, frames)
    grandes = [fr.resize((fr.width * escala, fr.height * escala), Image.NEAREST).convert('RGB') for fr in frames]
    if png: grandes[0].save(carpeta / f'{nombre}.png')
    dur = list(duraciones or DURACIONES)[:len(frames)]
    dur += [dur[-1]] * (len(frames) - len(dur))
    grandes[0].save(carpeta / f'{nombre}.gif', save_all=True, append_images=grandes[1:], duration=dur, loop=0)
