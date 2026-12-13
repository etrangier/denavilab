"""Personajes femeninos para las escenas, en el formato del juego (32x32, dos cuadros: ojos abiertos y cerrados).

El cuerpo es el del protagonista recoloreado (de la fila 16 hacia abajo). La cabeza se arma de nuevo: una base sin pelo con
los dos ojos en vista tres cuartos, y encima el peinado de cada una, dibujado a mano como mapa de letras:
'#' contorno, 'D' tono oscuro, 'M' medio, 'L' claro, '.' nada. El pelo que cae detrás de los hombros se pinta antes del
cuerpo. Diseños a partir de dibujos del dueño.
Uso: python3 personajes.py  ->  sprite/<nombre>-001.png, -002.png y vinetas/personajes-hoja.png
"""
from PIL import Image, ImageDraw
from iso import ABIERTO, con_mejora, recolorear, P, AQUI, sala_ensayo, poner, ESCALA, N

PIEL = (240, 184, 138)
PIEL_CLARA = (255, 217, 174)
RUBOR = (201, 130, 95)
MEJILLA = (236, 150, 140)
BOCA = (150, 70, 80)
BLANCO_OJO = (241, 242, 218)
TRAZO = (29, 25, 34)  # el contorno del sprite (distinto de LINEA, el de los muebles)

# ---------- la cabeza sin pelo: filas 2 a 15, el cuerpo del protagonista empieza en la 16 ----------
CABEZA = [
    (2, 12, 19, False), (3, 10, 21, True), (4, 9, 22, True), (5, 8, 23, True), (6, 7, 24, True), (7, 7, 24, True),
    (8, 7, 24, True), (9, 7, 24, True), (10, 7, 24, True), (11, 8, 23, True), (12, 9, 22, True), (13, 9, 22, True),
    (14, 10, 21, True), (15, 11, 20, True),
]  # fila, x del contorno izquierdo, x del derecho, si lleva piel adentro


def tonos_iris(iris):
    r, g, b = iris
    osc = (int(r * 0.55), int(g * 0.55), int(b * 0.55))
    cla = (min(255, int(r * 1.35) + 20), min(255, int(g * 1.35) + 20), min(255, int(b * 1.35) + 20))
    return osc, iris, cla


def cabeza_calva(px, iris, cerrado, piel=PIEL, ceja=(90, 60, 40), masculino=False):
    for y, a, b, con_piel in CABEZA:
        for x in range(a, b + 1):
            px[x, y] = (*TRAZO, 255) if (x in (a, b) or not con_piel) else (*piel, 255)
    T = (*TRAZO, 255); W = (*BLANCO_OJO, 255)
    Io, Im, Il = [(*c, 255) for c in tonos_iris(iris)]
    parpado = (*RUBOR, 255)
    px[16, 13] = parpado                                                # la nariz, un punto
    if not masculino:
        for x in (11, 20):                                              # mejillas rosadas, bajo el ojo (no en el borde)
            px[x, 13] = (*MEJILLA, 255)
    px[15, 15] = px[16, 15] = (*BOCA, 255)                              # boca chica, dos píxeles
    for x in (11, 12, 13): px[x, 7] = (*ceja, 255)                      # cejas finas del color del pelo
    for x in (18, 19, 20): px[x, 7] = (*ceja, 255)
    if masculino:                                                       # ceja más gruesa hacia afuera
        px[10, 7] = (*ceja, 255); px[21, 7] = (*ceja, 255)
    if cerrado:                                                         # párpados cerrados: pestaña en curva
        px[10, 9] = T; px[14, 9] = T
        for x in (11, 12, 13): px[x, 10] = T
        px[18, 9] = T; px[21, 9] = T
        for x in (19, 20): px[x, 10] = T
        return
    # ojo izquierdo (el grande): pestaña superior que engrosa hacia afuera, blanco a los dos lados,
    # iris de tres tonos con brillo arriba a la izquierda, párpado inferior suave
    for x in (10, 11, 12, 13): px[x, 8] = T
    px[10, 9] = T; px[11, 9] = W; px[12, 9] = W; px[13, 9] = Io; px[14, 9] = W
    px[10, 10] = W; px[11, 10] = W; px[12, 10] = Im; px[13, 10] = Im; px[14, 10] = W
    px[11, 11] = W; px[12, 11] = Il; px[13, 11] = Il; px[14, 11] = W
    for x in (11, 12, 13, 14): px[x, 12] = parpado
    # ojo derecho: más angosto por la vista en tres cuartos; la pestaña engrosa hacia afuera (derecha)
    for x in (18, 19, 20, 21): px[x, 8] = T
    px[18, 9] = W; px[19, 9] = W; px[20, 9] = Io; px[21, 9] = T
    px[18, 10] = W; px[19, 10] = Im; px[20, 10] = Im; px[21, 10] = W
    px[18, 11] = W; px[19, 11] = Il; px[20, 11] = Il
    for x in (18, 19, 20): px[x, 12] = parpado


# ---------- peinados ----------
# Letras: '#' contorno, 'D' oscuro, 'M' medio, 'L' claro, 'B' vincha, 'R' elástico/aro rojo, '.' nada.
# Las filas se rellenan con '.' a la derecha hasta 32.
PEINADOS = {
    'pelirroja': dict(  # vincha amarilla, pelo recogido hacia atrás (frente despejada) y una trenza larga que cae por detrás
        frente=[
            "............#MMMMMM#",
            "..........#MMMMMMMMMM#",
            ".........#MMLMMMMMMMMM#",
            "........#MMLMMMMMMMMMMM#",
            "........#MMMMMMMMMMMMMM#",
            ".......#MBBBBBBBBBBBBBBM#",
            "......#MM#............#MM#",
            ".....#M#................#M#",
            ".....#M#................#M#",
            ".....#M#................#M#",
            "......#..................#",
        ], atras=[
            "",
            "",
            "",
            "",
            "",
            ".........................#M#",
            ".........................#MM#",
            "..........................#DM#",
            "..........................#MD#",
            "..........................#DM#",
            "..........................#MD#",
            "..........................#DM#",
            "..........................#MD#",
            "..........................#DM#",
            "..........................#MD#",
            "..........................#DM#",
            "..........................#MD#",
            "..........................#DM#",
            "..........................#MD#",
            "..........................#DM#",
            "...........................#R#",
            "...........................#M#",
            "...........................#M#",
            "............................#",
        ]),
    'morena': dict(  # raya al medio, dos mechones que caen en diagonal sobre la frente, melena hasta los hombros
        frente=[
            "...........#MMMMMMMMM#",
            ".........#MMMMMMMMMMMMM#",
            "........#MMMMMMLMMMMMMMM#",
            ".......#MMMMMMMDMMMMMMMMM#",
            "......#DMMMMMMMDMMMMMMMMD#",
            "......#DMMMMM#...#MMMMMMD#",
            "......#DMMMM#.....#MMMMMD#",
            "......#DMMM#.......#MMMMD#",
            "......#DMM#.........#MMMD#",
            "......#DM#...........#MMD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            ".......#DM............MD#",
            ".....#DDM..............MDD#",
            "....#DMM................MMD#",
            ".....###................###",
        ], atras=[]),
    'rizada': dict(  # melena corta hasta la pera, raya al lado y un rulo que cruza la frente; tapa las orejas
        frente=[
            "...........#MMMMMMMM#",
            ".........#MMMMMMMMMMMM#",
            "........#MMMMMMMMMMMMMM#",
            ".......#MMMMMMMMMMMMMMMM#",
            "......#DMMMMMMMMMMMMLMMMD#",
            "......#DMMMMMMMMMM##..#MD#",
            "......#DMMMMMMMMM#.....#D#",
            "......#DMM##MMMM#......#D#",
            "......#DM#..#MM#.......#MD#",
            "......#DM#...##........#MD#",
            "......#DM#.............#MD#",
            "......#DM#.............#MD#",
            "......#DM#.............#MD#",
            "......#DMM#...........#MMD#",
            ".......#DM#...........#MD#",
            "........##.............##",
        ], atras=[]),
    'molly': dict(  # pelo largo y ondulado con raya al medio, mechones a los lados de la cara, cae por delante
        frente=[
            "............#MMMMMMM#",
            "..........#MMMMMMMMMMM#",
            ".........#MMMLMMMMMMMMM#",
            "........#MMMMMMDMMMMMMMM#",
            ".......#MMMMMM#D#MMMMMMMM#",
            "......#DMMMMM#...#MMMMMMD#",
            "......#DMMMM#.....#MMMMMD#",
            "......#DMMM#.......#MMMMD#",
            "......#DMM#.........#MMMD#",
            "......#DM#...........#MMD#",
            "......#DM#............#MD#",
            ".....#DMM#............#MMD#",
            ".....#DMM#............#MMD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            ".....#DMM#............#MMD#",
            ".....#DMM..............MMD#",
            ".......#DM............MD#",
            ".......#DM............MD#",
            "......#DMM............MMD#",
            "......#DMM............MMD#",
            ".......#DM............MD#",
            ".......#DM............MD#",
            "........##............##",
        ], atras=[]),
    'daniela': dict(  # pelo negro largo y liso con raya al medio, vincha gris con una piedra rosada al centro, cae por delante de los hombros
        frente=[
            "............#MMMMMM#",
            "..........#MMMMMMMMMM#",
            ".........#MMLMMMMMMMMM#",
            "........#MMLMMMMDMMMMMM#",
            "........#MMMMMMMDMMMMMM#",
            ".......#MGGGGGGPGGGGGGGM#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            "......#DM#............#MD#",
            ".......#DM............MD#",
            ".......#DM............MD#",
            "......#DMM............MMD#",
            "......#DMM............MMD#",
            ".......#DM............MD#",
            ".......#DM............MD#",
            "........##............##",
        ], atras=[]),
    'alejandra': dict(  # chasquilla en puntas que tapa la frente, pelo corto y una cola alta al lado con elástico rojo
        frente=[
            "............#MMMMMMM#",
            "..........#MMMMMMMMMMM#",
            ".........#MMMMMMMLMMMMM#",
            "........#MMMMMMMMMMMMMMM#",
            ".......#MMMMMMMMMMMMMMMMM#",
            "......#DMMMMMMMMMMMMMMMMMD#",
            "......#DMM#MMM#MMM#MMM#MMD#",
            "......#DM#.#M#.#M#.#M#.#MD#",
            "......#D#...#...#...#...#D#",
            "......#D#................#D#",
            "......#D#................#D#",
            ".......#..................#",
        ], atras=[
            "",
            "",
            "........................#MM#",
            ".......................#MMMM#",
            ".......................#RRMM#",
            ".......................#MDMM#",
            "........................#MDM#",
            "........................#DMM#",
            "........................#MDM#",
            ".........................#DM#",
            ".........................#MD#",
            ".........................#DM#",
            ".........................#MD#",
            "..........................#D#",
            "..........................#M#",
            "..........................#D#",
            "...........................#",
        ]),
    'rubia': dict(  # melena corta esponjosa con rulos hacia afuera, chasquilla barrida a la izquierda, frente a la vista
        frente=[
            "...........#MMMMMMMMM#",
            ".........#MMMMMMMMMMMMM#",
            "........#MMMMMLMMMMMMMMM#",
            ".......#MMMMMMMMMMMMMMMMM#",
            "......#DMMMMMMMMMMMMMMMMMD#",
            ".....#DMM##MMMMMMMMMMMMMD#",
            ".....#DM#..####MMMMMMMMMD#",
            ".....#DM#......###MMMMMMD#",
            ".....#DM#.........##MMMMD#",
            ".....#DM#...........##MMD#",
            ".....#DMM#.............#MMD#",
            "....#DMMM#.............#MMMD#",
            "....#DMM#...............#MMD#",
            "....#DMMM#.............#MMMD#",
            ".....#DMM#.............#MMD#",
            "......#D#...............#D#",
        ], atras=[]),
}

HOMBRES = {
    'alex': dict(  # Alex (no es el sprite del protagonista: el dueño dejó el original): pelo negro desordenado que cae en mechones desiguales sobre la frente, patillas, barba corta
        frente=[
            "...........#MMMMMMMM#...........",
            ".........#MMMMMMMMMMMM#.........",
            "........#MMMMMMMLMMMMMM#........",
            ".......#MMMMMMMMMMMMMMMM#.......",
            "......#DMMMMMMMMMMMMMMMMD#......",
            "......#DMMMMMMMMMMMMMMMMD#......",
            "......#DMM#MM#MMMM#MM#MMD#......",
            "......#DM#.#M#.#M#.#MM#MD#......",
            "......#DM#..#...#...##.#D#......",
            "......#DM#..............#D#.....",
            "......#DM#..............#D#.....",
            ".......##................##.....",
        ], atras=[]),
    'schair': dict(  # Schair: pelo negro en punta, mechones que salen hacia arriba y a los lados, chasquilla en picos
        frente=[
            "........#..#MMMM#..#....#.......",
            ".......#M##MMMMMM##M#..#M#......",
            "......#MMMMMMMMMMMMMMM##MM#.....",
            "....##MMMMMMMLMMMMMMMMMMMM#.....",
            "...#MMMMMMMMMMMMMMMMMMMMMM#.....",
            "....#DMMMMMMMMMMMMMMMMMMD#......",
            ".....#DMMMMMMMMMMMMMMMMMD#......",
            "......#DMM#MMM#MMM#MMM#MD#......",
            "......#DM#.#M#.#M#.#M#.#D#......",
            "......#D#...#...#...#..#D#......",
            "......#D#..............#D#......",
            "......#D#..............#D#......",
            ".......#................#.......",
        ], atras=[]),
}

PERSONAJES_HOMBRES = {
    'alex': dict(pelo=[(28, 24, 32), (52, 46, 60), (92, 86, 104)], ropa=[(84, 50, 40), (124, 76, 60), (160, 104, 84)],
                         pantalon=[(46, 62, 98), (72, 96, 140)], piel=PIEL, iris=(96, 60, 36), extras=['capucha', 'barba']),
    'schair': dict(pelo=[(18, 18, 24), (38, 38, 50), (74, 74, 94)], ropa=[(30, 60, 130), (44, 92, 180), (84, 132, 214)],
                   pantalon=[(40, 40, 50), (70, 70, 84)], piel=PIEL, iris=(70, 46, 30), extras=['chaqueta_abierta']),
}

PERSONAJES = {
    # nombre: pelo (oscuro, medio, claro), ropa (oscuro, medio, claro), pantalón (oscuro, claro), piel, iris, extras
    'pelirroja': dict(pelo=[(150, 66, 24), (206, 108, 36), (236, 156, 76)], ropa=[(132, 140, 44), (178, 190, 72), (214, 224, 124)],
                      pantalon=[(70, 60, 50), (104, 92, 76)], piel=(228, 220, 176), iris=(130, 84, 40),
                      extras=['sin_mangas', 'tirantes_finos', 'aros_rojos']),
    'morena': dict(pelo=[(22, 22, 30), (46, 46, 60), (84, 84, 104)], ropa=[(60, 124, 50), (92, 168, 72), (134, 206, 104)],
                   pantalon=[(40, 40, 50), (70, 70, 84)], piel=(238, 226, 202), iris=(56, 140, 150), extras=['cierre', 'franjas']),
    'rizada': dict(pelo=[(60, 24, 24), (98, 40, 36), (140, 68, 60)], ropa=[(30, 50, 130), (44, 76, 170), (84, 118, 210)],
                   pantalon=[(30, 30, 40), (56, 56, 70)], piel=(234, 220, 188), iris=(60, 120, 70), extras=['sin_mangas', 'collar', 'aros_verdes']),
    'molly': dict(pelo=[(96, 62, 36), (140, 98, 58), (186, 140, 92)], ropa=[(170, 140, 30), (215, 185, 60), (240, 220, 120)],
                    pantalon=[(50, 60, 90), (76, 92, 130)], piel=PIEL, iris=(60, 140, 60), extras=['cuello']),
    'alejandra': dict(pelo=[(26, 30, 84), (40, 50, 124), (76, 92, 170)], ropa=[(190, 190, 200), (228, 228, 236), (250, 250, 252)],
                 pantalon=[(40, 40, 50), (70, 70, 84)], piel=PIEL, iris=(50, 140, 130), extras=['cuello', 'corbata_naranja']),
    'daniela': dict(pelo=[(16, 14, 22), (34, 32, 46), (70, 68, 90)], ropa=[(84, 86, 100), (124, 126, 142), (164, 166, 182)],
                    pantalon=[(36, 36, 46), (62, 62, 76)], piel=PIEL, iris=(70, 46, 30), extras=['collar', 'aro_dorado']),
    'rubia': dict(pelo=[(176, 136, 30), (228, 192, 60), (250, 230, 120)], ropa=[(200, 200, 206), (230, 230, 236), (250, 250, 252)],
                  pantalon=[(60, 50, 44), (96, 80, 70)], piel=PIEL, iris=(60, 110, 170), extras=['tirantes', 'pecas']),
}


def pintar_mapa(px, mapa, pelo):
    osc, med, cla = pelo
    colores = {'#': TRAZO, 'D': osc, 'M': med, 'L': cla, 'B': (178, 190, 72), 'R': (200, 60, 60), 'G': (118, 118, 136), 'P': (214, 96, 168)}
    for y, fila in enumerate(mapa):
        for x, ch in enumerate(fila.ljust(32, '.')):
            if ch in colores:
                px[x, y] = (*colores[ch], 255)


def pulir_pelo(px, pelo, piel):
    """Acabado del pelo: luz en los bordes interiores de arriba y de la izquierda (la luz viene de arriba a la izquierda),
    sombra en los de abajo y de la derecha, sombra de la chasquilla sobre la frente y mechones marcados cada tantos píxeles."""
    osc, med, cla = pelo
    es_pelo = lambda x, y: 0 <= x < 32 and 0 <= y < 32 and px[x, y][:3] in (osc, med, cla)
    celdas = [(x, y) for y in range(32) for x in range(32) if px[x, y][:3] == med]
    nuevo = {}
    for x, y in celdas:
        arriba, izq, abajo, der = es_pelo(x, y - 1), es_pelo(x - 1, y), es_pelo(x, y + 1), es_pelo(x + 1, y)
        if not arriba or (not izq and y < 12):
            nuevo[(x, y)] = cla
        elif not abajo or not der:
            nuevo[(x, y)] = osc
        elif (x + 2 * y) % 7 == 0 and y > 4:        # mechones: líneas finas en diagonal suave
            nuevo[(x, y)] = osc
        elif (x + 2 * y) % 7 == 3 and y < 9:        # brillo del casquete, siguiendo la misma dirección
            nuevo[(x, y)] = cla
    for (x, y), c in nuevo.items():
        px[x, y] = (*c, 255)
    # sombra de la chasquilla sobre la piel: la piel justo debajo de un píxel de pelo se oscurece un poco
    sombra = tuple(max(0, int(v * 0.82)) for v in piel)
    for y in range(1, 16):
        for x in range(32):
            if px[x, y][:3] == piel and es_pelo(x, y - 1):
                px[x, y] = (*sombra, 255)


def extras(s, lista, ropa, piel):
    d = ImageDraw.Draw(s)
    for e in lista:
        if e == 'aros_verdes':
            for x in (8, 23):
                d.point((x, 15), fill=(60, 150, 90)); d.point((x, 16), fill=(60, 150, 90))
        elif e == 'aro_dorado':   # un solo aro grande, al lado izquierdo de la cara (como en el retrato del dueño)
            d.rectangle([7, 12, 8, 14], fill=(226, 184, 64)); d.point((8, 13), fill=(250, 226, 130))
        elif e == 'aros_rojos':
            for x in (7, 24):
                d.point((x, 12), fill=(200, 60, 60))
        elif e == 'corbata_naranja':
            d.rectangle([15, 18, 16, 21], fill=(220, 120, 50)); d.point((15, 22), fill=(220, 120, 50))
        elif e == 'tirantes':
            for x in (12, 19):
                d.line([(x, 17), (x, 25)], fill=(60, 140, 80))
        elif e == 'sin_mangas':
            for x in (11, 20):   # los brazos a la vista
                d.line([(x, 18), (x, 24)], fill=piel)
        elif e == 'tirantes_finos':
            d.rectangle([13, 17, 18, 18], fill=piel)  # escote: la polera empieza más abajo
            for x in (12, 19):
                d.point((x, 17), fill=piel); d.point((x, 18), fill=piel)
        elif e == 'collar':
            for x in range(13, 19, 2):
                d.point((x, 18), fill=(236, 236, 230))
        elif e == 'cuello':
            d.line([(13, 17), (15, 19)], fill=ropa[2]); d.line([(18, 17), (16, 19)], fill=ropa[2])
            d.point((13, 17), fill=TRAZO); d.point((18, 17), fill=TRAZO)
        elif e == 'cierre':
            d.line([(16, 18), (16, 24)], fill=ropa[0])
            d.point((16, 17), fill=P['plata'])
        elif e == 'franjas':
            for x in (12, 19):   # las franjas blancas de la chaqueta deportiva
                d.line([(x, 17), (x, 20)], fill=(236, 236, 236))
        elif e == 'barba':   # barba corta: puntos de piel oscura alrededor de la boca y el mentón
            for x, y in ((13, 14), (18, 14), (14, 15), (17, 15), (13, 15), (18, 15)):
                d.point((x, y), fill=(190, 140, 100))
        elif e == 'capucha':  # polerón con capucha: borde oscuro en los hombros y la polera roja asomando
            d.line([(11, 17), (20, 17)], fill=ropa[0])
            d.rectangle([14, 17, 17, 19], fill=(176, 56, 56)); d.point((15, 20), fill=(176, 56, 56))
        elif e == 'chaqueta_abierta':  # chaqueta abierta sobre una polera verde
            d.rectangle([14, 17, 17, 24], fill=(60, 110, 60))
            d.line([(13, 17), (13, 24)], fill=ropa[0]); d.line([(18, 17), (18, 24)], fill=ropa[0])
        elif e == 'pecas':
            for x, y in ((11, 13), (13, 13), (20, 13)):
                d.point((x, y), fill=RUBOR)


def hacer(nombre, c, masculino=False):
    cuerpo = recolorear(ABIERTO, c['pelo'], c['ropa'], c['pantalon'])
    cuerpo.paste((0, 0, 0, 0), (0, 0, 32, 16))  # fuera la cabeza del protagonista: queda el cuerpo
    cp = cuerpo.load()
    for y in range(16, 32):
        for x in range(32):
            if cp[x, y][:3] == PIEL:
                cp[x, y] = (*c['piel'], 255)  # las manos, del mismo tono que la cara
    salida = []
    for cerrado, sufijo in ((False, '001'), (True, '002')):
        s = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
        px = s.load()
        peinado = (HOMBRES if masculino else PEINADOS)[nombre]
        pintar_mapa(px, peinado['atras'], c['pelo'])
        s.alpha_composite(cuerpo)
        px = s.load()
        cabeza_calva(px, c['iris'], cerrado, c['piel'], c['pelo'][0], masculino)
        pintar_mapa(px, peinado['frente'], c['pelo'])
        pulir_pelo(px, c['pelo'], c['piel'])
        extras(s, c['extras'], c['ropa'], c['piel'])
        salida.append(s)
    salida = con_mejora(nombre, salida, 'sprites')                                     # arte/mejorados/<nombre>.aseprite manda (dos cuadros)
    for s, sufijo in zip(salida, ('001', '002')):
        s.save(AQUI / 'sprite' / f'{nombre}-{sufijo}.png')
    return salida


def hoja(sprites):
    """Los seis sprites a 8x sobre fondo claro (abiertos y cerrados), y abajo en la sala de ensayo a tamaño real."""
    z = 8
    h = Image.new('RGB', (8 * 52 * z, 40 * z + N * ESCALA), (236, 232, 224))
    for i, (nombre, (a, b)) in enumerate(sprites.items()):
        g = a.resize((32 * z, 32 * z), Image.NEAREST)
        h.paste(g, (i * 52 * z + 2 * z, 4 * z), g)
        g = b.resize((16 * z, 16 * z), Image.NEAREST)
        h.paste(g, (i * 52 * z + 35 * z, 20 * z), g)
    im, d = sala_ensayo(f=0)
    for i, (nombre, (a, b)) in enumerate(sprites.items()):
        poner(im, a if i % 2 else b, 4 + (i % 4) * 8, 6 + (i // 4) * 12)
    h.paste(im.convert('RGB').resize((N * ESCALA, N * ESCALA), Image.NEAREST), (0, 40 * z))
    h.save(AQUI / 'vinetas' / 'personajes-hoja.png')


if __name__ == '__main__':
    for n, p in PEINADOS.items():
        for capa in ('frente', 'atras'):
            for i, fila in enumerate(p[capa]):
                assert len(fila) <= 32, (n, capa, i, len(fila))
    for n, p in HOMBRES.items():
        for i, fila in enumerate(p['frente']):
            assert len(fila) <= 32, (n, i, len(fila))
    sprites = {n: hacer(n, c, masculino=True) for n, c in PERSONAJES_HOMBRES.items()}
    sprites.update({n: hacer(n, c) for n, c in PERSONAJES.items()})
    hoja(sprites)
    print('listo', ', '.join(sprites))
