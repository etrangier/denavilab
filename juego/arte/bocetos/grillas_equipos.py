# Genera las grillas de texto (un carácter por píxel) de los equipos del setup para pixels_write.
import json
def lienzo(w,h): return [['.']*w for _ in range(h)]
def rect(g,x0,y0,x1,y1,c):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): g[y][x]=c
def borde(g,x0,y0,x1,y1,c):
    for x in range(x0,x1+1): g[y0][x]=c; g[y1][x]=c
    for y in range(y0,y1+1): g[y][x0]=c; g[y][x1]=c
def caja(g,x0,y0,x1,y1,cara,luz,sombra):
    """Rectángulo visto desde arriba: borde exterior o, cara, borde superior/izq claro, inferior/der oscuro."""
    borde(g,x0,y0,x1,y1,'o'); rect(g,x0+1,y0+1,x1-1,y1-1,cara)
    for x in range(x0+1,x1): g[y0+1][x]=luz; g[y1-1][x]=sombra
    for y in range(y0+1,y1): g[y][x0+1]=luz; g[y][x1-1]=sombra
def pad(g,x,y,w,h,cara,sombra):
    rect(g,x,y,x+w-1,y+h-1,cara); 
    for i in range(w): g[y+h-1][x+i]=sombra
    for j in range(h): g[y+j][x+w-1]=sombra
def perilla(g,x,y,cara='k',luz='w'):  # 3x3
    rect(g,x,y,x+2,y+2,cara); g[y][x]=luz; g[y+1][x+1]=cara
def texto(g): return [''.join(r) for r in g]
def filas8(rows): return [ '|'.join(r[i:i+8] for i in range(0,len(r),8)) for r in rows]

E={}
# 1. EP-133 K.O. II, 48x32, vista desde arriba. g gris.1 G gris.2 d gris.0; s/S lcd; n/N naranjo; k negro.1 w brillo
g=lienzo(48,32); caja(g,1,1,46,30,'g','G','d')
rect(g,4,4,19,9,'o'); rect(g,5,5,18,8,'s'); rect(g,6,6,10,6,'S'); rect(g,6,8,15,8,'S')   # LCD
perilla(g,24,4,'k','w'); perilla(g,29,4,'k','w')                                        # dos perillas
rect(g,34,4,43,6,'d'); rect(g,35,5,42,5,'N'); g[5][38]='n'                               # barra de botones
for r in range(4):                                                                       # 4x3 pads grandes
    for c in range(3): pad(g,4+c*6,12+r*4,5,3,'G','d')
for r in range(4): pad(g,23,12+r*4,4,3,'d','o')                                          # columna de botones de función
rect(g,32,12,33,27,'o'); rect(g,32,13,33,26,'d'); rect(g,31,19,34,21,'n'); g[19][31]='N'  # fader con tapa naranja
for r in range(3): perilla(g,38,12+r*5,'k','w'); perilla(g,42,14+r*5,'k','w')          # perillas de efectos
E['ep133']=g
# 2. Donner D1, 48x32, negro, 16 pads RGB, 5 perillas, pantalla
g=lienzo(48,32); caja(g,1,1,46,30,'b','c','k')   # b negro.1, c negro.2, k negro.0
rect(g,4,4,15,8,'o'); rect(g,5,5,14,7,'s'); rect(g,6,6,11,6,'S')
for i in range(5): perilla(g,19+i*5,4,'k','w')
led=['R','Y','V','S']  # led.0 led.1 led.2 lcd.1
for r in range(4):
    for c in range(4): pad(g,4+c*5,11+r*5,4,4,led[(r+c)%4],'k')
for r in range(4): pad(g,26,11+r*5,3,4,'c','k'); pad(g,30,11+r*5,3,4,'c','k')
rect(g,35,11,44,27,'k'); rect(g,36,12,43,26,'b')
for r in range(4): pad(g,37,13+r*4,6,2,'c','k')
E['donner_d1']=g
# 3. Donner B1, 48x32, negro, perillas arriba, 26 pads-nota abajo (16 arriba + fila)
g=lienzo(48,32); caja(g,1,1,46,30,'b','c','k')
for i in range(7): perilla(g,4+i*6,4,'k','w')
rect(g,4,9,20,10,'N'); g[9][4]='n'; rect(g,24,9,27,10,'R'); rect(g,29,9,32,10,'Y')  # etiquetas naranjas, leds
for i in range(13): pad(g,4+i*3,13,2,6,'G','d')      # 13 pads blancos (teclas)
for i in range(13): pad(g,4+i*3,20,2,6,'c','k')      # 13 pads negros (fila inferior)
rect(g,41,13,44,26,'o'); rect(g,42,14,43,25,'d'); rect(g,41,17,44,18,'n')   # fader
E['donner_b1']=g
# 4. Akai MPK mini Plus, 48x32: joystick, 8 pads, 8 perillas, pantalla, 37 teclas
g=lienzo(48,32); caja(g,1,1,46,30,'b','c','k')
rect(g,3,4,8,9,'k'); perilla(g,4,5,'c','w')                      # joystick
rect(g,3,11,8,14,'k'); rect(g,4,12,7,13,'R')                      # botones de transporte
for r in range(2):
    for c in range(4): pad(g,11+c*4,4+r*5,3,4,['R','Y','V','S'][c],'k')
rect(g,28,4,36,8,'o'); rect(g,29,5,35,7,'s'); rect(g,30,6,33,6,'S')   # pantalla
for r in range(2):
    for c in range(2): perilla(g,38+c*4,4+r*5,'k','w')
for c in range(4): perilla(g,28+c*4,11,'k','w')
# teclas: 22 blancas de 2 px, negras encima
rect(g,2,17,45,29,'G')
for i in range(22): g[17][2+i*2]='d'; 
for i in range(22):
    for y in range(17,30): g[y][2+i*2]= 'd' if g[y][2+i*2]!='o' else 'o'
for i,n in enumerate([1,2,4,5,6,8,9,11,12,13,15,16,18,19,20]):  # negras
    rect(g,2+n*2-1,17,2+n*2,23,'k')
for x in range(2,46): g[29][x]='d'
E['mpk_mini_plus']=g
# 5. Xenyx, 48x32, plata, 4 canales con perillas, sección master
g=lienzo(48,32); caja(g,1,1,46,30,'P','Q','p')   # P plata.1 Q plata.2 p plata.0
for c in range(4):
    x=4+c*8
    rect(g,x,3,x+5,4,'k'); g[3][x+1]='w'                       # conector XLR/jack
    for r,col in enumerate(['R','w','w','B','w']): perilla(g,x+1,6+r*4,'k',col)  # perillas de canal
    rect(g,x+1,27,x+4,28,'p')
rect(g,36,3,44,28,'p'); rect(g,37,4,43,27,'P')
for r in range(3): perilla(g,38,5+r*5,'k','w')
rect(g,40,20,43,27,'k'); rect(g,41,21,42,24,'V'); rect(g,41,25,42,26,'Y')  # vúmetro
rect(g,38,21,39,27,'R')  # perilla main roja grande como tira
E['xenyx']=g
# 6. Logic Pro 11 en notebook, 48x32, de frente
g=lienzo(48,32)
rect(g,6,2,41,22,'o'); rect(g,7,3,40,21,'k'); rect(g,8,4,39,20,'a')   # a azul.0
for r,col in enumerate(['V','S','Y','R','B']): rect(g,8+r*3,6+r*3,22+r*2,7+r*3,col)   # regiones
rect(g,8,4,39,4,'c'); rect(g,8,20,39,20,'c')
rect(g,2,23,45,26,'o'); rect(g,3,24,44,25,'P'); rect(g,20,25,27,25,'p')
rect(g,4,27,43,27,'p')
E['logic11']=g
# 7. Bajo eléctrico, 64x24, acostado: cuerpo madera, mástil con trastes, 4 clavijas, 4 cuerdas
g=lienzo(64,24)
rect(g,2,6,20,20,'o'); rect(g,3,7,19,19,'M'); rect(g,4,8,8,10,'m'); rect(g,3,16,19,19,'m')   # cuerpo, M madera.1 m madera.0
rect(g,1,10,2,16,'o'); rect(g,2,11,2,15,'M')   # cutaway
rect(g,9,11,12,15,'k'); rect(g,10,12,11,14,'c')  # pastilla
rect(g,15,10,17,16,'k')  # puente
rect(g,20,11,54,15,'o'); rect(g,21,12,53,14,'m')   # mástil
for i in range(20,54,3): g[12][i]='W'; g[13][i]='W'; g[14][i]='W'   # trastes W=gris.2
rect(g,54,10,62,16,'o'); rect(g,55,11,61,15,'k')   # clavijero
for i,y in enumerate([9,11,15,17]): rect(g,56+(i%2)*3,y,57+(i%2)*3,y,'P')   # clavijas
for y in (12,13,14,15): 
    for x in range(10,55): 
        if (x+y)%2==0 and g[y][x] in 'mM': g[y][x]='W'
E['bajo']=g
# 8. Ukelele, 48x20, acostado
g=lienzo(48,20)
rect(g,2,4,18,16,'o'); rect(g,3,5,17,15,'M'); rect(g,3,12,17,15,'m')      # cuerpo (dos lóbulos simplificados)
rect(g,8,8,11,11,'o'); rect(g,9,9,10,10,'k')                                  # boca
rect(g,14,8,15,12,'k')                                                        # puente
rect(g,18,8,40,12,'o'); rect(g,19,9,39,11,'m')                                # mástil
for i in range(20,40,3): g[9][i]='W'; g[10][i]='W'; g[11][i]='W'
rect(g,40,7,46,13,'o'); rect(g,41,8,45,12,'k')                                # clavijero
for x in (42,44): g[6][x]='P'; g[14][x]='P'
for y in (9,10,11):
    for x in range(12,41):
        if (x+y)%2==0 and g[y][x] in 'mM': g[y][x]='W'
E['ukelele']=g
out={k:filas8(texto(v)) for k,v in E.items()}
json.dump(out,open('/Users/rolandochaparro/Documents/Claude/Projects/denavilab/juego/arte/bocetos/grillas_equipos.json','w'),indent=0,ensure_ascii=False)
for k,v in out.items(): print(k,len(v),'filas x',len(v[0].replace('|','')))
