# Twine: el juego corre aquí y los textos se editan aquí

El núcleo del juego (`motor/`, con sus reglas en `config/reglas.json` y sus datos en `datos/`) se empaqueta para el
navegador y corre dentro de una historia de Twine (SugarCube 2). Los **textos que se leen** (situaciones, opciones,
consecuencias, escenas, música) viven como pasajes: lo que edites en Twine es lo que se juega, y vuelve al proyecto
con un comando. Las **reglas** (probabilidades, costos, horas, hitos) no se editan en Twine: siguen en el JSON y el
motor las aplica; en los pasajes aparecen como comentarios `/* ... */` de referencia, que SugarCube no muestra.

## Comandos

```bash
npm run twine:exportar   # situaciones, escenas y lugares (JSON) → src/situaciones.twee, src/escenas.twee, src/lugares.twee
npm run twine:importar   # muestra qué textos cambiaron en los .twee respecto del JSON (agrega --escribir para guardarlos:
                         #   node twine/twee_a_situaciones.ts --escribir && node twine/twee_a_escenas.ts --escribir)
npm run twine:build      # arma twine/build/denavi-life.html (motor + pasajes + formato) y copia imágenes y música
npm run twine:servir     # sirve twine/build en http://localhost:8765 (en el panel de Claude: servidor «denavi-twine»)
```

`twine:build` necesita el formato SugarCube 2.37.3 en `twine/formatos/sugarcube-2.37.3/format.js` (BSD-2, ~250 KB,
descarga: https://videlais.github.io/story-formats-archive/official/twine2/sugarcube/2.37.3/format.js). La carpeta
`twine/formatos/` y `twine/build/` están ignoradas por git. Sin Tweego (no tiene binario para Apple Silicon):
`twine/construir.ts` compila por su cuenta.

La pantalla de inicio elige uno de tres arquetipos (`config/perfiles/arquetipos/`, DISENO_PUBLICO.md §3), la semilla y si
usas DenaviLab (sin marcarlo, el botón de maquetas no aparece). La fuente Lato va empaquetada en `twine/fuentes/` (OFL).

El relato empieza desde cero: el perfil de ejemplo aporta persona, trabajo, finanzas y conocimiento musical, pero la
partida parte sin canciones publicadas, sin oyentes y sin hitos logrados (`desdeCero` en `motor-web/entrada.ts`).

Una partida guardada con otra versión del juego (por ejemplo, con otro catálogo de situaciones) ya no se puede rehacer
igual: el puente lo detecta, avisa y manda al inicio.

Se abre `twine/build/denavi-life.html` con doble clic (o con `npm run twine:servir`, mejor para audio e imágenes). Guardar y cargar partidas: menú de la izquierda de SugarCube;
lo que se guarda es `{semilla, jugadas, perfil}` y el motor reconstruye la partida (determinista).

## Flujo de edición

1. `npm run twine:exportar` (ya está hecho; vuelve a correrlo si cambiaste el JSON).
2. Edita en Twine (escritorio o twinery.org): Biblioteca → Importar → cualquiera de los `.twee` de `src/`
   (Twine 2.6 o más nuevo los abre). Al terminar: Historia → Detalles → Exportar como Twee, y lo guardas encima del
   mismo archivo en `src/`. También puedes editar los `.twee` como texto, o con Claude a través del servidor MCP
   `twine` (twine-mcp, raíz `juego/twine`).
3. `npm run twine:importar` muestra los cambios; con `--escribir` los guarda en el JSON. Solo toca `texto`,
   `consecuencia` y `escena` de las situaciones, y título/imagen/música/notas/texto de las escenas. Un pasaje nuevo
   (una situación que no existe) hay que pasarlo a mano al JSON con sus reglas y su test.
4. `npm run twine:build` y abres el HTML. `npm test` sigue pasando: hay un test de ida y vuelta
   (`test/twine.test.ts`) que exige que exportar e importar no cambie nada.

## Archivos de `src/`

- `juego.twee`: la historia jugable. `StoryTitle`, `StoryData`, el `[stylesheet]` (paleta «Noche austral», Lato),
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
centrada, la ilustración grande arriba y el texto debajo. Solo la escena, una cabecera (trimestre y fecha, puntaje, etapa con hitos logrados y año de diez), el relato (quién
habla, qué pasa) y las opciones con su probabilidad. Todo lo demás vive en el menú: **Estado** (las ocho variables,
plata, horas, oyentes, caja de discos, pendientes), **Mi semana** (el plan), **Opciones en detalle** (costos, horas,
modificadores e inversión), **Desafío** (cuando hay), **Maquetas** (solo con DenaviLab marcado), **Partida** (guardar
y cargar) y **Créditos**. El puntaje es provisional: la suma de las ocho variables (0 a 80); el motor no define uno.

## Qué puede hacer el jugador en Twine (y qué todavía no)

Elegir opción (teclas 1–4, 0 pausa), invertir puntos, cambiar su semana (horas por habilidad, modo de aprendizaje,
producir, difundir, vínculos, escucha, publicar, jornada, hábitos, y la sampledelia: a dónde salir a buscar discos y
dónde grabar afuera) con la proyección del plan, agregar sus maquetas de DenaviLab (botón «Agregar maquetas», elige
los `.denavi` descargados del taller; solo se leen género, banda, tempo y modo, y las nuevas cuentan con la próxima
decisión), responder el desafío del trimestre, marcar la tarea real, ver tiradas, cambios y eventos, la caja de
discos y los reclamos en el HUD, y el epílogo. Todavía no desde Twine: comprar y vender equipo y soltar fuentes de
ingreso; la consola (`npm start`) sigue siendo la referencia completa.

## Convenciones

- Etiquetas: `situacion` + catálogo (`provisional`, `escalera`, `etapas`), `opcion`, `escena` + grupo, `lugar` + tipo, `hub`, `script`,
  `stylesheet`.
- Los enlaces `[[...]]` entre pasajes van dentro de comentarios: Twine los dibuja, el jugador no los ve.
- Nada de datos reales del dueño en los textos: la ficción se inspira, no copia (misma regla que el motor).
