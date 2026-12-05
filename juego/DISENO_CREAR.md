# DISENO_CREAR.md — Propuesta

Versión 0.1 · 2026-12-04 · **Para aprobar.** Las marcas **[DECIDIR]** están en §9.

El pedido del dueño: incorporar el mayor porcentaje posible de *El acto de crear* de Rick Rubin, citado como corresponde, y sumar otra literatura que haga el juego entretenido y, a la vez, enseñe música. Es un juego **sobre música**.

---

## 1. La regla de oro: ideas sí, texto no

El repo es público, así que todo lo que entra en él se distribuye.

- **Las ideas no tienen derecho de autor; la expresión sí** (ADPIC art. 9.2).
- **El derecho de cita chileno** (Ley 17.336, art. 71 B) permite **fragmentos breves**, siempre citando autor, título y fuente, y solo para citar, criticar, ilustrar o enseñar. No hay *fair use* abierto.
- **"El mayor porcentaje del libro" lo entiendo así:** el juego recorre **las 78 áreas del libro**, cada una convertida en mecánica, evento o reflexión, **con palabras propias** y su cita (título del área y página de la edición en español). No copio texto.
- **Citas textuales en el repo:** como máximo una frase breve del libro, y solo donde el juego la comenta.
- **Tus propias citas:** van en `config/citas.local.json`, ignorado por git, como tus perfiles. Las copias tú de tu ejemplar, el juego las muestra junto al área a la que pertenecen y nunca se suben.
- **Lo mismo vale para el resto de la literatura** (§6): se parafrasea, se cita y se enlaza. No copio ninguna carta de *Oblique Strategies*: el mazo es propio. El libro de DeSantis se enlaza, no se reproduce.

**Referencia:**
- Rubin, Rick (2023). *El acto de crear: Una manera de ser*. Trad. Victoria Simó Perales. Barcelona: Diana (Planeta). ISBN 978-84-1119-106-7.
- Original: *The Creative Act: A Way of Being*. Nueva York: Penguin Press, 2023.
- El libro no tiene capítulos numerados: son 78 "áreas". Aquí se citan por número y título, como **R28 Semillas** (p. 155 de la edición en español).

## 2. Lo que hay hoy

- **Una canción es un contador.** Cada 40 horas de producción suman una canción terminada, que después se publica. No tiene idea, ni fases, ni nombre, ni carácter.
- **Las horas enseñan a la ficción, no al jugador.** El personaje sube teclado o teoría por horas. Tú no aprendes nada musical jugando.
- **Lo creativo no tiene obstáculos propios:** ni bloqueo, ni duda, ni el "loop atascado" de 8 compases que todo productor conoce.

## 3. Parte A: la canción tiene vida (R28–R37)

**Las cuatro fases de Rubin son el ciclo de cada canción:** **Semillas → Experimentación → Construcción → Finalización** (R28, R29, R31 y R35). Calzan con las de DeSantis: empezar, desarrollar y terminar.

- **La vasija de semillas** (R5 *La vasija y el filtro*):
  - Las semillas son ideas sin juicio: un loop, una frase, un sample, un ritmo.
  - Se juntan **viviendo**: escuchar con atención (R9 *Inmersión*, R23 *Escuchar*), moverte o salir (R10 *La naturaleza como maestra*), tu gente y tus recuerdos (R13), una situación vivida o la mente de principiante (R25).
  - Cada semilla lleva su origen, un estilo y una **energía** de 1 a 10 (R67 *La energía*).
- **Experimentación** (R29, R30 *Pruébalo todo*): tomas semillas y las combinas. Cada sesión es un d100, y la mejor energía queda como corazón de la canción. Un fracaso no se pierde: pasa a ser semilla (R51 *Atención a las sorpresas*; el "error feliz" de Nachmanovitch).
- **Construcción** (R31, R32 *Impulso*): horas de oficio con tu nivel de producción, teclado y teoría. El impulso suma si trabajaste la canción el trimestre anterior y se pierde si la dejas.
- **Finalización** (R35, R45 *Esencia*): mezcla y la decisión de soltarla. Terminar es un logro en sí mismo (R68 *Terminar para volver a empezar*). La canción terminada tiene nombre, estilo y energía, y eso es lo que se publica.
- **El loop atascado:**
  - Una canción puede quedar estancada en Experimentación (R34 *Romper la monotonía*).
  - Si pasan 2 trimestres sin avanzar, aparece como **situación propia**: insistir, robar una carta del mazo (parte B) o soltarla.
  - Soltarla devuelve sus semillas a la vasija (R36 *La mentalidad de la abundancia*).
- **Experimentador o finalizador** (R37):
  - Es un rasgo que el juego **descubre** en lo que haces, no algo que eliges: cuántas canciones empiezas frente a cuántas terminas.
  - Aparece en "Tu año en la vida" como patrón, igual que la evitación productiva.
  - Con tu partida importada se calcula de tu historia.
- **El contador actual se mantiene como resultado:** las horas siguen produciendo canciones al mismo ritmo promedio. Lo que cambia es que cada una tiene un camino y que se puede atascar o perder. **Meta de calibración:** canciones terminadas por año ±10% de hoy.

## 4. Parte B: los obstáculos y el mazo (R16–R27, R38, R47)

- **Las dos dudas** (R16 *Inseguridad*):
  - Hay una duda sobre ti y una duda sobre la obra.
  - Cuando una canción sale mal, el juego pregunta: "¿dudas de ti o de la canción?".
  - Dudar de ti cuesta motivación. Dudar de la obra cuesta horas, pero la canción vuelve a Construcción con +energía.
  - Es una postura, como las del §23.
- **La resistencia** (Pressfield, *The War of Art*):
  - Las horas de producción del plan **no siempre se cumplen**.
  - Mientras más grande el proyecto (un EP pesa más que un loop), más fácil que una semana se te escape.
  - Se ve en el plan como "horas cumplidas: 9 de 12".
  - Cumplir el plan varios trimestres seguidos te da el rasgo **"profesional"**, que baja la resistencia.
  - Se conecta con las postergaciones que ya existen.
- **El mazo de desbloqueo** (R38 *Reglas provisionales*, R21–R22 *Reglas / Lo contrario es cierto*; Eno y Schmidt; Nachmanovitch; DeSantis):
  - Unas 40 cartas **propias**.
  - Cada una es una restricción o un giro: "solo el EP-133 y 4 pads", "quita lo que más te gusta", "otro tempo", "resamplea tu propio bounce".
  - Seguir una carta cambia la tirada, puede mover el estilo y **enseña una técnica real** (parte C).
  - Cada carta cita su inspiración (área de Rubin o autor).
- **Desconectar** (R47 *Desconectar*, R59 *Consecuencias*):
  - Las métricas, los plazos y las opiniones ajenas son "ruido".
  - Hacer una canción **para ti** suma energía. Hacerla para el algoritmo suma oyentes.
  - **La tensión es deliberada y se muestra.** La crítica más repetida al libro es que supone tiempo y holgura que pocos tienen. En este juego hay arriendo y deuda, y el juego no esconde ese conflicto: lo pone en tus manos.
- **La distracción productiva** (R18): una pausa con caminata o tarea liviana puede destrabar una canción atascada.

## 5. Parte C: aprender música de verdad

La literatura es clara: separar el progreso **del personaje** (ficción, horas y dados) del **tuyo** (aprendizaje real), y unirlos con bonos pequeños.

- **Desafíos de teoría y producción:**
  - Al practicar con método, el juego te hace una pregunta corta: intervalos, escalas, grados, funciones, cadencias, modos, compresión, EQ o sidechain.
  - Acertar da un bono pequeño a la tirada del trimestre.
  - Las preguntas vuelven según tu acierto (repetición espaciada) y se mezclan entre temas (intercalado), que es lo que respalda la evidencia.
  - El contenido es teoría musical, que no tiene dueño, y lo escribo yo en `datos/aprender/*.json`, con niveles.
  - **Tú eres curriculista:** puedes revisar y ordenar la progresión.
- **La grilla de 16 pasos:** los ritmos se muestran como en el secuenciador del EP-133 (`x...x...x...x...` = four on the floor). Un desafío te pide reconocer o armar el patrón de un género.
- **Fichas de género** (R9 *Inmersión*): al escuchar un estilo, el juego te entrega una ficha con su linaje (disco → house → techno; dub → jungle), sus rasgos y 3 temas canónicos para escuchar **fuera del juego**.
- **Tareas reales con autoreporte** (Werner; Ericsson, con la crítica de Macnamara):
  - "Esta semana: 3 sesiones de 15 minutos de escalas en tu teclado."
  - Si dices que la hiciste, das un bono pequeño. El juego no lo puede verificar, y está bien: es tu bitácora.
- **Lo que no entra todavía:** entrenamiento auditivo, porque necesita audio y la consola no lo tiene. Queda para la PWA.

## 6. Parte D: la Biblioteca y el Cuaderno de Rubin

- **El Cuaderno:** cada vez que una mecánica toca un área de Rubin, se marca en tu "Cuaderno de Rubin", con el título del área, la página y tu cita personal si la cargaste en `citas.local.json`.
  - La consola muestra cuántas de las 78 recorriste.
  - Las áreas sin mecánica propia (R1–R4, R6–R7, R11, R39–R44, R48–R50, R52–R58, R60–R66, R69–R78) aparecen como **reflexión del año**: en diciembre, "Tu año en la vida" elige una que calce con lo que pasó. Por ejemplo, R40 *Éxito* si ganaste el Fondo, R72 *Que así sea* si soltaste una canción o R44 *Espíritu no competitivo* si comparaste tus oyentes.
  - La reflexión va en palabras propias y una pregunta para ti.
  - **Así cubro las 78 áreas: unas 30 con mecánica y el resto como reflexión.**
- **La Biblioteca del músico:** una sección de la consola con la bibliografía completa, la idea de cada libro en una línea, qué mecánica inspiró y su enlace. Leer los originales es el aprendizaje de verdad.

  | Obra | Qué toma el juego |
  |---|---|
  | Rubin 2023, *El acto de crear* | Las fases, la vasija, las dudas, las reglas provisionales, desconectar y las 78 reflexiones |
  | DeSantis 2015, *Making Music* (Ableton; enlace al sitio oficial) | El loop atascado y estrategias de productor |
  | Eno y Schmidt 1975, *Oblique Strategies* | Solo el formato del mazo; las cartas son propias |
  | Nachmanovitch 1990, *Free Play* | Restricciones y el error feliz |
  | Green y Gallwey 1986, *The Inner Game of Music* | La presión que interfiere al tocar en vivo (para cuerpo y oído, después) |
  | Werner 1996, *Effortless Mastery* | Tareas reales cortas y sin juicio |
  | Pressfield 2002, *The War of Art* | La resistencia |
  | Tharp 2003, *The Creative Habit* | Hábitos y rituales (R27) |
  | Kleon 2012/2019 | Robar como artista: influencias y estilos |
  | Byrne 2012, *How Music Works* | El contexto y el lado económico |
  | Ableton, *Learning Music* y *Learning Synths* (gratis) | Enlaces desde los desafíos |
  | Ericsson y otros 1993; Macnamara y otros 2014 | Cómo pesan las horas, sin prometer maestría |

## 7. Lo que cambia en el resto

- **Motor:**
  - Un módulo `motor/crear.ts` con semillas, canciones con fase y el mazo.
  - Un módulo `motor/aprender.ts` con los desafíos y la repetición espaciada.
  - El contador `cancionesTerminadas` pasa a ser una lista de canciones.
- **Catálogos:** `datos/crear/mazo.json`, `datos/crear/rubin.json` (las 78 áreas: número, título, página, mi paráfrasis y en qué mecánica están) y `datos/aprender/*.json`.
- **Consola:**
  - Una sección "Tus canciones" con fase, energía y estado.
  - Las preguntas de los desafíos.
  - "Biblioteca" y "Cuaderno" como comandos.
- **Simulador:**
  - Las políticas responden los desafíos con un acierto fijo (70%) y siguen las cartas cuando se atascan.
  - Se agrega una columna de canciones atascadas y soltadas.
- **Importador:** tu R85 trae canciones terminadas y publicadas como historia, sin fases.
- **Tests:** uno por regla. Un test revisa que `rubin.json` tenga las 78 áreas y que ninguna paráfrasis pase de 40 palabras.

## 8. Lo que no entra aquí

- **Audio y entrenamiento auditivo:** van con la PWA.
- **Letras y voz como contenido:** escribir letras en el juego queda para después.
- **Copiar texto de cualquier libro, más allá de una frase.**

---

## 9. Decisiones (para aprobar)

1. **La regla de oro (§1):** el repo lleva solo paráfrasis con cita y como máximo una frase textual por libro. Tus citas van en `config/citas.local.json`, que no se sube. *Recomiendo sí:* es lo que permite el art. 71 B, y tú tienes el libro.
2. **Parte A: la canción con cuatro fases, la vasija de semillas, el loop atascado y el rasgo experimentador o finalizador.** El ritmo de canciones terminadas se mantiene ±10%. *Recomiendo sí:* es el corazón del libro y lo que más le falta al juego.
3. **Parte B: las dos dudas, la resistencia, el mazo de desbloqueo propio de ~40 cartas y desconectar.** **[DECIDIR]** ¿La resistencia entra ya o después? Toca el plan de horas y puede mover la calibración. *Recomiendo* que entre, con efecto suave (5–10% de las horas en promedio).
4. **Parte C: los desafíos de teoría y producción, la grilla de 16 pasos, las fichas de género y las tareas reales.** **[DECIDIR]** ¿Quién escribe el contenido? *Recomiendo* que yo escriba un primer nivel (unas 60 preguntas) y que tú lo revises como curriculista.
5. **Parte D: el Cuaderno de Rubin (78 áreas: ~30 mecánicas y el resto como reflexión del año) y la Biblioteca del músico.** *Recomiendo sí.*
6. **Orden de implementación:** A → D → B → C, un commit por parte, con simulador antes y después.
   - **Meta de calibración:** Game Over sin cambio de más de 2 puntos y Circuito sin baja de más de 4.
   - **Ojo:** como vimos en el informe de autoentrenamiento, con 500 partidas esas diferencias están en el borde del ruido. Primero daría a cada subsistema su propia semilla, para que las comparaciones antes y después sean pareadas de verdad.
