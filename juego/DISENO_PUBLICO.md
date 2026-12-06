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
