# Variantes del protagonista para elegir dirección. Misma paleta y escala que protagonista.py.
from PIL import Image, ImageDraw, ImageFont
from protagonista import DE_PIE, COLOR, dibujar, grande, AQUI, FONDO

A = DE_PIE  # actual

# B: pelo en punta y más volumen, como el rostro 83
B = """
..K...KK..K.....
.KKK.KHHKKKK.K..
.KHHKKHHHHHKKKK.
KKHHHHHHHHHHHKK.
KHHHHHHHHHHHHHK.
KHHHKHHHHHHHHKKK
KHHKKKHHKHHHHHKK
KHKKSSKKKKKKHHHK
KKSSSSSKKKSSKKK.
.KSEWSSSKKSESKK.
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

# C: chiva más marcada, polera roja más visible, polerón con capucha
C = A[:12] + [
".KDSSSSMSSSSDK..",
"..KDDSKKKSDDK...",
"..KKDKKKKKDKK...",
"...KKRRRRKK.....",
"..KJRRRRRRJK....",
".KJJjRRRRjJJK...",
".KJJJJRRJJJJK...",
".KJJJJRRJJJJK...",
".KjJJJjjJJJjK...",
".KKjJJJJJJjKK...",
"..KKJJJJJJKK....",
] + A[23:]

# D: flequillo al otro lado (espejo)
D = [f[::-1] for f in A]

# E: más alto (18x34), más detalle en cara y manos
E = """
.....KKKKKKK......
...KKHHKKHHKKK....
..KKHHHHHHHHHKK...
.KKHHHHHHHHHHHKK..
.KHHHHHHHHHHHHHKK.
KKHHHKHHHHHHHHHKK.
KHHHKKKHHHKHHHHHK.
KHHKKSSKKKKKKKHHHK
KHKKSSSSKKKKKKKHKK
KKSSSSSSSKKKSSSKK.
.KSSEWSSSSKKSESSK.
.KSSEESSSSSKSEESK.
.KDSSSSSSSSSSSSDK.
.KDSSSSSSSSSSSSDK.
..KSSSSSMMSSSSSK..
..KDDSSSSSSSSDDK..
...KDDDSSSSDDDK...
...KKKDDDDDDKKK...
.....KKRRRRKK.....
...KKJJRRRRJJKK...
..KJJJjjRRjjJJJK..
..KJJJJJRRJJJJJK..
..KJJJJJRRJJJJJK..
..KJJJJJjjJJJJJK..
..KjJJJJJJJJJJjK..
..KjJJJJJJJJJJjK..
..KKjJJJJJJJJjKK..
..KSKJJJJJJJJKSK..
..KKKKJJJJJJKKKK..
....KPPPPKPPPPK...
....KPPPPKPPPPK...
....KPPPPKPPPPK...
....KBBBBKBBBBK...
....KKKKKKKKKKK...
""".strip('\n').split('\n')

VARIANTES = [('A actual', A), ('B pelo en punta', B), ('C chiva y capucha', C), ('D flequillo espejo', D), ('E más alto', E)]
k = 8
hoja = Image.new('RGBA', (len(VARIANTES) * 160 + 16, 34 * k + 60), FONDO)
d = ImageDraw.Draw(hoja)
try: fu = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 16)
except Exception: fu = ImageFont.load_default()
for i, (nombre, mapa) in enumerate(VARIANTES):
    s = grande(dibujar(mapa), k)
    x = 16 + i * 160
    hoja.alpha_composite(s, (x, 34 * k - s.height + 8))
    d.text((x, 34 * k + 20), nombre, fill=(255, 206, 150), font=fu)
hoja.save(AQUI / 'variantes.png'); print('ok')
