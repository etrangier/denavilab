# Revisión del lenguaje técnico en el juego (2026-12-13)

**Estado: aplicada en las tres capas** (el dueño: «Sí, las tres», 2026-12-13). Lo hecho:
- Capa 1: frase bajo cada variable en «Estado» (`EXPLICA` en `juego.twee`) y bajo cada estilo en «Tu música» (pasaje de datos `Estilos de música`); «Cómo se juega» con una línea por variable; `NOMBRE_APTITUD` en `config/reglas.ts` («tocar en vivo» por `directo`) y `D.nombreAptitud` en el puente; `NOMBRE_CAPACIDAD` en frases llanas («algo para armar ritmos»); identidad «sabes lo que haces / haces de todo / todavía buscas»; causas de los modificadores reescritas («Conoces bien tu EP-133 (4 de 10)», «Lo que sabes de producir (1 de 10)», «Synth pop: cuánto es tuyo (7 de 10)», «3 trimestres seguidos que salieron mal», «Al límite (en rojo): …»); «hitos» → «pasos» en el encabezado y en Estado; «Caja: N discos» → «Discos para recortar».
- Capa 2: los reemplazos de la tabla 2a aplicados en los cinco catálogos y en `arte/escenas.json` (set, fechas, EP, pads, pistas, samplear, sesión, monitores, playlist, distribuidora, sincronización, management, remix, single, residente, telonero, after, regalías, patrón, beat, capa, controlador, chopear, sample). Se mantienen «sampler», «maqueta», «mezcla», «sello» y los nombres de los géneros, explicados en el glosario.
- Capa 3: pasaje de datos `Palabras del oficio` (27 entradas, una por línea «palabra: qué es», se edita en Twine) y el ítem «Palabras del oficio» en el menú. Sin mecánica nueva: ningún número cambió.


Pedido del dueño: «revisar lenguaje técnico en el juego, hay muchas palabras no familiares para el lector promedio». Esto es la revisión; no cambia ningún texto todavía. Se revisaron los 1.059 textos que lee el jugador: situaciones, opciones y consecuencias (cinco catálogos), fragmentos, escenas, lugares, cartas del mazo, la interfaz de Twine (prólogo, inicio, «Cómo se juega», menús, «Estado», «Mi semana», «Opciones en detalle») y los nombres de reglas (variables, hitos, etapas, capacidades, estilos). Quedan fuera a propósito las preguntas de «Aprender de verdad» (`datos/aprender/`): enseñan música y su vocabulario es el contenido.

## 1. Lo que encontré, en una frase

El problema no es tanto la cantidad de palabras raras como **tres familias que nunca se explican**: la jerga del oficio musical (sampler, set, mezcla, pista, EP, maqueta, playlist, sello), la jerga de **este juego** (credibilidad, afinidad, oficio, dominio, curva, etapa, hito, racha, caja) y los nombres de géneros (lo-fi, deep house, ambient, synth pop, trip hop). Las dos primeras se cruzan en «Estado» y «Opciones en detalle», que es donde un lector nuevo se pierde.

## 2. Inventario (veces que aparece en lo que lee el jugador)

### 2a. Jerga musical que vale la pena reemplazar o explicar

| Palabra | Veces | Dónde pesa | Propuesta |
|---|---|---|---|
| sampler | 37 | situaciones, escenas, prólogo | **Mantener** (es el instrumento del protagonista) pero **explicarlo una vez** en el prólogo: «el sampler, la cajita que guarda sonidos y los toca con botones». Después el juego ya dice «tu K.O. II». |
| set | 19 | opciones en vivo («tocas un set», «DJ set») | Reemplazar por **«tocas media hora» / «tocas tus temas»**; «DJ set» → «pones música». Solo dejar «set» en boca de personajes del ambiente (Jonathan, el club). |
| fechas / fecha (= toque) | 30 | gira, ciclo, agencia | Reemplazar por **«toques»** o «noches»: «cinco toques entre Puerto Montt y Coyhaique», «un toque al mes». «Fecha» queda para fechas del calendario. |
| mezcla / mezclar | 16 | estudio, Rodrigo, monitores | **Explicar en el texto la primera vez** («la mezcla: emparejar los volúmenes de cada cosa para que el tema suene entero»), después dejar la palabra. Es una habilidad del juego. |
| EP | 12 | sello, lanzamiento | Reemplazar por **«un disco corto de cinco canciones»** la primera vez y «el disco corto» después. |
| maqueta(s) | 17 | DenaviLab, Schair, prólogo | Mantener (es palabra común en Chile) pero explicar una vez: «maquetas: versiones caseras, sin terminar». |
| pads / pad | 12 | vitrina del sampler, manual | Reemplazar por **«botones»** («dieciséis botones», «antes de apretar un botón»). |
| pista(s) | 9 | tocar sobre pistas, mandar pistas | «Tocar sobre pistas» → **«tocar sobre lo grabado»**; «mandar las pistas» → «mandar cada parte por separado». |
| samplear / samples / sampleo | 15 | discos, hip hop, reclamos | Reemplazar en los textos por **«recortar un pedazo de ese disco»**, «lo que recortaste»; en el HUD de sampledelia, «reclamo por un pedazo de disco ajeno». El verbo puede quedar en boca del protagonista una vez explicado. |
| sesión | 7 | estudio, tienda | «Una sesión de escucha» → **«una tarde en su estudio escuchando tus temas»**. |
| monitores | 5 | Rodrigo | **«parlantes de estudio»** (ya se dice «parlante» en los restoranes). |
| sello / micro sello | 5 | escalera, etapas | Explicar una vez: «un sello: gente que edita discos de otros y pone la plata». |
| playlist | 2 | micro sello, Sur sintético | **«lista de reproducción»** o «una lista que mucha gente escucha». |
| distribuidora | 2 | subir tema | «la empresa que pone tu tema en Spotify y las demás». |
| sincronización, management, remix, single, residente, telonero, after, regalías | 1–3 c/u | escalera, etapas | Reemplazar: «una agencia que vende música para comerciales», «una oficina que te representa», «una versión tuya de un tema de otro», «una canción sola», «tocar fijo cada mes», «abrir el concierto de una banda grande», «la fiesta de después», «un porcentaje de lo que recaude». |
| loop, beat(s), patrón, capa, grano, bounce, swing, hi-hat, filtro, mono, bpm, tempo | 1–5 c/u | cartas del mazo, momentos | **Las cartas del mazo son técnicas a propósito** (son consejos de producción): dejarlas, pero con una línea en el cuaderno que diga que son «para cuando ya sepas qué es un loop». En los momentos, «beat» → «ritmo», «patrón» → «ritmo», «capa» → «cada sonido», «loop» → «vuelta». |
| controlador | 3 | escenas 11 y 35 | «el teclado chico» (el prólogo ya lo llama así). |
| géneros: lo-fi, ambient, deep house, house, techno, synth pop, trip hop, hip hop, french touch | 15 | momentos, restoranes, «Tu música» | **Mantener los nombres** (son los que la gente usa) pero **darles una línea de descripción** en «Tu música» y en las fichas: «Lo-fi: música tranquila con ruido de disco viejo», «Deep house: para moverse despacio», «Ambient: sin ritmo, para quedarse». Las fichas de `datos/aprender/generos.json` ya tienen descripciones: se pueden reutilizar. |

### 2b. Jerga del propio juego (la más dañina: nadie la explica)

| Palabra | Dónde | Problema | Propuesta |
|---|---|---|---|
| **credibilidad** vs **reputación** | HUD, «Cómo se juega», hitos | dos palabras parecidas para dos cosas distintas | Explicar en «Estado» con una frase bajo cada una: «Reputación: cuánta gente sabe quién eres. Credibilidad: cuánto confían en que cumples». Y en «Cómo se juega», en vez de la lista de ocho nombres, una línea por cada una con qué es. |
| **caja** | HUD, instrucciones | «caja» no se entiende sola | «tu plata» o «caja (la plata que tienes)». |
| **vínculos** / **contactos** | HUD | parecidos | «Vínculos: tu gente cercana. Contactos: gente del ambiente que te conoce». |
| **oficio** («te falta oficio», «oficio: directo») | opciones en detalle, etapas | palabra del juego | «lo que sabes hacer» / «te falta práctica en vivo». Nombrar los oficios con verbos: «tocar en vivo», «producir», «difundir», «teoría» → «entender la música». |
| **dominio** («Dominas tu EP-133 (4)») | modificadores | número sin escala | «Conoces bien tu EP-133 (4 de 10)». |
| **curva** («la curva más larga», «otra curva de aprendizaje») | vitrina, escena 87 | jerga | «te va a costar más trimestres aprenderlo». |
| **afinidad** («afinidad 5 pasa a ser tuyo») | «Tu música» | jerga | «cuánto te gusta y lo haces (5 de 10: ya es tuyo)». |
| **identidad: clara / versátil / en búsqueda** | «Tu música», epílogo | abstracto | «Sabes lo que haces / Haces de todo / Todavía buscas». |
| **etapa, hito** («Maquetas · 0/5 hitos») | encabezado fijo | jerga de diseño | «Maquetas · 0 de 5 pasos» y, en Estado, «Para pasar a Escena local te faltan: …». «Circuito emergente» → «Circuito chico». |
| **racha** («Racha de 2 fracasos seguidos») | modificadores | se entiende a medias | «Dos trimestres seguidos que salieron mal». |
| **en la cuerda**, **variables críticas en rojo** | modificadores, HUD | jerga de reglas | «Al límite: caja y salud en rojo». |
| **fuente (de ingreso)**, **diferido** | Estado, opciones | contables | «ingreso fijo» / «se sabe en marzo». |
| **capacidades**: samplear, secuenciar, sintetizar, monitorear, amplificar | textos con {secuenciar}, «algo para secuenciar» | el fallback «algo para secuenciar» es ilegible | Cambiar `NOMBRE_CAPACIDAD` a frases llanas: «algo para armar ritmos» (secuenciar), «algo para recortar sonidos» (samplear), «un sintetizador» (sintetizar), «parlantes para escuchar» (monitorear), «un parlante» (amplificar). Es un cambio de texto en `motor/equipo.ts`, no de regla. |
| **sampledelia**, **semillas**, **vasija**, **caja de discos**, **captura** | «Mi semana», HUD, mazo | nombres poéticos del diseño | Mantener «caja de discos» y «grabar afuera»; «semilla» → «idea guardada»; «vasija» → «el cajón de ideas»; «captura» → «grabación». «Sampledelia» no aparece al jugador: bien. |
| **DenaviLab, .denavi** | inicio, maquetas | nombre propio | Está oculto por defecto: dejar. |

### 2c. Lo que está bien y no tocaría

Prólogo (ya sin jerga, salvo «sampler» y «maquetas», que se explican con una palabra), «Cómo se juega» (claro, salvo la lista de ocho nombres), los textos de los restoranes y los momentos (hablan de cafés, micros, ollas y teteras), los fragmentos nuevos, los nombres de los hitos («Primera vez en vivo», «Una opinión de alguien que no es tu amigo») y de los finales («Músico de fin de semana», «Lo que quedó en el cajón»).

## 3. Cómo lo haría (tres capas, de menos a más trabajo)

1. **Explicar donde se mira** (medio día): una frase bajo cada variable en «Estado», bajo cada estilo en «Tu música», y «Cómo se juega» con una línea por variable. Más `NOMBRE_CAPACIDAD` en frases llanas y las causas de los modificadores reescritas (sección 2b). Es Twine y tres archivos del motor; ningún número cambia.
2. **Reemplazar en los textos** (un día): las 60 a 80 ocurrencias de la tabla 2a (set, fechas, EP, pads, pistas, sesión, monitores, playlist y las de una vez). Se hace sobre los JSON y se revisa en Twine; los tests de ida y vuelta protegen el resto.
3. **Un glosario en el juego** (medio día): un pasaje «Palabras del oficio» en el menú, de veinte entradas de una línea (sampler, maqueta, mezcla, sello, lista de reproducción, disco corto, lo-fi…), y la misma lista en Twine como hub para quien edite. Las primeras apariciones en los relatos pueden llevar la explicación entre comas; el glosario queda para después.

Lo que **no** propongo: quitar los nombres de los géneros ni la palabra «sampler»; el juego también enseña a hablar del oficio, y el dueño pidió que los nombres de la gente y de las cosas fueran los reales. La regla sería: **cada palabra del oficio se explica la primera vez que aparece, y las del juego se explican donde se miran.**

## 4. Preguntas al dueño

1. ¿Aplico las tres capas, o solo la 1 y la 3 (explicar y glosario) y dejas tú los reemplazos en los relatos desde Twine?
2. «Caja» por «plata», «credibilidad» con su frase, «Circuito emergente» por «Circuito chico», «hitos» por «pasos»: ¿sí a los cuatro?
3. Las cartas del mazo y las preguntas de aprender quedan técnicas a propósito. ¿De acuerdo?
