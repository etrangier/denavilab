# Escenas en viñetas (propuesta, para aprobar)

**Tanda 2 (2026-12-06, pedido del dueño: "mejora las animaciones y calidad de dibujo, manteniendo en todos lo
isométrico")**: las 53 escenas más la pieza se redibujaron con `bocetos/iso.py` (biblioteca isométrica: prismas con
contorno y tres tonos, piso embaldosado, muros con zócalo, utilería, otras personas a partir del sprite, emotes) y
`bocetos/tanda2_iso.py` (una función por escena). Todas en la misma proyección 2:1 que la pieza, lienzo de 160×160
escalado ×4 (640 px, se muestra a 400), **cuatro cuadros** por GIF: respiración del personaje, pestañeo, emote que
flota y utilería que se mueve (lluvia, viento, olas, pantallas, ampolletas). Salida en `bocetos/vinetas/tanda2/` y la
hoja de contacto `bocetos/vinetas/tanda2-hoja.png`; `arte/escenas.json` apunta ahí. La tanda 1 (64×48 de frente)
queda como boceto histórico. Las 69 situaciones tienen escena asignada (`escena` en `datos/situaciones/*.json`).

Idea: muchas escenas chicas y baratas del protagonista con sus equipos, en vez de pocas ilustraciones grandes.
Cada viñeta es de 64×48 píxeles nativos, dos cuadros (pestañeo), paleta Noche austral, y se arma con piezas
reutilizables: el sprite (32×32), una variante con audífonos, los ocho equipos ya dibujados, una mesa o cama,
y un emote. Con ~12 piezas salen decenas de escenas. Prototipo: `bocetos/vinetas.py` → `bocetos/vinetas/` y
`bocetos/vinetas-hoja.png`.

## Piezas reutilizables
- Sprite base (de pie, sentado), con y sin audífonos.
- Equipos: EP-133, Donner D1, Donner B1, MPK mini Plus, Xenyx, notebook con Logic, bajo y ukelele "en mano".
- Mobiliario: mesa, cama, silla, ventana de día y de noche, parlante, taza.
- Emotes: nota (toca bien), nota chueca (desafina), ?, ??, gota, Zz, corazón, moneda, reloj, rayo (idea), nube.
- Fondos: pieza de día, pieza de noche, sala de ensayo, micro, trabajo, escenario chico, calle con lluvia, tienda de vinilos, ferry, costanera con viento, feria.
- Objetos de sampledelia: vinilo, caja de discos, tornamesa, grabador de mano, cassette, radio vieja.

## Catálogo de escenas (vinculadas a lo que ya existe en el motor)
Formato: situación → viñeta (emote). Entre paréntesis, el diseño que la dispara.

### Tocar y practicar (DISENO_SETUP, DISENO_CREAR)
1. Tocando el EP-133 con audífonos de noche (nota). Práctica normal.
2. Golpeando pads del D1 con la lengua afuera (notas). Racha de práctica buena.
3. Bajo con audífonos, pie marcando (nota). Práctica de bajo.
4. Ukelele en la cama, con partitura en Do-Re-Mi al lado (nota).
5. Probando el B1 con cara de "¿qué hace esta perilla?" (?).
6. Mezclando en la Xenyx con un cable desenchufado (gota).
7. Trasnochando en Logic, ventana oscura, taza (nota azul). Sesión larga.
8. Dormido encima del D1 con audífonos puestos (Zz). Práctica con poca energía.
9. Tocando feliz mientras el gato/vecino golpea la pared (nota + nube).
10. Dos equipos conectados a la vez, cables por todos lados (rayo). Primer setup completo.

### Aprender de verdad (datos/aprender, desafíos Do-Re-Mi)
11. Frente al MPK con dos signos de pregunta (??). Desafío fallado.
12. Contando compases con los dedos (reloj). Ritmo.
13. Cara de "¡ahí está!" cuando sale un acorde (rayo). Desafío superado.
14. Repitiendo lo mismo por décima vez (nota chueca ×3, gota).
15. Video tutorial en el notebook, él imitando con el ukelele (?).
16. Clase con alguien que sabe más: dos sprites, uno señala el bajo (nota).
17. Libreta con "Do Re Mi" escrito, lápiz en la boca.

### Crear (DISENO_CREAR, DISENO_DIRECCION_MUSICAL)
18. Idea en la micro: audífonos, ventana con lluvia, rayo sobre la cabeza.
19. Grabando voz con la almohada contra la pared (nota, gota).
20. Pantalla de Logic llena de regiones, él con la cabeza entre las manos (nube).
21. Borrando todo y empezando de nuevo (nube → rayo, dos cuadros).
22. Escuchando la mezcla final con los ojos cerrados (nota + corazón).

### Convocatorias y escenario (DISENO_CONVOCATORIAS, DISENO_ESCALERA)
23. Llenando un formulario con el reloj encima (reloj). Plazo que vence.
24. Esperando el correo de respuesta, refrescando (?, ?, ?).
25. Tocando en un escenario chico con tres personas de público (nota).
26. Tocando para nadie, el barman mirando el celular (nota chueca).
27. Cargando el setup en bolsas bajo la lluvia (gota).
28. Afiche con su nombre pegado chueco en un poste (corazón).

### Plata y horas (DISENO_FINANZAS_Y_HORAS)
29. Mirando la vitrina de una tienda de instrumentos (moneda tachada).
30. Vendiendo un equipo: caja con el D1 y una mano que entrega billetes (moneda).
31. Cuerdas rotas del bajo, billetera vacía (gota + moneda tachada).
32. Trabajando de día (escritorio ajeno), el EP-133 asomando en la mochila (reloj).
33. Pagando el pasaje para ir al ensayo, pensando en el almuerzo (moneda).

### Relaciones (DISENO_RELACIONES, DISENO_DESCANSO_COMPARTIDO)
34. Mostrándole una canción a alguien, los dos con un audífono cada uno (corazón).
35. Alguien se aburre mientras él no suelta el MPK (nube sobre el otro).
36. Ensayo con banda: tres sprites, uno llega tarde (reloj).
37. Mensaje sin responder en el celular, él tocando igual (nube).
38. Celebrando con amigos después de tocar (notas de colores).

### Salud y descanso (DISENO_VARIABLES_Y_NARRATIVA)
39. Caminando sin audífonos por la costanera (sin emote, solo viento).
40. Enfermo en cama, el ukelele apoyado en la pared (gota, Zz).
41. Mañana de sol, ventana abierta, equipos apagados (sin emote).
42. Rezongando con audífonos puestos a las 3 am, ventana oscura (Zz chueco).

### Sampledelia (DISENO_SAMPLEDELIA, propuesta)
43. Tienda de vinilos, revisando una caja de discos con la cabeza ladeada (nota).
44. Pagando un disco y mirando la billetera (moneda).
45. En el ferry con el grabador en alto, viento (rayas de viento, sin emote).
46. Costanera con audífonos, grabando el viento (nota + rayas de viento).
47. Chopeando en el EP-133 con el vinilo al lado y audífonos (notas cortadas en trozos).
48. La aguja sobre el disco, él escuchando con los ojos cerrados (nota).
49. Alguien mayor le pasa una caja de cassettes (corazón).
50. Correo "te escribieron por el sample" en el notebook (gota, nube).
51. Radio vieja sintonizada, grabador al frente (nota chueca).
52. Lluvia en el zinc, micrófono apoyado en la ventana (gotas).
53. Feria con parlante sonando cumbia, él con el grabador escondido en la chaqueta (nota).

### Tocar en vivo: público y lugares (tanda 3, escenas 54 a 69)
Pedido del dueño: escenas realistas y variadas de tocar en vivo. `arte/bocetos/tanda3_iso.py` dibuja 16: micro abierto solo
con el sampler y público indiferente (54), micro abierto con público chico pero atento (55), bar lleno que aplaude (56),
plaza con el sampler a pilas (57), telonero en escenario grande (58), prueba de sonido con el sonidista mirando el reloj (59),
living de la hermana (60), el primer tema con el que bailan (61), alguien se acerca después del toque (62), guardando los
cables solo (63), radio (64), taller (65), jam en el garage (66), fonda (67), terminal del ferry (68) y festival de noche (69).
Diez situaciones apuntan a ellas (microfono_abierto→55, ciclo_electronica→56, telonero y telonear_banda_nacional→58,
bar_viernes→61, radio→64, taller_produccion→65, jam_garage→66, fonda_fiestas_patrias→67, festival_verano→69); las variantes
de público (54, 56, 59, 62, 63) quedan para cuando la escena pueda depender del resultado de la tirada (pendiente de diseño).
Regla de multitud: dos filas separadas 20 celdas de profundidad (x + y) y 6 a 8 celdas en (x − y), dibujadas de atrás
hacia adelante, para que se vea la cara de cada persona.

### Poses (iso.py)
Pedido del dueño: trabajar los dibujos situacionales, no recortar el sprite de pie. Las poses parten de cualquier sprite
del juego y redibujan piernas y brazos con sus propios colores, así sirven para el protagonista y las seis mujeres:
`pose_sentado` (muslos hacia el frente, canillas cortas, zapatos adelante), `pose_caminando(sp, paso)` (una pierna
adelante y otra atrás, brazos cruzados al revés; dos pasos), `pose_bailando(sp, tiempo)` (un brazo arriba, el pie
contrario levantado; dos tiempos), `pose_cantando` (boca abierta y micrófono en la mano), `manos_tocando` (las manos
sobre los pads, alternando con el cuadro), `respira(sp, b)` (la respiración del idle: en los cuadros 2 y 3 la cabeza sube un
píxel y la fila del cuello se repite, en vez de levantar el cuerpo entero, que hacía que los de pie parecieran saltar;
`yo()` y `otro()` la aplican y `dz` queda solo para la altura del escenario) y `acostado_en_cama` (`cabeza_perfil`: la cabeza frontal del propio sprite con los ojos cerrados, cuello de piel que entra en
la frazada y la cabeza reclinada hacia la almohada; el cuerpo es un solo bulto bajo la frazada, con la sábana doblada
sobre el borde; sin brazos afuera ni paño en la frente, por pedido del dueño). Se probaron dos versiones de perfil (mapa rotado, mapa inclinado) y ninguna se entendía a esta escala;
el dueño pidió buscar referencias de pixel art de gente durmiendo, y la convención es clara: la cámara isométrica mira
desde arriba, así que a quien está boca arriba se le ve la cara, de perfil se vería a alguien de lado. Regla desde ahora:
antes de una pose o situación nueva, mirar referencias de pixel art de esa situación y copiar su convención.

### La pieza del protagonista (iso.py, `pieza`)
Por pedido del dueño, con una referencia isométrica de dormitorio como modelo de detalle: además de muros, piso, ventana
con cortinas, afiche, repisa con libros y planta, la pieza tiene alfombra con borde y rombos al centro, estante de piso
lleno de libros junto a la ventana (`estante`, en un tramo donde ningún personaje se para), velador angosto con cajón y
lámpara en el rincón de la cabecera (`velador`, lámpara encendida de noche), zapatillas a los pies de la cama (suela crema,
empeine oscuro y franja coral: a la escala anterior, claras y junto a la alfombra, se leían como un papel), y cama con
respaldo y colcha a cuadros (`cama`). El estante va en `x=10`: más a la izquierda chocaba con la cabecera en la escena 40 y
más a la derecha quedaba detrás de la cabeza en las escenas de escritorio. Silla, por decisión del dueño: una sola silla
chica y negra (`silla`, asiento 4×3 y respaldo delgado); en las escenas de escritorio va detrás del personaje, un poco a su
derecha para que el respaldo asome tras el hombro (`al_escritorio` la dibuja antes del sprite). Las 37 escenas de la tanda 2 que usan `pieza()` la heredan. En la escena 40 el ukelele se reemplazó, por pedido
del dueño, por un home studio chico contra la pared de la ventana (pedido del dueño): escritorio de 6×4 con el notebook de
espaldas a la pared, EP-133 y audífonos a la escala del cuerpo, la misma silla negra chica mirando al muro (`silla(..., 'frente')`) y el bajo
eléctrico colgado en la pared izquierda (`bajo_colgado`: gancho, clavijero, mástil con trastes, cuerpo negro con pastillas).
Todos los equipos de `equipo()` están a la escala de la tabla de abajo (`TAMANOS` en iso.py: EP-133 3×3 celdas, D1 y B1 4×2,
MPK 6×3, Xenyx 3×3, notebook 4×3); las manos y la pantalla encendida se centran con ese tamaño. `gente()` de la tanda 3 entiende los modos `baila` y `camina`.
Hoja: `vinetas/poses-hoja.png`.

### Escenario (tanda3_iso.py)
Pasada de afinado del 6 de diciembre de 2026: la mesita del sampler (`mesa_sampler`) es ahora una cubierta gris delgada
sobre dos patas, porque la caja negra se fundía con el parlante; devuelve el centro del primer equipo y cada escena dibuja
las manos después del sprite (`manos_tocando(d, yo(q), *hm, f)`), que antes iban a una coordenada fija y no caían sobre
los pads. Las luces (`luces_escenario(im, ...)`) son conos translúcidos en una capa con alfa que terminan en un charco
de luz sobre la tarima, no líneas sueltas. El pie de micro (`microfono(..., z=)`) tiene base sobre la tarima y cápsula
con rejilla, y va delante y a la derecha del cantante, a la altura de la boca (pegado a la cabeza quedaba tapado). El
protagonista en la tarima se corrió a `x - y >= 3`: en la columna de la arista de los muros, la línea del rincón parecía
un cable colgando de su cabeza. En la 60 (living) el sofá va adelante del todo para que la mesita del piso no quede
detrás de una cabeza.

Referencias miradas el 6 de diciembre de 2026 (búsqueda de imágenes, nada descargado): bares de rock y conciertos
isométricos. Convenciones que se copiaron: el **público mira al escenario, de espaldas a la cámara** (`pose_de_espaldas`:
la cara se cubre con el pelo, nuca más oscura; `gente()` la aplica a todo el público en escenas con `im.info['escenario']`, también a los personajes
con nombre, por decisión del dueño; quedan de frente el protagonista, el barman, quien camina, y la escena 62 en que
Molly conversa con él después del toque); **cortina oscura
detrás de la tarima** (`telon`, granate con pliegues) que separa el escenario del resto del bar; **borde delantero de la
tarima iluminado**; **repisas de botellas** en el muro del bar (`botellas`, en todos los `bar()`); parlantes a ambos lados
y luces desde arriba (ya estaban).

### Otros interiores (afinado del 6 de diciembre de 2026, con referencias de oficinas y bibliotecas isométricas)
`oficina()`: archivador gris contra el muro del fondo, reloj y calendario en el muro izquierdo, planta en el rincón; en
la radio (64) los micros son de mesa, con la base sobre el escritorio (`microfono(..., z=11)`), antes las cañas subían
desde el piso a través de la mesa. `sala_ensayo()`: alfombra vieja al centro y un afiche de un toque sobre los paneles.
`tienda()`: planta en el rincón, y los discos del muro izquierdo por fin se dibujan (los puntos de ese muro venían al
revés y la repisa quedaba vacía).

### Exteriores y pose de espaldas (afinado del 6 de diciembre de 2026, con referencias)
Referencias miradas: plazas y calles isométricas en pixel art, y hojas de sprites con vista de espaldas. `exterior()`:
el suelo es continuo (pasto hasta abajo, o mar) y la losa de vereda va encima, en vez de flotar sobre el cielo; los
cerros llevan nieve en las cumbres; de día hay dos árboles de dos tonos y dos arbustos detrás de la losa (`arbol`,
`arbusto`, se apagan con `arboles=False`); de noche luna y estrellas; las bandas del cielo se derivan del color de
cielo que se pida (antes eran azules también en el atardecer de la fonda). `pose_de_espaldas`: según hojas de sprites de 4 direcciones
(frente, espalda, lados) miradas como referencia el 6 de diciembre de 2026, tras tres versiones rechazadas que solo
rellenaban la cara con el color del pelo: por detrás la cabeza es una **cúpula de pelo que baja hasta el cuello** (la
silueta entera de la cabeza, mentón incluido, pasa a ser pelo), con la parte de abajo más oscura siguiendo la curva, un
reflejo en la coronilla, sin flequillo ni raya ni rasgos. La sombra de abajo es suave y sin línea de piel: más oscura
y con piel se leía como barba. Si el pelo es largo (en el sprite sigue bajo los hombros, como Molly), cae por el centro
de la espalda como una cola angosta que no tapa la chaqueta (una masa ancha la tapaba, y el dueño la rechazó). La sombra en V del cuello de la ropa (filas 17-20 del sprite) se rellena con el color de la ropa: por detrás
quedaba como una mancha negra bajo la nuca.

### Personajes con sprite propio y retratos
`arte/bocetos/personajes.py` arma seis mujeres y dos hombres en el formato del juego (32×32, ojos abiertos y cerrados) a
partir de las caras dibujadas por el dueño (`arte/retratos/fuente/caras-1.png`, `caras-2.png` y `caras-3-schair.png`):
cuerpo de la plantilla `sprite/base-001/002.png` (el mismo dibujo del protagonista) recoloreado,
cabeza nueva con dos ojos en tres cuartos (pestaña, blanco a ambos lados, iris en tres tonos con brillo, párpado inferior
suave, ceja del color del pelo, boca de dos píxeles, mejillas rosadas) y peinado dibujado píxel a píxel según la referencia:
pelirroja (vincha y trenza), morena (raya al medio, chaqueta con franjas), rizada (melena corta con rulo, collar), molly
(pelo largo ondulado; la primera de arriba en `caras-2.png`), alejandra (chasquilla en puntas y cola alta; la segunda de
abajo), rubia (melena esponjosa, pecas). Hombres (`HOMBRES`, cabeza con ceja gruesa y sin mejillas): alex (el tercero de
arriba en `caras-2.png`: pelo negro desordenado, barba corta, polerón café con capucha sobre polera roja) y schair
(`caras-3-schair.png`: pelo negro en punta, chaqueta azul abierta sobre polera verde). **El protagonista sigue siendo el
sprite original dibujado a mano** (`base-00x.png`, `persona('yo')`): el dueño lo pidió así; `alex-00x.png` queda aparte. El acabado del pelo es
procedimental (`pulir_pelo`): luz en los bordes de arriba y la izquierda, sombra abajo y a la derecha, mechones y sombra de la
chasquilla sobre la frente. `persona('<nombre>')` en iso.py los carga desde `sprite/<nombre>-001.png` y `-002.png`.
Hojas de control: `vinetas/personajes-hoja.png` y `vinetas/personajes-comparacion.png` (referencia arriba, sprite abajo).

`arte/bocetos/retratos.py` adapta las mismas caras a 48×48 para el cuadro de diálogo. Afinado de caras (dic. 2026): cada
píxel resume un bloque 3×3 del dibujo fuente con el color más común (áreas planas), es línea solo si al menos la mitad del
bloque es oscuro, y después se quitan los píxeles de color sin vecino igual y las líneas sueltas; antes se reducía con
LANCZOS y se cuantizaba, y un tercio de los píxeles quedaban aislados (retratos «sucios», la cara de Schair gris).
Referencia: retratos de diálogo 48×48 clásicos (plantilla de Charles Gabriel en OpenGameArt; «Pixel Faces» de akoro):
áreas planas, contorno de un píxel, ojos grandes con el blanco visible. En los sprites solo se movió la mejilla un píxel
hacia adentro (bajo el ojo, no pegada al contorno). Comparación en `arte/previsualizacion/caras-antes-despues.png`.
El retrato va con contorno y fondo transparente para el
cuadro de diálogo bajo la escena (`arte/retratos/<nombre>.png`); `arte/retratos.json` dice qué persona de las situaciones
usa cada retrato (propuesta, la confirma el dueño) y `npm run twine:exportar` lo lleva al pasaje «Retratos». Hay retrato
de alex y cuatro de schair (`schair`, `schair-habla`, `schair-molesto`, `schair-triste`, las cuatro expresiones del dibujo
del dueño); el neutro va con Schair, el socio de Concepción; los otros tres y el de
Alex están en `retratos.json` sin persona. La asignación de las seis mujeres la confirmó el dueño.

### Portada (dic. 2026)
`arte/bocetos/portada.py` dibuja la pantalla de entrada a partir de una imagen de referencia del dueño (alguien de
espaldas en una orilla de piedras al atardecer, mirando un lago con el reflejo del sol, cerro nevado, luna y pájaros).
Segunda versión tras su revisión («más detalle, aire nostálgico, isométrica de verdad, letra más chica»): la orilla es
una losa isométrica con borde escalonado (`BORDE`, ix de tierra por cada iy). Tercera revisión del dueño («sin muelle;
arena negra con piedritas y juegos de sombras; el EP-133 chico bajo el brazo»): arena volcánica con grano de tres
tonos y un degradé de tibia (hacia el sol) a fría, franja mojada con destellos, rizos de arena en diagonal iso, manchas
húmedas, piedras como prismas con su sombra larga hacia quien mira (el sol está al frente) y el borde que mira al sol
más claro, piedritas de cinco tonos más densas cerca del agua, tronco varado con sombra, piedras asomando del agua; el
protagonista (`pose_de_espaldas` + `mochila_espalda` + `ep133_bajo_el_brazo`: la placa crema de canto, 7 px ≈ 24 cm,
apretada bajo el brazo derecho) con su sombra larga; sin bolsa (el dueño pidió quitar «ese cubo negro»). Cuarta revisión:
el borde de arriba a la derecha entra en lengüetas (`TOPE`, iy de arena por cada ix) y toda la orilla lleva dos celdas
de agua baja más clara, franja mojada y espuma que cambia con el cuadro (`costa`), con destellos del sol; el cielo en bandas con
tramado de tablero (degradé retro), estrellas, luna con halo, nubes largas, bandada; los cerros se reflejan invertidos
en el agua, bote lejano a vela, camino del sol que se abre hacia el que mira; paleta desaturada y cálida, grano y
viñeta (`grano_y_vineta`). Cuatro cuadros: agua, pájaros, respiración. Salida `vinetas/portada.gif` sin texto; el
pasaje `Portada` pone el título (Pixelify 1.5em, inclinada, discreta) y la autoría (0.6em) con CSS, se ve 5 s y pasa
sola a `Inicio` (un toque la salta); la autoría también está en `Créditos`. `previsualizacion/portada.png` lleva el
texto pegado, para compartir.

### Emotes con contorno (dic. 2026)
Referencia: hojas de iconos RPG de 16×16 (contorno oscuro de 1 px y un píxel de brillo). Todos los emotes (nota, nota
chueca, pregunta, exclamación, gota, zeta, rayo, nube, reloj, corazón, moneda) se dibujan con contorno LINEA
(`_con_contorno` en iso.py) y los principales con un píxel más claro; antes eran glifos de un color y se perdían contra
los muros (la gota teal sobre el muro azul, la nube gris sobre el gris). Los equipos quedaron como estaban (ya a escala).
Muestra en `arte/previsualizacion/emotes-muestra.png`.

### Afinado de animación (dic. 2026)
Referencia: hojas de ciclo de caminata de 4 cuadros (contacto–paso–contacto–paso, el cuerpo sube 1 px en los de paso).
- Cuadros casi parejos: `DURACIONES = [400, 400, 250, 400]` (antes 520/380/120/380, y el cuadro corto del pestañeo hacía
  tartamudear los ciclos de manos, baile y caminata). El pestañeo sigue en el cuadro 2.
- El emote flota 2 px en onda (`fl` = 0, −1, −2, −1) en vez de 1 px.
- Caminata: el personaje oscila en el lugar (`dx` −1, 0, 1, 0) y sube 1 px en los cuadros de paso en vez de avanzar 1 px
  por cuadro y saltar 3 px al cerrar el ciclo.
- Canto (`pose_cantando(sp, f)`): la boca abre y cierra cuadro por medio.

## Reglas para que se vea unificado
- Escala por el cuerpo, no por la cabeza: hombros ~12 px ≈ 45 cm (~27 px por metro). Medidas reales en
  `datos/equipos/fichas.json` (dato "Medidas", con fuente): EP-133 240×176 mm → 7×5 px; D1 270×130 → 8×4;
  B1 323×130 → 9×4; MPK mini Plus 451×180 → 12×5; Xenyx 189×220 → 5×6; notebook 13" → 8×6; bajo ≈117 cm,
  negro → 32 px de punta a punta con caja de 9; ukelele soprano 53 cm → 14 px con caja de 5. Los dibujos
  detallados de 48×32 son fichas y primeros planos, nunca se ponen junto al personaje.
- Siempre el mismo encuadre: personaje a la izquierda o al centro, equipo a su altura, piso abajo.
- Un solo emote por viñeta (dos como máximo si cuentan una secuencia).
- Nada de texto dentro de la viñeta: el texto va en la narración.
- Luz arriba a la izquierda; contorno oscuro; sin colores de Nanopesos.
- Dos cuadros por viñeta como mínimo (pestañeo); las notas pueden alternar posición.

## Qué falta decidir
- Si las viñetas van a reemplazar la pieza isométrica como ilustración principal o conviven (pieza para el
  "hub" trimestral, viñetas para los eventos).
- Cuántas escenas para una primera tanda (propuesta: las 10 de "Tocar y practicar" + las 7 de "Aprender").
- Qué equipos nuevos aparecerían al comprar o vender (hoy hay 8 dibujados).
