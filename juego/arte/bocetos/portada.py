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
from bahia import bahia, grano_y_vineta, PIE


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
    im, d = bahia(f)
    q = cuadro(f)
    sp = ep133_bajo_el_brazo(mochila_espalda(pose_de_espaldas(respira(persona('yo', q['cerrado']), q['bob']))))
    poner(im, sp, *PIE)                                                   # de pie en la orilla, mirando el agua y el sol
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
