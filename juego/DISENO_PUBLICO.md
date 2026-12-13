# Denavi: Life para cualquiera (propuesta, para aprobar)

Fecha: 2026-12-06. Estado: **fase 1 aprobada e implementada** (§12); fases 2 a 4 siguen como propuesta. Aclaración del dueño
(2026-12-06): esto no se sube a itch.io todavía; Twine es el prototipo y la versión real será gráficamente mucho mejor.
Las fases 3 y 4 quedan para esa versión.

Pregunta del dueño: ¿se puede hacer que el juego sea para cualquiera, con un objetivo más comercial? Respuesta corta:
sí. El motor (reglas puras, deterministas, 368 tests, simulador) es la parte cara y ya existe. Lo que hoy ata el juego a
una persona es la capa de datos (perfil fijo, color local, integración con DenaviLab) y la cantidad de contenido.
Este documento dice qué cambia, qué no, cuánto falta y en qué orden, con números del estado actual.

## 1. Qué no cambia

- El motor y su contrato: `nuevaPartida` / `jugar` / `reconstruir`, reglas en `config/reglas.json`, d100 a la vista.
- La promesa de diseño: números honestos sobre plata, horas, salud y vínculos; el jugador decide con la probabilidad
  mostrada y el juego nunca miente (DISENO.md).
- Twine como runtime y como mesa de edición de textos (twine/README.md). SugarCube 2 compila a un HTML que se vende tal
  cual en itch.io y se empaqueta para escritorio sin cambiar de tecnología.
- La regla de datos: nada real del dueño en el repo público; la ficción se inspira, no copia.

## 2. Público y promesa

Hoy el juego se presenta como "intentar vivir de la música". Ese nicho es chico. La promesa que lo hace universal ya
está dentro: **un proyecto creativo al lado del trabajo, durante diez años, sin que se te caiga la vida**. La música
sigue siendo el caso concreto (habilidades, equipo, escena, publicar), pero el jugador al que le habla es cualquier
adulto con un trabajo, cuentas que pagar y algo propio que quiere sacar adelante.

Propuesta de posicionamiento: "Diez años para vivir de lo tuyo. Cada trimestre eliges, un dado de cien decide, y los
números están a la vista." Comparables: Reigns (decisiones rápidas, consecuencias), BitLife (vida por años),
Game Dev Tycoon (carrera creativa con plata), Princess Maker (plan semanal de horas). Ninguno junta el plan de horas
con finanzas personales realistas y probabilidad visible; esa es la diferencia que se vende.

## 3. Creación de personaje dentro del juego

Hoy el relato en Twine usa `config/perfiles/ejemplo.json` fijo, desde cero (sin publicaciones). Para cualquiera:

- **Arquetipos** (eligen el 90 % de los campos del perfil sin ver un JSON):
  1. *Con tiempo y sin plata*: 24 años, trabajo de medio tiempo o estudios, sin deuda, poco ahorro, 60 h libres.
  2. *Con plata y sin tiempo*: 34 años, contrato indefinido, jornada completa, cuota de crédito, 35 h libres.
  3. *Volver a empezar*: 42 años, trabajo estable, hijos, algo de ahorro, conocimiento alto en una habilidad y bajo en
     el resto. Es el arquetipo más cercano al perfil de ejemplo actual.
  4. *A tu medida*: los campos del perfil en una pantalla (edad, trabajo y jornada, deuda y cuota, ahorro, hijos,
     conocimiento por habilidad con tres niveles, estilos). Opcional; los tres anteriores bastan para el lanzamiento.
- **Pantalla de inicio en Twine**: elegir arquetipo, nombre del proyecto y semilla. El puente ya acepta un perfil
  (`Denavi.perfil(p)`); falta la pantalla y tres JSON de arquetipos en `config/perfiles/arquetipos/`.
- Los tres arquetipos se calibran con `npm run sim` (500 partidas cada uno) y la tabla va en este documento: el
  juego debe ser ganable con los tres y más difícil con el segundo.

## 4. Despersonalizar sin perder el sabor

Lo que hoy remite al dueño y debe quedar como ficción con color local, no como biografía:

| Dónde | Referencias hoy | Propuesta |
|---|---|---|
| `datos/situaciones/*.json` | 14 menciones a Magallanes, Punta Arenas, ferry | Mantener la región como escenario ficticio del juego (es su identidad), pero sin cargos, instituciones ni nombres reconocibles. |
| `datos/sampledelia/lugares.json` | 5 | Igual: ferry, costanera y feria son buen color; se revisan textos. |
| `arte/escenas.json` | 8 | Revisar títulos y textos para el jugador; la nota técnica va en `notas`. |
| `config/perfiles/ejemplo.json` | 3 | Pasa a ser uno de los arquetipos ("Volver a empezar") con ciudad y cargo genéricos. |
| EP-133 y equipo | fichas en `datos/equipos/` | El catálogo de 16 equipos se queda con nombres genéricos por tipo (sampler de bolsillo, interfaz de 2 canales); una marca real solo si el dueño quiere y la ficha lo justifica. |
| DenaviLab | `datos/denavilab.ts`, botón en Twine | Pasa a opcional (§6). |

Regla para toda revisión: si una frase solo tiene sentido conociendo al dueño, se reescribe.

### 4b. Situaciones del trabajo: transversales y acotadas (decisión del dueño, 2026-12-06)

El trabajo del protagonista cambia con el arquetipo (cafetería, oficina, colegio), así que ninguna situación puede
depender de un oficio concreto. Y el relato es sobre la música: el trabajo entra solo cuando le quita o le da algo a
la música. Lista acotada de situaciones del trabajo permitidas (una prueba la exige):

| Id | Qué pasa | Dónde toca a la música |
|---|---|---|
| `acreditacion` | Tu jefa pide sacar todo lo pendiente antes de fin de mes | Querías terminar una mezcla; eliges entre el trabajo, la noche o pedir días |
| `mostrar_tema` | Una colega que escucha mucha música pregunta en qué andas | Mostrar o no un tema casi listo |
| `aniversario_instituto` | En el aniversario de donde trabajas buscan música para el acto | Tocar, hacer el sonido o no mezclar los mundos |

Cualquier situación nueva del trabajo entra a esta tabla antes que al JSON, con la misma regla: transversal a
cualquier oficio y con la música en el centro. Lo demás del trabajo (renovación del contrato, media jornada,
renuncia) ya lo lleva el motor como regla, no como relato.

### 4c. Lenguaje llano en la interfaz (decisión del dueño, 2026-12-06)

Nada de jerga probabilista ni de juego de mesa en pantalla: no se habla de dado, tirada, umbral, semilla ni
modificadores. Los números siguen a la vista (es la promesa), pero dichos en castellano: "70%" al lado de la
opción, "Salió bien: sacaste 8 y necesitabas 80 o menos", "Nada se rompió", "A favor o en contra", "Cuánto te la
juegas", "Una palabra para tu mundo". Los ids del motor (produccion, pinta, sueno) se muestran con su nombre
legible.

### 4d. El trimestre 1 sin historia previa (decisión del dueño, 2026-12-14)

El dueño: «en ocasiones el juego parte con situaciones ya hechas, por ejemplo que el autor ya ha sido invitado a tocar a un café, o ir a un estudio, cuando debería partir con el autor sin nada, o sea solo sus instrumentos y algunas ideas». Regla: **lo que puede salir en el trimestre 1 no presupone nada que el juego no haya hecho pasar**: ni música tuya afuera, ni gente que te conozca como músico, ni un lugar donde «ya» tocaste. Cómo se cumple:

- Las situaciones que dependen de que haya algo tuyo publicado piden el hito `primer_tema_publicado` (que ya existía): la opinión del estudio (`productor_opinion`), el encargo del video (`video_emprendimiento`), el comentario de un desconocido (`comentario_lejano`) y el correo de promoción pagada (`playlist_pagada`).
- Las dos entradas al circuito de los restoranes se reescribieron sin pasado: el micro abierto es «el de cada mes» (no «otra vez») y en el camino del sampler Daniela todavía no sabe quién eres; le escribes tú esa noche si decides el camino.
- Condición nueva `{ "ronda": true, "min": n }` (también `max`) en `zCondicion`, para una situación que deba esperar trimestres sin depender de un hito. Hoy ninguna la usa; queda para los textos nuevos que digan «hace meses que…».
- Al escribir una situación de etapa 0 sin condiciones, releerla como si fuera el primer trimestre: si da por hecho un pasado, condición o reescritura.

## 5. Contenido: cuánto hay y cuánto falta

Estado actual (medido 2026-12-06):

| Pieza | Hoy | Para una tercera partida que sorprenda |
|---|---|---|
| Situaciones | 29 (13 provisional + 16 escalera), 116 opciones, 17 repetibles, 25 personas | 80 a 100 situaciones, con al menos 12 exclusivas por etapa (hoy casi todas sirven "en cualquier etapa": solo 3 condiciones en total). |
| Condiciones de aparición | 3 | Cada situación nueva con condición de etapa, variable o persona, para que el catálogo cambie a medida que la vida cambia. |
| Personas con arco | 25 nombradas, sin arco propio | 6 a 8 personas recurrentes con tres situaciones cada una (aparece, se compromete o se aleja, cierra). |
| Finales | Game Over por variable crítica y cierre a los diez años con epílogo | 5 a 7 finales nombrados según cómo se llega (vive de la música; música de fin de semana feliz; quemado; volvió al trabajo con un disco hecho; etc.), más el epílogo. |
| Desafíos de estudio | 70 preguntas | Suficiente para el lanzamiento; Do-Re-Mi se mantiene. |
| Mazo de creación | 40 cartas | Suficiente. |
| Escenas | 54, 22 dibujadas | Las 54 dibujadas; se agregan las escenas de los finales. |
| Equipos | 16 | Suficiente. |
| Música | 0 pistas (las tuyas van en `arte/musica/`) | 6 a 8 pistas en bucle por grupo de escena, propias o con licencia. |

Es la inversión principal: se escribe en Twine (ya es el flujo), con una prueba por situación nueva y calibración por
tanda. Estimación gruesa: 50 a 70 situaciones nuevas son el trabajo de varios meses a ritmo de hobby.

## 6. DenaviLab como opción, no como requisito

El botón "Agregar maquetas de DenaviLab" no significa nada para un desconocido. Propuesta: ocultarlo por defecto y
mostrarlo con una opción "Uso DenaviLab" en la pantalla de inicio. La mecánica de gustos (DISENO_GUSTOS.md) sigue
existiendo; para quien no usa el taller, los gustos se infieren de la práctica y la escucha (ya pasa: la dirección
se mueve con el plan).

## 7. Arte, audio y licencias

- Propio: paleta «Noche austral», viñetas, equipos, pieza isométrica. Se conservan y se completan.
- Tipografía Lato: SIL Open Font License, uso comercial permitido. Hoy se carga desde Google Fonts; para vender se
  empaqueta el archivo de la fuente en el HTML (sin red).
- SugarCube 2.37.3: BSD-2, uso comercial permitido con aviso de licencia dentro del juego.
- esbuild, zod, vitest: MIT. Node solo en desarrollo.
- Plugin `game-design` (studiokit): sin licencia; se usa como herramienta de revisión y nunca se copia su texto.
- Música: solo propia o con licencia que permita venta. Las pistas quedan fuera del repo público hasta decidirlo.
- Licencia del juego: la LICENSE del repo cubre DenaviLab: Sounds; el juego necesita la suya (el código se puede ver
  por ser repo público, pero no redistribuir ni vender). El dueño decide si el repo del juego sigue público.

## 8. Plataforma, precio y medición

- **Fase itch.io** primero: HTML de SugarCube tal cual, gratis o "paga lo que quieras", con una vida completa de
  diez años. Objetivo: medir cuánta gente llega al año tres y qué arquetipo elige. SugarCube no envía datos; se
  agrega un botón "copiar resumen de mi partida" para que el jugador lo comparta voluntariamente.
- **Fase escritorio** solo si la primera tiene tracción: el mismo HTML dentro de Electron o Tauri para Steam, con
  logros ligados a los finales. Precio de referencia para este tipo de juego: entre 5 y 10 USD.
- Idioma: español de Chile primero. Inglés después, y solo si itch.io muestra interés fuera de Chile; los textos en
  pasajes de Twine hacen la traducción posible sin tocar el motor.

## 9. Fases propuestas

1. **Base abierta** (motor y presentación): arquetipos y pantalla de inicio, DenaviLab opcional, fuente empaquetada,
   aviso de licencias, botón de resumen, revisión de textos (§4). Calibración de los tres arquetipos.
2. **Contenido**: situaciones por etapa, personas con arco, finales nombrados, escenas que faltan, música.
   Tandas de 10 situaciones con prueba y calibración cada una.
3. **Lanzamiento itch.io**: página, capturas, texto de tienda, licencia del juego, medir.
4. **Escritorio** si corresponde.

## 10. Riesgos y verdades incómodas

- Un juego de texto en Twine, sin comunidad previa, rara vez pasa de algunos miles de descargas. La promesa
  universal (§2) y una página de itch.io honesta ayudan, pero no garantizan nada.
- El contenido es lo que decide si el juego se termina o se abandona en el año dos. Es también lo único que no se
  puede acelerar con el motor.
- Abrir el repo deja el código a la vista; con licencia propia es legal venderlo igual, pero conviene decidirlo
  antes de publicar.

## 11. Decisiones que pide esta propuesta

1. Promesa: ¿"vivir de la música" o "vivir de lo tuyo" con la música como caso? (§2)
2. Arquetipos: ¿los tres propuestos, con "a tu medida" para después? (§3)
3. Región: ¿Magallanes se queda como escenario ficticio del juego? (§4)
4. DenaviLab opcional, oculto por defecto. (§6)
5. Repo público o privado para el juego, y licencia propia del juego. (§7)
6. Orden: fase 1 completa antes de escribir contenido nuevo, o contenido en paralelo. (§9)

Con las respuestas, la fase 1 se implementa como siempre: una regla, un test, calibración con `npm run sim` y la
tabla de resultados al final de este documento.

## 12. Implementación de la fase 1 (2026-12-06)

Decisiones del dueño: aprobadas las seis como se proponían (promesa "vivir de lo tuyo", tres arquetipos, Magallanes
como escenario ficticio, DenaviLab opcional, fase 1 antes del contenido). Repo y licencia del juego siguen pendientes.
Twine es el prototipo: no se publica en itch.io; el botón de resumen para medir (§8) no se hizo.

Hecho:
- **Arquetipos** en `config/perfiles/arquetipos/{con_tiempo,con_plata,volver}.json`, con `_arquetipo.nombre` y
  `descripcion` para la pantalla. Todos sin publicaciones ni hitos previos (`desdeCero`). El perfil de ejemplo sigue
  siendo el de la consola y el simulador, sin cambios.
- **Pantalla de inicio** en Twine (`<<denavi "inicio">>`): elegir arquetipo, semilla y "Uso DenaviLab". El botón de
  maquetas solo aparece con esa opción marcada. La promesa en pantalla pasa a "vivir de lo tuyo (aquí, la música)".
- **Fuente empaquetada**: Lato 400/700/400 cursiva en `twine/fuentes/` con `OFL.txt`; el compilado no carga nada
  de la red. Pasaje `Créditos` con SugarCube (BSD-2), Lato (OFL), esbuild y zod (MIT).
- **Textos** (§4): "el instituto" pasó a "tu trabajo" (7 opciones y personas de `provisional.json`, 1 de
  `escalera.json`); "Corporación Cultural de Magallanes" a "corporación cultural de la región"; la escena de la
  pieza ya no nombra un equipo concreto. Magallanes, Porvenir, Punta Arenas y el ferry se quedan como escenario.
- **UX minimalista** (pedido del dueño el mismo día): la pantalla de ronda muestra solo escena, fecha, puntaje
  (provisional: suma de las ocho variables), progreso (etapa, hitos, año) y el relato con sus opciones; los datos y
  detalles van a un menú (Estado, Mi semana, Opciones en detalle, Desafío, Maquetas, Partida, Créditos).
- Tests: `test/publico.test.ts` (5). Suite: 26 archivos, 373 tests.

### Calibración de los tres arquetipos (2026-12-06)

`npm run sim -- --perfil config/perfiles/arquetipos/<id>.json`, 500 partidas por política, 40 rondas, dificultad
realista. "Circuito o más" = etapa final Circuito emergente, Media jornada o Vivir de la música.

| Arquetipo | Política | Game Over | Causa | Circuito o más | Vivir de la música |
|---|---|---|---|---|---|
| Con tiempo y sin plata | diez_horas | 1,6 % | trabajo | 22,6 % | 3,8 % |
| | cuidadosa | 0,8 % | trabajo | 9,2 % | 1,6 % |
| | todo_sonido | 1,0 % | trabajo | 30,8 % | 5,4 % |
| | segura | 8,2 % | salud | 0,0 % | 0,0 % |
| Con plata y sin tiempo | diez_horas | 0,2 % | motivación | 25,8 % | 0,0 % |
| | cuidadosa | 0,8 % | trabajo | 15,2 % | 0,0 % |
| | todo_sonido | 0,6 % | motivación | 33,4 % | 0,0 % |
| | media_jornada | 99,2 % | caja | 20,2 % | 6,2 % |
| Volver a empezar | diez_horas | 15,2 % | caja | 31,0 % | 0,0 % |
| | cuidadosa | 15,6 % | caja | 19,4 % | 0,0 % |
| | todo_sonido | 14,2 % | caja | 34,6 % | 0,0 % |
| | segura | 60,6 % | caja | 0,0 % | 0,0 % |

Lecturas:
- Los tres son ganables (Circuito o más entre 23 % y 35 % con una política razonable) y ninguno llega a Vivir de la
  música salvo el joven, que tiene horas para subir oficio: el único que pasa de 3 % ahí.
- La hipótesis de §3 ("más difícil el segundo") no se cumple: **el más difícil es Volver a empezar**, por la caja
  (deuda más arriendo más una hija con sueldo de profesor): 15 % de Game Over incluso jugando bien, y 61 % si no se
  planifica. Con plata y sin tiempo es el más seguro mientras no reduzca jornada: media jornada con su crédito lo
  quiebra en el 99 % de las partidas, lo que es coherente.
- Hallazgo de la primera corrida: el joven sin el hábito de comer bien moría de salud en el 100 % de las partidas sin
  plan. Se le dio el hábito (vive con su mamá); el dueño decide si eso es un ajuste de perfil o si la salud castiga
  demasiado rápido la falta de un hábito a los 24 años.
- Decisión del dueño (2026-12-06): Volver a empezar se queda así. Es el arquetipo más duro a propósito: la plata
  aprieta de verdad a los cuarenta con una hija, y esa es parte de la historia que cuenta.

## 13. Fase 2: el contenido (aprobada 2026-12-06, "aprob, fase 2")

Lo que fase 2 agrega, en el orden en que se construye. Cada tanda de diez situaciones lleva su prueba y su
calibración pareada (`npm run sim -- --detalle` antes y después, `npm run comparar`).

### 13a. Finales nombrados

Hoy el cierre voluntario distingue tres casos (meta lograda, sano, no sano). Fase 2 lo reemplaza por una lista
ordenada `finales.cierres` en `config/reglas.json`: el primer final cuyas condiciones se cumplen es el que se nombra.
Las condiciones hablan de lo que pasó, no de números ocultos: la meta, la etapa, las canciones publicadas y si
terminas con ánimo y salud (umbral `umbralSano`, que sigue siendo 5).

| Orden | Final | Cuándo | Lo que dice |
|---|---|---|---|
| 1 | Vivir de la música | meta lograda | Cerraste la partida después de vivir de la música. |
| 2 | A medio camino | etapa Media jornada o más | Reduciste tu jornada y la música ya paga una parte de tu vida. No llegaste a vivir de ella; estás más cerca de lo que estabas. |
| 3 | Un disco en la mano | 5 canciones publicadas o más, con ánimo y salud | No vives de la música, pero existe un disco tuyo. Eso ya no te lo quita nadie. |
| 4 | Músico de fin de semana | con ánimo y salud, al menos una canción publicada | Elegiste la música como parte de tu vida, no como tu sustento. No es una derrota. |
| 5 | Lo que quedó en el cajón | con ánimo y salud, sin publicar nada | Aprendiste, tocaste, grabaste. Nada salió al mundo. Lo que hiciste sigue en tu computador, esperando. |
| 6 | Te bajaste a tiempo | el resto | Te bajaste antes de que el costo fuera mayor. |

Los ocho Game Over por variable no cambian. Con esto hay 14 finales con nombre; el epílogo sigue igual y la pantalla
de fin de Twine ya muestra el nombre y el texto (primera línea del epílogo).

### 13b. Personas con arco

Siete personas recurrentes, tres situaciones cada una: aparece, se compromete o se aleja, cierra. Una condición de
persona con mínimo (`condiciones: [{persona, min}]`) pide haberla conocido: la persona entra a tu red cuando te fue
bien con ella, y el paso siguiente del arco no llega si no está (antes, una persona fuera de tu red hacía que la
condición no aplicara; cambió con esta fase, y `playlist_sur_sintetico` ahora pide haber conocido a Ignacio). Una
condición solo con máximo sigue sin aplicar a desconocidos. La etapa hace el resto. Las personas que ya existen se
reutilizan.

Regla de los mínimos (ajustada con la tanda 2, §13f): la gente nueva entra a tu red con vínculo 3 y solo sube si le
dedicas tiempo en tu semana. Por eso el segundo paso de un arco pide vínculo 3 (está en tu red y no se enfrió) y el
cierre pide 4 (le diste tiempo al menos una vez). Con 4 y 5 en el segundo paso, los arcos no aparecían nunca.

| Persona | Rol | Situaciones (etapa) |
|---|---|---|
| Ignacio Barrientos (`ignacio`) | programador de bar, curador de playlist | telonero (1), bar_viernes (1+), playlist_sur_sintetico (1+) — ya existe |
| Rodrigo Vera (`rodrigo`) | productor con estudio en Punta Arenas | productor_opinion (0–1), **rodrigo_mezcla** (1–2, vínculo ≥ 3), rodrigo_estudio_cierra (2+, tanda 2) |
| Francisca Soto (`francisca`) | soprano de un coro de la ciudad | voz_coro (0–2), **francisca_arreglo** (1–2, vínculo ≥ 3), francisca_disco (2+, tanda 2) |
| Matías Cárcamo (`matias`) | amigo con una cervecería en Porvenir | video_emprendimiento (0+), **matias_festival_cerveza** (1–2), matias_jingle (2+, tanda 2) |
| Carolina Bahamonde (`carolina`) | documentalista de Tierra del Fuego | documental (2+), **carolina_estreno** (2+, vínculo ≥ 3), carolina_serie (3+, tanda 2) |
| Valentina Oyarzo (`valentina`), nueva | periodista de un medio digital regional | **nota_medio** (1–2, reputación ≥ 1), **valentina_podcast** (2–3), valentina_critica (3+, tanda 2) |
| Hugo Ampuero (`hugo`), nuevo | dueño de una tienda de discos usados en Punta Arenas | **hugo_caja** (0–1), **hugo_cierra** (2+, vínculo ≥ 4), hugo_sesion (1+, tanda 2) |

En negrita, las de la tanda 1. Teresa Aguilar queda fuera de los arcos: sus situaciones son del trabajo y la lista
acotada de §4b no se amplía sin decisión del dueño. El Rodrigo Vera de `carrete` (amigo de Porvenir) se renombra
para que no sea la misma persona que el productor: pasa a ser **Nicolás Mansilla**.

### 13c. Situaciones por etapa

Meta de §5: 80 a 100 situaciones, al menos 12 exclusivas por etapa. Cada situación nueva lleva `etapaMin`/`etapaMax`
y, cuando corresponde, una condición de variable o de persona, para que el catálogo cambie con la vida del jugador.
Todas giran en torno a la música; las del trabajo, solo las tres de §4b. Catálogo nuevo: `datos/situaciones/etapas.json`.

**Tanda 1 (diez):**

| Etapa | Situación | Condición | Qué pasa |
|---|---|---|---|
| Maquetas (0) | hugo_caja | — | Hugo te ofrece una caja de discos sin revisar; la sampledelia empieza por ahí. |
| Maquetas (0, solo ahí) | comentario_lejano | — | Alguien de otro país comenta tu maqueta: la primera crítica externa. |
| Maquetas (0–1) | vecino_ruido | repetible | El vecino golpea la pared: grabar de noche tiene costo. |
| Escena local (1–2) | nota_medio | reputación ≥ 1 | Valentina te pide una entrevista: el hito "nota en un medio". |
| Escena local (1–2) | francisca_arreglo | francisca ≥ 3 | Francisca pide un arreglo para el concierto del coro. |
| Escena local (1–2) | rodrigo_mezcla | rodrigo ≥ 3 | Rodrigo te ofrece mezclar juntos en su estudio. |
| Escena local (1–2) | matias_festival_cerveza | — | La fiesta de la cerveza quiere un set en vivo. |
| Circuito (2+) | carolina_estreno | carolina ≥ 3 | El documental se estrena en un festival fuera de la región, con música en vivo. |
| Circuito (2+) | hugo_cierra | hugo ≥ 4 | La tienda cierra; Hugo te ofrece lo que queda. |
| Circuito (2–3) | valentina_podcast | — | Valentina arma un pódcast de música del sur y te quiere de primer invitado. |

**Tanda 2 (diez, hecha 2026-12-06):** los cierres de los siete arcos y tres situaciones propias de Media jornada.

| Etapa | Situación | Condición | Qué pasa |
|---|---|---|---|
| Escena local (1+) | hugo_sesion | hugo ≥ 3 | Sesión de escucha en la tienda: sus discos y tus temas. |
| Circuito (2+) | rodrigo_estudio_cierra | rodrigo ≥ 4 | Rodrigo cierra el estudio: una última semana grabando o sus monitores. |
| Circuito (2+) | francisca_disco | francisca ≥ 4 | Un EP a medias, firmado por los dos. |
| Circuito (2+) | matias_jingle | matias ≥ 3 | Una marca de la región quiere un jingle a través de Matías. |
| Circuito (2+) | ignacio_despedida | ignacio ≥ 4 | Ignacio se va; te ofrece heredar los viernes del bar (fuente). |
| Media jornada (3+) | carolina_serie | carolina ≥ 4 | Toda la música de una serie: nueve meses pagados por mes (fuente). |
| Media jornada (3+) | valentina_critica | valentina ≥ 3 | Valentina publica una crítica dura de tu último trabajo. |
| Media jornada (3+) | agencia_management | contactos ≥ 5 | Una agencia quiere representarte por el veinte por ciento. |
| Media jornada (3+) | derechos_autor | — | La primera liquidación de derechos; inscribir el catálogo (fuente). |
| Media jornada (3+) | taller_produccion | — | Un centro cultural te pide un taller de producción (ingreso o fuente). |

**Tanda 3 (diez, hecha 2026-12-06):** Maquetas y Escena local llegan a 12 situaciones exclusivas cada una (meta de
§5). "Exclusiva" = `etapaMin` en la etapa y `etapaMax` a lo más una etapa después. Además, `radio` y `telonero`
(provisional) pasan a `etapaMax` 2: una radio comunitaria y telonear en un bar son cosas de la escena local, no del
circuito.

| Etapa | Situación | Condición | Qué pasa |
|---|---|---|---|
| Maquetas (0–1) | tema_que_no_terminas | — | El tema con cuarenta versiones: publicarlo, una semana más, pedir oído o archivarlo. |
| Maquetas (0–1) | jam_garage | — | Una junta a tocar en un garaje helado. |
| Maquetas (0, solo ahí) | tutorial_nocturno | repetible | Las tres de la mañana y el séptimo tutorial. |
| Maquetas (0, solo ahí) | nombre_artistico | — | La plataforma pide nombre y foto antes de subir. |
| Escena local (1–2) | telonear_banda_nacional | reputación ≥ 2 | Una banda conocida del país busca telonero local. |
| Escena local (1–2) | matrimonio_dj | — | Poner música en un matrimonio: plata, no tu música. |
| Escena local (1–2) | sala_ensayo_colectivo | — | Un cupo en una sala de ensayo compartida. |
| Escena local (1–2) | video_que_se_comparte | credibilidad ≥ 2 | Un video ajeno con tu tema de fondo se comparte. |
| Escena local (1–2) | fonda_fiestas_patrias | solo en septiembre (`meses`) | La fonda del barrio quiere música en vivo. |
| Escena local (1–2) | musico_mayor | — | Armando Vidal (`armando`), músico de toda la vida, escucha tu disco y te dice la verdad. |

**Tanda 4 (diez, hecha 2026-12-06):** Circuito llega a 20 situaciones exclusivas (etapa 2–3). Las nueve que ya eran de
Circuito con etapa abierta (`fecha_concepcion`, `micro_sello`, `documental` y los seis cierres de arco) pasan a
`etapaMax` 3; el amigo del carrete, Nicolás Mansilla, recibe id `nicolas` y vuelve como manager.

| Etapa | Situación | Condición | Qué pasa |
|---|---|---|---|
| Circuito (2–3) | vinilo_corto | — | Cien vinilos de siete pulgadas: prensar, casetes a mano o preventa. |
| Circuito (2–3) | festival_nacional | reputación ≥ 4 | Un festival grande del país abre cupos para regiones. |
| Circuito (2–3) | remix_para_otro | credibilidad ≥ 4 | Un artista con más público te pide un remix. |
| Circuito (2–3) | nicolas_manager | nicolas ≥ 3 | Nicolás se ofrece a manejar tus fechas y correos. |
| Circuito (2–3) | prensa_nacional | reputación ≥ 3 | Un medio nacional manda ocho preguntas por correo. |
| Circuito (2–3) | lanzamiento_en_vivo | credibilidad ≥ 3 | El disco está listo: lanzamiento en vivo, chico o solo digital. |
| Circuito (2–3) | distribuidora_digital | — | La distribuidora cambia las condiciones: migrar, quedarse, anticipo o venta directa. |
| Circuito (2–3) | intercambio_fechas | — | Tres fechas allá por tres fechas acá, con un colectivo de otra región. |
| Circuito (2–3) | manos_cansadas | repetible | La muñeca duele después de un mes de fechas (cuerpo, DISENO §24). |
| Circuito (2–3) | sello_mediano | reputación ≥ 5 | Un sello mediano ofrece contrato por tres discos. |

Tandas siguientes (propuesta, no implementadas): 5 agrega situaciones de cuerpo y edad (DISENO §24 pendiente) y una
política del simulador que llegue seguido a Media jornada, para medir esa etapa.

### 13d. Escenas y música

Las escenas de las situaciones nuevas reutilizan las 54 que hay (la asignación se hace en Twine, `escena:`); los
seis finales nombrados comparten la escena `pieza` hasta que haya escenas propias. Música: sigue `arte/musica/README.md`,
sin pistas en el repo.

### 13e. Implementación y calibración de la tanda 1 (2026-12-06)

Hecho: `finales.cierres` y `finalDeCierre` (motor), `datos/situaciones/etapas.json` (10 situaciones, 40 opciones, 23 con
oficio), ids de persona en `productor_opinion`, `voz_coro` y `documental`, Nicolás Mansilla en `carrete`, tests
`test/etapas.test.ts` (6) y cuatro en `test/narrativa.test.ts`; exportado a Twine y probado en el navegador (la caja de
Hugo en el primer trimestre; el cierre desde cero da "Lo que quedó en el cajón"). Una partida guardada con el catálogo
anterior ya no se rehace igual: el puente avisa y manda al inicio. Suite: 27 archivos, 385 tests.

Sim pareado (`npm run comparar`, mismas semillas, 500 partidas por política, 40 rondas, dificultad suave, perfil de
ejemplo). "Circuito o más" = etapa 2 o más; puntos porcentuales con IC 95 %.

| Política | Game Over | Circuito o más | Circuito o más (antes → después) |
|---|---|---|---|
| cuidadosa | −0,8 ± 2,9 | +23,0 ± 5,5 | 33,4 % → 56,4 % |
| diez_horas | +2,4 ± 3,0 | +24,4 ± 5,4 | 44,6 % → 69,0 % |
| todo_sonido | +0,6 ± 2,9 | +21,4 ± 5,7 | 44,2 % → 65,6 % |
| todo_escena | −2,6 ± 3,3 | +23,0 ± 4,8 | 10,2 % → 33,2 % |
| sampledelica | −1,2 ± 3,4 | +26,0 ± 5,7 | 32,4 % → 58,4 % |
| media_jornada | +0,2 ± 1,6 | +5,0 ± 3,1 | 5,2 % → 10,2 % |
| azar | −6,2 ± 5,3 | +13,0 ± 4,3 | 11,0 % → 24,0 % |
| segura | −3,8 ± 3,7 | 0,0 | 0 % → 0 % |

Lecturas:
- El Game Over no se mueve (todo dentro del intervalo). Las situaciones nuevas no matan ni salvan: abren camino.
- **Circuito sube 20 a 26 puntos en todas las políticas que juegan.** La causa es la escalera, no un hito regalado: la
  nota en un medio y la fiesta de la cerveza llevan antes a Escena local, desde ahí se postula más al Fondo (ganado
  +5 a +7 puntos), aparecen más fuentes de ingreso (+0,1 por partida) y la música paga más (del 11 % al 13 % del gasto
  del último año en la cuidadosa), y con eso se juntan los tres hitos de Circuito.
- Dos correcciones de la primera corrida quedaron en la tanda: `comentario_lejano` marcaba la crítica externa aunque
  cerraras la pestaña (la política segura pasaba de Maquetas a Escena local sin hacer nada: 0 % → 81 %; ahora vuelve a
  0 %), y los pasos siguientes de un arco llegaban sin haber conocido a la persona (el estreno de Carolina sin
  documental). Por eso una condición de persona con mínimo ahora pide que la persona esté en tu red.
- La palanca pendiente del dueño (oficio de Circuito de 5 a 6) **no cambia nada** con este catálogo: la corrida con
  oficio 6 dio exactamente las mismas 7.500 partidas. A los diez años el oficio ya pasó de 6 cuando se juntan los
  hitos; lo que frena Circuito son los hitos, no el oficio. (Comprobación de que la palanca llega al simulador: con
  oficio 9, la cuidadosa no entra nunca a Circuito y diez_horas, que concentra sus horas, sigue entrando en 23 de 30.)
- Lo que esto significa para el diseño: con más contenido la escalera se sube más seguido, que es la intención de §5,
  pero Circuito al 56 % jugando con cuidado ya no es "circuito emergente", es la norma. Las palancas que quedan son
  de la etapa, no del catálogo: pedir 4 de 5 hitos para Circuito, o subir `oyentes_1000` / `ingreso_25`.
- Decisión del dueño (2026-12-06): **Circuito queda así** (3 de 5 hitos, oficio 5). Se vuelve a mirar con la tanda 2.

### 13f. Implementación y calibración de la tanda 2 (2026-12-06)

Hecho: las diez situaciones de la tabla de §13c (20 en `etapas.json`, 80 opciones, 47 con oficio), tres tests más en
`test/etapas.test.ts` (arcos completos cuyo cierre pide a la persona en tu red; fuentes de Media jornada), exportado a
Twine y compilado (318 pasajes; los diez pasajes nuevos se leen desde Twine). Suite: 27 archivos, 387 tests.

Sim pareado contra la tanda 1 (mismas semillas, 500 partidas por política, 40 rondas): **nada se mueve**. Game Over
entre −1,4 y +2,2 puntos y Circuito entre −2,8 y +1,2, todo dentro del intervalo. Media jornada tampoco cambia: las
situaciones de esa etapa solo se ven en el 5 a 8 % de las partidas que llegan ahí, y las fuentes nuevas (derechos,
taller, serie) suben las fuentes por partida de 0,58 a 0,63 en diez_horas, sin tocar la cobertura.

Cuántas veces aparece cada situación nueva (200 partidas, política cuidadosa; diez_horas y cuida_su_gente dan lo mismo
con 3 puntos de diferencia):

| Situación | Aparece | Situación | Aparece |
|---|---|---|---|
| hugo_caja | 75 % | nota_medio | 74 % |
| matias_festival_cerveza | 78 % | vecino_ruido | 69 % |
| comentario_lejano | 52 % | valentina_podcast | 43 % |
| matias_jingle | 44 % | francisca_arreglo | 10 % |
| rodrigo_mezcla | 10 % | hugo_sesion | 4 % |
| carolina_estreno | 2 % | derechos_autor / taller / agencia | 3 a 5 % |
| francisca_disco | 1 % | hugo_cierra, rodrigo_estudio_cierra, ignacio_despedida, carolina_serie, valentina_critica | 0 % |

Lecturas:
- Con los mínimos originales (4 y 5), **ningún segundo paso ni cierre de arco aparecía**: la gente nueva entra a tu
  red con vínculo 3, baja si no la ves (olvido) y solo sube si le das tiempo en tu semana. Se bajaron a 3 (segundo
  paso) y 4 (cierre); los segundos pasos pasaron de 0 a 7–13 %.
- Los cierres siguen en 0 % **en la simulación**, y es correcto que así sea con estas políticas: ninguna le dedica
  horas de cuidado a una persona que conoció jugando, así que nadie llega a vínculo 4 con Hugo o Francisca. El arco
  completo es para quien cuida a su gente nueva; la prueba de `cumpleCondiciones` con vínculo 6 confirma que abre. Lo
  que falta medir es una política de simulación que cuide a la gente nueva (pendiente del simulador, no del
  contenido): sin ella, la calibración no ve los cierres.
- Matías es la excepción (44 %): el perfil de ejemplo ya lo trae en la red con vínculo alto. Los arquetipos de §3
  parten sin él, así que para ellos matias_jingle también pide haberlo conocido.

### 13g. Política del simulador `cuida_nuevos` (2026-12-06, pedida por el dueño)

Como `cuida_su_gente`, pero cada trimestre pone en `plan.cuidar` primero a la gente que conoció jugando (origen
"la partida"), la de vínculo más alto primero, hasta `maxCuidar` (3) y con `horasPorPersona` (2 h) por cada una.
Test en `test/sim-politicas.test.ts`. Con ella los arcos se miden:

| Situación | cuida_su_gente | cuida_nuevos |
|---|---|---|
| hugo_caja | 79 % | 88 % |
| hugo_sesion | 3 % | 16 % |
| hugo_cierra | 0 % | 5 % |
| rodrigo_mezcla | 7 % | 24 % |
| rodrigo_estudio_cierra | 0 % | 8 % |
| francisca_arreglo | 7 % | 15 % |
| francisca_disco | 0 % | 4 % |
| ignacio_despedida, carolina_serie, valentina_critica | 0 % | 0 % |

(200 partidas por política, 40 rondas.) Los tres cierres que siguen en cero piden Circuito o Media jornada con la
persona en vínculo 4: Ignacio entra con telonero o bar_viernes y hay que sostenerlo dos años; Carolina y Valentina
cierran en Media jornada, a donde llega el 5 a 8 % de las partidas. Son cierres raros por diseño; se vuelven a mirar
cuando haya una política que llegue a Media jornada seguido.

Costo de cuidar a los nuevos (sim completo, 500 partidas): `cuida_nuevos` termina con Game Over 14,6 % (igual que la
cuidadosa, 13,6 %) pero **Circuito o más 37 % contra 56 %**, reputación 4,8 contra 6,3, Fondo ganado 45 % contra 57 %
y neto musical $2,3 M contra $4,2 M. Dos causas: hereda de `cuida_su_gente` elegir la opción de cuidado cuando alguien
escribe (y con más gente cercana escriben más, así que juega menos opciones de carrera), y al cuidar a los nuevos deja
de cuidar a quien manda la carta del Fondo. No es un problema del contenido: es el costo real de repartir seis horas
entre gente nueva, y la política existe para medir los arcos, no para ganar.

### 13h. Calibración de la tanda 3 (2026-12-06)

Sim pareado contra la tanda 2 (con `cuida_nuevos`; mismas semillas, 500 partidas, 40 rondas). Game Over entre −4,2 y
+3,4 puntos y Circuito entre −5,4 y +7,8: casi todo dentro del intervalo. Las dos salidas: la ambiciosa sube Circuito
7,8 ± 4,1 (más oportunidades tempranas que puede tomar con todo) y valor_esperado baja 5,4 ± 5,2, en el borde. La
cuidadosa queda igual (51 %). Escalera: Fondo ganado sube en la cuidadosa de 57 a 68 % (llega antes a Escena local)
mientras las fuentes bajan de 0,58 a 0,49 por partida (hay más situaciones compitiendo con las que abren fuentes). Las
34 situaciones acotadas de Maquetas y Escena local (12 + 12, más las de etapa abierta) se reparten el sorteo de los
primeros años sin cambiar el balance. Suite: 28 archivos, 390 tests; Twine con 368 pasajes.

### 13i. Calibración de la tanda 4 (2026-12-06)

Sim pareado contra la tanda 3 (mismas semillas, 500 partidas, 40 rondas). Llegar a Circuito no cambia en ninguna
política (0 partidas cambian: las situaciones nuevas empiezan en Circuito). Lo que se mueve es **lo que pasa después**:

| Política | Media jornada o más | Game Over |
|---|---|---|
| ambiciosa | 31,8 % → 39,8 % (+8,0 ± 4,2) | −9,6 ± 4,0 |
| valor_esperado | 6,8 % → 11,8 % (+5,0 ± 3,2) | +0,4 |
| diez_horas | 5,6 % → 11,6 % (+6,0 ± 3,5) | +0,6 |
| todo_sonido | 7,8 % → 13,4 % (+5,6 ± 3,5) | +0,2 |
| cuidadosa | 4,2 % → 5,2 % (+1,0 ± 2,6) | 0,0 |

Lecturas:
- Con 20 situaciones propias, Circuito deja de ser un pasillo vacío: hay plata (vinilo, remix, lanzamiento, festival,
  intercambio) y por eso el hito de ingreso y la media jornada llegan más seguido (+5 a +8 puntos en las políticas que
  invierten horas). La cuidadosa, que no arriesga, casi no lo nota.
- La ambiciosa baja su Game Over 9,6 puntos: las opciones caras de Circuito pagan y le sostienen la caja.
- Oyentes al final suben (cuidadosa 182 → 197; ambiciosa 260 → 386) y las fuentes por partida vuelven a 0,54.
- Sin cambio en Maquetas ni Escena local. Suite: 28 archivos, 391 tests; Twine con 418 pasajes.

### 13j. Tanda de arte y prototipo en Twine (2026-12-06, "Sí, los dos")

- **Escenas**: las 53 escenas de `arte/ESCENAS.md` más la pieza, redibujadas isométricas con cuatro cuadros
  (`arte/bocetos/iso.py` + `arte/bocetos/tanda2_iso.py`, salida en `arte/bocetos/vinetas/tanda2/`). Pedido del dueño:
  "mejora las animaciones y calidad de dibujo, manteniendo en todos lo isométrico". Las 69 situaciones tienen `escena`
  asignada (34 escenas distintas en uso); la pieza sigue siendo la pantalla fija del inicio.
- **Modo Twine** (`twine/README.md`): la historia importada en la app de Twine se puede reproducir con motor, imágenes,
  música y fuentes desde `npm run twine:servir` (puerto 8767, con CORS). `npm run twine:exportar` deja un solo
  `denavi-life.twee` para importar; `npm run twine:importar` lo parte de vuelta por etiquetas.
- **Texto animado**: el relato de la ronda aparece letra a letra; clic o tecla lo completa; con "reducir movimiento"
  se muestra entero. Las opciones aparecen al terminar.
- Fuente: el dueño eligió **Pixelify Sans** (OFL 1.1, `twine/fuentes/pixelify-sans.ttf`, licencia junto al archivo). Va en el título, el relato de la ronda, las opciones y los títulos de escena; Lato sigue en notas, menús y fichas. Al aplicarla apareció un error del compilador: escapaba `>` dentro de la hoja de estilo y las reglas con selector hijo (`.opcion > div`) no se aplicaban; ahora la hoja va sin escapar (solo se protege `</style`).
- Revisión de dibujo tras la tanda: el personaje sentado quedaba dentro del escritorio y los equipos le tapaban la cara (ahora se dibuja detrás del mueble), el bajo cruzaba la cara, las guitarras de la vitrina parecían péndulos, la almohada del cantante quedaba oculta, los rayos de sol eran azules, y `persona()` devolvía el sprite base sin copiar, así que las manos que una escena dibujaba sobre él quedaban pegadas junto a las orejas en todas las escenas siguientes.

### 13k. Personajes femeninos, tanda 3 en vivo y cuadro de diálogo con retrato
- El dueño entregó sus propias caras y hojas de sprites y pidió seis personajes femeninos en el formato del juego, fieles a
  esas caras y con expresión amable. Están en `arte/bocetos/personajes.py` (detalle en `arte/ESCENAS.md`); tres rondas de
  corrección con el dueño: peinados distintos entre sí, parecidos a los originales, ojos con dibujo y sin ceño.
- Tanda 3 (`tanda3_iso.py`): 16 escenas de tocar en vivo con público y lugares variados, numeradas 54 a 69, y diez
  situaciones que ahora apuntan a ellas. Las variantes de reacción del público (indiferente, atento, lleno, vacío) existen
  como arte; para que la escena cambie según el resultado de la tirada falta una regla de diseño (pendiente, sin motor).
- Cuadro de diálogo bajo la escena (idea del dueño): cuando la situación trae `persona`, el relato va en un recuadro con el
  nombre y rol de quien habla y, si tiene retrato (`arte/retratos.json`), su cara adaptada a píxel a la izquierda. Sin
  retrato, el recuadro sale igual, solo con el nombre. Asignación propuesta, a confirmar por el dueño: Rosario Almonacid →
  molly, Valentina Oyarzo → alejandra, Francisca Soto → pelirroja, Carolina Bahamonde → morena, Teresa Aguilar → rizada,
  Paula Henríquez → rubia. **Confirmada por el dueño** («Usar la propuesta», 6 de diciembre de 2026). Schair, el socio
  del dúo, lleva su retrato neutro en las dos personas que hoy cumplen ese papel (Matías Arancibia en `provisional.json`
  y «Tu amigo de Concepción» en `escalera.json`); sus otras expresiones esperan una regla que las use.
- Personajes básicos (decisión del dueño, 6 de diciembre de 2026, todavía sin aplicar a los datos): «Alex (protagonista,
  profesor de Historia y músico aficionado, hoy residiendo en Porvenir, Magallanes), Schair (socio original del dúo Denavi
  que ambos tienen juntos y empezaron en Concepción), Alejandra, novia inicial de Alex. El resto de personajes no tiene
  dibujo asignado, pero utilizar esta lista de nombres: Carolyn, Eli, Jonathan, Brian, David, Julio, Julian, Carla, Jaime,
  Benjamin, Thomas». El dueño identificó los dibujos el mismo día: «Molly es la primera arriba de izquierda a derecha.
  Alejandra es la segunda abajo de izquierda a derecha. Schair es la segunda imagen» (sus cuatro expresiones, en
  `arte/retratos/fuente/caras-3-schair.png`) y «Alex es el tercero en la imagen de izquierda a derecha». Con eso los
  sprites castaña y azul pasaron a llamarse molly y alejandra, Schair tiene sprite y cuatro retratos y Alex tiene sprite
  (`alex`) y retrato; pero **el sprite del protagonista en las escenas sigue siendo el original** («el sprite de Alex
  dejarlo como estaba antes con el protagonista»). Confirmado también «Sí, profesor»: el perfil pasa a profesor de
  Historia en un liceo (44 h, mismo sueldo de ficción). Las situaciones del trabajo no cambian: §4b las exige
  transversales a cualquier oficio y una prueba vigila que no nombren asignaturas ni alumnos, así que sirven igual
  para un profesor. «No, soltero» (dueño, 6 de diciembre de 2026): la partida parte sin pareja, como ya estaba en §14;
  «novia inicial» queda como historia previa de Alex, no como estado inicial. Pendiente con el dueño: si las personas se
  renombran con la lista de nombres (Schair y Alejandra incluidos, en vez de Matías y Valentina).

### 13l. Nombres de las personas (decisión del dueño, «Sí, renómbralas», 6 de diciembre de 2026)
Las personas de las situaciones toman los nombres que dio el dueño. Los ids no cambian (los usan el motor, las pruebas y
las partidas guardadas); los apellidos se conservan para que los nombres de la lista sigan sonando a gente de acá; los
tres personajes con dibujo propio van solo con su nombre. Las versiones anteriores de este documento y los DISENO_* más
viejos conservan los nombres antiguos como historia.

| Antes | Ahora | id | Quién es |
|---|---|---|---|
| Matías Arancibia / Tu amigo de Concepción | **Schair** | `amigo_concepcion` | socio del dúo Denavi, en Concepción (voz y letras); ahora también está en la red inicial del protagonista |
| Rosario Almonacid | **Molly** | — | profesora de música en Porvenir, organiza el micrófono abierto |
| Valentina Oyarzo | **Alejandra** | `valentina` | periodista de un medio digital de la región (la «novia inicial» queda como historia previa, no está en los datos) |
| Francisca Soto | Carolyn Soto | `francisca` | soprano del coro |
| Carolina Bahamonde | Carla Bahamonde | `carolina` | documentalista |
| Teresa Aguilar | Eli Aguilar | — | colega del trabajo que escucha mucha música |
| Rodrigo Vera | David Vera | `rodrigo` | productor con estudio |
| Ignacio Barrientos | Jonathan Barrientos | `ignacio` | programador del bar |
| Hugo Ampuero | Julio Ampuero | `hugo` | tienda de discos usados |
| Matías Cárcamo | Brian Cárcamo | `matias` | amigo de la cerveza artesanal |
| Nicolás Mansilla | Jaime Mansilla | `nicolas` | amigo del carrete, después manager |
| Armando Vidal | Julian Vidal | `armando` | músico de toda la vida |
| Gabriel Leiva | Thomas Leiva | — | productor de giras |
| Cristián Gallardo | Benjamin Gallardo | — | locutor de radio comunitaria |

Sin cambio por falta de nombres en la lista: Paula Henríquez (jefa, retrato rubia), Javiera Uribe, Javiera Contreras,
Carolina Soto, Don Luis y el Dr. Felipe Muñoz. Los perfiles de ejemplo y de reserva usan los mismos nombres nuevos.
Al protagonista se le agrega Schair a su red inicial (vínculo 6, confianza 8): sin él, la situación de la fecha en
Concepción nunca podía salir, porque pide a `amigo_concepcion` en la red.

## 14. Protagonista único (decisión del dueño, 2026-12-06)

"Para darle más margen al personaje y al mismo tiempo reducir la complejidad del prototipo, por ahora dejémoslo en un
protagonista hombre, 40 años, sin hijos, trabajo estable, endeudado y que quiere vivir de la música pero sabe tocar
poco o nada."

- `config/perfiles/arquetipos/protagonista.json` ("Cuarenta y empezando"): 40 años, sin hijos ni pareja, profesor de
  Historia en un liceo con contrato indefinido (44 h, $950.000 líquidos; era administrativo de oficina hasta que el dueño
  confirmó «Sí, profesor» el 6 de diciembre de 2026, §13k), deuda de $9.000.000 con cuota de $260.000 por 42 meses, $250.000 de
  ahorro, arriendo $330.000; conocimiento musical 0 a 1 en todo, un controlador usado, software gratis y, desde el 2026-12-07 (el dueño: «el EP-133 (K.O. II) es un sampler y estaba en el setup definido al inicio»), el sampler EP-133 K.O. II con su ficha (sim pareado de 200 partidas por política: Game Over y Circuito sin cambio fuera del ruido, ±3 puntos); dos personas
  cercanas (hermana y un colega que tocó en bandas). Datos de ficción, no del dueño.
- La pantalla de inicio presenta al protagonista sin elegir (el puente solo ofrece este arquetipo); los otros tres
  JSON quedan en reserva en la misma carpeta, sin cargarse. Las partidas guardadas con otro arquetipo siguen con su
  propio perfil.
- Las situaciones ya están pensadas para un protagonista sin hijos (ninguna depende de hijos ni de pareja).

Principio del dueño (mismo día): "si bien la situación económica y laboral es una realidad en el juego y una eventual
amenaza, el juego no debe perder el foco principal, que es la música y el crecimiento personal". La calibración se lee
con ese lente: la plata y el trabajo amenazan a quien los descuida, pero no deciden la partida de quien juega con
cabeza; lo que mueve la historia es aprender, tocar y la gente.

### Calibración del protagonista único (2026-12-06)

`npm run sim -- --perfil config/perfiles/arquetipos/protagonista.json --partidas 500 --dificultad realista`, 40 rondas.
Primer hallazgo: sin hábitos de partida, la salud bajaba 1 por trimestre (regla `maxParaBajar`) y todas las políticas
que no agregan hábitos morían por salud en el año 3. Se le dieron dos hábitos de base (dormir y comer bien, como a los
arquetipos en reserva); le falta moverse, así que el invierno le pega.

| Política | Game Over | Causa | Circuito o más | Media jornada |
|---|---|---|---|---|
| cuidadosa | 0,4 % | motivación | 34,4 % | 0,0 % |
| diez_horas | 0,8 % | motivación | 56,0 % | 5,6 % |
| todo_sonido | 0,0 % | — | 51,0 % | 3,0 % |
| valor_esperado | 9,8 % | motivación | 34,0 % | 0,0 % |
| segura | 26,2 % | salud | 0,0 % | 0,0 % |
| ambiciosa | 73,6 % | salud | 40,8 % | 0,0 % |
| media_jornada | 100 % | caja | 0,0 % | 0,0 % |
| renunciar | 99,0 % | caja | 0,0 % | 0,2 % |

Lecturas:
- Quien aprende y toca con cabeza (cuidadosa, diez_horas, todo_sonido) casi nunca pierde y llega a Circuito en un
  tercio a la mitad de las vidas, partiendo de cero: el foco está en la música, como pidió el dueño.
- La deuda es la amenaza real: bajar a media jornada o renunciar con esa cuota es caja cero en menos de dos años.
  Es el "eventual" del principio: pasa solo si el jugador lo decide.
- La segura (no arriesga nunca) no avanza y se enferma de aburrida; la ambiciosa quema la salud. Son los extremos.
- Vivir de la música 0 % con todas las políticas fijas (los otros arquetipos llegaban a 2–5 %): partir sabiendo poco
  o nada cuesta esos puntos de oficio. Queda como observación, no se tocan las reglas.
- Suite: 28 archivos, 393 tests.
