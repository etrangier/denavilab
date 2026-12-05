# Tu setup: los instrumentos que tienes, comprar y vender (propuesta)

Pedido del dueño (2026-12-05): al empezar, el jugador define su setup (los instrumentos que tiene) y durante la partida puede comprar y vender equipo. Esta propuesta espera aprobación antes de implementarse.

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
