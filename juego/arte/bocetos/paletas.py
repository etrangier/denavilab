# Paletas propias para la pieza (inspiradas en Magallanes), para elegir una y dejar de usar la de Nanopesos.
# Genera paletas-comparacion.png: la pieza con el protagonista bajo cada paleta y su trío de interfaz.
from pathlib import Path
from PIL import Image, ImageDraw
from pieza import pieza, ESCALA

AQUI = Path(__file__).parent

def pal(fondo, texto, enlace, muro_izq, muro_der, muro_borde, piso, piso_linea, zocalo,
        acento, acento_osc, claro, claro_osc, blanco, madera, madera_osc, negro, textil):
    return dict(fondo=fondo, texto=texto, enlace=enlace, muro_izq=muro_izq, muro_der=muro_der, muro_borde=muro_borde,
                piso=piso, piso_linea=piso_linea, zocalo=zocalo, coral=acento, coral_osc=acento_osc, crema=claro,
                crema_osc=claro_osc, blanco=blanco, madera=madera, madera_osc=madera_osc, negro=negro, rosa=textil)

PALETAS = {
    'A Noche austral': pal(
        fondo=(20, 28, 43), texto=(232, 220, 192), enlace=(111, 211, 199),
        muro_izq=(46, 64, 87), muro_der=(59, 81, 114), muro_borde=(92, 118, 152),
        piso=(74, 59, 53), piso_linea=(58, 45, 41), zocalo=(38, 30, 30),
        acento=(242, 180, 90), acento_osc=(186, 124, 58), claro=(232, 220, 192), claro_osc=(176, 160, 132),
        blanco=(246, 242, 230), madera=(132, 92, 66), madera_osc=(92, 62, 46), negro=(14, 18, 28), textil=(86, 132, 126)),
    'B Turba y musgo': pal(
        fondo=(27, 32, 24), texto=(230, 223, 200), enlace=(226, 169, 59),
        muro_izq=(58, 74, 52), muro_der=(75, 93, 66), muro_borde=(112, 134, 98),
        piso=(90, 70, 52), piso_linea=(70, 54, 40), zocalo=(46, 36, 28),
        acento=(209, 99, 58), acento_osc=(150, 70, 42), claro=(230, 223, 200), claro_osc=(178, 168, 140),
        blanco=(246, 242, 232), madera=(140, 104, 70), madera_osc=(96, 70, 48), negro=(18, 20, 16), textil=(160, 90, 70)),
    'C Viento y oxido': pal(
        fondo=(35, 28, 26), texto=(240, 228, 208), enlace=(143, 193, 212),
        muro_izq=(90, 74, 68), muro_der=(110, 90, 82), muro_borde=(150, 126, 116),
        piso=(61, 74, 82), piso_linea=(48, 58, 66), zocalo=(34, 40, 46),
        acento=(224, 88, 46), acento_osc=(164, 62, 34), claro=(240, 228, 208), claro_osc=(190, 174, 150),
        blanco=(250, 246, 238), madera=(128, 96, 72), madera_osc=(88, 64, 50), negro=(20, 16, 16), textil=(96, 128, 140)),
}

abierto = Image.open(AQUI / 'sprite/protagonista-001.png').convert('RGBA')
abierto = abierto.crop(abierto.getbbox())
grande = lambda im: im.resize((im.width * ESCALA, im.height * ESCALA), Image.NEAREST)

col = 160 * ESCALA
hoja = Image.new('RGB', (col * 3, col + 120), (0, 0, 0))
d = ImageDraw.Draw(hoja)
for i, (nombre, P) in enumerate(PALETAS.items()):
    x0 = i * col
    im = grande(pieza(abierto, pal=P, fondo=P['fondo']))
    hoja.paste(im, (x0, 0))
    d.rectangle([x0, col, x0 + col, col + 120], fill=P['fondo'])
    d.text((x0 + 16, col + 14), nombre, fill=P['texto'])
    d.text((x0 + 16, col + 36), 'Te queda poca plata para el mes.', fill=P['texto'])
    d.text((x0 + 16, col + 56), '> Ir igual al ensayo (pasaje $1.000)', fill=P['enlace'])
    d.text((x0 + 16, col + 76), '> Quedarte y grabar en la pieza', fill=P['enlace'])
    for j, k in enumerate(('fondo', 'texto', 'enlace', 'muro_izq', 'piso', 'coral', 'crema', 'madera')):
        d.rectangle([x0 + 16 + j * 22, col + 98, x0 + 34 + j * 22, col + 114], fill=P[k], outline=P['texto'])
hoja.save(AQUI / 'paletas-comparacion.png')
print('listo')
