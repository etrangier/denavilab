# Viñetas: escenas chicas (64x48 nativo) del protagonista con sus equipos: tocando, aprendiendo, trasnochando.
# Formato minimalista para tener muchas escenas baratas.
# Escala: el sprite mide 32 px y el personaje "real" ~1,70 m, pero es chibi (cabeza enorme), así que la
# referencia de tamaño es el cuerpo: hombros ~12 px ≈ 45 cm → ~27 px por metro. Con eso los equipos quedan:
# EP-133 (24x18 cm) ~7x5 px, Donner D1 ~8x5, B1 ~9x5, MPK mini Plus (62 cm) ~17x6, Xenyx ~6x6, notebook 13" ~9x7,
# bajo (115 cm, negro) ~42 px de punta a punta, ukelele soprano (53 cm) ~16 px, casi todo caja. Los equipos grandes y detallados de equipos/
# quedan para fichas y primeros planos, no para las escenas con el personaje.
from pathlib import Path
from PIL import Image, ImageDraw
from pieza import ESCALA, FONDO, TEXTO, ENLACE, P

AQUI = Path(__file__).parent
W, H = 64, 48
NEGRO, GRISO, PLATA, AMBAR = (38, 35, 48), (86, 81, 95), (179, 185, 195), P['coral']
CREMA, BLANCO, TEAL, AZUL = (235, 229, 220), (246, 242, 230), (73, 179, 163), (63, 114, 214)
ROJO, AMAR, VERDE = (224, 72, 72), (255, 210, 74), (67, 197, 110)
PIEL = (240, 184, 138)
PISO, MESA, MESA_OSC, MESA_CLARA = (74, 59, 53), P['madera'], P['madera_osc'], (164, 118, 86)

ABIERTO = Image.open(AQUI / 'sprite/protagonista-001.png').convert('RGBA')
CERRADO = Image.open(AQUI / 'sprite/protagonista-002.png').convert('RGBA')


def audifonos(sp):
    s = sp.copy(); d = ImageDraw.Draw(s)
    d.line([(9, 4), (10, 2), (12, 0), (19, 0), (21, 2), (22, 4)], fill=NEGRO, width=2)
    d.line([(12, 1), (19, 1)], fill=PLATA)
    for x in (6, 23):
        d.rectangle([x, 7, x + 2, 12], fill=NEGRO); d.rectangle([x + 1, 8, x + 1, 11], fill=PLATA)
    d.line([(8, 4), (8, 7)], fill=NEGRO); d.line([(23, 4), (23, 7)], fill=NEGRO)
    return s


# --- emotes ---
def nota(d, x, y, c=ENLACE):
    d.line([(x + 3, y), (x + 3, y + 5)], fill=c); d.line([(x + 3, y), (x + 5, y + 1)], fill=c)
    d.rectangle([x, y + 4, x + 2, y + 6], fill=c)

def pregunta(d, x, y, c=AMBAR):
    d.line([(x, y + 1), (x + 1, y), (x + 3, y), (x + 4, y + 1), (x + 4, y + 2), (x + 2, y + 4)], fill=c)
    d.point((x + 2, y + 6), fill=c)

def gota(d, x, y, c=ENLACE):
    d.point((x, y), fill=c); d.rectangle([x - 1, y + 1, x + 1, y + 3], fill=c)

def zeta(d, x, y, c=TEXTO):
    d.line([(x, y), (x + 3, y), (x, y + 3), (x + 3, y + 3)], fill=c)


# --- equipos chicos, vistos de frente y un poco desde arriba (cara superior + canto de 1 px) ---
def cajita(d, x, y, w, h, top, canto):
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=top)
    d.line([(x, y + h), (x + w - 1, y + h)], fill=canto)

def mini_ep133(d, x, y):
    # 240x176 mm → 7x5
    cajita(d, x, y, 7, 5, (196, 188, 180), (133, 124, 120))
    d.rectangle([x + 1, y + 1, x + 2, y + 1], fill=TEAL)
    for j in range(3): d.point((x + 1 + j, y + 3), fill=CREMA)
    d.point((x + 5, y + 1), fill=AMBAR); d.point((x + 5, y + 3), fill=GRISO)

def mini_d1(d, x, y):
    # 270x130 mm → 8x4: 16 pads (4x4 a la izquierda), faders y pantalla
    cajita(d, x, y, 8, 4, (59, 56, 70), NEGRO)
    cols = [ROJO, AMAR, VERDE, TEAL]
    for j in range(4): d.point((x + 1 + j, y + 1), fill=cols[j]); d.point((x + 1 + j, y + 2), fill=cols[(j + 2) % 4])
    d.point((x + 6, y + 1), fill=TEAL); d.point((x + 6, y + 2), fill=PLATA)

def mini_b1(d, x, y):
    # 323x130 mm → 9x4: perillas arriba, pads-nota abajo
    cajita(d, x, y, 9, 4, (59, 56, 70), NEGRO)
    for j in range(4): d.point((x + 1 + j * 2, y + 1), fill=PLATA)
    for j in range(7): d.point((x + 1 + j, y + 2), fill=CREMA if j % 2 == 0 else GRISO)

def mini_mpk(d, x, y):
    # 451x180 mm → 12x5: pads y perillas arriba, 37 teclas abajo
    cajita(d, x, y, 12, 5, (59, 56, 70), NEGRO)
    for j, c in enumerate((ROJO, AMAR, VERDE, TEAL)): d.point((x + 1 + j, y + 1), fill=c)
    for j in range(3): d.point((x + 7 + j * 2, y + 1), fill=PLATA)
    d.rectangle([x + 1, y + 3, x + 10, y + 4], fill=BLANCO)
    for j in range(2, 10, 2): d.point((x + j, y + 3), fill=NEGRO)

def mini_xenyx(d, x, y):
    # 189x220 mm → 5x6, un poco más alto que ancho
    cajita(d, x, y, 5, 6, (195, 199, 207), (125, 131, 143))
    for j in range(2):
        for i in range(3): d.point((x + 1 + j * 2, y + 1 + i * 2), fill=NEGRO)
    d.point((x + 3, y + 5), fill=ROJO)

def mini_notebook(d, x, y):
    # 13" abierto: pantalla 8x6 + base
    d.rectangle([x, y, x + 8, y + 6], fill=NEGRO)
    d.rectangle([x + 1, y + 1, x + 7, y + 5], fill=(29, 43, 77))
    for i, c in enumerate((VERDE, AMAR, ROJO)): d.line([(x + 2 + i, y + 2 + i), (x + 4 + i, y + 2 + i)], fill=c)
    d.rectangle([x - 1, y + 7, x + 9, y + 8], fill=PLATA)


def _mastil(d, x0, y0, largo, color, trastes, grosor=3):
    """Mástil en diagonal 2:1 (sube hacia la izquierda), con contorno arriba y abajo y trastes cada 3 px."""
    for k in range(largo):
        px, py = x0 + k, y0 + k // 2
        d.point((px, py), fill=NEGRO)
        for g in range(1, grosor - 1): d.point((px, py + g), fill=(120, 100, 80) if k % trastes == 0 else color)
        d.point((px, py + grosor - 1), fill=NEGRO)

def bajo_en_mano(d, x, y):
    """Bajo eléctrico negro tipo Precision, 117 cm ≈ 32 px de punta a punta; cuerpo 33 cm ≈ 9 px.
    (x, y) es el clavijero; el cuerpo queda abajo a la derecha, a la altura de la cadera."""
    largo = 22
    cx, cy = x + largo + 4, y + largo // 2 + 2
    # cuerpo: óvalo con cuerno superior, contorno gris para que se recorte del fondo
    d.ellipse([cx - 4, cy - 3, cx + 4, cy + 4], fill=NEGRO, outline=GRISO)
    d.polygon([(cx - 4, cy - 1), (cx - 6, cy - 5), (cx - 3, cy - 3)], fill=NEGRO, outline=GRISO)
    d.polygon([(cx + 1, cy - 3), (cx + 2, cy - 5), (cx + 4, cy - 2)], fill=NEGRO, outline=GRISO)
    d.rectangle([cx - 1, cy - 1, cx + 1, cy + 1], fill=GRISO)          # pastilla
    d.point((cx + 3, cy + 1), fill=PLATA)                               # puente
    _mastil(d, x, y, largo, (235, 225, 205), 3)
    # clavijero
    d.rectangle([x - 4, y - 2, x - 1, y + 2], fill=NEGRO, outline=GRISO)
    d.point([(x - 4, y - 3), (x - 2, y - 3), (x - 4, y + 3), (x - 2, y + 3)], fill=PLATA)
    # manos: izquierda en el mástil, derecha sobre las cuerdas
    d.rectangle([x + 7, y + 2, x + 8, y + 4], fill=PIEL)
    d.rectangle([cx - 2, cy - 2, cx - 1, cy - 1], fill=PIEL)

def ukelele_en_mano(d, x, y):
    """Ukelele soprano de madera, 53 cm ≈ 14 px; caja 17,8 cm ≈ 5 px; mástil corto."""
    largo = 8
    cx, cy = x + largo + 2, y + largo // 2 + 1
    d.ellipse([cx - 2, cy - 3, cx + 3, cy + 3], fill=P['madera'], outline=NEGRO)
    d.point((cx, cy), fill=NEGRO)                                       # boca
    _mastil(d, x, y, largo, (220, 200, 170), 3, grosor=3)
    d.rectangle([x - 2, y - 1, x - 1, y + 2], fill=NEGRO)
    d.point([(x - 2, y - 2), (x - 1, y + 3)], fill=PLATA)
    d.rectangle([x + 3, y + 1, x + 4, y + 2], fill=PIEL)
    d.point((cx + 1, cy - 2), fill=PIEL)


# --- escenario ---
def base(fondo=FONDO):
    im = Image.new('RGBA', (W, H), fondo); d = ImageDraw.Draw(im)
    d.rectangle([0, 40, W, H], fill=PISO)
    return im, d

def pegar(im, sp, x, y):
    im.alpha_composite(sp, (x, y))

def mesa(d, x0, x1, y):
    """Tablero visto de frente: cara superior clara de 2 px, canto oscuro, dos patas."""
    d.rectangle([x0, y, x1, y + 1], fill=MESA_CLARA); d.rectangle([x0, y + 2, x1, y + 3], fill=MESA_OSC)
    d.rectangle([x0 + 2, y + 4, x0 + 3, 41], fill=MESA_OSC); d.rectangle([x1 - 3, y + 4, x1 - 2, 41], fill=MESA_OSC)

def manos(d, x, y):
    d.rectangle([x, y, x + 1, y + 1], fill=PIEL); d.rectangle([x + 6, y, x + 7, y + 1], fill=PIEL)

def sentado_a_la_mesa(im, d, sp, sx, mini, mx, my_rel=-6):
    """Personaje detrás de la mesa (la mesa tapa las piernas), equipo sobre la mesa a la altura del pecho,
    manos sobre el equipo. La mesa va a la altura de la cintura del sprite (fila 26)."""
    pegar(im, sp, sx, 6)
    y_mesa = 6 + 26
    mesa(d, 2, W - 3, y_mesa)
    mini(d, mx, y_mesa + my_rel)
    manos(d, mx - 1, y_mesa + my_rel + 1)


def escena_ep133(cerrado=False):
    im, d = base(); sentado_a_la_mesa(im, d, audifonos(CERRADO if cerrado else ABIERTO), 16, mini_ep133, 28)
    nota(d, 44, 6); nota(d, 52, 12, AMBAR)
    return im

def escena_ukelele(cerrado=False):
    im, d = base(); pegar(im, CERRADO if cerrado else ABIERTO, 16, 8)
    ukelele_en_mano(d, 22, 26)
    pregunta(d, 44, 6); gota(d, 40, 14)
    return im

def escena_bajo(cerrado=False):
    im, d = base(); pegar(im, audifonos(CERRADO if cerrado else ABIERTO), 20, 8)
    bajo_en_mano(d, 12, 20)
    nota(d, 50, 4); nota(d, 56, 12, AMBAR)
    return im

def escena_mpk(cerrado=False):
    im, d = base(); sentado_a_la_mesa(im, d, CERRADO if cerrado else ABIERTO, 14, mini_mpk, 22, -8)
    pregunta(d, 40, 2); pregunta(d, 48, 6)
    return im

def escena_logic(cerrado=False):
    im, d = base((10, 14, 24)); sentado_a_la_mesa(im, d, audifonos(CERRADO if cerrado else ABIERTO), 18, mini_notebook, 30, -10)
    nota(d, 50, 4, AZUL)
    return im

def escena_dormido(cerrado=True):
    im, d = base(); sentado_a_la_mesa(im, d, audifonos(CERRADO), 16, mini_d1, 30)
    zeta(d, 42, 6); zeta(d, 48, 2); zeta(d, 54, -2)
    return im


ESCENAS = [('ep133-audifonos', 'Tocando el EP-133 con audífonos', escena_ep133),
           ('ukelele-aprendiendo', 'Aprendiendo ukelele', escena_ukelele),
           ('bajo-audifonos', 'Bajo con audífonos', escena_bajo),
           ('mpk-perdido', 'Perdido con el MPK', escena_mpk),
           ('logic-trasnoche', 'Trasnochando en Logic', escena_logic),
           ('dormido-d1', 'Dormido frente al D1', escena_dormido)]

grande = lambda im: im.resize((im.width * ESCALA, im.height * ESCALA), Image.NEAREST)


def generar(escenas, carpeta, hoja_nombre, columnas=3):
    """Guarda cada escena como PNG y GIF (pestañeo) en carpeta y arma una hoja de contacto."""
    out = AQUI / carpeta; out.mkdir(exist_ok=True)
    cel = (W * ESCALA + 16, H * ESCALA + 36)
    filas = -(-len(escenas) // columnas)
    hoja = Image.new('RGB', (cel[0] * columnas + 16, cel[1] * filas + 16), FONDO); dh = ImageDraw.Draw(hoja)
    for i, (nombre, titulo, fn) in enumerate(escenas):
        a, c = grande(fn(False)), grande(fn(True))
        a.save(out / f'{nombre}.png')
        a.convert('RGB').save(out / f'{nombre}.gif', save_all=True, append_images=[c.convert('RGB')], duration=[2800, 140], loop=0)
        x, y = 16 + (i % columnas) * cel[0], 16 + (i // columnas) * cel[1]
        hoja.paste(a, (x, y)); dh.text((x, y + H * ESCALA + 8), titulo, fill=TEXTO)
    hoja.save(AQUI / hoja_nombre); print('listo', len(escenas), hoja_nombre)


if __name__ == '__main__':
    generar(ESCENAS, 'vinetas', 'vinetas-hoja.png')
