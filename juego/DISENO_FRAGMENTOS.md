# Fragmentos de texto y notas por pasaje: escribir una vez, leer en muchas escenas

Pedido del dueño (2026-12-07), tras ordenar el Twine por colores y etiquetas: que la edición de un texto en una escena pueda replicarse sola en otras, para no escribir todo de nuevo; y que por dentro cada pasaje lleve comentarios que expliquen de qué se trata. **Aprobada por el dueño el 2026-12-07 («Apruebo, impleméntala») e implementada ese mismo día** (§8).

## 1. Lo que hay hoy

- Twine trae `<<include>>` y `<<widget>>` para reutilizar texto, pero solo funcionan dentro de Twine. Los textos de este juego vuelven al JSON con `npm run twine:importar`, y de ahí los leen la consola, el simulador y los tests: un macro de SugarCube dentro de una situación llegaría al JSON como texto literal y la consola lo mostraría tal cual.
- El motor ya hace un reemplazo propio que sí funciona en todas partes: `{secuenciar}`, `{en_vivo}` y las demás capacidades se cambian por tu equipo real al mostrar el texto (`conTuEquipo` en `motor/equipo.ts`). Ese es el modelo.
- Los pasajes ya llevan comentarios `/* … */` (persona, escena, números de la opción), pero los **generan los exportadores** desde el JSON y los importadores los **descartan** (`partir` en `twine/twee_a_situaciones.ts`, `leerEscena` en `twee_a_escenas.ts`). Un comentario que el dueño escriba hoy en Twine se pierde al importar.
- Hay 231 opciones sin consecuencia escrita («(sin consecuencia escrita todavía)»), y muchas son la misma situación con otras palabras: no ir, postergar, volver a casa, dormir.

## 2. La idea en una frase

Un catálogo de **fragmentos** con nombre (`datos/fragmentos.json`, editable desde Twine en un pasaje por fragmento) que las situaciones, opciones y escenas citan con `{frag:nombre}`; el motor los pega al mostrar, igual que hoy con el equipo, y cada pasaje puede llevar una **nota** del autor que viaja con el JSON y no se pierde.

## 3. Los fragmentos

- **Dónde viven:** `datos/fragmentos.json`, lista de `{ id, texto, nota }`, validada con zod (`id` en minúsculas y guiones bajos, único; `texto` sin otro `{frag:…}` adentro, para no anidar).
- **Cómo se citan:** `{frag:cierre_cafe}` en cualquier texto de situación, opción, consecuencia o escena. Un fragmento puede citar `{secuenciar}` y los demás reemplazos de equipo: se resuelven después de pegarlo.
- **Cómo se pegan:** una función pura `conFragmentos(texto, fragmentos)` en el motor, llamada en el mismo lugar que `conTuEquipo` (preparar la situación, la opción y la consecuencia; la escena en `textoEscena`). Un `{frag:x}` sin fragmento `x` queda visible como «⟨falta x⟩» y un test lo prohíbe en el catálogo.
- **Mayúscula y puntuación:** si el `{frag:…}` abre la frase, el fragmento se pega tal cual; si viene después de un punto y espacio, también; si viene en medio de una frase, se baja la primera letra (misma regla que ya usa `conPrestado`).
- **En Twine:** una familia nueva con etiqueta `fragmento`; Twine 2.6 solo tiene seis colores y los seis están tomados, así que los fragmentos comparten el **naranjo** de los hubs y se filtran por la etiqueta, un hub `Fragmentos` que lista cada uno con cuántos textos lo citan, un pasaje por fragmento (`frag_cierre_cafe [fragmento]`) con su texto y su nota, y una columna propia en el grafo entre las plantillas y las escenas. El relato en el navegador y «Qué pasó» ya se arman con `setup.textoSituacion`, que llama al motor: no hay que tocar SugarCube.
- **Ida y vuelta:** `fragmentos_a_twee.ts` y `twee_a_fragmentos.ts` como los de escenas. Al importar, si el dueño escribió `{frag:nuevo}` en una situación y creó el pasaje `frag_nuevo`, el fragmento entra al JSON y la situación lo cita: esto sí entra solo, porque es texto, no regla.
- **Primeros fragmentos (propuesta, 12):** `no_vas` («Te quedas en casa. No pasa nada, y eso también es una decisión.»), `postergas` (alguien queda esperando), `vuelves_en_micro` (la mochila con el sampler, la micro de vuelta, la ciudad de noche), `cierre_cafe` (Daniela cierra la caja, te paga, te pregunta por la otra semana), `duermes` (apagas todo y te acuestas), `escuchas_con_atencion` (al tercer tema entiendes cómo entra y sale cada capa), `pides_prestado`, `gran_exito_en_vivo` (alguien te pide el nombre del proyecto), `fracaso_en_vivo` (el local sigue comiendo; nadie aplaude ni abuchea), `llamas_a_schair`, `el_ferry` (cruzar el estrecho con el equipo), `fin_de_trimestre`. Se usan primero en las 231 consecuencias vacías que correspondan a esas salidas, y después en los textos repetidos de los arcos; cada reemplazo de un texto ya escrito lo decide el dueño en Twine, no un script.

## 4. Las notas por pasaje

- **Qué son:** un comentario del autor que dice de qué se trata el pasaje y para qué está (por ejemplo, en `cafe_de_la_tarde`: «Primera vez que Daniela paga. La situación existe para abrir el circuito sin que haya que cruzar el ferry»). Son para quien escribe, no se muestran en el juego.
- **Sintaxis:** en Twine va como `/* nota: … */` en la primera línea del pasaje. SugarCube no muestra los comentarios `/* */`; `//` **no es comentario** en SugarCube (se imprimiría en pantalla), por eso se usa el bloque, que además es lo que ya llevan los pasajes. Puede ocupar varias líneas si el bloque abre y cierra en líneas propias.
- **Dónde viven:** campo opcional `nota` en situaciones, opciones, escenas y fragmentos del JSON. Los exportadores la escriben como `/* nota: … */` antes de los comentarios generados, y los importadores la leen de vuelta (hoy `partir` descarta todos los comentarios: pasa a conservar el que empieza por `nota:` y a seguir descartando los generados: persona, escena, números). Los esquemas zod la aceptan; el motor no la lee.
- **Notas de partida:** al implementar, Claude escribe la nota de las 7 situaciones de los restoranes y de las 92 escenas (una frase: qué muestra y en qué situaciones sale), y deja vacías las demás para que el dueño las complete cuando edite.

## 5. Lo que mueve en el motor (resumen técnico)

- `motor/texto.ts` nuevo: `conFragmentos(texto, fragmentos)` y `FALTA = (id) => \`⟨falta ${id}⟩\``. Se llama desde `prepararSituacion` (texto y opciones), desde la consecuencia al resolver y desde la escena. Determinista y sin estado: no toca la semilla ni los registros.
- `datos/esquema.ts`: `zFragmento`, campo `nota` opcional en `zSituacion`, `zOpcion`, escenas y fragmentos. `cargar.ts` carga `fragmentos.json` y lo expone en `CATALOGOS`.
- Consola: nada que cambiar, muestra el texto ya pegado. Simulador: igual.
- Tests (uno por regla): un fragmento se pega; uno que falta queda visible y el catálogo no tiene ninguno así; el fragmento resuelve `{secuenciar}` después de pegarse; la minúscula en medio de frase; la nota viaja JSON → twee → JSON sin cambiar; los comentarios generados siguen sin volver al JSON; la ida y vuelta de `src/` sigue idéntica; `twee_a_fragmentos` crea un fragmento nuevo escrito en Twine.

## 6. Lo que no cambia

- Las reglas siguen en el JSON: un fragmento es texto, nunca lleva números ni condiciones.
- Las plantillas y los índices del Twine (`twine/README.md`) quedan igual; los fragmentos se suman como familia.
- Ningún texto ya escrito se reemplaza por un fragmento sin que el dueño lo decida en Twine.

## 7. Preguntas al dueño antes de implementar

1. ¿Los 12 fragmentos de partida (§3) te sirven, o prefieres partir con menos y escribirlos tú en Twine?
2. ¿Relleno con fragmentos las consecuencias vacías que calcen (no ir, postergar, dormir), o las dejas vacías hasta que las escribas?
3. ¿Las notas de partida las escribo yo para restoranes y escenas (§4), o las dejas todas vacías?

## 8. Lo que quedó implementado (2026-12-07)

- Motor: `motor/texto.ts` (`conFragmentos`, `citas`, `falta`, `buscadorDe`); `prepararSituacion` pega los fragmentos del texto, de las opciones y de las consecuencias antes que el equipo, y las consecuencias ahora también pasan por `conTuEquipo`. `Mundo.fragmentos`, `cargarFragmentos` y `zFragmento` en el esquema (id en minúsculas, sin anidar). Campo `nota` opcional en situaciones y opciones.
- Catálogo: `datos/fragmentos.json` con los 12 de §3 (`declinas` en vez de `no_vas`, `sigues_igual` y `vas_de_publico` en vez de `pides_prestado` y `llamas_a_schair`, que no tenían dónde usarse todavía). Respuesta por defecto a las tres preguntas de §7, al no venir otra con la aprobación: los 12 se escribieron; se rellenaron 25 consecuencias vacías (17 `declinas`, 3 `duermes`, 2 `postergas`, 2 `sigues_igual`, 1 `vas_de_publico`) solo donde el texto de la opción calzaba con el fragmento, y se dejaron vacías 13 que la regla había tomado pero no calzaban («no alcanzas a despedirte», «lo miras pasar», «cierras el formulario»); las notas de las siete situaciones de los restoranes las escribió Claude, las demás quedan vacías para el dueño. Las escenas ya tenían su línea `notas:`; no se duplicó.
- Twine: hub `Fragmentos` (con quién cita a cada uno), pasajes `frag_<id> [fragmento]` (naranjo, como los hubs: Twine 2.6 solo trae seis colores), columna propia en el grafo entre las plantillas y las escenas, `fragmentos_a_twee.ts` y `twee_a_fragmentos.ts` en `twine:exportar` / `twine:importar`. `D.conTexto` en el puente toma primero el pasaje `frag_<id>` y después el catálogo; `conEquipo` en `juego.twee` lo usa para el relato, las opciones, las consecuencias y el texto de la escena. Las plantillas traen la línea `/* nota: … */` de ejemplo.
- Notas: `partir` en `twee_a_situaciones.ts` lee bloques `/* */` de varias líneas; `notaDe` devuelve solo el que empieza por `nota:`; el importador compara y guarda `nota` como cualquier otro campo. Los exportadores la escriben en la primera línea del pasaje.
- Tests (`test/fragmentos.test.ts` y `test/twine.test.ts`): pegar, minúscula en medio de frase, cita sin fragmento visible, fragmento que nombra el equipo dentro de la situación preparada, catálogo sin citas rotas, notas de los restoranes, ida y vuelta de fragmentos y notas (de varias líneas también), hub y posiciones. 435 tests.
