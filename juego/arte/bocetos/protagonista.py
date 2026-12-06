# Protagonista de Denavi: Life, redibujado a mano desde el rostro 83 del dueño (facesmain, Molly Odyssey):
# pelo oscuro desordenado con flequillo sobre un ojo, ojos café, chiva, polerón café y polera roja.
# Estilo Nanopesos: 16x28 px, contorno oscuro, paleta corta y cálida. Genera de pie y sentado, con pestañeo.
from pathlib import Path
from PIL import Image
from pieza import pieza, ESCALA, FONDO

AQUI = Path(__file__).parent
COLOR = {
    'K': (26, 16, 32), 'H': (92, 62, 96), 'S': (255, 206, 150), 'D': (222, 150, 110), 'E': (60, 30, 30),
    'W': (241, 242, 218), 'M': (196, 88, 92), 'J': (122, 72, 70), 'j': (90, 52, 56), 'R': (255, 119, 119),
    'P': (52, 33, 47), 'B': (26, 16, 32),
}
DE_PIE = """
....KKKKKK......
..KKHHKKHKKK....
.KKHHHHHHHKKK...
.KHHHHHHHHHKKK..
KKHHHHHHHHHHKK..
KHHHKHHHHHHHKKK.
KHHKKKHHKHHHHKK.
KHKKSSKKKKKKHHK.
KKSSSSSKKKSSKK..
.KSEWSSSKKSESK..
.KSEESSSSKSEEK..
.KSSSSSSSSSSSK..
.KDSSSSMSSSSDK..
..KDDSSSSSDDK...
..KKDDDDDDKK....
...KKRRRRKK.....
..KJJRRRRJJK....
.KJJJjRRjJJJK...
.KJJJJRRJJJJK...
.KJJJJjjJJJJK...
.KjJJJJJJJJjK...
.KKjJJJJJJjKK...
..KKJJJJJJKK....
...KPPPKPPPK....
...KPPPKPPPK....
...KPPPKPPPK....
...KBBBKBBBK....
...KKKKKKKKK....
""".strip('\n').split('\n')
# Sentado: mismo torso, piernas dobladas hacia el frente (el escritorio tapa el resto)
SENTADO = DE_PIE[:23] + [
"..KPPPPPPPPPPK..",
"..KPPKKKKKKPPK..",
"..KBBK....KBBK..",
"..KKKK....KKKK..",
]
FILAS_OJOS = (9, 10)


def dibujar(mapa, cerrado=False):
    alto, ancho = len(mapa), max(len(f) for f in mapa)
    im = Image.new('RGBA', (ancho, alto), (0, 0, 0, 0))
    px = im.load()
    for y, fila in enumerate(mapa):
        for x, ch in enumerate(fila):
            if ch == '.':
                continue
            c = COLOR[ch]
            if cerrado and y in FILAS_OJOS and ch in 'EW':
                c = COLOR['S'] if y == FILAS_OJOS[0] else COLOR['K']
            px[x, y] = (*c, 255)
    return im


def grande(im, k=ESCALA):
    return im.resize((im.width * k, im.height * k), Image.NEAREST)


def gif(nombre, abierto, cerrado):
    abierto.convert('RGB').save(AQUI / nombre, save_all=True, append_images=[cerrado.convert('RGB')],
                                duration=[2800, 140], loop=0)


def main():
    pie_a, pie_c = dibujar(DE_PIE), dibujar(DE_PIE, True)
    sen_a, sen_c = dibujar(SENTADO), dibujar(SENTADO, True)
    # Hoja del sprite solo, a 8x, con el rostro original al lado
    rostro = Image.open(AQUI / 'rostro-83.png').convert('RGBA')
    hoja = Image.new('RGBA', (144 + 8 + 16 * 8 * 3 + 16, 240), FONDO)
    hoja.alpha_composite(rostro, (0, 48))
    for i, s in enumerate((pie_a, pie_c, sen_a)):
        hoja.alpha_composite(grande(s, 8), (152 + i * (16 * 8 + 4), 8))
    hoja.save(AQUI / 'protagonista-hoja.png')
    grande(pieza(pie_a)).save(AQUI / 'pieza-de-pie.png')
    gif('pieza-de-pie.gif', grande(pieza(pie_a)), grande(pieza(pie_c)))
    grande(pieza(sen_a, sentado=True)).save(AQUI / 'pieza-sentado.png')
    gif('pieza-sentado.gif', grande(pieza(sen_a, sentado=True)), grande(pieza(sen_c, sentado=True)))
    print('listo')


if __name__ == '__main__':
    main()
