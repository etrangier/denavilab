# Twine: el juego corre aquí y los textos se editan aquí

El núcleo del juego (`motor/`, con sus reglas en `config/reglas.json` y sus datos en `datos/`) se empaqueta para el
navegador y corre dentro de una historia de Twine (SugarCube 2). Los **textos que se leen** (situaciones, opciones,
consecuencias, escenas, música) viven como pasajes: lo que edites en Twine es lo que se juega, y vuelve al proyecto
con un comando. Las **reglas** (probabilidades, costos, horas, hitos) no se editan en Twine: siguen en el JSON y el
motor las aplica; en los pasajes aparecen como comentarios `/* ... */` de referencia, que SugarCube no muestra.

## Comandos

```bash
npm run twine:exportar   # situaciones, escenas y lugares (JSON) → src/*.twee, y los junta en denavi-prototipo/denavi-life.twee
npm run twine:importar   # parte denavi-life.twee (si existe) de vuelta en src/*.twee y muestra qué textos cambiaron respecto
                         #   del JSON (para guardarlos: node twine/twee_a_situaciones.ts --escribir, igual escenas y lugares)
npm run twine:build      # arma twine/build/denavi-life.html (motor + pasajes + formato) y copia imágenes y música
npm run twine:servir     # sirve twine/build en http://localhost:8765 (en el panel de Claude: servidor «denavi-twine»)
npm run twine:sitio      # build + copia publicable en ../site/life/ (proyecto «life» del sitio; sin música). servir.ts --raiz ../site sirve el sitio entero
```

`twine:build` necesita el formato SugarCube 2.37.3 en `twine/formatos/sugarcube-2.37.3/format.js` (BSD-2, ~250 KB,
descarga: https://videlais.github.io/story-formats-archive/official/twine2/sugarcube/2.37.3/format.js). La carpeta
`twine/formatos/` y `twine/build/` están ignoradas por git. Sin Tweego (no tiene binario para Apple Silicon):
`twine/construir.ts` compila por su cuenta.

La pantalla de inicio elige uno de tres arquetipos (`config/perfiles/arquetipos/`, DISENO_PUBLICO.md §3), la semilla y si
usas DenaviLab (sin marcarlo, el botón de maquetas no aparece). Las fuentes van empaquetadas en `twine/fuentes/` (OFL): Lato para notas y menús, Pixelify Sans para título, cabeceras, relato y opciones (aire vintage, levemente pixelado; elección del dueño).

El relato empieza desde cero: el perfil de ejemplo aporta persona, trabajo, finanzas y conocimiento musical, pero la
partida parte sin canciones publicadas, sin oyentes y sin hitos logrados (`desdeCero` en `motor-web/entrada.ts`).

Una partida guardada con otra versión del juego (por ejemplo, con otro catálogo de situaciones) ya no se puede rehacer
igual: el puente lo detecta, avisa y manda al inicio.

Se abre `twine/build/denavi-life.html` con doble clic (o con `npm run twine:servir`, mejor para audio e imágenes). Guardar, cargar y reiniciar: menú «Partida» de la pantalla de ronda (la barra lateral de SugarCube va quitada con `UIBar.destroy()` y sus textos están en español vía `l10nStrings`); el diálogo de guardado lleva los estilos del juego (`#ui-dialog-body.saves` en `Estilos`). El fondo de la página toma los colores de la escena que se muestra (`setup.fondoDeImagen`: esquinas de arriba sobre la ilustración, esquinas de abajo en el resto; con suelo claro el texto pasa a oscuro, clase `claro` en `<html>`); la portada se queda sobre el fondo por defecto;
lo que se guarda es `{semilla, jugadas, perfil}` y el motor reconstruye la partida (determinista).

## Flujo de edición en la app de Twine

1. `npm run twine:exportar` (situaciones, escenas, lugares y retratos) deja la historia completa en `twine/denavi-prototipo/denavi-life.twee` (no se versiona;
   Twine abre una historia por archivo, por eso los cuatro `.twee` de `src/` van juntos ahí).
2. En Twine (escritorio, 2.6 o más nuevo): Biblioteca → Importar → `denavi-life.twee`. Para **reproducirla desde
   Twine** con motor, imágenes, música y fuentes, deja corriendo `npm run twine:build && npm run twine:servir` (puerto
   8767): la historia detecta que no trae el motor pegado y lo pide a `http://localhost:8767`, igual que las imágenes
   y las fuentes («modo Twine», al principio del pasaje `Puente`). Sin el servidor, al reproducir aparece un aviso
   con el comando.
3. Edita los textos (pasajes `Situaciones`, `Escenas`, `Lugares` y sus hijos). Al terminar: Historia → Detalles →
   Exportar como Twee, y lo guardas encima de `denavi-life.twee`.
4. `npm run twine:importar` parte ese archivo de vuelta en `src/` (por etiquetas; quita las posiciones del grafo y
   vuelve a llamar `Puente` y `Estilos` al guion y la hoja que Twine exporta como «Story JavaScript» y «Story
   Stylesheet») y muestra qué textos cambiaron; con `--escribir` en cada importador los guarda en el JSON. Solo toca
   `texto`, `consecuencia` y `escena` de las situaciones, y título/imagen/música/notas/texto de las escenas. Un
   pasaje nuevo (una situación que no existe) hay que pasarlo a mano al JSON con sus reglas y su test.
5. `npm run twine:build` y abres el HTML. `npm test` sigue pasando: hay tests de ida y vuelta
   (`test/twine.test.ts`) que exigen que exportar e importar, y juntar y partir, no cambien nada.

## El editor del juego, en local (2026-12-13, pedido del dueño)

```bash
cd juego
npm run editor
```

Compila el juego y abre el servidor: el editor queda en <http://localhost:8765/editor> (también en el menú de la ronda,
«Editor del juego»). Solo atiende a este computador; en Neocities no existe.

- **Textos:** todos los del juego (menú, instrucciones, mensajes, situaciones, catálogos, consola), con buscador. Cada
  cambio va a su archivo fuente; si el mismo texto está en varios lugares, cambian todos (`textos.ts`).
- **Personajes:** nombre (se cambia en todo el juego, por palabra entera), rostro y sprite de cada persona.
- **Escenas:** por situación, el dibujo, quién habla y qué figura de la escena es. Se puede reemplazar a una figura o
  poner a la persona con un clic (`arte/reparto.json`, `arte/bocetos/reparto.py`).
- **Catálogo:** los rostros y sprites disponibles y quién usa cada uno.
- **Aseprite:** cada dibujo tiene «Abrir en Aseprite»; lo que guardas ahí llega solo al editor (`arte/ASEPRITE.md`).

Cada cambio se comprueba (el juego tiene que seguir cargando) y «Deshacer» revierte el último de la sesión. «Aplicar al
juego» redibuja y compila. Publicar sigue siendo aparte: se avisa en la sesión y pasa por commit, PR y `twine:sitio`.

## Cómo está ordenada la historia en Twine (2026-12-07)

- **Colores por familia** (`StoryData` → `tag-colors`): situaciones verde, opciones azul, escenas morado, lugares amarillo, hubs naranjo, plantillas rojo, fragmentos naranjo (Twine solo trae seis colores). En la barra de etiquetas de Twine se filtra por cualquiera.
- **Etiquetas de navegación** (`twine/etiquetas.ts`), en cada situación y en sus opciones: el catálogo (`provisional`, `escalera`, `etapas`, `momentos`, `restoranes`), la etapa en que puede salir (`etapa-maquetas`, `etapa-escena-local`, `etapa-circuito`, `etapa-media-jornada`, `etapa-vivir`, o `toda-etapa`) y la escena tipo según el grupo de la escena que la acompaña (`tipo-en-vivo`, `tipo-practicar`, `tipo-crear`, `tipo-relaciones`, `tipo-plata`, `tipo-salud`, `tipo-aprender`, `tipo-convocatorias`, `tipo-sampledelia`, `tipo-pantalla`). Las escenas llevan su `tipo-…`. Resaltar una etiqueta en Twine muestra juntos todos los textos de ese tipo.
- **Índices**: además de `Situaciones`, los hubs `Por tipo` y `Por etapa` listan las mismas situaciones agrupadas.
- **Grafo ordenado** (`twine/posiciones.ts`, solo en `denavi-life.twee`): arriba las pantallas y los hubs; debajo una columna por catálogo con cada situación en su fila y sus cuatro opciones a la derecha; al final las plantillas y la columna de fragmentos; a la derecha de todo las escenas por tipo y, debajo, los lugares. Al importar se descartan las posiciones, así que mover cajas no cambia nada en `src/`.
- **Plantillas** (`plantilla_en_vivo`, `plantilla_persona`, `plantilla_momento`, con sus cuatro opciones): la forma de una situación nueva, para copiarla, renombrarla y rellenarla en Twine. Al importar, Claude la pasa al JSON con sus reglas y su test; no entran solas al juego.

## Fragmentos y notas por pasaje (2026-12-07, `DISENO_FRAGMENTOS.md`)

- **Fragmentos**: trozos de texto que se escriben una vez (`datos/fragmentos.json`; en Twine, un pasaje `frag_<id>` con la etiqueta `fragmento`, listados en el hub `Fragmentos` con quién los cita) y se citan con `{frag:id}` desde cualquier situación, opción, consecuencia o escena. El motor los pega al mostrar, antes que `{secuenciar}` y los demás reemplazos de equipo (`motor/texto.ts`), así que funcionan igual en Twine, en la consola y en el simulador; en Twine se toma primero el pasaje `frag_<id>`, para que lo que edites se vea al tiro. Una cita sin fragmento se ve como «⟨falta id⟩» y un test lo prohíbe en el catálogo. Un fragmento nuevo escrito en Twine entra solo al importar (`twee_a_fragmentos.ts`): es texto, no regla.
- **Notas**: la primera línea de un pasaje puede ser `/* nota: … */` (puede ocupar varias líneas si el bloque abre y cierra en líneas propias). SugarCube no la muestra; `//` no es comentario en SugarCube y se imprimiría. La nota vuelve al JSON como campo `nota` de la situación, la opción o el fragmento, y sale de nuevo al exportar; los demás comentarios (`persona · escena`, los números de la opción) los generan los exportadores y no vuelven. Las escenas ya tenían su línea `notas:`.

También puedes editar los `.twee` de `src/` como texto, o con Claude a través del servidor MCP `twine` (twine-mcp,
raíz `juego/twine`).

## Archivos de `src/`

- `juego.twee`: la historia jugable. `StoryTitle`, `StoryData`, el `[stylesheet]` (paleta «Noche austral», Lato y Pixelify Sans),
  el `[script]` puente (`setup.*`, macro `<<denavi "ronda|resultado|semana|fin">>`) y los pasajes `Inicio`, `Ronda`,
  `Resultado`, `Semana`, `Fin`. El puente lee los pasajes de abajo en tiempo de juego; si falta uno, usa el JSON.
- `situaciones.twee` (generado): hub `Situaciones`; un pasaje por situación (nombre = `id`), primera línea
  `/* persona · escena: escena_NN */`, luego el texto, y al final `/* opciones: [[id/op]] ... */` para que Twine dibuje
  el grafo. Un pasaje por opción (`id_situacion/id_opcion`): primera línea = lo que dice la opción; segunda = los
  números del motor en comentario; el resto = la consecuencia.
- `lugares.twee` (generado): hub `Lugares`; un pasaje por lugar de sampledelia (`lugar_<id>`) con `nombre:` y el texto
  que se lee al volver; horas, pesos y estilos siguen en `datos/sampledelia/lugares.json`.
- `escenas.twee` (generado): hub `Escenas`; un pasaje por escena (`escena_NN` y `pieza`) con las líneas
  `título:`, `imagen:`, `musica:`, `notas:` y el texto debajo. La música se asigna aquí (`arte/musica/README.md`).

## La pantalla de ronda (UX minimalista, decisión del dueño 2026-12-06)

Diagramación como la referencia de Nanopesos (`reports/Referencia Nanopesos.md`): columna única de unos 400 px
centrada, la ilustración grande arriba y el texto debajo. Solo la escena, una cabecera (fecha de la semana, puntaje, etapa con hitos logrados y año de diez), el relato (quién
habla, qué pasa) y las opciones con su probabilidad. Todo lo demás vive en el menú: **Estado** (las ocho variables,
plata, horas, oyentes, caja de discos, pendientes), **Mi semana** (el plan), **Opciones en detalle** (costos, horas,
modificadores e inversión), **Desafío** (cuando hay), **Maquetas** (solo con DenaviLab marcado), **Partida** (guardar,
cargar y reiniciar; sin barra lateral) y **Créditos**. El puntaje es provisional: la suma de las ocho variables (0 a 80); el motor no define uno.

## Estado del prototipo (dic. 2026)
Las primeras escenas se juegan de corrido: inicio → prólogo (un solo texto en segunda persona, pasaje `Prólogo`,
DISENO_ORIENTACION §2) → ronda (ilustración sin título debajo, cabecera, quién habla, relato escrito desde la escena,
opciones con su probabilidad y lo que mueven en palabras: «si sale bien: sube credibilidad») → «Qué pasó» (primero el
dado, después qué significó) → siguiente semana (las tranquilas se pasan con «Seguir»), con los paneles Estado y Mi semana, sin errores
de consola, y SugarCube retoma la partida al recargar. Las escenas 01–53 de `arte/escenas.json` llevan título y texto
para el jugador (sin jerga de producción: nada de «sprites» ni nombres de emotes); el boceto original quedó en `notas`.
El título de la escena ya no se muestra bajo la ilustración (queda en el `alt` y en el catálogo). Los relatos de la
tanda Maquetas (22 situaciones: `provisional.json`, `escalera.json` y las de etapa 0 de `etapas.json`) y los de Escena local (18), Circuito (20) y Media jornada (9) están reescritos
desde el dibujo, con frase de origen donde la situación viene de un encuentro anterior (DISENO_ORIENTACION §3, completa). Para publicar en el sitio: el
proyecto se llamará «life» (decisión del dueño) y el HTML sale de `npm run twine:build`.

## Qué puede hacer el jugador en Twine (y qué todavía no)

Elegir opción (teclas 1–4, 0 pausa), invertir puntos, cambiar su semana (horas por habilidad, modo de aprendizaje,
producir, difundir, vínculos, escucha, publicar, jornada, hábitos, y la sampledelia: a dónde salir a buscar discos y
dónde grabar afuera) con la proyección del plan, agregar sus maquetas de DenaviLab (botón «Agregar maquetas», elige
los `.denavi` descargados del taller; solo se leen género, banda, tempo y modo, y las nuevas cuentan con la próxima
decisión), responder el desafío de la semana, marcar la tarea real, ver tiradas, cambios y eventos, la caja de
discos y los reclamos en el HUD, y el epílogo. Todavía no desde Twine: comprar y vender equipo y soltar fuentes de
ingreso; la consola (`npm start`) sigue siendo la referencia completa.

## Convenciones

- Etiquetas: `situacion` + catálogo (`provisional`, `escalera`, `etapas`), `opcion`, `escena` + grupo, `lugar` + tipo, `hub`, `script`,
  `stylesheet`.
- Los enlaces `[[...]]` entre pasajes van dentro de comentarios: Twine los dibuja, el jugador no los ve.
- Nada de datos reales del dueño en los textos: la ficción se inspira, no copia (misma regla que el motor).

## Palabras del oficio y Estilos de música

Dos pasajes de datos que se editan en Twine, una línea por entrada con la forma `palabra: qué es` (las líneas `/* … */` se ignoran). `Palabras del oficio` es el glosario del menú; `Estilos de música` pone una frase bajo cada estilo en «Estado › Tu música» (el nombre debe coincidir con el del estilo en el juego). Ninguno entra al JSON: viven solo en `juego.twee`.
