# Tanda 3: tocar en vivo con público y lugares variados (16 escenas, 54 a 69), isométricas con iso.py, cuatro cuadros.
# Micro abierto con público indiferente o atento, bar lleno, plaza, telonero, prueba de sonido, living, baile, alguien que
# se acerca, guardar cables, radio, taller, jam, fonda, terminal del ferry y festival de noche.
# Usa las seis mujeres de personajes.py (pelirroja, morena, rizada, castana, azul, rubia) para los públicos.
# Salida: vinetas/tanda3/escena_NN.gif y vinetas/tanda3-hoja.png.
# Uso: python3 tanda3_iso.py [--json]   (--json agrega o actualiza las escenas 54 a 69 en arte/escenas.json)
import json
import sys
from PIL import Image, ImageDraw
from iso import *  # noqa: F401,F403
from bahia import bahia, bote, bote_frente, sombra_larga, PIEDRA, BRILLO
from tanda2_iso import yo, otro, cabeza, al_escritorio, poner, VARIANTES, PERSONAJES_CON_SPRITE, ACOMPANANTE   # poner: con sombra de contacto

SALIDA = AQUI / 'vinetas' / 'tanda3'
GRUPO = 'Tocar en vivo: público y lugares'


# ---------- piezas de esta tanda ----------
def puntos(d, x, y, c=None):
    """Emote de silencio incómodo: tres puntos."""
    for k in range(3):
        d.point((x + k * 3, y), fill=c or TEXTO)


def celular(d, X, Y):
    """Alguien mirando el celular: la pantallita a la altura del pecho."""
    d.rectangle([X + 6, Y - 22, X + 8, Y - 19], fill=P['pantalla'], outline=LINEA)
    d.point((X + 7, Y - 21), fill=P['teal'])


def manos_arriba(d, X, Y, bob):
    """Aplauso: las dos manos sobre la cabeza."""
    d.rectangle([X - 9, Y - 33 - bob, X - 7, Y - 31 - bob], fill=P['piel'])
    d.rectangle([X + 7, Y - 33 - bob, X + 9, Y - 31 - bob], fill=P['piel'])


def mesa_sampler(d, x, y, z=6, equipos=('ep133',)):
    """Mesita plegable sobre el escenario (o el piso, z=0): cubierta gris delgada sobre dos patas, para que no se funda con
    los parlantes negros. Devuelve el centro en pantalla de la cara superior del primer equipo, para las manos."""
    for cx, cy in ((x + 1, y + 1), (x + 4, y + 3)):                       # patas: dos líneas desde el piso
        X, Y = iso(cx, cy); d.line([(X, Y - z), (X, Y - z - 6)], fill=P['metal'])
    prisma(d, x, y, z + 6, 5, 4, 1, ((96, 96, 112), (60, 60, 74), (76, 76, 92)))
    for k, t in enumerate(equipos):
        equipo(d, x + 1 + k * 3, y + 1, z + 7, t)
    tw, th = TAMANOS.get(equipos[0], (3, 3))
    ex, ey = iso(x + 1 + tw / 2, y + 1 + th / 2)
    return round(ex), round(ey) - z - 8


def banca(d, x, y, w=8):
    prisma(d, x, y, 0, w, 3, 5, MADERA)


def luces_escenario(im, x, y, f, colores=(P['teal'], P['coral'], P['verde'], P['rojo'])):
    """Haces de luz que caen del techo sobre el escenario: conos translúcidos que se abren hacia abajo y terminan en un
    charco de luz sobre la tarima; cambian de color con el cuadro."""
    capa = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(capa)
    for k, c in enumerate(colores):
        X, Y = iso(x + 2 + k * 4, y + 1)
        cc = colores[(k + f) % len(colores)]
        Xb, Yb = X - 2 + k, Y - 20
        d.polygon([(X - 1, Y - 62), (X + 1, Y - 62), (Xb + 6, Yb), (Xb - 6, Yb)], fill=cc + (56,))
        d.ellipse([Xb - 6, Yb - 2, Xb + 6, Yb + 2], fill=cc + (70,))
    im.alpha_composite(capa); d = ImageDraw.Draw(im)
    A, B = iso(x + 2, y + 1), iso(x + 2 + (len(colores) - 1) * 4, y + 1)
    d.line([(A[0] - 4, A[1] - 66), (B[0] + 4, B[1] - 66)], fill=(60, 62, 72), width=2)             # la barra de la que cuelgan los focos
    for k in range(len(colores)):
        X, Y = iso(x + 2 + k * 4, y + 1)
        d.rectangle([X - 2, Y - 65, X + 2, Y - 61], fill=P['gris_osc'], outline=LINEA); d.point((X, Y - 61), fill=colores[(k + f) % len(colores)])
    return d


def gente(im, q, lista):
    """Coloca varias personas: (quien, x, y, modo) con modo 'bob', 'quieto', 'baila' o 'camina'. Devuelve [(quien, X, Y)]."""
    salida = []
    # de atrás hacia adelante (x + y menor primero) para que nadie quede dibujado encima de quien tiene delante
    orden = sorted(range(len(lista)), key=lambda k: lista[k][1] + lista[k][2])
    for k in orden:
        quien, x, y, modo = lista[k]
        dz, dx = 0, 0
        if modo == 'baila': dz = (0, 1, 0, 1)[(q['f'] + k) % 4]
        sp = yo(q) if quien == 'yo' else otro(quien, q if k % 2 == 0 else dict(q, bob=1 - q['bob']))  # respiran alternados
        if im.info.get('escenario') and modo != 'camina' and quien not in ('yo', 'barman'):
            sp = pose_de_espaldas(sp)                                  # todo el público mira al escenario (decisión del dueño)
        if modo == 'baila': sp = pose_bailando(sp, (q['f'] + k) // 2)
        if modo == 'camina':                                             # oscila en el lugar y rebota en los cuadros de paso
            sp = pose_caminando(sp, q['f'] + k); dx = (-1, 0, 1, 0)[(q['f'] + k) % 4]; dz = (0, 1, 0, 1)[(q['f'] + k) % 4]
        X, Y = poner(im, sp, x, y, dz=dz, dx=dx)
        salida.append((k, quien, X, Y - dz))
    return [(quien, X, Y) for _, quien, X, Y in sorted(salida)]


def cuadro3(f):
    q = cuadro(f); q['f'] = f
    return q


def bar_con_escenario(f, w=12, h=10):
    im, d = bar(f); im.info['escenario'] = True
    telon(d, 'izq', 1, h + 1); telon(d, 'der', 1, w + 1)             # cortina detrás de la tarima
    escenario(d, 2, 2, w, h); parlante(d, 2, h - 2, 14, f=f); microfono(d, w + 1, 5, 20, z=6)   # delante y a la derecha del cantante, la cápsula a la altura de la boca
    return im, d


def local(f, noche=False, ventana_en='der', muro_izq=(132, 104, 84), muro_der=(152, 122, 98), piso_a=(96, 68, 50), piso_b=(84, 58, 42)):
    """Un café o restorán chico: muros cálidos, piso de madera, ventana al frente y una repisa con tazas. Devuelve (im, d)."""
    im, d = lienzo((30, 22, 26) if noche else (214, 196, 170))
    muros(d, izq=muro_izq, der=muro_der); piso(d, a=piso_a, b=piso_b)
    ventana(d, ventana_en, 10, 22, 10, 18, noche=noche, f=f)
    X, Y = iso(2, 0)                                                                    # repisa de tazas en el muro del fondo
    d.line([(X, Y - 34), (X + 30, Y - 19)], fill=P['madera_osc'])
    for k in range(4): d.rectangle([X + 3 + k * 7, Y - 36 + int(k * 3.5), X + 5 + k * 7, Y - 34 + int(k * 3.5)], fill=P['crema'], outline=LINEA)
    return im, d


def pizarra(d, muro='der', a=2, z=26, w=7, alt=14):
    """Pizarra de menú en el muro: marco de madera, fondo oscuro y tres líneas de tiza de colores."""
    pts = en_muro(d, muro, a, z, w, alt, (34, 40, 38), P['madera_osc'])
    (x0, y0), dy = borde_superior(pts)
    for k, c in enumerate((P['crema'], P['coral'], P['teal'])):
        sx0, sx1 = 2, w * 2 - 3 - (k % 2) * 3
        d.line([(x0 + sx0, y0 + 4 + k * 4 + int(sx0 * dy)), (x0 + sx1, y0 + 4 + k * 4 + int(sx1 * dy))], fill=c)


def lampara_colgante(d, x, y, z=34, color=P['coral'], f=0):
    """Ampolleta colgando del cielo sobre una mesa: cable, pantalla cónica y luz."""
    X, Y = iso(x, y); Y -= z
    d.line([(X, Y - 18), (X, Y - 6)], fill=LINEA)
    d.polygon([(X - 4, Y), (X, Y - 6), (X + 4, Y)], fill=color, outline=LINEA)
    d.point((X, Y + 1), fill=P['amarillo'])
    if f % 4 != 2: d.point((X - 1, Y + 1), fill=(255, 236, 160)); d.point((X + 1, Y + 1), fill=(255, 236, 160))   # titila


def cafetera(d, x, y, z, f=0):
    """Máquina de café sobre la barra: cuerpo plateado, boquilla, una taza debajo y vapor."""
    r = prisma(d, x, y, z, 2, 2, 7, METAL)
    cx, cy = (r['Ct'][0] + r['Bt'][0]) // 2, r['C'][1] - 2
    d.point((cx, cy), fill=P['rojo']); d.point((cx, cy - 3), fill=P['teal'])
    vapor(d, r['Ct'][0], r['Ct'][1] - 8, f=f)


def macetero(d, x, y, alto=8, flor=None):
    """Macetero cuadrado con una mata y, si se pide, un par de flores."""
    prisma(d, x, y, 0, 2, 2, 4, (P['coral'], P['coral_osc'], (210, 150, 80)))
    X, Y = iso(x + 1, y + 1); Y -= 4
    d.ellipse([X - 4, Y - alto, X + 4, Y - 1], fill=(62, 96, 66), outline=LINEA)
    d.point((X - 1, Y - alto + 2), fill=(82, 120, 90)); d.point((X + 2, Y - 3), fill=(82, 120, 90))
    if flor:
        d.point((X - 2, Y - alto + 1), fill=flor); d.point((X + 2, Y - alto), fill=flor)


def mesa_con_gente(im, q, x, y, quienes, f=0, platos=True):
    """Una mesa con una o dos personas sentadas detrás, mirando al que mira (como el sofá de la escena 60): primero las
    sillas y la gente, después la mesa delante, que les tapa las piernas y queda a la vista con los platos y la vela.
    Devuelve [(quien, X, Y)] de los sentados."""
    d = ImageDraw.Draw(im)
    salida = []
    for k, quien in enumerate(quienes):
        if quien is None: continue
        silla(d, x + k * 8, y - 1, 'atras')
        sp = pose_sentado(otro(quien, q if k == 0 else dict(q, bob=1 - q['bob'])))
        X, Y = poner(im, sp, x + k * 8, y, dz=6); salida.append((quien, X, Y)); d = ImageDraw.Draw(im)
    ancho = 10 if len([x_ for x_ in quienes if x_]) > 1 else 6
    mesa_chica(d, x - 1, y + 3, ancho, 4, 9)
    if platos:                                                                          # mantel: franjas claras sobre la cubierta
        for k in range(1, ancho, 3):
            A, B = iso(x - 1 + k, y + 3), iso(x - 1 + k, y + 7); d.line([(A[0], A[1] - 9), (B[0], B[1] - 9)], fill=P['crema_osc'])
        for k in range(1, 4, 2):
            A, B = iso(x - 1, y + 3 + k), iso(x - 1 + ancho, y + 3 + k); d.line([(A[0], A[1] - 9), (B[0], B[1] - 9)], fill=P['crema_osc'])
    if platos:
        for k, quien in enumerate(quienes):
            if quien is None: continue
            cx, cy = iso(x + 1 + k * 7, y + 4); d.ellipse([cx - 2, cy - 10, cx + 2, cy - 8], fill=P['crema'], outline=LINEA)
            d.line([(cx + 5, cy - 12), (cx + 5, cy - 9)], fill=(200, 214, 224)); d.point((cx + 5, cy - 13), fill=P['blanco'])   # una copa
        cx, cy = iso(x + 3, y + 6); d.line([(cx, cy - 10), (cx, cy - 13)], fill=P['crema']); d.point((cx, cy - 14), fill=P['amarillo'] if f % 2 else P['coral'])
    return salida


# ---------- escenas ----------
def e54(f):  # micro abierto, solo con el sampler, público indiferente mirando el celular en la barra
    q = cuadro3(f); im, d = bar_con_escenario(f)
    hm = mesa_sampler(d, 8, 5)
    X, Y = poner(im, yo(q), 7, 4, dz=6); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    meson(d, 16, 22, 12, 4, 12)
    g = gente(im, q, [('barman', 18, 20, 'quieto'), ('publico', 18, 26, 'quieto'), ('publico3', 24, 27, 'bob'), ('rizada', 27, 22, 'quieto')])
    d = ImageDraw.Draw(im)
    for quien, gx, gy in g[1:]: celular(d, gx, gy)
    ex, ey = cabeza(X, Y); puntos(d, ex, ey + q['fl']); return im


def e55(f):  # micro abierto con público pequeño pero interesado, pegado al escenario
    q = cuadro3(f); im, d = bar_con_escenario(f)
    hm = mesa_sampler(d, 8, 5)
    X, Y = poner(im, yo(q), 7, 4, dz=6); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    g = gente(im, q, [('rubia', 14, 14, 'bob'), ('mayor', 19, 9, 'bob'), ('musico', 12, 20, 'bob')])
    d = ImageDraw.Draw(im)
    manos_arriba(d, g[0][1], g[0][2], q['bob'])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'])
    ex, ey = cabeza(g[1][1], g[1][2]); corazon(d, ex, ey - q['fl']); return im


def e56(f):  # bar lleno que aplaude
    q = cuadro3(f); im, d = bar_con_escenario(f, 14, 10); parlante(d, 13, 2, 12, f=f)
    hm = mesa_sampler(d, 8, 5)
    X, Y = poner(im, yo(q), 7, 4, dz=6); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    # en dos filas: dentro de una fila la gente va 6 a 8 celdas aparte en (x - y), o sea 12 a 16 píxeles, y entre filas
    # 20 celdas de profundidad (x + y), el alto de una cabeza, para que la cara de atrás quede a la vista
    g = gente(im, q, [('pelirroja', 8, 18, 'bob'), ('publico', 11, 15, 'bob'), ('morena', 15, 11, 'bob'), ('musico', 18, 8, 'bob'),
                      ('alejandra', 19, 27, 'bob'), ('molly', 23, 23, 'bob'), ('mayor', 27, 19, 'bob')])
    d = ImageDraw.Draw(im)
    for k, (quien, gx, gy) in enumerate(g):
        if k % 2 == 0: manos_arriba(d, gx, gy, q['bob'])
        else:
            ex, ey = cabeza(gx, gy); nota(d, ex - 6, ey + ((k + f) % 3) * 2, (P['teal'], P['coral'], P['amarillo'], P['verde'])[k % 4])
    ex, ey = cabeza(X, Y); exclamacion(d, ex + 2, ey + q['fl']); return im


def e57(f):  # en la plaza con el sampler a pilas: una señora y una niña se detienen, el resto pasa
    q = cuadro3(f); im, d = exterior(f=f); poste(d, 24, 4)
    banca(d, 6, 10)
    X, Y = poner(im, pose_sentado(yo(q)), 9, 12, dz=5); d = ImageDraw.Draw(im)
    mesa_sampler(d, 8, 14, 0, ('ep133',))
    # separación: 6 celdas en (x - y) o 28 de profundidad respecto del sentado, para que nadie lo tape
    g = gente(im, q, [('mayor', 18, 12, 'bob'), ('rubia', 22, 10, 'bob'), ('publico', 3, 27, 'camina'), ('molly', 28, 28, 'camina')])
    d = ImageDraw.Draw(im)
    for quien, gx, gy in g[2:]:
        d.rectangle([gx + 5, gy - 14, gx + 8, gy - 9], fill=P['crema'], outline=LINEA)  # bolsas de las compras
    viento(d, 40, 70, f=f); ex, ey = cabeza(g[1][1], g[1][2]); nota(d, ex, ey - q['fl']); return im


def e58(f):  # telonero: escenario grande, la banda principal espera al costado y el público todavía está en la barra
    q = cuadro3(f); im, d = bar(f); im.info['escenario'] = True; telon(d, 'izq', 1, 13); telon(d, 'der', 1, 19); escenario(d, 2, 2, 18, 12, 7); parlante(d, 2, 11, 16, f=f); parlante(d, 17, 2, 16, f=f); microfono(d, 14, 4, 22, z=7)
    d = luces_escenario(im, 2, 2, f)
    hm = mesa_sampler(d, 9, 6, 7)
    X, Y = poner(im, yo(q), 8, 5, dz=7); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    equipo(d, 24, 3, 0, 'caja'); equipo(d, 24, 6, 0, 'caja')
    g = gente(im, q, [('musico', 26, 4, 'quieto'), ('alejandra', 26, 8, 'bob'), ('publico2', 22, 22, 'quieto'), ('publico3', 26, 20, 'quieto'), ('mayor', 18, 26, 'bob')])
    d = ImageDraw.Draw(im); meson(d, 16, 24, 12, 4, 12)
    celular(d, g[2][1], g[2][2]); ex, ey = cabeza(X, Y); gota(d, ex + 2, ey + 8 + q['fl']); return im


def e59(f):  # prueba de sonido: bar vacío, el sonidista mira el reloj
    q = cuadro3(f); im, d = bar_con_escenario(f)
    hm = mesa_sampler(d, 8, 5)
    X, Y = poner(im, yo(q), 7, 4, dz=6); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    meson(d, 18, 20, 8, 4, 12); equipo(d, 19, 21, 12, 'xenyx'); cables(d, [iso(18, 20), iso(12, 14), iso(8, 8)])
    g = gente(im, q, [('musico', 20, 18, 'bob')]); d = ImageDraw.Draw(im)
    ex, ey = cabeza(g[0][1], g[0][2]); reloj(d, ex, ey + q['fl'], f=f)
    ex, ey = cabeza(X, Y); pregunta(d, ex + 2, ey + q['fl']); return im


def e60(f):  # tocando en el living de la hermana para la familia
    q = cuadro3(f); im, d = pieza(f=f, ventana_en='izq')
    banca(d, 13, 24, 14)                                   # el sofá bien adelante: así la mesita del piso no queda tras una cabeza
    X, Y = poner(im, yo(q), 3, 3, dz=0); d = ImageDraw.Draw(im)
    hm = mesa_sampler(d, 2, 5, 0); manos_tocando(d, yo(q), *hm, f)   # la mesa delante de él: queda de pie detrás, con las manos en los pads
    for k, quien in enumerate(('molly', 'mayor', 'publico2')):   # en el sofá, seis celdas aparte para que se vean
        Xk, Yk = poner(im, pose_sentado(otro(quien, q if k == 1 else None)), 14 + k * 6, 24, dz=5); d = ImageDraw.Draw(im)
        if k == 0: ex, ey = cabeza(Xk, Yk); corazon(d, ex, ey - q['fl'])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e61(f):  # el primer tema con el que la gente baila
    q = cuadro3(f); im, d = bar_con_escenario(f, 14, 10); parlante(d, 13, 2, 12, f=f)
    hm = mesa_sampler(d, 8, 5)
    X, Y = poner(im, yo(q), 7, 4, dz=6); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    g = gente(im, q, [('pelirroja', 12, 18, 'baila'), ('musico', 16, 14, 'baila'), ('morena', 20, 10, 'baila'), ('publico', 20, 28, 'baila'), ('rubia', 27, 21, 'baila')])
    d = ImageDraw.Draw(im)
    for k, c in enumerate((P['teal'], P['coral'], P['verde'], P['amarillo'], P['rojo'])):
        gx, gy = iso(12 + k * 3, 8 + (k % 2) * 6); nota(d, gx - 2, gy - 50 + ((k + f) % 3) * 2, c)
    return im


def e62(f):  # después del toque alguien se acerca a conversar
    q = cuadro3(f); im, d = bar_con_escenario(f); im.info['escenario'] = False   # aquí conversan, nadie mira la tarima
    mesa_sampler(d, 5, 5)
    meson(d, 16, 22, 12, 4, 12)
    g = gente(im, q, [('yo', 10, 14, 'bob'), ('molly', 14, 12, 'bob'), ('barman', 18, 20, 'quieto')])
    d = ImageDraw.Draw(im)
    ex, ey = cabeza(g[1][1], g[1][2]); nota(d, ex, ey - q['fl'])
    ex, ey = cabeza(g[0][1], g[0][2]); exclamacion(d, ex + 2, ey + q['fl']); return im


def e63(f):  # guardando los cables solo, con el bar ya vacío
    q = cuadro3(f); im, d = bar(f); escenario(d, 2, 2, 12, 10); parlante(d, 2, 8, 14, f=f)
    cables(d, [iso(10, 10), iso(8, 6), iso(5, 9), iso(7, 12)])
    equipo(d, 4, 4, 6, 'caja'); equipo(d, 8, 4, 6, 'ep133')
    X, Y = poner(im, pose_sentado(yo(q)), 10, 13, dz=6); d = ImageDraw.Draw(im)
    meson(d, 16, 22, 12, 4, 12)
    ex, ey = cabeza(X, Y); nube(d, ex, ey + q['fl']); return im


def e64(f):  # entrevista y tema en vivo en una radio
    q = cuadro3(f); im, d = oficina(f)
    afiche(d, 'izq', 4, 30, 8, 5, color=P['rojo'])  # el letrero de "al aire"
    X, Y = poner(im, yo(q, audifonos), 5, 7, dz=0); d = ImageDraw.Draw(im)
    X2, Y2 = poner(im, otro('alejandra', q, audifonos), 11, 7, dz=0); d = ImageDraw.Draw(im)
    escritorio(d, 2, 8, 14, 6, 11); equipo(d, 3, 9, 11, 'ep133'); equipo(d, 10, 9, 11, 'notebook')
    microfono(d, 6, 10, 7, z=11); microfono(d, 12, 10, 7, z=11)   # micros de mesa cortos: la cápsula bajo el mentón, no sobre la cara
    ex, ey = cabeza(X2, Y2); pregunta(d, ex, ey - q['fl']); ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e65(f):  # taller: enseñando el sampler a un grupo chico
    q = cuadro3(f); im, d = sala_ensayo(f)
    X, Y = poner(im, yo(q), 7, 4, dz=0); d = ImageDraw.Draw(im)
    escritorio(d, 2, 6, 12, 6, 11); equipo(d, 3, 7, 11, 'ep133'); equipo(d, 8, 7, 11, 'd1')
    g = gente(im, q, [('rubia', 3, 17, 'bob'), ('morena', 9, 18, 'bob'), ('publico2', 15, 15, 'bob')])
    d = ImageDraw.Draw(im)
    ex, ey = cabeza(g[0][1], g[0][2]); pregunta(d, ex - 4, ey + q['fl'])
    ex, ey = cabeza(g[1][1], g[1][2]); nota(d, ex, ey - q['fl']); return im


def e66(f):  # jam en el garage: bajo, teclado y sampler
    q = cuadro3(f); im, d = sala_ensayo(f); amplificador(d, 2, 4); parlante(d, LADO - 6, 2, 14, f=f)
    X, Y = poner(im, otro('musico', q), 8, 10, dz=0); d = ImageDraw.Draw(im); bajo(d, X - 18, Y - 16)
    X2, Y2 = poner(im, otro('rizada'), 18, 8, dz=0); d = ImageDraw.Draw(im)
    mesa_chica(d, 16, 10); equipo(d, 17, 11, 9, 'mpk')
    X3, Y3 = poner(im, yo(q), 14, 18, dz=0); d = ImageDraw.Draw(im)
    mesa_sampler(d, 12, 20, 0)
    for k, (gx, gy) in enumerate(((X, Y), (X2, Y2), (X3, Y3))):
        ex, ey = cabeza(gx, gy); nota(d, ex, ey + ((k + f) % 3) * 2 - 2, (P['teal'], P['coral'], P['amarillo'])[k])
    return im


def e67(f):  # fonda: la gente pasa con bolsas, una sola baila
    q = cuadro3(f); im, d = exterior(cielo=P['cielo_tarde'], f=f)
    meson(d, 2, 2, 9, 4, 10)
    for px, py in ((1, 1), (11, 1), (1, 7), (11, 7)):
        a = iso(px, py); d.line([(a[0], a[1]), (a[0], a[1] - 22)], fill=P['metal'])
    prisma(d, 1, 1, 22, 11, 7, 2, ROSA, contorno=LINEA)
    im.info['escenario'] = True; escenario(d, 14, 2, 10, 8); parlante(d, 22, 2, 12, f=f); mesa_sampler(d, 17, 5)
    X, Y = poner(im, yo(q), 16, 4, dz=6); d = ImageDraw.Draw(im)
    g = gente(im, q, [('morena', 18, 14, 'baila'), ('publico', 8, 18, 'camina'), ('pelirroja', 14, 24, 'camina'), ('mayor', 24, 22, 'quieto')])
    d = ImageDraw.Draw(im)
    for quien, gx, gy in g[1:]:
        d.rectangle([gx + 5, gy - 14, gx + 8, gy - 9], fill=P['crema'], outline=LINEA)
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e68(f):  # en el terminal del ferry, con viento y dos personas que esperan
    q = cuadro3(f); im, d = exterior(f=f, mar=True); poste(d, 30, -2, luz=False)
    banca(d, 2, 12, 14)
    X, Y = poner(im, pose_sentado(yo(q)), 8, 14, dz=5); d = ImageDraw.Draw(im)
    mesa_sampler(d, 7, 16, 0)
    g = gente(im, q, [('mayor', 18, 20, 'quieto'), ('morena', 22, 16, 'bob')])
    d = ImageDraw.Draw(im); equipo(d, 17, 22, 0, 'bolsa')
    viento(d, 30, 60, f=f, n=4); ex, ey = cabeza(X, Y); gota(d, ex + 2, ey + 8 + q['fl']); return im


def e69(f):  # festival de noche: escenario mediano, luces y público grande
    q = cuadro3(f); im, d = exterior(f=f, noche=True)
    im.info['escenario'] = True; escenario(d, 2, 2, 18, 10, 8); parlante(d, 2, 9, 18, f=f); parlante(d, 17, 2, 18, f=f); d = luces_escenario(im, 2, 2, f)
    hm = mesa_sampler(d, 8, 5, 8)
    X, Y = poner(im, yo(q), 7, 4, dz=8); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    g = gente(im, q, [('pelirroja', 10, 20, 'baila'), ('publico', 13, 17, 'bob'), ('alejandra', 17, 13, 'baila'), ('musico', 20, 10, 'bob'),
                      ('mayor', 28, 14, 'quieto'), ('rubia', 21, 29, 'bob'), ('publico3', 25, 25, 'baila'), ('morena', 29, 21, 'baila')])
    d = ImageDraw.Draw(im)
    for k, (quien, gx, gy) in enumerate(g):
        if k % 3 == 0: manos_arriba(d, gx, gy, 0)
        if k % 3 == 1:
            ex, ey = cabeza(gx, gy); nota(d, ex - 6, ey + ((k + f) % 3) * 2, (P['teal'], P['coral'], P['amarillo'], P['verde'])[k % 4])
    ex, ey = cabeza(X, Y); exclamacion(d, ex + 2, ey + q['fl']); return im


def e70(f):  # almuerzo en el trabajo: tú en tu escritorio de la oficina, una colega al lado, un audífono cada uno
    q = cuadro3(f); im, d = oficina(f)
    d, X, Y, s = al_escritorio(im, q, 4, 10, yo(q), w=14, equipos=[('notebook', 4, 1), ('taza', 11, 2)], mat=GRIS)
    X2, Y2 = poner(im, otro('amiga', q), 21, 13, dz=0); d = ImageDraw.Draw(im)   # de pie al lado del escritorio, no delante
    # el cable del audífono compartido, de una cabeza a la otra, y el teléfono en la mano de la colega
    cables(d, [(X + 5, Y - 24), (X + 10, Y - 14), (X2 - 6, Y2 - 24)], P['plata'])
    for xx, yy in ((X + 6, Y - 25), (X2 - 7, Y2 - 25)): d.rectangle([xx - 1, yy, xx + 1, yy + 2], fill=LINEA)
    d.rectangle([X2 + 6, Y2 - 11, X2 + 8, Y2 - 7], fill=P['pantalla'], outline=LINEA)
    ex, ey = cabeza(X2, Y2); nota(d, ex + 2, ey - 4 + q['fl'], P['teal']); return im


def e71(f):  # en un bote de remos en la bahía, al atardecer, sentado con el sampler sobre las rodillas (pedido del dueño)
    q = cuadro3(f); im, d = bahia(f, sombra_en=None)                        # la orilla de la portada abajo, el bote en el agua
    BX, BY = 24, 72 + (0, 1, 1, 0)[f]                                       # el bote se mece un píxel
    bote(d, BX, BY, f)
    sp = pose_sentado(gorra(yo(q)))
    X, Y = BX + 7, BY + 17                                                  # sentado en la banca de popa, los pies al fondo del bote
    im.alpha_composite(sp, (X - sp.width // 2, Y - sp.height)); d = ImageDraw.Draw(im)
    d.rectangle([X - 4, Y - 7, X + 4, Y - 5], fill=P['crema'], outline=LINEA)               # el EP-133 sobre las rodillas
    d.point([(X - 2, Y - 6), (X, Y - 6), (X + 2, Y - 6)], fill=P['coral'])
    bote_frente(d, BX, BY, f)
    ex, ey = cabeza(X, Y); nota(d, ex + 4, ey - 2 + q['fl']); nota(d, ex + 11, ey + 4 - q['fl'], P['coral'])
    viento(d, X + 30, Y - 50, f, n=2); return im


# ---------- el pueblo, caminando con audífonos (pedido del dueño, 2026-12-06) ----------
# Ocho cuadros: el protagonista camina en el lugar sobre la vereda y el pueblo pasa detrás, lento, en dos planos:
# los cerros a medio píxel por cuadro y la hilera de casas a un píxel por cuadro. Cada plano se dibuja una vez en una
# franja de 160 px que no tiene nada cruzando el borde, y se desplaza con vuelta: al cerrar el ciclo no salta.
# Las casas siguen las referencias isométricas de pueblos (techos a dos aguas, chimeneas, cercos de postes).
def _franja(alto, dibujar):
    im = Image.new('RGBA', (N, alto), (0, 0, 0, 0)); dibujar(ImageDraw.Draw(im)); return im


def _pegar_rodada(im, franja, y, k):
    k %= N
    im.alpha_composite(franja, (-k, y)); im.alpha_composite(franja, (N - k, y))


def _casa(d, x, y, ancho, alto, frente, techo, lado=None, chimenea=True, ventanas=2):
    """Una casa vista en iso suave: frente a la izquierda, costado a la derecha (más oscuro), techo a dos aguas
    de calamina, chimenea y ventanas con luz tibia. (x, y) es la esquina de abajo a la izquierda del frente."""
    lado = lado or tuple(max(0, c - 28) for c in frente)
    w2 = ancho // 2
    d.rectangle([x, y - alto, x + ancho, y], fill=frente, outline=LINEA)
    d.polygon([(x + ancho, y), (x + ancho + w2, y - w2 // 2), (x + ancho + w2, y - alto - w2 // 2), (x + ancho, y - alto)], fill=lado, outline=LINEA)
    pico = y - alto - 6
    d.polygon([(x - 1, y - alto), (x + ancho // 2, pico), (x + ancho + 1, y - alto)], fill=techo, outline=LINEA)
    techo_osc = tuple(max(0, c - 30) for c in techo)
    d.polygon([(x + ancho // 2, pico), (x + ancho + 1, y - alto), (x + ancho + w2 + 1, y - alto - w2 // 2), (x + ancho // 2 + w2, pico - w2 // 2)], fill=techo_osc, outline=LINEA)
    for k in range(2, ancho + w2, 3):                                       # las canaletas de la calamina
        if k < ancho: d.line([(x + ancho // 2, pico), (x + ancho // 2, pico)], fill=techo)
    if chimenea:
        d.rectangle([x + ancho - 5, pico - 3, x + ancho - 3, y - alto - 2], fill=P['gris'], outline=LINEA)
    paso = ancho // (ventanas + 1)
    for k in range(1, ventanas + 1):
        vx = x + k * paso - 2
        d.rectangle([vx, y - alto + 5, vx + 3, y - alto + 9], fill=P['amarillo'], outline=LINEA)
    d.rectangle([x + 2, y - 7, x + 5, y], fill=P['madera_osc'], outline=LINEA)       # la puerta


def _cerros72(d):
    d.polygon([(0, 30), (24, 14), (50, 26), (78, 8), (104, 24), (130, 12), (160, 26), (160, 40), (0, 40)], fill=(40, 58, 70))
    for (x, y) in ((78, 8), (130, 12)): d.polygon([(x - 6, y + 4), (x, y), (x + 6, y + 4)], fill=(200, 206, 214))
    d.polygon([(0, 40), (40, 28), (90, 36), (140, 26), (160, 34), (160, 44), (0, 44)], fill=(48, 70, 76))


def _pueblo72(d):
    y = 36                                                                  # la línea de la calle de atrás
    d.rectangle([0, 20, N, y], fill=(48, 74, 56))                           # el pasto tras las casas
    _casa(d, 4, y, 18, 12, (214, 196, 160), (168, 72, 62))
    _casa(d, 36, y, 22, 14, (120, 140, 150), (70, 110, 92), ventanas=3)
    _casa(d, 70, y, 16, 11, (190, 150, 110), (60, 84, 110), chimenea=False)
    _casa(d, 96, y, 20, 13, (200, 200, 190), (150, 54, 60))
    _casa(d, 128, y, 18, 12, (150, 120, 100), (80, 120, 76))
    for x in range(0, N, 6):                                                # el cerco de postes, continuo (cruza el borde sin verse)
        d.line([(x, y - 4), (x, y)], fill=P['madera_osc'])
    d.line([(0, y - 3), (N, y - 3)], fill=P['madera'])
    for x in (28, 62, 122, 152): arbol(d, 0, 0) if False else None
    for (x, alto) in ((29, 12), (90, 10), (152, 11)):                       # árboles entre las casas
        d.rectangle([x, y - alto + 6, x + 1, y], fill=P['madera_osc'])
        d.ellipse([x - 4, y - alto, x + 5, y - alto + 8], fill=(60, 110, 70), outline=LINEA)
        d.point((x, y - alto + 2), fill=(100, 150, 100))
    px, py = 118, y                                                          # un farol
    d.line([(px, py - 16), (px, py)], fill=P['metal']); d.rectangle([px - 1, py - 18, px + 1, py - 16], fill=P['amarillo'], outline=LINEA)


def e72(f):  # caminando por el pueblo con audífonos; el fondo pasa lento mientras él camina en el lugar
    q = cuadro(f % 4); q['f'] = f
    im, d = lienzo(P['cielo_dia'])
    for k, m in enumerate((0.9, 0.82, 0.74)):                               # bandas del cielo
        d.rectangle([0, 16 + k * 8, N, 24 + k * 8], fill=tuple(int(c * m) for c in P['cielo_dia']))
    nubes = _franja(20, lambda dd: [dd.rectangle([x, yy, x + w, yy + 1], fill=(214, 220, 226)) for (x, yy, w) in ((10, 6, 18), (70, 12, 12), (120, 4, 22))])
    _pegar_rodada(im, nubes, 0, f // 4)
    _pegar_rodada(im, _franja(44, _cerros72), 0, f // 2)
    _pegar_rodada(im, _franja(37, _pueblo72), 44, f)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 80, N, 92], fill=(70, 72, 80))                          # la calle, con la línea discontinua que corre
    for x in range(-8, N + 8, 8):
        d.line([(x - f, 86), (x - f + 3, 86)], fill=(190, 180, 120))
    d.rectangle([0, 92, N, N], fill=(48, 74, 56))                           # el pasto de este lado
    # el camino (pedido del dueño): una huella de tierra que cruza de lado a lado con los bordes ondulados, el borde de
    # adelante en sombra, piedritas y pasto que entra; las piedritas corren con el fondo, así el suelo también avanza
    TIERRA, TIERRA_OSC, TIERRA_CLARA = (128, 108, 84), (96, 80, 62), (156, 136, 108)
    import math
    arriba = [(x, 104 + round(3 * math.sin(x / 13.0))) for x in range(0, N + 1, 4)]             # borde de atrás, ondulado
    abajo = [(x, 127 + round(2 * math.sin(x / 9.0 + 2))) for x in range(N, -1, -4)]             # borde de adelante
    arriba[-1] = (N, arriba[-1][1]); abajo[0] = (N, abajo[0][1])
    d.polygon(arriba + abajo, fill=TIERRA)
    d.polygon([(x, y + 2) for (x, y) in abajo] + [(x, y - 1) for (x, y) in reversed(abajo)], fill=TIERRA_OSC)   # el borde de adelante
    d.line(arriba, fill=TIERRA_CLARA)
    for k in range(40):                                                     # piedritas y manchas, con periodo 8 para que la vuelta no salte
        x = (k * 8 + (k * 5) % 8 - f) % N; y = 107 + (k * 7) % 17
        d.point((x, y), fill=TIERRA_CLARA if k % 3 else TIERRA_OSC)
        if k % 4 == 0: d.point((x + 1, y), fill=TIERRA_OSC)
    for x in range(3, N, 8):                                                # matas de pasto que entran al camino
        d.point([(x - f % 8, 105), (x - f % 8 + 1, 104)], fill=(62, 96, 66)); d.point((x - f % 8 + 5, 125), fill=(62, 96, 66))
    paso = f // 2
    sp = pose_caminando(gorra(audifonos(yo(q))), paso)
    X, Y = 80 + (-1, 0, 1, 0)[paso], 122 - (0, 1, 0, 1)[paso]
    sombra = ImageDraw.Draw(im); sombra.ellipse([X - 6, Y - 2, X + 6, Y + 1], fill=TIERRA_OSC)
    im.alpha_composite(sp, (X - sp.width // 2, Y - sp.height)); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y)
    nota(d, ex + 4, ey - 4 + q['fl']); 
    if f % 8 >= 4: nota(d, ex + 11, ey + 2 - q['fl'], P['coral'])
    return im


e72.cuadros = 8
e72.duraciones = [180] * 8


# ---------- escenas pedidas por el dueño (2026-12-07): letras en la bahía, tocar en vivo, ir a conciertos ----------
def sentado_de_espaldas(sp):
    """Sentado y de espaldas: el cuerpo de espaldas sin piernas (quedan tapadas por el propio cuerpo y la piedra)."""
    s = pose_de_espaldas(sp); s.paste((0, 0, 0, 0), (0, 27, 32, 32)); return s


def bloc(d, x, y, f=0, lapiz=True):
    """Un bloc de notas abierto visto de frente: hoja crema con renglones y, si se pide, el lápiz que avanza con el cuadro."""
    d.rectangle([x, y, x + 7, y + 4], fill=P['crema'], outline=LINEA)
    for k in range(3): d.line([(x + 1, y + 1 + k), (x + 2 + min(4, (k * 2 + f) % 6), y + 1 + k)], fill=P['gris_osc'])
    if lapiz: d.line([(x + 5 + f % 2, y - 1), (x + 7 + f % 2, y - 4)], fill=P['amarillo']); d.point((x + 5 + f % 2, y - 1), fill=LINEA)


def laseres(im, origen, f, colores=((214, 70, 150), (70, 200, 220), (120, 240, 120)), n=5, largo=120):
    """Haces finos de láser que salen de un punto alto, se abren en abanico y giran con el cuadro; translúcidos."""
    capa = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(capa)
    X0, Y0 = origen
    for k in range(n):
        ang = -0.25 + 0.14 * k + (0.03 * ((f + k) % 4))
        c = colores[(k + f) % len(colores)]
        d.line([(X0, Y0), (X0 + int(largo * (0.35 + ang)), Y0 + int(largo * 0.9))], fill=c + (120,))
    im.alpha_composite(capa); return ImageDraw.Draw(im)


def barras_led(d, pts_de, f, n=10, colores=((214, 70, 150), (70, 200, 220), (250, 200, 80), (120, 240, 120))):
    """Un ecualizador sobre una pantalla LED: pts_de(k, h) debe devolver el polígono de la barra k con alto relativo h
    (0 a 1); las alturas cambian con el cuadro como si siguieran la música."""
    for k in range(n):
        h = 0.25 + 0.75 * (((k * 7 + f * 5) % 11) / 10.0)
        d.polygon(pts_de(k, h), fill=colores[(k + f) % len(colores)])


def club(f, laser=True):
    """Un club oscuro de electrónica: paredes casi negras, piso oscuro, tarima baja, parlantes grandes y haces de luz."""
    im, d = lienzo(NOCHE); im.info['escenario'] = True
    muros(d, izq=(26, 22, 38), der=(32, 28, 46)); piso(d, a=(30, 28, 40), b=(24, 22, 34), baldosa=5)
    escenario(d, 2, 2, 14, 10, 5); parlante(d, 2, 10, 20, 4, 4, f=f); parlante(d, 14, 2, 20, 4, 4, f=f)
    d = luces_escenario(im, 2, 2, f, colores=((214, 70, 150), P['teal'], (120, 240, 120), (250, 200, 80)))
    if laser: d = laseres(im, (iso(2, 2)[0], iso(2, 2)[1] - 60), f)
    return im, d


def pantalla_club(d, f):
    """Pantalla LED en la pared del fondo del club, con el ecualizador (en_muro 'izq': cada barra es una celda de ancho)."""
    en_muro(d, 'izq', 3, 18, 12, 22, (18, 16, 26), contorno=LINEA)
    def pts(k, h):
        a = 3 + k; alt = int(20 * h)
        A, B = iso(a, 0), iso(a + 1, 0)
        z = 19
        return [(A[0], A[1] - z), (B[0], B[1] - z), (B[0], B[1] - z - alt), (A[0], A[1] - z - alt)]
    barras_led(d, pts, f, n=12)


def e73(f):  # escribiendo letras en la orilla: sentado de espaldas en una piedra grande, frente a la bahía, el sampler al lado
    q = cuadro3(f); im, d = bahia(f, sombra_en=None)
    sombra_larga(d, 23, 28); prisma(d, 20, 23, 0, 5, 4, 5, PIEDRA)                         # una piedra ancha y baja donde se sienta
    X, Y = iso(20, 23); d.point((X + 1, Y + 1), fill=BRILLO)
    sp = sentado_de_espaldas(gorra(yo(q)))
    X, Y = poner(im, sp, 22, 25, dz=0); d = ImageDraw.Draw(im)                              # el cuerpo termina justo en la cara de arriba
    equipo(d, 26, 26, 0, 'ep133')                                                           # el EP-133 en la arena, a su derecha
    d.rectangle([X - 11, Y - 15, X - 7, Y - 12], fill=P['crema'], outline=LINEA)            # el bloc asoma por su izquierda
    d.rectangle([X - 9 + (f % 2), Y - 17, X - 8 + (f % 2), Y - 16], fill=P['piel'])        # la mano que escribe
    ex, ey = cabeza(X, Y)
    if f % 4 < 2: nota(d, ex + 3, ey - 2 + q['fl'])
    else: puntos(d, ex + 2, ey + 2 + q['fl'])
    viento(d, X + 26, Y - 52, f, n=2); viento(d, X - 40, Y - 44, f + 1, n=2); return im


def e74(f):  # escribiendo letras de frente: sentado en un tronco varado con el bloc en las rodillas y el sampler al lado
    q = cuadro3(f); im, d = bahia(f, sombra_en=None)
    prisma(d, 12, 30, 0, 11, 3, 6, MADERA_OSC)                                              # el tronco
    X, Y = iso(12, 30); d.line([(X - 1, Y + 1), (X + 2, Y + 3)], fill=(84, 60, 44))          # el muñón de una rama
    sp = pose_sentado(gorra(yo(q)))
    X, Y = poner(im, sp, 15, 33, dz=1); d = ImageDraw.Draw(im)
    bloc(d, X - 4, Y - 9, f)                                                                  # el bloc sobre las rodillas, el lápiz avanza
    equipo(d, 19, 30, 6, 'ep133')                                                             # el EP-133 en el tronco, a su lado
    ex, ey = cabeza(X, Y)
    if f % 4 < 2: nota(d, ex + 3, ey - 2 + q['fl'])
    else: puntos(d, ex + 2, ey + 2 + q['fl'])
    viento(d, X + 30, Y - 54, f, n=2); return im


def e75(f):  # tocando en el ciclo de electrónica: club oscuro, láseres, la gente baila de espaldas frente a la tarima
    q = cuadro3(f); im, d = club(f)
    hm = mesa_sampler(d, 7, 4, 5, equipos=('ep133', 'd1'))
    X, Y = poner(im, audifonos(yo(q)), 6, 3, dz=5); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    g = gente(im, q, [('pelirroja', 9, 18, 'baila'), ('publico', 13, 15, 'baila'), ('morena', 17, 11, 'baila'), ('musico', 21, 8, 'bob'),
                      ('rubia', 17, 25, 'baila'), ('publico3', 22, 21, 'baila'), ('alejandra', 26, 17, 'baila'), ('mayor', 28, 25, 'bob')])
    d = ImageDraw.Draw(im)
    for k, (quien, gx, gy) in enumerate(g):
        if k % 3 == 0: manos_arriba(d, gx, gy, (k + f) % 2)
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'], (214, 70, 150)); return im


_pavimento, _baranda = pavimento, baranda                                      # ahora viven en iso.py


def e76(f):  # tocando de día en la costanera (redibujada: entorno completo, pedido del dueño): mar, baranda, pavimento, farol
    q = cuadro3(f); im, d = lienzo(P['cielo_dia'])
    for k, m in enumerate((0.9, 0.82, 0.74)): d.rectangle([0, 14 + k * 8, N, 22 + k * 8], fill=tuple(int(c * m) for c in P['cielo_dia']))
    d.polygon([(0, 44), (30, 30), (62, 40), (98, 26), (130, 38), (160, 32), (160, 48), (0, 48)], fill=(40, 58, 70))        # cerros lejos
    for (x, y) in ((30, 30), (98, 26)): d.polygon([(x - 4, y + 3), (x, y), (x + 4, y + 3)], fill=(200, 206, 214))
    d.rectangle([0, 46, N, 60], fill=P['mar'])                                                                               # el mar
    for k in range(9): x = (k * 19 + f * 2) % N; d.line([(x, 49 + (k * 5) % 10), (x + 5, 49 + (k * 5) % 10)], fill=P['mar_claro'])
    _pavimento(d, 60); _baranda(d, 60)
    im.info['escenario'] = True; escenario(d, 2, 2, 12, 8, 4); parlante(d, 2, 8, 14, f=f); parlante(d, 12, 2, 14, f=f)
    poste(d, -9, 16, 40); poste(d, 36, 4, 40)                                                                                # dos faroles de la costanera
    banca(d, 32, 26, 8); arbusto(d, -8, 30); arbusto(d, 38, 32)
    for (x, y) in ((1, 1), (13, 1)):                                                                                         # dos postes con la guirnalda
        X, Y = iso(x, y); d.line([(X, Y), (X, Y - 44)], fill=P['gris_osc'])
    A, B = iso(1, 1), iso(13, 1)
    d.line([(A[0], A[1] - 44), ((A[0] + B[0]) // 2, A[1] - 36), (B[0], B[1] - 44)], fill=LINEA)
    for k in range(10):                                                                                                      # banderines que cuelgan en curva y se mecen
        t = k / 9.0; x = int(A[0] + (B[0] - A[0]) * t); y = int(A[1] - 44 + 8 * (1 - (2 * t - 1) ** 2)) + (f % 2 if k % 2 else 0)
        d.polygon([(x - 2, y), (x + 2, y), (x, y + 4)], fill=(P['coral'], P['teal'], P['amarillo'], P['verde'])[k % 4])
    hm = mesa_sampler(d, 6, 4, 4)
    X, Y = poner(im, gorra(yo(q)), 5, 3, dz=4); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    g = gente(im, q, [('pelirroja', 8, 24, 'baila'), ('publico2', 13, 19, 'baila'), ('mayor', 19, 13, 'quieto'), ('rubia', 15, 30, 'baila'),
                      ('publico', 27, 22, 'camina'), ('morena', 30, 31, 'bob'), ('alejandra', -3, 26, 'camina'), ('publico3', 22, 28, 'baila')])
    d = ImageDraw.Draw(im)
    for k, (quien, gx, gy) in enumerate(g):
        if k % 2 == 1: ex, ey = cabeza(gx, gy); nota(d, ex - 6, ey + ((k + f) % 3) * 2, (P['teal'], P['coral'], P['amarillo'])[k % 3])
    viento(d, 118, 36, f, n=2); viento(d, 20, 40, f + 2, n=2); ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e77(f):  # en un concierto de electrónica: tú de espaldas entre el público, el DJ al fondo bajo la pantalla LED
    q = cuadro3(f); im, d = club(f)
    pantalla_club(d, f)
    hm = mesa_sampler(d, 7, 4, 5, equipos=('d1', 'b1'))
    DX, DY = poner(im, otro('musico', q, audifonos), 6, 3, dz=5); d = ImageDraw.Draw(im)
    manos_tocando(d, otro('musico', q), *hm, f)
    g = gente(im, q, [('pelirroja', 10, 19, 'baila'), ('publico', 14, 15, 'baila'), ('morena', 18, 12, 'baila'), ('publico3', 22, 8, 'bob'),
                      ('rubia', 16, 26, 'baila'), ('alejandra', 24, 20, 'baila'), ('mayor', 28, 14, 'bob'), ('publico2', 27, 27, 'baila')])
    sp = pose_de_espaldas(yo(q)); sp = pose_bailando(sp, f // 2)
    X, Y = poner(im, sp, 20, 16, dz=(0, 1, 0, 1)[f]); d = ImageDraw.Draw(im)
    if f % 2 == 0: manos_arriba(d, X, Y, 0)
    for k, (quien, gx, gy) in enumerate(g):
        if k % 3 == 1: manos_arriba(d, gx, gy, (k + f) % 2)
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'], (214, 70, 150)); nota(d, ex - 24, ey + 4 - q['fl'], P['teal']); return im


def e78(f):  # festival de electrónica de noche (redibujado: entorno completo): la cancha, cerros oscuros, torres de luz, carpas y mucha gente
    q = cuadro3(f); im, d = lienzo(NOCHE)
    for k in range(18): d.point(((k * 37 + 11) % N, (k * 23 + 5) % 34), fill=(150, 160, 190) if (k + f) % 4 else (90, 100, 130))
    d.ellipse([128, 10, 138, 20], fill=(226, 222, 200)); d.ellipse([131, 8, 140, 17], fill=NOCHE)
    d.polygon([(0, 46), (28, 34), (60, 42), (96, 30), (128, 40), (160, 34), (160, 52), (0, 52)], fill=(18, 24, 36))         # cerros de noche
    for k in range(7): d.point((6 + k * 23, 48 + (k % 2)), fill=(240, 200, 120))                                             # luces del pueblo, lejos
    d.rectangle([0, 52, N, N], fill=(20, 32, 30))                                                                            # la cancha
    for (x, y, w, h) in ((6, 120, 30, 6), (110, 140, 36, 7), (60, 150, 28, 5), (130, 100, 20, 4)): d.ellipse([x, y, x + w, y + h], fill=(16, 26, 24))
    im.info['escenario'] = True
    escenario(d, 1, 1, 18, 12, 8)
    prisma(d, 2, 1, 8, 16, 1, 34, NEGRO)                                                                                      # la pantalla, un paño alto al fondo de la tarima
    def pts(k, h):
        a = 3 + k; alt = int(30 * h); z = 10
        A, B = iso(a, 2), iso(a + 1, 2)
        return [(A[0], A[1] - z), (B[0], B[1] - z), (B[0], B[1] - z - alt), (A[0], A[1] - z - alt)]
    barras_led(d, pts, f, n=14)
    parlante(d, 1, 11, 24, 4, 4, f=f); parlante(d, 17, 1, 24, 4, 4, f=f)
    for (x, y) in ((-10, 10), (32, -6)):                                                                                       # torres de luz a los lados
        X, Y = poste(d, x, y, 62, luz=False)
        d.rectangle([X - 4, Y - 66, X + 4, Y - 62], fill=P['gris_osc'], outline=LINEA)
        for k in range(3): d.point((X - 3 + k * 3, Y - 64), fill=(P['amarillo'], (214, 70, 150), P['teal'])[(k + f) % 3])
    for (x, y, c) in ((-14, 16, (170, 60, 60)), (30, 2, (60, 110, 170))):                                                   # dos carpas de comida con luz
        prisma(d, x, y, 0, 6, 5, 14, ((200, 200, 210), (60, 60, 74), (120, 120, 136)))
        prisma(d, x - 1, y - 1, 14, 8, 7, 3, (tuple(min(255, v + 50) for v in c), tuple(max(0, v - 40) for v in c), c))
        X, Y = iso(x + 3, y + 5); d.rectangle([X - 4, Y - 12, X + 4, Y - 8], fill=(250, 220, 140))
    d = luces_escenario(im, 1, 1, f, colores=((214, 70, 150), P['teal'], (250, 200, 80), (120, 240, 120)))
    d = laseres(im, (iso(1, 1)[0], iso(1, 1)[1] - 70), f, n=6, largo=130)
    hm = mesa_sampler(d, 8, 5, 8, equipos=('d1', 'b1'))
    DX, DY = poner(im, otro('musico', q, audifonos), 7, 4, dz=8); d = ImageDraw.Draw(im)
    manos_tocando(d, otro('musico', q), *hm, f)
    g = gente(im, q, [('pelirroja', 8, 22, 'baila'), ('publico', 12, 18, 'baila'), ('alejandra', 17, 13, 'baila'), ('musico', 22, 9, 'bob'),
                      ('mayor', 29, 15, 'bob'), ('rubia', 20, 31, 'baila'), ('publico3', 26, 26, 'baila'), ('morena', 31, 22, 'baila'),
                      ('publico2', 12, 30, 'baila'), ('rizada', 33, 32, 'bob'), ('molly', 2, 28, 'baila'), ('schair', 36, 26, 'bob'),
                      ('rizada', -2, 36, 'bob'), ('publico', 38, 36, 'baila')])
    sp = pose_bailando(pose_de_espaldas(gorra(yo(q))), f // 2)
    X, Y = poner(im, sp, 19, 20, dz=(0, 1, 0, 1)[f]); d = ImageDraw.Draw(im)
    if f % 2 == 1: manos_arriba(d, X, Y, 0)
    for k, (quien, gx, gy) in enumerate(g):
        if k % 3 == 0: manos_arriba(d, gx, gy, (k + f) % 2)
    humo = Image.new('RGBA', im.size, (0, 0, 0, 0)); dh = ImageDraw.Draw(humo)                                                # humo bajo, translúcido, que se corre
    for k in range(5): dh.ellipse([-10 + k * 40 + f * 2, 100 + (k % 2) * 10, 50 + k * 40 + f * 2, 118 + (k % 2) * 10], fill=(200, 200, 220, 26))
    im.alpha_composite(humo); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y); exclamacion(d, ex + 2, ey + q['fl']); nota(d, ex - 26, ey + 2 - q['fl'], (214, 70, 150)); return im


# ---------- creación con los equipos y ukelele (pedido del dueño, 2026-12-07) ----------
def ukelele_tocando(d, X, Y, f=0):
    """El ukelele de iso.py con la mano que rasguea: sube y baja con el cuadro."""
    ukelele(d, X, Y)
    d.rectangle([X + 3, Y + 1, X + 4, Y + 2], fill=(220, 200, 170))                        # borra la mano quieta (color de las cuerdas)
    d.point([(X + 3, Y + 1), (X + 4, Y + 1)], fill=LINEA)
    mano(d, X + 3 + (0, 1, 1, 0)[f % 4], Y + (0, 1, 2, 1)[f % 4])


def ondas(d, X, Y, f=0, c=None, n=3):
    """Ondas de sonido que salen de algo que suena: arcos que se abren con el cuadro."""
    c = c or ENLACE
    for k in range(n):
        r = 3 + k * 3 + (f % 2)
        d.arc([X - r, Y - r, X + r, Y + r], 300, 60, fill=c)


def cocina(f=0, amanecer=False):
    """La cocina de la casa: muros de cerámica clara, piso ajedrezado, mesón con la cocina y la tetera, ventana,
    refrigerador en el rincón y repisa con frascos. De madrugada la ventana es azul oscuro."""
    im, d = lienzo((24, 30, 34) if amanecer else FONDO)
    muros(d, izq=(186, 190, 170), der=(204, 206, 186)); piso(d, a=(150, 128, 104), b=(126, 104, 84), baldosa=3)
    A = iso(0, 0)
    for k in range(0, 60, 6):                                                               # el zócalo de cerámica en los dos muros
        d.line([(A[0] - k, A[1] + k // 2 - 20), (A[0] - k, A[1] + k // 2 - 16)], fill=(150, 160, 150))
        d.line([(A[0] + k, A[1] + k // 2 - 20), (A[0] + k, A[1] + k // 2 - 16)], fill=(150, 160, 150))
    pts = ventana(d, 'der', 13, 22, 9, 16, noche=amanecer, f=f)
    if amanecer:
        d.polygon([pts[0], pts[1], (pts[1][0], pts[1][1] + 6), (pts[0][0], pts[0][1] + 6)], fill=(40, 60, 96))     # franja azul del amanecer
    prisma(d, LADO - 5, 1, 0, 4, 4, 30, ((228, 230, 232), (120, 124, 130), (186, 190, 194)))                            # el refrigerador
    prisma(d, 1, 1, 0, 12, 4, 12, ((196, 196, 200), (84, 84, 92), (150, 150, 156)))                                      # el mesón
    prisma(d, 9, 1, 12, 4, 4, 1, ((40, 40, 48), (14, 14, 20), (28, 28, 34)))                                             # la cocina (hornillas), al final del mesón
    for (cx, cy) in ((10, 2), (12, 3)):
        X, Y = iso(cx, cy); d.ellipse([X - 2, Y - 14, X + 2, Y - 12], outline=P['gris'])
    repisa(d, 'izq', 16, 36, 10)
    for k, c in enumerate((P['coral'], P['amarillo'], P['verde'], P['teal'])):                                            # frascos en la repisa
        X, Y = iso(0, 17 + k * 2); d.rectangle([X - 1, Y - 42, X + 1, Y - 38], fill=c, outline=LINEA)
    return im, d


def tetera(d, x, y, z, f=0, hirviendo=True):
    """Tetera sobre la cocina: cuerpo redondo, pico y asa; si hierve, vapor del pico."""
    X, Y = iso(x + 1, y + 1); Y -= z
    d.ellipse([X - 4, Y - 7, X + 4, Y - 1], fill=(120, 150, 160), outline=LINEA)
    d.line([(X + 4, Y - 5), (X + 7, Y - 8)], fill=LINEA, width=2); d.arc([X - 3, Y - 12, X + 3, Y - 6], 180, 360, fill=LINEA)
    if hirviendo: vapor(d, X + 8, Y - 9, f)
    return X + 8, Y - 9


def mesa_cocina(d, x=10, y=12, w=8, h=6, alt=10):
    prisma(d, x, y, 0, w, h, alt, ((214, 196, 160), (120, 100, 70), (176, 150, 112)))


def plaza(f=0):
    """La plaza del pueblo, cuadro entero (nada de losa flotante): cielo, cerros, pasto hasta el borde, un sendero de
    maicillo en diagonal, árboles, un farol y una banca."""
    im, d = lienzo(P['cielo_dia'])
    for k, m in enumerate((0.9, 0.82, 0.74)): d.rectangle([0, 14 + k * 8, N, 22 + k * 8], fill=tuple(int(c * m) for c in P['cielo_dia']))
    d.polygon([(0, 46), (34, 30), (70, 42), (104, 28), (136, 40), (160, 34), (160, 52), (0, 52)], fill=(40, 58, 70))
    for (x, y) in ((34, 30), (104, 28)): d.polygon([(x - 4, y + 3), (x, y), (x + 4, y + 3)], fill=(200, 206, 214))
    d.rectangle([0, 50, N, N], fill=(48, 74, 56))
    for k in range(60):                                                                     # matas de pasto
        x = (k * 37 + 5) % N; y = 54 + (k * 23) % 104; d.point([(x, y), (x + 1, y - 1)], fill=(62, 96, 66))
    d.polygon([(0, 142), (0, 126), (96, 60), (116, 60), (26, 160), (0, 160)], fill=(150, 136, 104))                     # el sendero
    d.line([(0, 126), (96, 60)], fill=(176, 160, 124)); d.line([(26, 160), (116, 60)], fill=(110, 96, 72))
    for (x, y, n) in ((-12, 2, 1), (34, -8, 1), (-16, 24, 1), (38, 14, 1)): arbol(d, x, y, alto=12)
    arbusto(d, 36, 26); arbusto(d, -14, 36)
    poste(d, 30, -2, 40)
    return im, d


def e79(f):  # sampleando la tetera: en la cocina, con audífonos, el grabador apuntando al pico que silba
    q = cuadro3(f); im, d = cocina(f)
    tx, ty = tetera(d, 11, 1, 12, f)
    X, Y = poner(im, yo(q, audifonos), 7, 9, dz=0); d = ImageDraw.Draw(im)
    d.rectangle([X + 9, Y - 30, X + 10, Y - 23], fill=LINEA); d.point((X + 9, Y - 31), fill=P['rojo'])       # el grabador en alto, hacia la tetera
    mano(d, X + 8, Y - 24)
    ondas(d, tx, ty - 2, f, P['amarillo'])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); exclamacion(d, ex + 9, ey + 3 - q['fl']); return im


def e80(f):  # de madrugada en la mesa de la cocina: el notebook, el EP-133, la taza humeando y la ventana azul
    q = cuadro3(f); im, d = cocina(f, amanecer=True)
    tetera(d, 11, 1, 12, f, hirviendo=False)
    d, X, Y, sal = al_escritorio(im, q, 6, 13, yo(q, audifonos), w=8, h=6, alt=10,
                                 mat=((214, 196, 160), (120, 100, 70), (176, 150, 112)), equipos=[('ep133', 1, 2), ('notebook', 4, 1), ('taza', 0, 0)])
    pantalla_encendida(d, sal['notebook'], f, 'logic')
    TX, TY = iso(6.5, 13.5); vapor(d, TX, TY - 12, f, (200, 200, 210))
    ex, ey = cabeza(X, Y); rayo(d, ex + 2, ey + q['fl']); nota(d, ex + 10, ey + 4 - q['fl'], P['coral']); return im


def e81(f):  # la idea en el trabajo: en la oficina, tarareando bajito al celular mientras el notebook espera
    q = cuadro3(f); im, d = oficina(f)
    d, X, Y, sal = al_escritorio(im, q, 6, 10, yo(q, boca_abierta), w=12, h=6, alt=11, mat=GRIS, equipos=[('notebook', 6, 1), ('taza', 1, 1)], manos=False)
    pantalla_encendida(d, sal['notebook'], f, 'video')
    d.rectangle([X + 6, Y - 25 - q['bob'], X + 8, Y - 20 - q['bob']], fill=LINEA); d.point((X + 7, Y - 24 - q['bob']), fill=P['rojo'])   # el celular grabando, pegado a la boca
    mano(d, X + 5, Y - 21 - q['bob'])
    ex, ey = cabeza(X, Y); rayo(d, ex + 2, ey + q['fl']); nota(d, ex + 9, ey + 5 - q['fl'])
    for k in range(2): nota(d, ex - 30 - k * 8, ey + 10 + ((k + f) % 3) * 2, (P['teal'], P['amarillo'])[k]); return im


def e82(f):  # armando el set en el suelo de la pieza, de noche: sentado en la alfombra con el EP-133, el notebook, cables y la mochila
    q = cuadro3(f); im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1); escritorio(d, 1, 8, 10, 6, 11); lampara(d, 9, 9, 11)
    sp = pose_sentado(audifonos(yo(q)))
    X, Y = poner(im, sp, 12, 18, dz=0); d = ImageDraw.Draw(im)
    pts = equipo(d, 14, 21, 0, 'notebook'); pantalla_encendida(d, pts, f, 'logic')
    equipo(d, 9, 21, 0, 'ep133'); equipo(d, 17, 17, 0, 'd1')
    cables(d, [iso(11, 22), iso(13, 23), iso(15, 22)]); cables(d, [iso(17, 20), iso(16, 22)])
    manos_tocando(d, yo(q), iso(10.5, 22.5)[0], iso(10.5, 22.5)[1] - 1, f)
    prisma(d, 20, 24, 0, 3, 2, 7, ((110, 70, 60), (50, 30, 26), (80, 50, 44)))                          # la mochila abierta
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); nota(d, ex + 9, ey + 6 - q['fl'], P['coral']); return im


def e83(f):  # percusión de cocina: golpeando ollas con cucharas sobre la mesa, el grabador al frente
    q = cuadro3(f); im, d = cocina(f)
    tetera(d, 11, 1, 12, f, hirviendo=False)
    d, X, Y, _ = al_escritorio(im, q, 6, 13, yo(q, boca_abierta), w=8, h=6, alt=10,
                               mat=((214, 196, 160), (120, 100, 70), (176, 150, 112)), equipos=[('grabador', 6, 4)], manos=False)
    for k, (ox_, oy_, r) in enumerate(((7, 14, 4), (10, 14, 3), (8, 17, 3))):                        # las ollas boca abajo, de tres tamaños
        OX_, OY_ = iso(ox_ + 0.5, oy_ + 0.5); OY_ -= 10
        d.ellipse([OX_ - r - 1, OY_ - r // 2 - 1, OX_ + r + 1, OY_ + r // 2 + 1], fill=(70, 74, 84), outline=LINEA)
        d.ellipse([OX_ - r, OY_ - r // 2 - 3, OX_ + r, OY_ + r // 2 - 1], fill=(150, 154, 164), outline=LINEA)
        if (k + f) % 3 == 0: ondas(d, OX_, OY_ - 6, f, P['amarillo'], n=2)
    for k in range(2):                                                                                   # las cucharas, una arriba y otra abajo
        MX, MY = iso(7 + k * 3, 15); MY -= 12
        arriba = (f + k) % 2 == 0
        d.line([(MX, MY - (6 if arriba else 2)), (MX + 1, MY - (12 if arriba else 8))], fill=P['plata']); mano(d, MX - 1, MY - (5 if arriba else 1))
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); exclamacion(d, ex + 9, ey + 3 - q['fl']); return im


def e84(f):  # ukelele en la orilla: sentado en el tronco varado, con gorra, rasgueando frente al atardecer
    q = cuadro3(f); im, d = bahia(f, sombra_en=None)
    prisma(d, 12, 30, 0, 11, 3, 6, MADERA_OSC)
    X, Y = poner(im, pose_sentado(gorra(yo(q))), 15, 33, dz=1); d = ImageDraw.Draw(im)
    ukelele_tocando(d, X - 6, Y - 20, f)
    ex, ey = cabeza(X, Y); nota(d, ex + 3, ey - 2 + q['fl']); nota(d, ex + 10, ey + 4 - q['fl'], P['coral'])
    viento(d, X + 30, Y - 54, f, n=2); return im


def e85(f):  # ukelele de noche junto a la ventana de la pieza: en la silla, la lámpara prendida, la luna afuera
    q = cuadro3(f); im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1); escritorio(d, 1, 8, 10, 6, 11); lampara(d, 9, 9, 11)
    X, Y = poner(im, pose_sentado(yo(q)), LADO - 6, 12, dz=8); d = ImageDraw.Draw(im)            # sentado en el borde de la cama, bajo la ventana
    ukelele_tocando(d, X - 6, Y - 20, f)
    ex, ey = cabeza(X, Y); nota(d, ex + 3, ey - 2 + q['fl']); zeta(d, ex - 44, ey - 12 + ((f % 2) * -2)); return im


def e86(f):  # ukelele en la banca de la plaza, con gorra; una niña pasa con su mamá y un perro mira
    q = cuadro3(f); im, d = plaza(f)
    banca(d, 5, 14, 20)
    X, Y = poner(im, pose_sentado(gorra(yo(q))), 15, 17, dz=0); d = ImageDraw.Draw(im)
    ukelele_tocando(d, X - 6, Y - 20, f)
    g = gente(im, q, [('publico2', 4, 33, 'camina'), ('rubia', 7, 32, 'camina')])
    d = ImageDraw.Draw(im)
    PX, PY = iso(26, 24)                                                                                 # un perro chico sentado mirando
    d.ellipse([PX - 4, PY - 6, PX + 4, PY], fill=(150, 120, 90), outline=LINEA); d.ellipse([PX + 1, PY - 10, PX + 6, PY - 5], fill=(150, 120, 90), outline=LINEA)
    d.point((PX + 4, PY - 8), fill=LINEA); d.line([(PX - 5, PY - 2), (PX - 8, PY - 5 + (f % 2))], fill=(150, 120, 90))
    ex, ey = cabeza(X, Y); nota(d, ex + 3, ey - 2 + q['fl']); nota(d, ex + 10, ey + 4 - q['fl'], P['coral'])
    for k, (quien, gx, gy) in enumerate(g):
        if k == 0: ex2, ey2 = cabeza(gx, gy); corazon(d, ex2 - 2, ey2 + q['fl'])
    return im


def e87(f):  # el sampler nuevo recién sacado de la caja: sentado en la alfombra con el equipo al frente, el manual abierto y la caja al lado
    q = cuadro3(f); im, d = pieza(f=f); cama(d, LADO - 10, 1); escritorio(d, 1, 8, 10, 6, 11); lampara(d, 9, 9, 11)
    sp = pose_sentado(yo(q))
    X, Y = poner(im, sp, 12, 18, dz=0); d = ImageDraw.Draw(im)
    equipo(d, 10, 21, 0, 'sp404'); equipo(d, 15, 20, 0, 'libreta')                                       # el sampler y el manual abierto
    equipo(d, 17, 24, 0, 'caja'); cables(d, [iso(14, 22), iso(15, 23)])                                    # la caja vacía y un cable suelto
    ex, ey = cabeza(X, Y); pregunta(d, ex, ey + q['fl']); exclamacion(d, ex + 8, ey - 6 - q['fl']); return im


def e89(f):  # el restorán de la costanera de tarde: parejas comiendo al fondo, tú adelante en el rincón con el sampler sobre el atril
    q = cuadro3(f); im, d = local(f, ventana_en='izq')
    pizarra(d, 'izq', 22, 26, 6, 12); botellas(d, 'der', 21, 32, 8); planta(d, LADO - 3, LADO - 4, 16, f=f)   # el menú en la pizarra, la repisa sobre la caja, la planta del rincón
    meson(d, LADO - 7, 1, 6, 3, 12)                                                      # la caja, al fondo a la derecha
    for (lx, ly) in ((6, 5), (25, 7), (22, 23)): lampara_colgante(d, lx, ly, f=f)        # una lámpara sobre cada mesa
    g = mesa_con_gente(im, q, 2, 2, ('publico', 'pelirroja'), f) + mesa_con_gente(im, q, 21, 4, ('mayor', 'publico2'), f) + \
        mesa_con_gente(im, q, 20, 20, ('rizada', None), f)
    d = ImageDraw.Draw(im)
    hm = mesa_sampler(d, 4, 23, 0)                                                       # el atril adelante, en el rincón izquierdo
    X, Y = poner(im, yo(q), 5, 21, dz=0); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    for k, (quien, gx, gy) in enumerate(g):
        if k == 1: ex, ey = cabeza(gx, gy); corazon(d, ex, ey + q['fl'])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e90(f):  # la terraza de verano con turistas: la costanera, mesas afuera con sombrilla, tú con gorra y tu parlante a batería al lado
    q = cuadro3(f); im, d = exterior(f=f, mar=True, suelo=((176, 160, 124), (150, 136, 104)))
    prisma(d, 0, 0, 0, LADO, LADO, 3, MADERA)                                            # la tarima de madera de la terraza: el plano isométrico donde pasa todo
    for k in range(3, LADO, 3):
        A, B = iso(k, 0), iso(k, LADO); d.line([(A[0], A[1] - 3), (B[0], B[1] - 3)], fill=MADERA_OSC[0])   # las tablas
    sp = gorra(yo(q))
    g = mesa_con_gente(im, q, 2, 2, ('publico3', 'rubia'), f) + mesa_con_gente(im, q, 21, 4, ('mayor', 'musico'), f)
    d = ImageDraw.Draw(im)
    px, py = iso(29, 1)
    d.ellipse([px - 14, py - 6, px + 14, py + 2], fill=(150, 112, 80))                                   # la sombra de la sombrilla sobre la tarima
    d.line([(px, py - 2), (px, py - 44)], fill=P['madera_osc'])                                           # la sombrilla del rincón, por encima de las cabezas
    d.polygon([(px - 18, py - 40), (px, py - 52), (px + 18, py - 40)], fill=P['coral'], outline=LINEA)
    for k in range(-16, 17, 8): d.line([(px + k, py - 40 + abs(k) * 12 // 18), (px + k, py - 38 + abs(k) * 12 // 18)], fill=P['coral_osc'])   # el fleco
    for (mx, my) in ((0, 27), (27, 0), (12, 27)): macetero(d, mx, my, 8, P['rojo'] if mx else P['amarillo'])   # maceteros en los bordes de la tarima
    g += mesa_con_gente(im, q, 20, 20, ('alejandra', None), f)
    d = ImageDraw.Draw(im)
    hm = mesa_sampler(d, 4, 23, 3)
    X, Y = poner(im, sp, 5, 21, dz=3); d = ImageDraw.Draw(im)
    manos_tocando(d, sp, *hm, f)
    parlante(d, 2, 27, 12, 3, 3, f=f)                                                         # el parlante portátil, chico, a tu izquierda y delante
    for k, (quien, gx, gy) in enumerate(g):
        if k % 2 == 0: ex, ey = cabeza(gx, gy); nota(d, ex + 3, ey - 2 + q['fl'], (P['teal'], P['coral'], P['amarillo'])[(k // 2) % 3])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e91(f):  # el café de Daniela: ella detrás de la barra, dos mesas de gente conversando y tú adelante con el sampler sobre una mesa chica
    q = cuadro3(f); im, d = local(f, ventana_en='izq', muro_izq=(170, 150, 120), muro_der=(190, 170, 140), piso_a=(120, 96, 70), piso_b=(106, 84, 60))
    pizarra(d, 'der', 15, 28, 6, 12); afiche(d, 'izq', 22, 26, 5, 10, P['rosa']); planta(d, LADO - 3, LADO - 4, 14, f=f)   # el menú, un afiche de un ciclo y la planta del rincón
    X2, Y2 = poner(im, otro('daniela', q), LADO - 6, 0, dz=0); d = ImageDraw.Draw(im)   # Daniela, detrás de la barra
    meson(d, LADO - 9, 3, 8, 3, 12); equipo(d, LADO - 6, 4, 12, 'taza'); vapor(d, *iso(LADO - 5, 4), f=f)
    cafetera(d, LADO - 9, 3, 12, f)                                                      # la máquina de café en la punta de la barra
    for (lx, ly) in ((6, 5), (22, 17)): lampara_colgante(d, lx, ly, 34, P['teal'], f=f)        # una lámpara sobre cada mesa
    g = mesa_con_gente(im, q, 2, 2, ('molly', 'morena'), f, platos=False) + mesa_con_gente(im, q, 20, 15, ('amiga', None), f, platos=False)
    d = ImageDraw.Draw(im)
    for k, (quien, gx, gy) in enumerate(g):
        d.rectangle([gx - 1, gy - 7, gx + 1, gy - 5], fill=P['crema'], outline=LINEA)     # una taza delante de cada uno, sobre la mesa
    hm = mesa_sampler(d, 4, 23, 0)                                                       # tu mesa chica adelante, el sampler encima
    X, Y = poner(im, yo(q), 5, 21, dz=0); d = ImageDraw.Draw(im)
    manos_tocando(d, yo(q), *hm, f)
    ex2, ey2 = cabeza(X2, Y2); corazon(d, ex2, ey2 + q['fl'])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e88(f):  # el SX de segunda mano: sentado en la alfombra, el equipo plateado al frente, la tarjeta del dueño anterior y el celular con el manual
    q = cuadro3(f); im, d = pieza(f=f); cama(d, LADO - 10, 1); escritorio(d, 1, 8, 10, 6, 11); lampara(d, 9, 9, 11)
    sp = pose_sentado(yo(q))
    X, Y = poner(im, sp, 12, 18, dz=0); d = ImageDraw.Draw(im)
    equipo(d, 10, 21, 0, 'sp404sx'); equipo(d, 15, 20, 0, 'celular'); equipo(d, 16, 23, 0, 'libreta')        # el SX, el manual en el celular y la libreta
    cables(d, [iso(14, 22), iso(15, 23)])                                                                   # el cable del adaptador
    ex, ey = cabeza(X, Y); exclamacion(d, ex + 4, ey - 4 - q['fl']); return im


def e92(f):  # las dos máquinas en la alfombra: el K.O. II y el SX unidos por un cable, los audífonos puestos
    q = cuadro3(f); im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1); escritorio(d, 1, 8, 10, 6, 11); lampara(d, 9, 9, 11)
    sp = pose_sentado(audifonos(yo(q)))
    X, Y = poner(im, sp, 12, 18, dz=0); d = ImageDraw.Draw(im)
    equipo(d, 8, 21, 0, 'ep133'); equipo(d, 13, 21, 0, 'sp404sx')                                        # el K.O. II a la izquierda, el SX a la derecha
    cables(d, [iso(10.5, 22), iso(12, 23), iso(13.5, 22)])                                                 # el cable corto entre las dos
    manos_tocando(d, yo(q), iso(9.5, 22.5)[0], iso(9.5, 22.5)[1] - 1, f)
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); nota(d, ex + 9, ey + 6 - q['fl'], P['celeste'] if 'celeste' in P else P['coral']); return im


ESCENAS = {
    'escena_54': (e54, 'Micro abierto solo con el sampler, público indiferente', 'Micro abierto solo con el sampler: la gente mira el celular en la barra. Público indiferente.'),
    'escena_55': (e55, 'Micro abierto con público pequeño pero atento', 'Micro abierto con tres personas pegadas al escenario, una aplaude. Público chico pero interesado.'),
    'escena_56': (e56, 'Bar lleno que aplaude', 'El bar lleno aplaude al final del tema. Toque que salió bien.'),
    'escena_57': (e57, 'Tocando en la plaza con el sampler a pilas', 'En una banca de la plaza con el sampler a pilas: una señora y una niña se detienen, el resto pasa con bolsas.'),
    'escena_58': (e58, 'Telonero en un escenario grande', 'Telonero: escenario grande con luces, la banda principal espera al costado y el público sigue en la barra.'),
    'escena_59': (e59, 'Prueba de sonido con el sonidista mirando el reloj', 'Prueba de sonido en el bar vacío; el sonidista mira el reloj.'),
    'escena_60': (e60, 'Tocando en el living de la hermana', 'Tocando en el living para la hermana y la familia, sentados en el sofá.'),
    'escena_61': (e61, 'El primer tema con el que bailan', 'El primer tema con el que la gente se pone a bailar.'),
    'escena_62': (e62, 'Alguien se acerca después del toque', 'Después del toque alguien se acerca a conversar mientras el barman ordena.'),
    'escena_63': (e63, 'Guardando los cables solo', 'Guardando los cables sentado en el borde del escenario, con el bar vacío.'),
    'escena_64': (e64, 'Tema en vivo en una radio', 'En la cabina de una radio con audífonos, la locutora pregunta y el tema suena en vivo.'),
    'escena_65': (e65, 'Taller del sampler para un grupo chico', 'Enseñando el sampler y el controlador a tres personas alrededor de la mesa.'),
    'escena_66': (e66, 'Jam en el garage con bajo y teclado', 'Jam en el garage: bajo, teclado y sampler, cada uno con su nota.'),
    'escena_67': (e67, 'Fonda: la gente pasa y una sola baila', 'En la fonda, bajo el toldo: la gente pasa con bolsas y una sola persona baila.'),
    'escena_68': (e68, 'En el terminal del ferry con viento', 'En una banca del terminal del ferry, con viento y dos personas que esperan.'),
    'escena_69': (e69, 'Festival de noche con luces y público grande', 'Festival de noche: escenario mediano, luces de colores y público grande que baila.'),
    'escena_71': (e71, 'En un bote en la bahía, tocando el sampler', 'Un bote en la bahía al atardecer, el cerro nevado al fondo y el sol bajando sobre el agua: tú sentado con el EP-133 sobre las rodillas, tocando para nadie.'),
    'escena_72': (e72, 'Caminando por el pueblo con audífonos', 'Caminas por la vereda con los audífonos puestos y el pueblo pasa detrás, lento: casas de calamina, cercos, un farol, los cerros nevados al fondo.'),
    'escena_70': (e70, 'Almuerzo en el trabajo, un audífono cada uno', 'Hora de almuerzo en la oficina: tú en tu escritorio con el notebook y la taza, una colega de pie al lado, un audífono cada uno y el teléfono en su mano.'),
    'escena_73': (e73, 'Escribiendo letras frente a la bahía', 'Sentado en una piedra de la orilla, de espaldas al que mira y de frente a la bahía: la gorra, el bloc en la rodilla, el EP-133 al lado sobre la piedra, y el viento.'),
    'escena_74': (e74, 'Escribiendo letras en el tronco varado', 'Sentado en un tronco varado de la orilla, con el bloc de notas en las rodillas y el lápiz que avanza; el EP-133 a su lado y el sol bajando sobre el agua.'),
    'escena_75': (e75, 'Tocando en el ciclo de electrónica', 'Club oscuro: láseres que giran, haces de color sobre la tarima y la gente bailando de espaldas frente a ti, que tocas con los audífonos puestos.'),
    'escena_76': (e76, 'Tocando de día en la costanera', 'Una tarima chica en la costanera, con banderines que se mecen y el mar atrás: tú con gorra en el sampler, gente que baila, una niña, y otros que pasan.'),
    'escena_77': (e77, 'En un concierto de electrónica, entre el público', 'Tú de espaldas entre la gente que baila, en un club: el DJ al fondo bajo una pantalla LED con el ecualizador, láseres y haces de color.'),
    'escena_79': (e79, 'Sampleando la tetera en la cocina', 'En la cocina con los audífonos puestos y el grabador en alto, apuntando al pico de la tetera que silba.'),
    'escena_80': (e80, 'Madrugada en la mesa de la cocina', 'La ventana azul del amanecer, el notebook y el EP-133 sobre la mesa de la cocina, la taza humeando y una idea que llega.'),
    'escena_81': (e81, 'La idea en el trabajo', 'En tu escritorio de la oficina, tarareando bajito una idea al celular para no perderla, con el notebook del trabajo esperando.'),
    'escena_82': (e82, 'Armando el set en el suelo de la pieza', 'De noche, sentado en la alfombra: el EP-133, el notebook y el D1 en el suelo, los cables, la mochila abierta y la lámpara prendida.'),
    'escena_83': (e83, 'Percusión de cocina', 'Tres ollas boca abajo sobre la mesa de la cocina, dos cucharas y el grabador al frente: buscando un sonido de batería.'),
    'escena_84': (e84, 'Ukelele en la orilla', 'Sentado en el tronco varado de la orilla, con gorra, rasgueando el ukelele frente al sol que baja.'),
    'escena_85': (e85, 'Ukelele de noche junto a la ventana', 'En la silla, junto a la ventana de la pieza, con la lámpara prendida: el ukelele bajito para no despertar a nadie.'),
    'escena_86': (e86, 'Ukelele en la banca de la plaza', 'La plaza del pueblo de día: tú con gorra en una banca tocando el ukelele, un perro que mira y una niña que pasa con su mamá.'),
    'escena_87': (e87, 'El sampler nuevo sobre la mesa', 'Sentado en la alfombra con el sampler nuevo al frente, el manual abierto y la caja vacía al lado: otra curva de aprendizaje.'),
    'escena_88': (e88, 'El SX de segunda mano en la alfombra', 'Sentado en la alfombra con el SP-404SX plateado al frente, el manual en el celular y la libreta: viene con los samples del dueño anterior.'),
    'escena_89': (e89, 'De fondo en el restorán de la costanera', 'El restorán de tarde: parejas comiendo en mesas con vela, la caja al fondo y tú en el rincón con el sampler sobre el atril, tocando bajito.'),
    'escena_90': (e90, 'La terraza de verano con turistas', 'La costanera en verano: mesas afuera con sombrilla, turistas conversando y tú con gorra, el sampler sobre el atril y tu parlante a batería al lado.'),
    'escena_92': (e92, 'Las dos máquinas en la alfombra', 'De noche, sentado en la alfombra con los audífonos: el K.O. II a la izquierda, el SX plateado a la derecha y un cable corto entre los dos.'),
    'escena_91': (e91, 'El café de Daniela', 'El café chico del centro: Daniela detrás de la barra con una taza humeando, dos mesas de gente conversando y tú en el rincón con el sampler sobre una mesa chica.'),
    'escena_78': (e78, 'Festival de electrónica de noche, entre el público', 'Festival al aire libre de noche: una pantalla LED grande detrás del DJ, láseres, humo bajo y mucha gente bailando; tú con gorra, de espaldas, entre ellos.'),
}


def main():
    cols = 4
    filas = (len(ESCENAS) + cols - 1) // cols
    hoja = Image.new('RGB', (cols * (N * ESCALA // 2 + 8), filas * (N * ESCALA // 2 + 8)), FONDO)
    variantes = {}
    for i, (nombre, (fn, titulo, texto)) in enumerate(ESCENAS.items()):
        n, dur = getattr(fn, 'cuadros', 4), getattr(fn, 'duraciones', None)   # una escena puede pedir más cuadros (la 72)
        frames = [fn(f) for f in range(n)]
        guardar(nombre, frames, SALIDA, duraciones=dur)
        if nombre in VARIANTES:  # el acompañante según el retrato de quien habla (ver tanda2_iso.VARIANTES)
            variantes[nombre] = {}
            for quien in PERSONAJES_CON_SPRITE:
                ACOMPANANTE['rol'], ACOMPANANTE['quien'] = VARIANTES[nombre], quien
                guardar(f'{nombre}--{quien}', [fn(f) for f in range(n)], SALIDA, duraciones=dur)
                variantes[nombre][quien] = f'arte/bocetos/vinetas/tanda3/{nombre}--{quien}.gif'
            ACOMPANANTE['rol'] = ACOMPANANTE['quien'] = None
        chica = frames[0].resize((N * ESCALA // 2, N * ESCALA // 2), Image.NEAREST).convert('RGB')
        hoja.paste(chica, ((i % cols) * (N * ESCALA // 2 + 8), (i // cols) * (N * ESCALA // 2 + 8)))
    hoja.save(AQUI / 'vinetas' / 'tanda3-hoja.png')
    if '--json' in sys.argv:
        ruta = AQUI.parent / 'escenas.json'
        datos = json.loads(ruta.read_text())
        por_id = {e['id']: e for e in datos['escenas']}
        for nombre, (fn, titulo, texto) in ESCENAS.items():
            e = por_id.get(nombre)
            if e is None:
                e = {'id': nombre, 'numero': int(nombre[-2:]), 'grupo': GRUPO, 'titulo': titulo, 'texto': texto,
                     'imagen': None, 'musica': None, 'notas': ''}
                datos['escenas'].append(e)
            e['imagen'] = f'arte/bocetos/vinetas/tanda3/{nombre}.gif'
            if nombre in variantes: e['variantes'] = variantes[nombre]
        datos['escenas'].sort(key=lambda e: e['numero'])
        ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + '\n')
    print('listo', len(ESCENAS), 'escenas en', SALIDA)


if __name__ == '__main__':
    main()
