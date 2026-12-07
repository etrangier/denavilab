# Tanda 2: las 53 escenas de arte/ESCENAS.md más la pieza, todas isométricas con la biblioteca iso.py,
# cuatro cuadros cada una (respiración, pestañeo, emote que flota, utilería que se mueve).
# Salida: vinetas/tanda2/escena_NN.gif, vinetas/tanda2-hoja.png (hoja de contacto), y la pieza en ../previsualizacion/img/.
# Uso: python3 tanda2_iso.py [--json]   (--json escribe la ruta de cada imagen en arte/escenas.json)
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw
from iso import *  # noqa: F401,F403
from bahia import bahia, sombra_larga

SALIDA = AQUI / 'vinetas' / 'tanda2'
PREVIS = AQUI.parent / 'previsualizacion' / 'img'


def yo(q, *mods):
    sp = respira(persona('yo', q['cerrado']), q['bob'])
    for m in mods:
        sp = m(sp)
    return sp


# Variantes por acompañante (pedido del dueño, 2026-12-06: el sprite de la escena debe ser el mismo del retrato del
# cuadro de diálogo). En las escenas de VARIANTES el acompañante genérico (rol) se reemplaza por el personaje con
# sprite propio que diga ACOMPANANTE, y la escena se guarda además como escena_NN--<personaje>.gif.
VARIANTES = {'escena_16': 'musico', 'escena_26': 'barman', 'escena_30': 'amiga', 'escena_34': 'amiga', 'escena_35': 'amiga',
             'escena_36': 'amiga', 'escena_44': 'mayor', 'escena_49': 'mayor', 'escena_66': 'musico', 'escena_70': 'amiga'}
PERSONAJES_CON_SPRITE = ['pelirroja', 'morena', 'rizada', 'rubia', 'molly', 'alejandra', 'schair']
ACOMPANANTE = {'rol': None, 'quien': None}


def otro(quien, q=None, *mods):
    if ACOMPANANTE['quien'] and quien == ACOMPANANTE['rol']:
        quien = ACOMPANANTE['quien']
    sp = persona(quien, bool(q and q['cerrado']))
    if q: sp = respira(sp, q['bob'])
    for m in mods:
        sp = m(sp)
    return sp


def al_escritorio(im, q, x, y, sp=None, w=12, h=6, alt=11, equipos=(), mat=MADERA, manos=True):
    """Personaje sentado detrás de un escritorio (x, y esquina trasera), equipos encima: lista de (tipo, dx, dy)."""
    # El personaje queda DETRÁS del escritorio (pies en el borde trasero) y el mueble, dibujado después, le tapa las
    # piernas: la cara queda libre y los equipos sobre la cubierta no la cruzan.
    d = ImageDraw.Draw(im)
    silla(d, x + w // 2 - 2, y - 3, mirando='atras')       # detrás del personaje, un poco a su derecha para que el respaldo negro asome
    X, Y = poner(im, sp if sp is not None else yo(q), x + w // 2, y, dz=0)
    d = ImageDraw.Draw(im)
    escritorio(d, x, y, w, h, alt, mat)
    salidas = {}
    if im.info.get('noche') and not any(t == 'notebook' and dx + dy > 7 for t, dx, dy in equipos):
        lampara(d, x + w - 2, y + 1, alt)
    for tipo, dx, dy in equipos:
        salidas[tipo] = equipo(d, x + dx, y + dy, alt, tipo)
    if manos and equipos:
        # las manos sobre el primer equipo (el que se toca), alternando de pad con el cuadro
        tipo, dx, dy = equipos[0]
        tw, th = TAMANOS.get(tipo, (3, 3))
        ex, ey = iso(x + dx + tw / 2, y + dy + th / 2)
        manos_tocando(d, sp if sp is not None else yo(q), round(ex), round(ey) - alt - 1, q.get('f', 0))
    return d, X, Y, salidas


def mesa_vacia(d, x=1, y=8):
    """El escritorio de la pieza sin equipos, en su lugar de siempre: el escritorio nunca desaparece de la pieza (pedido del
    dueño, 2026-12-06); a veces con el setup encima, a veces vacío."""
    silla(d, x + 4, y - 3, mirando='atras')
    escritorio(d, x, y, 12, 6, 11)


def cabeza(X, Y):
    """Punto base para un emote: arriba a la derecha de la cabeza de un sprite con los pies en (X, Y)."""
    return X + 10, Y - 42


# ---------- Tocar y practicar ----------
def e01(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, yo(q, audifonos), equipos=[('ep133', 5, 1), ('taza', 1, 1)])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); nota(d, ex + 8, ey + 8 - q['fl'], P['coral']); return im


def e02(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, yo(q, lengua), equipos=[('d1', 4, 1)])
    ex, ey = cabeza(X, Y)
    for k, c in enumerate((P['rojo'], P['verde'], P['amarillo'])):
        nota(d, ex + k * 6, ey - 4 + (k % 2) * 6 + q['fl'] * (1 if k % 2 else -1), c)
    return im


def e03(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1); mesa_vacia(d); amplificador(d, 2, 17)
    X, Y = poner(im, yo(q, audifonos), 14, 16, dz=0); d = ImageDraw.Draw(im)
    bajo(d, X - 18, Y - 16)
    if f % 2: d.rectangle([X + 2, Y - 1, X + 4, Y], fill=P['coral_osc'])  # el pie marcando
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); nota(d, ex + 8, ey + 8 - q['fl'], P['coral']); return im


def e04(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 12, 1, 11, 17); mesa_vacia(d)
    X, Y = poner(im, yo(q), LADO - 7, 14, dz=8); d = ImageDraw.Draw(im)
    ukelele(d, X - 6, Y - 20); equipo(d, LADO - 5, 10, 8, 'libreta')
    ex, ey = cabeza(X, Y); nota(d, ex, ey - 8 + q['fl']); return im


def e05(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, equipos=[('b1', 3, 1)])
    ex, ey = cabeza(X, Y); pregunta(d, ex + 2, ey + q['fl']); return im


def e06(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, equipos=[('xenyx', 5, 1), ('ep133', 1, 1)])
    cables(d, [(X + 14, Y - 14), (X + 20, Y - 6), (X + 26, Y - 4 + (f % 2))])
    d.point((X + 26, Y - 4 + (f % 2)), fill=P['rojo'])
    ex, ey = cabeza(X, Y); gota(d, ex + 2, ey + 4 + q['fl']); return im


def e07(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    d, X, Y, s = al_escritorio(im, q, 1, 8, yo(q, audifonos), equipos=[('notebook', 4, 1), ('taza', 10, 2)])
    pantalla_encendida(d, s['notebook'], f, 'logic')
    tx, ty = iso(12, 10); d.point([(tx - 1, ty - 18 - f % 2), (tx, ty - 20 - f % 2)], fill=P['gris'])  # vapor
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'], P['azul']); return im


def e08(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, audifonos(persona('yo', True)), equipos=[('d1', 4, 1)])
    ex, ey = cabeza(X, Y)
    for k in range(3):
        if (k + f) % 4 != 3: zeta(d, ex + k * 5, ey + 6 - k * 6 - q['fl'])
    return im


def e09(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, yo(q, lengua), equipos=[('mpk', 2, 1)])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'])
    # el vecino golpea el muro izquierdo
    mx, my = iso(0, 20); nube(d, mx - 12, my - 44 + q['fl'], P['crema_osc'])
    if f % 2: d.line([(mx - 2, my - 36), (mx - 4, my - 34)], fill=P['coral']); d.line([(mx - 2, my - 30), (mx - 4, my - 28)], fill=P['coral'])
    return im


def e10(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, w=14, equipos=[('ep133', 1, 1), ('d1', 6, 1), ('xenyx', 10, 2)])
    cables(d, [(X - 10, Y - 12), (X - 6, Y - 4), (X + 4, Y - 2), (X + 12, Y - 8), (X + 18, Y - 12)])
    cables(d, [(X + 2, Y - 14), (X + 8, Y - 6), (X + 16, Y - 6)], P['rojo'])
    ex, ey = cabeza(X, Y); rayo(d, ex + 2, ey + q['fl']); return im


# ---------- Aprender de verdad ----------
def e11(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, equipos=[('mpk', 2, 1)])
    ex, ey = cabeza(X, Y); pregunta(d, ex, ey + q['fl']); pregunta(d, ex + 8, ey - 6 - q['fl']); return im


def e12(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1); mesa_vacia(d)
    X, Y = poner(im, yo(q), 12, 18, dz=0); d = ImageDraw.Draw(im)
    d.rectangle([X + 8, Y - 20, X + 10, Y - 18], fill=P['piel'])
    for k in range((f % 4) + 1): d.point((X + 8 + k - 1, Y - 21), fill=P['piel'])  # dedos que cuentan
    ex, ey = cabeza(X, Y); reloj(d, ex + 2, ey + q['fl'], f=f); return im


def e13(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, yo(q, boca_abierta), equipos=[('mpk', 2, 1)])
    ex, ey = cabeza(X, Y); rayo(d, ex + 2, ey + q['fl']); exclamacion(d, ex + 10, ey + 2 - q['fl']); return im


def e14(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, equipos=[('b1', 3, 1)])
    ex, ey = cabeza(X, Y)
    for k in range(3): nota_chueca(d, ex + k * 6 - 4, ey + (k % 2) * 5 + q['fl'])
    gota(d, X + 6, Y - 30 - q['fl']); return im


def e15(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    escritorio(d, 1, 8, 10, 6, 11); pts = equipo(d, 3, 9, 11, 'notebook'); pantalla_encendida(d, pts, f, 'video')
    X, Y = poner(im, yo(q), 12, 18, dz=0); d = ImageDraw.Draw(im)
    ukelele(d, X - 6, Y - 20)
    ex, ey = cabeza(X, Y); pregunta(d, ex + 2, ey + q['fl']); return im


def e16(f):
    q = cuadro(f); q['f'] = f; im, d = sala_ensayo(f); amplificador(d, 2, 6)
    X, Y = poner(im, otro('musico', q), 10, 10, dz=0); d = ImageDraw.Draw(im)
    d.rectangle([X + 8, Y - 20 + (f % 2), X + 11, Y - 19 + (f % 2)], fill=P['piel'])  # señala
    X2, Y2 = poner(im, yo(q), 18, 16, dz=0); d = ImageDraw.Draw(im)
    bajo(d, X2 - 18, Y2 - 16)
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e17(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, equipos=[('libreta', 4, 2)])
    d.line([(X + 2, Y - 24), (X + 6, Y - 24)], fill=P['coral']); d.point((X + 7, Y - 24), fill=P['piel'])  # lápiz en la boca
    lx, ly = iso(5, 10); d.text((lx - 6, ly - 22), 'DRM', fill=LINEA) if False else None
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'], P['crema_osc']); return im


# ---------- Crear ----------
def e18(f):
    q = cuadro(f); q['f'] = f; im, d = lienzo(NOCHE)
    # la micro: piso angosto, fila de asientos y ventanas con lluvia
    muros(d, izq=(70, 72, 80), der=(84, 86, 96))
    piso(d, a=(60, 60, 68), b=(52, 52, 60))
    for a in range(2, LADO - 4, 7): ventana(d, 'der', a, 22, 5, 16, noche=True, lluvia=True, f=f)
    for k in range(3): prisma(d, 3 + k * 8, 10, 0, 5, 5, 8, TELA); prisma(d, 3 + k * 8, 10, 8, 1, 5, 9, TELA)
    X, Y = poner(im, yo(q, audifonos), 14, 22, dz=0); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y); rayo(d, ex + 2, ey + q['fl']); return im


def e19(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 12, 1, 11, 17); mesa_vacia(d, 1, 1)
    prisma(d, 0, 14, 14, 1, 7, 9, CREMA)  # la almohada contra el muro, a la altura de la boca
    X, Y = poner(im, pose_cantando(yo(q), f), 5, 14, dz=0); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); gota(d, ex + 12, ey + 10 - q['fl']); return im


def e20(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    sp = yo(q); dd = ImageDraw.Draw(sp)
    for x0 in (5, 23):  # manos en la cabeza: manga levantada y mano con contorno, separadas de la cara
        dd.rectangle([x0, 12, x0 + 3, 19], fill=(120, 70, 63), outline=LINEA)   # la manga
        dd.rectangle([x0, 8, x0 + 3, 12], fill=P['piel'], outline=LINEA)        # la mano
    d, X, Y, s = al_escritorio(im, q, 1, 8, sp, equipos=[('notebook', 4, 1)])
    pantalla_encendida(d, s['notebook'], f, 'logic'); pantalla_encendida(d, [(p[0], p[1] + 3) for p in s['notebook']], f + 1, 'logic')
    ex, ey = cabeza(X, Y); nube(d, ex, ey + q['fl']); return im


def e21(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    d, X, Y, s = al_escritorio(im, q, 1, 8, equipos=[('notebook', 4, 1)])
    if f < 2: pantalla_encendida(d, s['notebook'], f, 'logic')
    ex, ey = cabeza(X, Y)
    if f < 2: nube(d, ex, ey + q['fl'])
    else: rayo(d, ex + 2, ey + q['fl'])
    return im


def e22(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1); parlante(d, 1, 16, 12, 3, 3); parlante(d, 14, 1, 12, 3, 3)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, audifonos(persona('yo', True)), equipos=[('notebook', 4, 1)])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); corazon(d, ex + 10, ey + 6 - q['fl']); return im


# ---------- Convocatorias y escenario ----------
def e23(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, equipos=[('formulario', 5, 1), ('notebook', 9, 1)])
    d.line([(X - 1, Y - 24), (X + 2, Y - 24)], fill=P['coral'])  # lápiz
    ex, ey = cabeza(X, Y); reloj(d, ex + 2, ey + q['fl'], f=f); return im


def e24(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    d, X, Y, s = al_escritorio(im, q, 1, 8, equipos=[('notebook', 4, 1), ('taza', 10, 2)])
    pantalla_encendida(d, s['notebook'], f, 'correo')
    ex, ey = cabeza(X, Y)
    for k in range(3):
        if k <= f: pregunta(d, ex + k * 6 - 4, ey - k * 4 + q['fl'], P['crema_osc'])
    return im


def e25(f):
    q = cuadro(f); q['f'] = f; im, d = bar(f); escenario(d, 2, 2, 14, 12)
    parlante(d, 2, 10, 14); parlante(d, 13, 2, 12); microfono(d, 9, 9, 30)
    X, Y = poner(im, yo(q), 8, 8, dz=6); d = ImageDraw.Draw(im)
    equipo(d, 6, 6, 6, 'ep133')
    # El público un poco más lejos de la tarima, para que se vea al protagonista tocar sobre la mesita (pedido del dueño).
    # El público de espaldas al que mira, o sea mirando al escenario (pedido del dueño).
    for k, (quien, x, y) in enumerate((('publico', 23, 17), ('publico2', 27, 23), ('publico3', 21, 26))):
        poner(im, pose_de_espaldas(otro(quien, q if k == 1 else None)), x, y, dz=0)
    d = ImageDraw.Draw(im); ex, ey = cabeza(X, Y); nota(d, ex + 2, ey - 6 + q['fl']); return im


def e26(f):
    q = cuadro(f); q['f'] = f; im, d = bar(f); escenario(d, 2, 2, 14, 12); parlante(d, 2, 10, 14); microfono(d, 9, 9, 30)
    X, Y = poner(im, yo(q), 8, 8, dz=6); d = ImageDraw.Draw(im)
    meson(d, 16, 20, 12, 4, 12)
    X2, Y2 = poner(im, otro('barman', q), 18, 18, dz=0); d = ImageDraw.Draw(im)
    d.rectangle([X2 + 6, Y2 - 22, X2 + 8, Y2 - 19], fill=P['pantalla'], outline=LINEA)  # el celular
    ex, ey = cabeza(X, Y); nota_chueca(d, ex + 2, ey - 6 + q['fl']); return im


def e27(f):
    q = cuadro(f); q['f'] = f; im, d = exterior(f=f, lluvia=True, noche=True); poste(d, 4, 20)
    X, Y = poner(im, yo(q, gorro), 14, 14, dz=0); d = ImageDraw.Draw(im)
    equipo(d, 16, 16, 0, 'bolsa'); equipo(d, 11, 17, 0, 'bolsa')
    ex, ey = cabeza(X, Y); gota(d, ex + 2, ey + 4 + q['fl']); return im


def e28(f):
    q = cuadro(f); q['f'] = f; im, d = exterior(f=f); pX, pY = poste(d, 10, 10, 46, luz=False)
    # afiche chueco en el poste
    d.polygon([(pX + 2, pY - 36), (pX + 12, pY - 38), (pX + 13, pY - 24), (pX + 3, pY - 22)], fill=P['rosa'], outline=P['coral_osc'])
    for k in range(3): d.line([(pX + 4, pY - 32 + k * 3), (pX + 10, pY - 33 + k * 3)], fill=P['crema'])
    X, Y = poner(im, yo(q), 18, 18, dz=0); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y); corazon(d, ex + 2, ey + q['fl']); return im


# ---------- Plata y horas ----------
def e29(f):
    q = cuadro(f); q['f'] = f; im, d = exterior(f=f, noche=True, cielo=(16, 20, 32))
    # vitrina: muro derecho con vidrio iluminado e instrumentos colgados
    muros(d, izq=(44, 40, 52), der=(60, 56, 70))
    piso(d, a=P['vereda'], b=P['vereda_b'], baldosa=5)
    pts = en_muro(d, 'der', 4, 10, 18, 34, (90, 110, 130), P['madera_osc'])
    x0, y0 = pts[0]
    for k in range(3):
        bx = x0 + 6 + k * 11; by = y0 + 6 + k * 5
        c = (P['coral'], P['teal'], P['crema'])[k]
        d.rectangle([bx - 1, by, bx + 1, by + 2], fill=LINEA)                                    # clavijero
        d.line([(bx, by + 3), (bx, by + 11)], fill=P['madera_osc']); d.point((bx, by + 6), fill=P['crema_osc'])  # mástil
        d.ellipse([bx - 3, by + 10, bx + 3, by + 18], fill=c, outline=LINEA)                     # caja
        d.point((bx, by + 13), fill=LINEA)                                                      # boca
        d.line([(bx, by - 2), (bx, by)], fill=P['plata'])                                       # gancho
    X, Y = poner(im, yo(q), 14, 18, dz=0); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y); moneda(d, ex + 2, ey + q['fl'], tachada=True); return im


def e30(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1); mesa_vacia(d)
    equipo(d, 9, 17, 0, 'caja'); equipo(d, 10, 18, 5, 'd1')
    X, Y = poner(im, yo(q), 6, 22, dz=0); d = ImageDraw.Draw(im)
    X2, Y2 = poner(im, otro('amiga', q), 18, 20, dz=0); d = ImageDraw.Draw(im)
    bx = X2 - 10 - (f % 2); d.rectangle([bx, Y2 - 18, bx + 5, Y2 - 16], fill=P['verde'], outline=LINEA)  # billetes
    ex, ey = cabeza(X, Y); moneda(d, ex + 2, ey + q['fl']); return im


def e31(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1); mesa_vacia(d)
    X, Y = poner(im, yo(q), 12, 18, dz=0); d = ImageDraw.Draw(im)
    bajo(d, X - 18, Y - 16)
    d.line([(X - 20, Y - 15), (X - 24, Y - 10)], fill=P['crema']); d.line([(X - 21, Y - 17), (X - 26, Y - 14)], fill=P['crema'])  # cuerdas sueltas, colgando del clavijero hacia afuera (no sobre la cara)
    equipo(d, 16, 20, 0, 'billetera')
    ex, ey = cabeza(X, Y); gota(d, ex, ey + 4 + q['fl']); moneda(d, ex + 8, ey - 2 - q['fl'], tachada=True); return im


def e32(f):
    q = cuadro(f); q['f'] = f; im, d = oficina(f)
    d, X, Y, s = al_escritorio(im, q, 4, 10, yo(q, mochila), w=14, equipos=[('notebook', 4, 1), ('taza', 11, 2)], mat=GRIS)
    pantalla_encendida(d, s['notebook'], f, 'correo')
    ex, ey = cabeza(X, Y); reloj(d, ex + 2, ey + q['fl'], f=f); return im


def e33(f):
    q = cuadro(f); q['f'] = f; im, d = lienzo(FONDO)
    muros(d, izq=(70, 72, 80), der=(84, 86, 96)); piso(d, a=(60, 60, 68), b=(52, 52, 60))
    for a in range(2, LADO - 4, 7): ventana(d, 'der', a, 22, 5, 16, f=f)
    prisma(d, 6, 4, 0, 5, 5, 14, GRIS)  # el validador
    d.point(iso(8, 6)[0:1] + (iso(8, 6)[1] - 15,), fill=P['verde'] if f % 2 else P['rojo'])
    X, Y = poner(im, yo(q, mochila), 10, 14, dz=0); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y); moneda(d, ex + 2, ey + q['fl']); nube(d, ex + 10, ey - 8 - q['fl'], P['crema_osc'])
    d.point((ex + 14, ey - 6 - q['fl']), fill=P['coral'])  # el almuerzo en la nube
    return im


# ---------- Relaciones ----------
def e34(f):
    # Mostrar el tema a alguien en la pieza: tú al escritorio con el EP-133 y un parlante, la visita sentada en el borde
    # de la cama escuchando (pedido del dueño, 2026-12-06: nadie de pie sobre la cama; la visita según el retrato;
    # después prefirió la visita de pie en el piso, junto a la cama, porque sentada no se leía bien).
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 12, 1, 11, 17)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, equipos=[('d1', 4, 1), ('notebook', 8, 1)])
    X2, Y2 = poner(im, otro('amiga', q), LADO - 15, 21, dz=0); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'], P['coral'])
    ex2, ey2 = cabeza(X2, Y2); corazon(d, ex2 + 2, ey2 - 6 + q['fl']); return im


def e35(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, equipos=[('mpk', 2, 1)])
    X2, Y2 = poner(im, otro('amiga', q), 16, 20, dz=0); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X2, Y2); nube(d, ex, ey + q['fl'])
    if f % 2: d.point((ex + 3, ey + 1 + q['fl']), fill=P['crema_osc'])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e36(f):
    q = cuadro(f); q['f'] = f; im, d = sala_ensayo(f); amplificador(d, 2, 4); parlante(d, LADO - 6, 2, 14)
    X, Y = poner(im, otro('musico', q), 10, 10, dz=0); d = ImageDraw.Draw(im); bajo(d, X - 18, Y - 16)
    X2, Y2 = poner(im, yo(q), 18, 14, dz=0); d = ImageDraw.Draw(im)
    X3, Y3 = poner(im, otro('amiga'), 24, 26, dz=0, dx=-(3 - f) * 2); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X3, Y3); reloj(d, ex - (3 - f) * 2, ey + q['fl'], f=f); return im


def e37(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, yo(q, audifonos), equipos=[('ep133', 5, 1), ('celular', 1, 3)])
    cx, cy = iso(2, 11)
    if f % 2: d.point((cx, cy - 13), fill=P['verde'])  # la notificación parpadea
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); nube(d, cx - 10, cy - 24 - q['fl'], P['crema_osc']); return im


def copa(d, X, Y):
    """Una copa en la mano: pie, tallo y cuerpo claro con el vino adentro. (X, Y) es la base del pie."""
    d.line([(X - 1, Y), (X + 1, Y)], fill=P['plata'])
    d.point((X, Y - 1), fill=P['plata'])
    d.rectangle([X - 1, Y - 4, X + 1, Y - 2], fill=P['crema'], outline=None)
    d.rectangle([X - 1, Y - 3, X + 1, Y - 2], fill=(150, 50, 70))


def picoteo(d, x, y):
    """Mesita baja con cosas para picar: platos, un bol y una botella."""
    escritorio(d, x, y, 5, 4, 8)
    X, Y = iso(x + 1, y + 1); Y -= 8
    d.ellipse([X - 1, Y - 1, X + 4, Y + 1], fill=P['crema'], outline=P['gris'])          # plato
    d.ellipse([X + 6, Y - 1, X + 10, Y + 2], fill=(190, 120, 60), outline=LINEA)        # bol con papas
    d.point((X + 7, Y - 1), fill=P['amarillo']); d.point((X + 9, Y), fill=P['amarillo'])
    d.ellipse([X + 1, Y + 3, X + 5, Y + 5], fill=P['verde'], outline=P['gris'])          # plato con aceitunas
    d.rectangle([X + 11, Y - 5, X + 12, Y + 1], fill=(40, 90, 60), outline=LINEA)       # botella
    d.point((X + 11, Y - 6), fill=LINEA)


def e38(f):
    # Carrete en casa de un amigo (pedido del dueño, 2026-12-06): el protagonista poniendo música en una mesita con la
    # tornamesa, los demás con una copa en la mano, y una mesita baja con picoteo.
    q = cuadro(f); q['f'] = f; im, d = bar(f); meson(d, 2, 2, 12, 4, 12)
    d, X0, Y0, _ = al_escritorio(im, q, 20, 7, w=7, h=6, alt=10, equipos=[('tornamesa', 0, 0)])
    picoteo(d, 12, 22)   # la mesita del picoteo al centro, y la gente alrededor
    gente = (('amiga', 7, 18), ('musico', 22, 18), ('publico2', 23, 27))
    for k, (quien, x, y) in enumerate(gente):
        sp = otro(quien, q if k % 2 else None)
        X, Y = poner(im, sp, x, y, dz=0); d = ImageDraw.Draw(im)
        copa(d, X + 7, Y - 8)
    d = ImageDraw.Draw(im)
    ex, ey = cabeza(X0, Y0)
    for k, c in enumerate((P['teal'], P['coral'], P['verde'], P['amarillo'], P['rojo'])):
        nota(d, ex - 14 + k * 7, ey - 6 + ((k + f) % 3) * 3, c)
    return im


# ---------- Salud y descanso ----------
def e39(f):  # caminando por la orilla de la bahía (la de la portada), sin audífonos, pensando
    q = cuadro(f); q['f'] = f
    ix, iy = 21 + (f % 2), 31 - f
    im, d = bahia(f, sombra_en=(ix, iy))
    X, Y = poner(im, gorra(yo(q)), ix, iy, dz=0); d = ImageDraw.Draw(im)
    viento(d, X - 30, Y - 30, f); viento(d, X + 14, Y - 24, f + 1); return im


def e40(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f)
    # el home studio chico contra la pared de la ventana: escritorio de 6×4 con notebook (pantalla contra la pared,
    # mirando a la pieza), EP-133 y audífonos a la escala del cuerpo; silla delante; el bajo colgado en la otra pared
    escritorio(d, 1, 1, 7, 4, 10)
    equipo(d, 1, 1, 10, 'notebook'); equipo(d, 5, 1, 10, 'ep133')
    AX, AY = iso(3, 4); AY -= 11                             # audífonos plegados sobre el escritorio
    d.arc([AX - 3, AY - 3, AX + 3, AY + 1], 180, 360, fill=LINEA, width=1)
    d.rectangle([AX - 3, AY - 1, AX - 2, AY], fill=LINEA); d.rectangle([AX + 2, AY - 1, AX + 3, AY], fill=LINEA)
    silla(d, 3, 5, mirando='frente'); bajo_colgado(d, 23, 47)
    cama(d, LADO - 12, 2, 10, 16)
    CX, CY = acostado_en_cama(im, LADO - 12, 2, 10, 16, yo(q), dz=0); d = ImageDraw.Draw(im)
    zeta(d, CX + 10, CY - 14 + q['fl']); gota(d, CX - 10, CY - 6 - q['fl']); return im


def e41(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    ventana(d, 'der', 14, 22, 9, 18, abierta=True, f=f)
    losa(d, 12, 2, 0, 9, 7, (84, 68, 60))  # la mancha de sol en el piso, bajo la ventana
    escritorio(d, 1, 8, 12, 6, 11); equipo(d, 6, 9, 11, 'ep133'); equipo(d, 2, 9, 11, 'd1')
    X, Y = poner(im, yo(q), 14, 20, dz=0); d = ImageDraw.Draw(im)
    for x0 in (X - 11, X + 8):  # estirándose: brazos arriba con manga y mano con contorno
        d.rectangle([x0, Y - 26, x0 + 3, Y - 18], fill=(120, 70, 63), outline=LINEA)
        d.rectangle([x0, Y - 30, x0 + 3, Y - 26], fill=P['piel'], outline=LINEA)
    return im


def e42(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, audifonos(persona('yo', True)), equipos=[('d1', 4, 1), ('taza', 10, 2)])
    ex, ey = cabeza(X, Y); zeta(d, ex + 2, ey + q['fl']); nota_chueca(d, ex + 10, ey + 8 - q['fl']); return im


# ---------- Sampledelia ----------
def e43(f):
    q = cuadro(f); q['f'] = f; im, d = tienda(f); mesa_chica(d, 6, 12, 10, 7, 9); equipo(d, 7, 13, 9, 'caja_discos')
    X, Y = poner(im, yo(q), 12, 24, dz=0); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e44(f):
    q = cuadro(f); q['f'] = f; im, d = tienda(f); meson(d, 2, 10, 4, 12, 12)
    X2, Y2 = poner(im, otro('mayor', q), 2, 12, dz=0); d = ImageDraw.Draw(im)
    equipo(d, 3, 18, 12, 'vinilo')
    X, Y = poner(im, yo(q), 12, 20, dz=0); d = ImageDraw.Draw(im)
    equipo(d, 10, 18, 12, 'billetera') if False else d.rectangle([X - 8, Y - 20, X - 5, Y - 18], fill=P['madera_osc'], outline=LINEA)
    ex, ey = cabeza(X, Y); moneda(d, ex + 2, ey + q['fl']); return im


def e45(f):  # en la cubierta del ferry (redibujada 2026-12-06): casco blanco, caseta con ventanas, chimenea, baranda
    q = cuadro(f); q['f'] = f
    im, d = bahia(f, con_orilla=False)
    ALT = 10; oy = OY - ALT                                                 # la cubierta va ALT px sobre el agua
    # la estela y el agua que levanta el casco
    for k in range(5):
        a = iso(-2 - k * 2, LADO + 1 + k); d.line([(a[0] - 10 - (f + k) % 3, a[1] + 2), (a[0] + 6, a[1] + 2)], fill=(206, 210, 194) if k % 2 else (108, 144, 132))
    BLANCO, CASCO, CASCO_OSC = P['blanco'], (214, 212, 204), (164, 166, 162)
    prisma(d, 0, 0, 0, LADO, LADO, ALT, (BLANCO, CASCO, CASCO_OSC))         # el casco; la franja azul por la línea de flotación
    a, b, c = iso(0, LADO), iso(LADO, LADO), iso(LADO, 0)
    d.line([(a[0], a[1] - 3), (b[0], b[1] - 3), (c[0], c[1] - 3)], fill=(58, 84, 110), width=2)
    piso(d, a=P['madera'], b=P['madera_osc'], baldosa=5, oy=oy)             # la cubierta de tablas
    # la caseta del puente al fondo: blanca, con ventanas oscuras en las dos caras y la chimenea con franja roja
    prisma(d, 0, 0, 0, 11, 8, 22, (CASCO, BLANCO, CASCO), oy=oy)
    for k in (1, 4, 7):
        en_muro(d, 'der', k, 12, 2, 6, P['pantalla'], contorno=LINEA, oy=oy)
    for k in (1, 4):
        en_muro(d, 'izq', k, 12, 2, 6, P['pantalla'], contorno=LINEA, oy=oy)
    prisma(d, 2, 2, 22, 3, 3, 12, (P['gris_osc'], P['gris'], P['gris_osc']), oy=oy)
    cx, cy = iso(3, 5); d.line([(cx - 4, cy - 22 - ALT - 8), (cx + 4, cy - 22 - ALT - 8)], fill=P['rojo'], width=2)
    for k in range(3):                                                      # el humo, que se va con el viento
        d.point((cx + 2 + k * 5 + (f % 2), cy - 22 - ALT - 14 - k * 2 - (f + k) % 2), fill=(180, 184, 190))
    # salvavidas naranjo colgado en la caseta y la baranda por los dos bordes de atrás
    sx, sy = iso(11, 6); d.ellipse([sx - 3, sy - ALT - 16, sx + 3, sy - ALT - 10], outline=P['coral'], width=2)
    for k in range(11, LADO + 1, 5):
        a = iso(k, 0, oy=oy); d.line([(a[0], a[1]), (a[0], a[1] - 9)], fill=P['plata'])
    for k in range(8, LADO + 1, 5):
        a = iso(0, k, oy=oy); d.line([(a[0], a[1]), (a[0], a[1] - 9)], fill=P['plata'])
    a, b, c = iso(0, LADO, oy=oy), iso(0, 8, oy=oy), iso(11, 0, oy=oy), 
    e = iso(LADO, 0, oy=oy)
    d.line([(a[0], a[1] - 9), (b[0], b[1] - 9)], fill=P['plata']); d.line([(c[0], c[1] - 9), (e[0], e[1] - 9)], fill=P['plata'])
    # el protagonista con gorra en la cubierta, el grabador en alto contra el viento, y el teléfono que vibra
    X, Y = poner(im, gorra(yo(q)), 17, 20, dz=0, oy=oy); d = ImageDraw.Draw(im)
    d.rectangle([X + 8, Y - 36, X + 9, Y - 28], fill=LINEA); d.point((X + 8, Y - 37), fill=P['rojo'])
    viento(d, X - 36, Y - 36, f); viento(d, X + 14, Y - 44, f + 2); viento(d, X - 20, Y + 2, f + 1, n=2)
    ex, ey = cabeza(X, Y)
    d.rectangle([ex - 14, ey - 4 + q['fl'], ex - 11, ey + 1 + q['fl']], fill=P['pantalla'], outline=LINEA)   # el teléfono
    if f % 2: d.line([(ex - 17, ey - 3), (ex - 16, ey - 3)], fill=P['crema']); d.line([(ex - 9, ey - 3), (ex - 8, ey - 3)], fill=P['crema'])
    # baranda del frente, por delante del personaje, con el poste de la esquina
    for k in range(0, LADO + 1, 5):
        a = iso(k, LADO, oy=oy); d.line([(a[0], a[1]), (a[0], a[1] - 9)], fill=P['plata'])
        a = iso(LADO, k, oy=oy); d.line([(a[0], a[1]), (a[0], a[1] - 9)], fill=P['plata'])
    a, b, c = iso(0, LADO, oy=oy), iso(LADO, LADO, oy=oy), iso(LADO, 0, oy=oy)
    d.line([(a[0], a[1] - 9), (b[0], b[1] - 9), (c[0], c[1] - 9)], fill=P['plata'])
    return im


def e46(f):  # en la orilla con audífonos, el grabador en alto contra el viento
    q = cuadro(f); q['f'] = f
    ix, iy = 23, 26
    im, d = bahia(f, sombra_en=(ix, iy))
    X, Y = poner(im, yo(q, gorra, audifonos), ix, iy, dz=0); d = ImageDraw.Draw(im)
    d.rectangle([X + 8, Y - 36, X + 9, Y - 28], fill=LINEA); d.point((X + 8, Y - 37), fill=P['rojo'])  # grabador en alto
    viento(d, X - 34, Y - 34, f); viento(d, X + 14, Y - 40, f + 2); ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); return im


def e47(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, yo(q, audifonos), equipos=[('ep133', 5, 1), ('vinilo', 2, 3)])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'], P['coral']); nota(d, ex + 8, ey + 8 - q['fl']); return im


def e48(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, persona('yo', True), equipos=[('tornamesa', 4, 1)])
    tx, ty = iso(7, 10)
    d.point((tx + 2 + (f % 2), ty - 14), fill=P['plata'])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl']); nota(d, ex + 8, ey - 6 - q['fl'], P['coral']); return im


def e49(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1); mesa_vacia(d)
    X2, Y2 = poner(im, otro('mayor', q), 8, 16, dz=0); d = ImageDraw.Draw(im)
    equipo(d, 10, 17, 14, 'cassettes')
    X, Y = poner(im, yo(q), 18, 20, dz=0); d = ImageDraw.Draw(im)
    ex, ey = cabeza(X, Y); exclamacion(d, ex + 2, ey + q['fl']); return im


def e50(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    d, X, Y, s = al_escritorio(im, q, 1, 8, equipos=[('notebook', 4, 1), ('vinilo', 10, 3)])
    pantalla_encendida(d, s['notebook'], f, 'correo')
    ex, ey = cabeza(X, Y); exclamacion(d, ex + 2, ey + q['fl'], P['rojo']); pregunta(d, ex + 8, ey + 2 - q['fl']); return im


def e51(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f); cama(d, LADO - 10, 1)
    d, X, Y, _ = al_escritorio(im, q, 1, 8, yo(q, audifonos), equipos=[('radio', 3, 1), ('grabador', 9, 2)])
    rx, ry = iso(4, 10)
    for k in range(2): d.point((rx + 10 + k * 3 + (f % 2), ry - 20 - k * 2), fill=P['teal'])  # ondas
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'], P['crema_osc']); return im


def e52(f):
    q = cuadro(f); q['f'] = f; im, d = pieza(noche=True, f=f, lluvia=True); cama(d, LADO - 10, 1); mesa_vacia(d)
    microfono(d, 16, 2, 22)
    X, Y = poner(im, yo(q, audifonos), 14, 14, dz=0); d = ImageDraw.Draw(im)
    cables(d, [(X + 2, Y - 20), (X + 8, Y - 10), (X + 14, Y - 30)])
    ex, ey = cabeza(X, Y); nota(d, ex + 2, ey + q['fl'], P['azul']); gota(d, ex + 10, ey + 8 - q['fl']); return im


def e53(f):
    q = cuadro(f); q['f'] = f; im, d = exterior(f=f)
    # puestos de feria: toldos sobre mesones
    for k, c in enumerate((TELA, ROSA, ((230, 190, 110), (150, 110, 60), (200, 160, 90)))):
        meson(d, 2 + k * 9, 2, 7, 4, 10)
        for px, py in ((1 + k * 9, 1), (9 + k * 9, 1), (1 + k * 9, 7), (9 + k * 9, 7)):
            a = iso(px, py); d.line([(a[0], a[1]), (a[0], a[1] - 22)], fill=P['metal'])
        prisma(d, 1 + k * 9, 1, 22, 9, 7, 2, c, contorno=LINEA)
    parlante(d, 20, 3, 14)
    sx, sy = iso(22, 5)
    for k in range(3): nota(d, sx - 6 + k * 6, sy - 40 - ((k + f) % 3) * 3, (P['amarillo'], P['coral'], P['teal'])[k])
    X, Y = poner(im, yo(q), 14, 18, dz=0); d = ImageDraw.Draw(im)
    d.rectangle([X + 3, Y - 20, X + 4, Y - 17], fill=LINEA); d.point((X + 3, Y - 21), fill=P['rojo'] if f % 2 else LINEA)  # el grabador escondido
    return im


def pieza_pantalla(f, sentado_=True):
    q = cuadro(f); q['f'] = f; im, d = pieza(f=f); cama(d, LADO - 10, 1)
    if sentado_:
        d, X, Y, _ = al_escritorio(im, q, 1, 8, equipos=[('ep133', 5, 1), ('libreta', 1, 2)])
    else:
        escritorio(d, 1, 8, 12, 6, 11); equipo(d, 6, 9, 11, 'ep133'); equipo(d, 2, 10, 11, 'libreta')
        poner(im, yo(q), 16, 18, dz=0)
    return im


ESCENAS = {f'escena_{n:02d}': fn for n, fn in enumerate(
    (e01, e02, e03, e04, e05, e06, e07, e08, e09, e10, e11, e12, e13, e14, e15, e16, e17, e18, e19, e20, e21, e22, e23,
     e24, e25, e26, e27, e28, e29, e30, e31, e32, e33, e34, e35, e36, e37, e38, e39, e40, e41, e42, e43, e44, e45, e46,
     e47, e48, e49, e50, e51, e52, e53), start=1)}


def main():
    hoja = Image.new('RGB', (6 * (N * ESCALA // 2 + 8), 9 * (N * ESCALA // 2 + 8)), FONDO)
    variantes = {}
    for i, (nombre, fn) in enumerate(ESCENAS.items()):
        frames = [fn(f) for f in range(4)]
        guardar(nombre, frames, SALIDA)
        if nombre in VARIANTES:
            variantes[nombre] = {}
            for quien in PERSONAJES_CON_SPRITE:
                ACOMPANANTE['rol'], ACOMPANANTE['quien'] = VARIANTES[nombre], quien
                guardar(f'{nombre}--{quien}', [fn(f) for f in range(4)], SALIDA)
                variantes[nombre][quien] = f'arte/bocetos/vinetas/tanda2/{nombre}--{quien}.gif'
            ACOMPANANTE['rol'] = ACOMPANANTE['quien'] = None
        chica = frames[0].resize((N * ESCALA // 2, N * ESCALA // 2), Image.NEAREST).convert('RGB')
        hoja.paste(chica, ((i % 6) * (N * ESCALA // 2 + 8), (i // 6) * (N * ESCALA // 2 + 8)))
    hoja.save(AQUI / 'vinetas' / 'tanda2-hoja.png')
    guardar('pieza-sentado', [pieza_pantalla(f, True) for f in range(4)], PREVIS)
    guardar('pieza-de-pie', [pieza_pantalla(f, False) for f in range(4)], PREVIS)
    if '--json' in sys.argv:
        ruta = AQUI.parent / 'escenas.json'
        datos = json.loads(ruta.read_text())
        for e in datos['escenas']:
            if e['id'] in ESCENAS:
                e['imagen'] = f"arte/bocetos/vinetas/tanda2/{e['id']}.gif"
                if e['id'] in variantes: e['variantes'] = variantes[e['id']]
        ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + '\n')
        print('escenas.json actualizado')
    print('listo', len(ESCENAS), 'escenas en', SALIDA)


if __name__ == '__main__':
    main()
