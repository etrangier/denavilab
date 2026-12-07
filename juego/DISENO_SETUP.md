# Tu setup: los instrumentos que tienes, comprar y vender

Pedido del dueño (2026-12-05): al empezar, el jugador define su setup (los instrumentos que tiene) y durante la partida puede comprar y vender equipo. Aprobado el 2026-12-05 ("Apruebo todo"); la implementación y la calibración están en §7.

## 1. Lo que hay hoy

- El perfil ya tiene `musica.instrumentos` con nombre y tipo (sampler, sintetizador, teclado, controlador, guitarra, bajo, batería, voz, software, otro). La consola pregunta por ellos al crear una persona.
- **El juego casi no lo usa.** Cada tipo distinto de sampler, sinte, teclado, controlador o software suma 0,25 al sonido, con tope de 1. Nada más.
- Varias situaciones y textos nombran el EP-133 a mano ("tocas sobre pistas del EP-133"), aunque el jugador no tenga uno. Lo mismo pasa en el mazo y en las tareas reales.

## 2. Tu setup de partida

Queda en tu perfil local (`config/perfiles/porvenir.local.json`, que no se sube). Ya lo cargué:

| Equipo | Qué es | Qué te deja hacer en el juego |
|---|---|---|
| Teenage Engineering EP-133 K.O. II (128 MB) | Sampler y secuenciador | Samplear, resamplear, secuenciar, tocar en vivo con pistas |
| Donner Essential D1 | Caja de ritmos de samples, 16 pads | Secuenciar baterías, *finger drumming* |
| Donner Essential B1 | Sinte analógico de bajo con secuenciador, tipo TB-303 | Sintetizar bajos, líneas *acid* |
| Akai MPK mini plus | Controlador MIDI de teclas | Tocar teclado y practicar escalas y acordes |
| Bajo eléctrico (barato) | Instrumento de cuerdas | Tocar bajo en vivo, grabar líneas |
| Ukelele | Instrumento de cuerdas | Componer acordes y melodías en cualquier parte |
| Consola Behringer Xenyx | Mezclador | Juntar todo en vivo; según el modelo, grabar por USB |
| Logic Pro 11 | DAW | Grabar, arreglar y mezclar; finalizar canciones |

**Hallazgo:** al setup le faltan cosas que el juego podría hacer notar: audífonos o monitores para mezclar, una interfaz de audio y un micrófono para grabar voz o instrumentos. Si los tienes, súmalos; si no, son las primeras compras que el juego te va a sugerir.

## 2b. Tener y usar (pedido del dueño)

Lo que **tienes** no es lo mismo que lo que **usas**. Al empezar, y cada trimestre desde tu semana (`h`), eliges qué equipos usas: todos, algunos o uno solo.

- **Solo cuenta lo que usas:** las capacidades, el sonido, las opciones, las cartas y las tareas salen del equipo en uso. Lo que tienes guardado sigue siendo tuyo (puedes venderlo o volver a usarlo).
- **Dominio por equipo (0 a 10):** las horas de producción se reparten entre los equipos en uso y suben el dominio de cada uno.
  - Con **uno solo**, todo el tiempo va a ese equipo: lo dominas rápido (la restricción de R38 *Reglas provisionales*, como la carta "Solo el EP-133 y cuatro pads").
  - Con **todos**, tienes más capacidades, pero cada uno avanza lento.
  - El dominio suma al sonido y abre desafíos y tareas avanzadas de ese equipo, sacadas de su documentación.
  - Lo que no usas pierde dominio de a poco, como las habilidades.
- **Lo que no tocas en un año:** el juego te pregunta si lo vendes, lo prestas o lo guardas.
- **Valor por defecto:** si no eliges, usas todo lo que tienes (como hoy).

## 2c. La documentación técnica de cada equipo

Cada equipo tiene una ficha técnica en `datos/equipos/fichas.json`, ya armada para los 8 de tu setup:
- Qué es, sus capacidades y sus datos técnicos, cada uno con fuente, fecha de consulta y estado: `verificado`, `sin_verificar` o `conflicto` cuando las fuentes no coinciden.
- Enlaces a la documentación oficial, más reseñas o copias de terceros cuando el fabricante no publica el PDF. **Los manuales se enlazan, no se copian.**
- Para el K.O. II, además, tu guía «K.O. II desde cero», que DenaviLab ya tiene en `site/ko2-manual.json`.

En el juego:
- El comando `e` muestra la ficha de cada equipo con sus enlaces.
- Los desafíos "de tu equipo" (por ejemplo, rejillas y estructura del K.O. II, o el filtro y la saturación del B1) se escriben **solo con datos verificados** de su ficha.

**Lo que falta confirmar:**
- **Xenyx:** el modelo. La serie Q graba por USB; la 502/802/1002/1202 no.
- **Bajo:** marca y modelo.
- **Ukelele:** tamaño (soprano, concierto, tenor o barítono; el barítono se afina distinto).
- **Donner:** su PDF oficial (hoy solo hay copias de terceros).
- **Conflictos entre fuentes:** el secuenciador del B1 (en el aparato o en la app), el aftertouch del MPK mini Plus y la versión de macOS que pide Logic Pro 11.

## 3. Qué hace el equipo en el juego

Cada equipo tiene **capacidades**: samplear, secuenciar, sintetizar, teclas, cuerdas, grabar, mezclar, monitorear y tocar en vivo. El juego mira tus capacidades, no las marcas.

- **Sonido:** en vez de 0,25 por tipo, cada capacidad de producción que cubres (secuenciar, sintetizar o samplear, grabar, mezclar, monitorear) suma al sonido, con el mismo tope de 1. Sin monitorear ni grabar, tu finalización rinde menos.
- **Opciones con condición:** tocar sobre pistas pide algo que secuencie; grabar voz pide micrófono; un set en vivo pide equipo para tocar en vivo. Si no lo tienes, la opción no aparece o aparece como "pedir prestado" (con costo de vínculo).
- **Textos con tu equipo:** donde hoy dice "EP-133", dirá el nombre de tu equipo ("tocas sobre pistas de tu K.O. II"; "con la D1 y el B1").
- **Mazo, desafíos y tareas a tu medida:**
  - Las cartas que piden samplear o resamplear salen solo si tienes un sampler.
  - Las tareas se adaptan: escalas en tu MPK, una línea *acid* en el B1, un patrón en la D1.
  - Llegan tareas nuevas para el bajo y el ukelele (por ejemplo, la progresión I–V–vi–IV en el ukelele, o seguir al bombo con el bajo).
- **Bajo y ukelele:** hoy no hay habilidad para tocar cuerdas. **[DECIDIR]** ¿Agregamos una habilidad "cuerdas" que se practique por horas como el teclado, o basta con que sumen semillas (componer en el ukelele) y opciones de tocar en vivo?

## 4. Comprar y vender

- **Comando `e` (equipo) en la consola:** ves tu setup y un catálogo de equipos para comprar, con precio nuevo y usado.
- **Comprar:** cuesta pesos de tu caja (o un crédito, que ya existe como opción). Al comprar:
  - **Luna de miel** (la "fiebre del equipo nuevo"): dos trimestres con una semilla extra por trimestre.
  - **Curva de aprendizaje:** el primer trimestre, tus horas de producción rinden 10% menos mientras lo aprendes.
  - **Tensión deliberada:** comprar equipo no te hace mejor músico. Si compras más de una vez por año, el juego lo anota como patrón ("compras en vez de terminar canciones"), en la línea de lo que ya hace con la evitación.
- **Vender:** recibes el precio usado, pierdes sus capacidades y te queda una semilla ("lo último que hiciste con …").
- **Catálogo** (`datos/equipos.json`): equipos genéricos ("audífonos de estudio", "interfaz de audio de 2 entradas", "micrófono dinámico") y modelos reales donde tenga fuente.
  - **[DECIDIR] Los precios:** son datos reales y la regla es no inventarlos. Opciones:
    1. **Tú los das** (los de tu setup y los que te interesan).
    2. **Los investigo** en tiendas chilenas, con fuente y fecha, respetando términos y robots.txt.
    3. **Valores de juego** marcados `sin_verificar` hasta tener fuente.

    *Recomiendo* 3 para partir y 2 después.
- **[DECIDIR] Averías:** ¿agregamos al evento de riesgo un "se te echó a perder un equipo" (reparar o vender como repuesto)? *Recomiendo* que sí, con baja probabilidad.

## 5. Lo que cambia en el resto

- **Perfil:** `instrumentos` gana campos opcionales (`ficha` con el id de su ficha técnica, `comprado`) y dos tipos nuevos: `consola` y `cuerdas`. Los perfiles de antes siguen valiendo.
- **Motor:** un módulo `motor/equipo.ts` con capacidades, equipo en uso (`plan.equipo`), dominio, comprar, vender y luna de miel. Tiradas en su propio flujo de azar (`equipo`).
- **Catálogos:** situaciones con `pide` (capacidad) en vez de nombrar el EP-133; el mazo y las tareas con `pide` cuando corresponde.
- **Simulador:** las políticas parten con el setup del perfil de ejemplo y no compran. Se agrega una política `compra_equipo` que compra una vez al año, para medir el costo de la fiebre del equipo.
- **Calibración:** misma meta que siempre (Game Over sin cambio de más de 2 puntos y Circuito sin baja de más de 4, en comparación pareada).
- **Tests:** uno por regla.

## 6. Decisiones (para aprobar)

1. **Capacidades en vez de marcas** (§3). *Recomiendo sí.*
2. **Bajo y ukelele:** ¿una habilidad nueva "cuerdas", o solo semillas y opciones? *Recomiendo* la habilidad: las horas de bajo y ukelele son práctica real.
3. **Comprar y vender** con luna de miel, curva de aprendizaje y patrón de compras (§4). *Recomiendo sí.*
4. **Precios:** valores de juego `sin_verificar` ahora, y precios de tiendas chilenas con fuente después. *Recomiendo* así.
5. **Averías:** *recomiendo* que entren con baja probabilidad.
6. **Tener y usar** (§2b): eliges cada trimestre qué equipos usas, con dominio por equipo (foco contra amplitud). *Recomiendo sí.*
7. **Fichas técnicas** (§2c) con fuente y estado, y desafíos de tu equipo solo con datos verificados. *Recomiendo sí.*
8. **Preguntas para ti:**
   - ¿Qué modelo de Xenyx es? (algunos graban por USB).
   - ¿Tienes audífonos, monitores, interfaz o micrófono?
   - ¿Qué bajo es, y de qué tamaño es el ukelele?

---

## 7. Implementación y calibración (2026-12-05)

Aprobado por el dueño con todas las recomendaciones: capacidades en vez de marcas, la habilidad "cuerdas", comprar y vender, precios de juego `sin_verificar`, averías con baja probabilidad, tener vs usar con dominio por equipo, y fichas técnicas con fuente.

### Lo que quedó

- **`motor/equipo.ts`**, con su flujo de azar `equipo`.
  - `equipoInicial` arma tu setup desde el perfil: cada equipo trae las capacidades de su ficha técnica (`ficha`) o, si no la tiene, las de su tipo (`CAPACIDADES_POR_TIPO`).
  - `enUso`: lo que usas este trimestre (`plan.equipo`; sin definir, todo). Lo averiado no cuenta.
  - **Sonido:** `bonoEquipo` = capacidades de producción cubiertas (producir, grabar, mezclar, monitorear) × 0,25, tope 1, más dominio medio × 0,05. El perfil de ejemplo ganó un DAW para quedar en 0,75, lo mismo que antes.
  - **Dominio (0–10):** las horas de producción se reparten entre lo que usas; del nivel n al n+1 cuestan 20 × (n+1) h. Lo que no usas dos trimestres pierde 0,1 por trimestre.
  - **Textos con tu equipo:** `{secuenciar}` → "tu K.O. II"; sin equipo para eso, "algo para secuenciar". Las cuatro situaciones que nombraban al EP-133, dos cartas y cuatro tareas usan el marcador.
  - **Pedir prestado:** una opción que `pide` una capacidad que no usas sale con −10 de probabilidad y +5 h.
  - **Mazo y tareas con `pide`:** diez cartas y nueve tareas piden una capacidad; sin ella, no salen. Seis tareas nuevas para cuerdas, sinte y grabar.
  - **Comprar** (`jugada.comprar`, ids del catálogo): pesos de tu caja; el primer trimestre rinde 10% menos (curva); dos trimestres con una semilla extra (luna de miel, área 38). **Vender** (`jugada.vender`): precio usado, semilla "lo último que hiciste con…" (área 72); el software no se vende.
  - **Averías:** 2% por trimestre; el equipo deja de contar y se repara solo cuando te alcanza (20% de su precio usado), al trimestre siguiente.
  - **"Tu año en la vida":** dos compras o más en el año quedan como patrón ("¿Compras en vez de terminar?", área 59); lo que lleva un año sin uso pregunta si lo vendes, lo prestas o lo guardas.
- **Habilidad `cuerdas`:** se practica por horas como las demás; sus temas de desafío son acordes y funciones.
- **Perfil:** `instrumentos` acepta `apodo`, `ficha` y `capacidades`; tipos nuevos `cuerdas` y `consola`. La consola, al crear una persona, adivina el tipo por el nombre y te lo deja confirmar.
- **Catálogos:** `datos/equipos/fichas.json` (8 fichas con fuente) y `datos/equipos/catalogo.json` (16 equipos genéricos; precios de juego, `"precios": "sin_verificar"`).
- **Consola:** comando `e` (tu equipo con fichas y enlaces, qué no puedes hacer, el catálogo, comprar y vender para la jugada); pregunta "¿Qué equipos usas?" en la semana; línea "Equipo" con dominio.
- **Simulador:** política `compra_equipo` (como cuidadosa; cada 4 rondas compra lo más barato que le sume una capacidad, si tiene 3 veces su precio).
- **Tests:** `test/equipo.test.ts` (22) y `test/equipos.test.ts` (fichas con fuente).

### Calibración (pareada contra la parte C de DISENO_CREAR)

- **Sin cambios para las políticas de siempre:** Game Over y Circuito se mueven como mucho ±0,8 puntos (ambiciosa, Circuito +0,8 ± 0,8); diez de las once no cambian ni una partida. Es lo esperado: usan todo su equipo, el bono de sonido parte en 0,75 como antes y el dominio suma a lo más +0,3 en diez años.
- **Habilidad media** baja de 2,63 a 2,34 en la cuidadosa porque `cuerdas` es una habilidad más que parte en 0; no es una pérdida real.
- **La fiebre del equipo** (`compra_equipo` contra cuidadosa, mismas semillas pero distinta política, así que no es pareada): Game Over 15,6% contra 16,2%; Circuito 12% contra 15%; neto música $3,24 M contra $3,42 M; oyentes 176 contra 173. Comprar un equipo al año cuesta carrera y plata y casi no suma oyentes: el juego muestra la tensión sin castigar de más.
- **Lo que falta medir:** jugar con un solo equipo (foco). Ninguna política lo hace todavía; queda para cuando el dueño pruebe el foco en su partida.

## 8. Renovar equipo desde las escenas (2026-12-07)

Pedido del dueño: "dentro de las escenas también está el poder renovar los equipos, por ejemplo adquirir un SP-404, pero que tiene otra curva de aprendizaje". Hasta aquí comprar y vender vivían solo en la consola (`e`); en Twine no había cómo.

- **Una opción puede comprar** (`compra: <id del catálogo>`). El precio del catálogo se suma al costo en pesos de la opción, así se ve antes de elegir y se cobra como cualquier costo; al elegirla, el equipo entra a tu setup con la regla de siempre (dominio desde 0, luna de miel con semillas). Con `usado: true` cobra el precio usado. **Si no te alcanza** (pesos en mano menores que el precio más el costo de la opción), la opción queda pero sin compra, con el precio a la vista («no te alcanza: cuesta $…») y una consecuencia propia: nadie se endeuda por un equipo sin verlo venir (revisión 2026-12-07).
- **La vitrina es una elección, no una compra** (dueño, 2026-12-07: "sopesando los términos prácticos, de curva de aprendizaje y los económicos"): el **SP-404MKII** nuevo (`sp404`, $950.000, curva de dos trimestres al 25 %, cada nivel de dominio 1,5 veces más horas) contra el **SP-404SX** de segunda mano (`sp404sx`, $280.000 usado, ficha con fuente: 12 pads, pantalla de tres dígitos, 29 efectos, 44,1 kHz, 6 pilas AA, descontinuado; curva de un trimestre al 15 %, 1,2 veces más horas). Los dos son samplear, secuenciar y en vivo; la diferencia está en la plata que queda, en lo que tardas en tenerlo en las manos y en lo que da de sí después. Cada uno abre su primer trimestre (`primer_trimestre_con_el_sampler`, escena 87; `primer_trimestre_con_el_sx`, escena 88, con la tarjeta del dueño anterior).
- **Curva propia por equipo** (`aprendizaje` en el catálogo: `curva`, `rondas`, `horasPorNivel`). Sin ella rige la regla general (10 % menos el primer trimestre). El **Roland SP-404MKII** (`sp404`) rinde 25 % menos durante dos trimestres y cada nivel de dominio cuesta 1,5 veces más horas: es más hondo y más lento de aprender que un sampler simple.
- **Condición por equipo** en las situaciones (`condiciones: [{ "equipo": "sp404" }]`): la situación aparece solo si lo tienes. Así existe «el primer trimestre con el sampler» sin inventar una variable.
- **Datos:** ficha `sp404mk2` en `datos/equipos/fichas.json` con fuente (página y especificaciones de Roland; precio chileno `sin_verificar`, de una tienda por departamentos el 2026-12-07) y entrada `sp404` en el catálogo. El dibujo (`sp404` en `iso.py`, escena 87) sigue la foto superior de la galería oficial: cuerpo grafito, cuatro perillas atrás, pantalla al centro entre los botones de efectos, pads adelante con luces celestes y rosadas y la columna de botones a la derecha.
- **Situaciones:** `vitrina_del_sampler` (escena 29, pide caja 4 o más; comprar el SP-404, uno usado y simple, probarlo, o dominar lo que tienes) y `primer_trimestre_con_el_sampler` (escena 87, solo con el SP-404). Catálogo `datos/situaciones/momentos.json`.
- **Lo que no cambia:** vender sigue solo en la consola; los precios siguen siendo de juego hasta tener fuente con fecha.
