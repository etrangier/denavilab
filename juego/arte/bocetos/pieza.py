# Boceto: un sprite propio del dueño (Rolo, Friendzoner 2023) recoloreado a la paleta propia Noche austral,
# de pie en una pieza isométrica de silueta hexagonal, pestañeando. Salida en esta misma carpeta.
# Uso: python3 pieza.py "<ruta a 'Rolo Walk.png'>"
import sys, colorsys
from pathlib import Path
from PIL import Image, ImageDraw

AQUI = Path(__file__).parent
ESCALA = 4
N = 160  # lienzo nativo en píxeles

# Paleta propia "Noche austral" (elegida el 2026-12-06; no reutiliza los colores de Nanopesos)
FONDO = (20, 28, 43)
TEXTO = (232, 220, 192)
ENLACE = (111, 211, 199)
P = {
    'muro_izq': (46, 64, 87), 'muro_der': (59, 81, 114), 'muro_borde': (92, 118, 152),
    'piso': (74, 59, 53), 'piso_linea': (58, 45, 41), 'zocalo': (38, 30, 30),
    'coral': (242, 180, 90), 'coral_osc': (186, 124, 58), 'crema': (232, 220, 192),
    'crema_osc': (176, 160, 132), 'blanco': (246, 242, 230), 'madera': (132, 92, 66),
    'madera_osc': (92, 62, 46), 'negro': (14, 18, 28), 'rosa': (86, 132, 126),
}
# Rampas para recolorear el sprite
PIEL = [(222, 150, 110), (255, 206, 150), (255, 226, 190)]
ROPA = [(82, 51, 63), (138, 74, 85), (196, 106, 106)]
PELO = [(26, 16, 32), (43, 27, 46), (72, 46, 66)]
AMBAR = [(196, 88, 92), (255, 160, 110), (255, 206, 150)]


def rampa(r, lum):
    i = 0 if lum < 0.22 else 1 if lum < 0.5 else 2
    return r[i]


def recolorear(sprite):
    out = Image.new('RGBA', sprite.size, (0, 0, 0, 0))
    px, po = sprite.load(), out.load()
    for y in range(sprite.height):
        for x in range(sprite.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            if l < 0.16 and s < 0.6:
                c = rampa(PELO, l * 3)            # pelo, contorno, ojos
            elif 0.2 < h < 0.45 and s > 0.4:
                c = rampa(ROPA, l)                # chaqueta verde -> vino/coral
            elif 0.03 < h < 0.11 and s > 0.5 and l > 0.4:
                c = rampa(AMBAR, l)               # antiparras ámbar -> crema
            elif l > 0.55 and 0.02 < h < 0.12:
                c = rampa(PIEL, l)                # piel
            else:
                c = rampa(PELO if l < 0.35 else ROPA, l)  # café, gris: sombra/ropa
            po[x, y] = (*c, 255)
    return out


def parpadeo(sprite, filas):
    """Cierra los ojos: en la banda de filas dada, los píxeles oscuros entre piel pasan a piel,
    salvo la última fila, que queda como línea del párpado."""
    out = sprite.copy()
    px = out.load()
    piel = set(PIEL)
    for y in filas:
        fila = [px[x, y] for x in range(out.width)]
        for x in range(1, out.width - 1):
            if fila[x][:3] in (PELO[0], PELO[1]):
                izq = any(fila[i][:3] in piel for i in range(max(0, x - 4), x))
                der = any(fila[i][:3] in piel for i in range(x + 1, min(out.width, x + 5)))
                if izq and der:
                    px[x, y] = (*PIEL[1], 255) if y != filas[-1] else (*PELO[1], 255)
    return out


def iso(ix, iy, ox, oy):
    """Coordenadas isométricas (unidades de 2x1 px) a pantalla."""
    return ox + (ix - iy) * 2, oy + (ix + iy)


def caja(d, x0, y0, z0, w, h, alt, ox, oy, top, izq, der, borde=None):
    """Prisma isométrico. (x0,y0) esquina trasera en el piso, w hacia la derecha-abajo, h hacia la izquierda-abajo."""
    def p(ix, iy, z):
        X, Y = iso(ix, iy, ox, oy)
        return X, Y - z
    A, B, C, D = p(x0, y0, z0), p(x0 + w, y0, z0), p(x0 + w, y0 + h, z0), p(x0, y0 + h, z0)
    At, Bt, Ct, Dt = p(x0, y0, z0 + alt), p(x0 + w, y0, z0 + alt), p(x0 + w, y0 + h, z0 + alt), p(x0, y0 + h, z0 + alt)
    d.polygon([Dt, Ct, C, D], fill=izq)   # cara izquierda-frontal
    d.polygon([Ct, Bt, B, C], fill=der)   # cara derecha-frontal
    d.polygon([At, Bt, Ct, Dt], fill=top)
    if borde:
        d.line([Dt, Ct, Bt], fill=borde)


def pieza(sprite, ox=80, oy=46, lado=34, alto=62, sentado=False, pal=None, fondo=None):
    P = pal or globals()['P']
    im = Image.new('RGBA', (N, N), fondo or FONDO)
    d = ImageDraw.Draw(im)
    # Piso (rombo) y muros: juntos forman el hexágono
    A, B, C, D = iso(0, 0, ox, oy), iso(lado, 0, ox, oy), iso(lado, lado, ox, oy), iso(0, lado, ox, oy)
    d.polygon([(A[0], A[1] - alto), (B[0], B[1] - alto), B, A], fill=P['muro_der'])
    d.polygon([(A[0], A[1] - alto), (D[0], D[1] - alto), D, A], fill=P['muro_izq'])
    d.polygon([A, B, C, D], fill=P['piso'])
    # tablas del piso
    for k in range(2, lado, 3):
        d.line([iso(k, 0, ox, oy), iso(k, lado, ox, oy)], fill=P['piso_linea'])
    # zócalos y aristas
    d.line([D, A, B], fill=P['zocalo'], width=1)
    d.line([(A[0], A[1] - alto), A], fill=P['zocalo'])
    d.line([(D[0], D[1] - alto), (A[0], A[1] - alto), (B[0], B[1] - alto)], fill=P['muro_borde'])
    # Ventana en el muro derecho (paralelogramo)
    wx, wy = iso(lado - 16, 0, ox, oy)
    vent = [(wx, wy - alto + 14), (wx + 18, wy - alto + 23), (wx + 18, wy - alto + 41), (wx, wy - alto + 32)]
    d.polygon(vent, fill=P['crema_osc'], outline=P['coral_osc'])
    d.line([(wx + 9, wy - alto + 18), (wx + 9, wy - alto + 36)], fill=P['coral_osc'])
    # Afiche en el muro izquierdo
    px_, py_ = iso(0, 6, ox, oy)
    d.polygon([(px_, py_ - alto + 12), (px_ - 12, py_ - alto + 18), (px_ - 12, py_ - alto + 34), (px_, py_ - alto + 28)],
              fill=P['rosa'], outline=P['coral_osc'])
    # Cama contra el muro derecho
    caja(d, lado - 11, 1, 0, 10, 16, 6, ox, oy, P['madera'], P['madera_osc'], P['madera'])
    caja(d, lado - 10, 2, 6, 8, 13, 3, ox, oy, P['rosa'], P['coral_osc'], P['coral'])
    caja(d, lado - 9, 2, 9, 6, 3, 2, ox, oy, P['blanco'], P['crema_osc'], P['crema'])  # almohada
    if sentado:
        cx, cy = iso(4, 7, ox, oy)
        im.alpha_composite(sprite, (cx - sprite.width // 2, cy - sprite.height))
        d = ImageDraw.Draw(im)
    # Escritorio contra el muro izquierdo, con el EP-133 encima
    caja(d, 1, 6, 0, 14, 7, 10, ox, oy, P['madera'], P['madera_osc'], P['madera'], P['crema_osc'])
    caja(d, 9, 7, 10, 5, 5, 2, ox, oy, P['crema'], P['crema_osc'], P['crema_osc'])  # EP-133
    ex, ey = iso(10, 8, ox, oy)
    for i in range(3):
        for j in range(4):
            d.point((ex + 4 + j * 2 - i * 2, ey - 12 + i + j), fill=P['coral_osc'])  # pads
    d.rectangle([ex - 1, ey - 14, ex + 2, ey - 13], fill=P['negro'])  # pantalla
    if not sentado:
        cx, cy = iso(lado // 2 + 6, lado // 2 + 1, ox, oy)
        im.alpha_composite(sprite, (cx - sprite.width // 2, cy - sprite.height))
    return im


def main():
    hoja = Image.open(sys.argv[1]).convert('RGBA')
    base = hoja.crop((48, 0, 96, 48))
    base = base.crop(base.getbbox())
    abierto = recolorear(base)
    cerrado = parpadeo(abierto, list(range(20, 25)))
    grande = lambda im: im.resize((im.width * ESCALA, im.height * ESCALA), Image.NEAREST)
    # Comparación del sprite: original, recoloreado, pestañeo
    comp = Image.new('RGBA', ((base.width + 4) * 3 * ESCALA, base.height * ESCALA), FONDO)
    for i, s in enumerate((base, abierto, cerrado)):
        comp.alpha_composite(grande(s), (i * (base.width + 4) * ESCALA, 0))
    comp.save(AQUI / 'rolo-comparacion.png')
    f1, f2 = grande(pieza(abierto)), grande(pieza(cerrado))
    f1.save(AQUI / 'pieza-rolo.png')
    f1.convert('RGB').save(AQUI / 'pieza-rolo.gif', save_all=True, append_images=[f2.convert('RGB')],
                           duration=[2800, 140], loop=0)
    print('listo', AQUI)


if __name__ == '__main__':
    main()
