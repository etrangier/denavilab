# El protagonista v3 (32x32, hecho en Pixelwright, cuadros en sprite/) dentro de la pieza isométrica.
from pathlib import Path
from PIL import Image
from pieza import pieza, ESCALA

AQUI = Path(__file__).parent
abierto = Image.open(AQUI / 'sprite/protagonista-001.png').convert('RGBA')
cerrado = Image.open(AQUI / 'sprite/protagonista-002.png').convert('RGBA')
# recortar al contenido para que los pies queden en el punto de apoyo
bb = abierto.getbbox()
abierto, cerrado = abierto.crop(bb), cerrado.crop(bb)
grande = lambda im: im.resize((im.width * ESCALA, im.height * ESCALA), Image.NEAREST)


def gif(nombre, a, c):
    a.convert('RGB').save(AQUI / nombre, save_all=True, append_images=[c.convert('RGB')], duration=[2800, 140], loop=0)


for nombre, sentado in (('pieza-v3-de-pie', False), ('pieza-v3-sentado', True)):
    a, c = grande(pieza(abierto, sentado=sentado)), grande(pieza(cerrado, sentado=sentado))
    a.save(AQUI / f'{nombre}.png'); gif(f'{nombre}.gif', a, c)
print('listo')
