# Fun review de Denavi: Life (2026-12-06)

Hecho con la skill `fun-review` del plugin game-design (claude-game-studiokit), sobre `DISENO.md`,
`DISENO_VARIABLES_Y_NARRATIVA.md`, la consola (`consola/motor.ts`), el tipo `Jugada` y los hallazgos del
simulador que están en `CLAUDE.md`. No es una partida jugada: es una lectura del sistema desde el asiento
del jugador. El marco del plugin dice una cosa central: la diversión es el estado de flujo, y la pregunta
útil no es "cómo lo hago más entretenido" sino "qué está bloqueando el flujo".

## 1. Qué tipo de juego es (para juzgarlo en sus términos)

- **Mezcla de juego:** mimicry alto (el jugador es él mismo, con su equipo, su ciudad y su gente), alea alto
  (el d100 decide cada trimestre), agon medio contra el sistema (gestionar horas, plata y salud), ilinx cero
  (es consola, por decisión). Es un juego de gestión con dados y con una fantasía muy personal.
- **Tiempo de la diversión:** tipo 2, "divertido en retrospectiva". Cada trimestre es una pequeña renuncia
  (horas que no das a alguien, pasajes que no pagas) y la satisfacción llega cuando el hito cae. Eso exige
  que el jugador confíe en que el sacrificio paga; si no lo ve pagar, se vuelve tipo 3, sufrimiento sin
  recompensa.
- **Motivaciones a las que sirve:** achiever (hitos y etapas) y explorer (Cuaderno de Rubin, Biblioteca,
  estilos, desafíos Do-Re-Mi). No sirve a competidores ni a socializadores, y está bien.
- **Pilares como sentimientos**, no como formas: "esperanza con costos" (cada avance se paga con algo de la
  vida estable), "la música como oficio y no como sueño" (realismo), "aprender de verdad mientras juego".
  "Simulador por trimestres con d100" no es un pilar, es la forma.
- **Qué no es el problema:** el plugin advierte que para un diseñador con experiencia la diversión suele ser
  el problema resuelto y los problemas duros son el atractivo y el alcance. Aquí el atractivo está resuelto
  por definición: el jugador principal es el dueño, jugándose a sí mismo. El riesgo real es el alcance:
  catorce subsistemas con reglas propias antes de tener una pantalla. Lo que sigue mira la diversión, pero
  esa advertencia queda primero.

## 2. Las cinco dimensiones

### 2.1 Cadenas de incentivo: la más débil
La cadena existe y es buena en el papel: horas → habilidades → umbral más alto → mejores tiradas; canciones →
publicar → oyentes → hitos → etapa → situaciones mejores → ingresos → meta "vivir de la música" (4 rondas
seguidas). La consola muestra el eslabón de la etapa ("para avanzar, 3 de: …"), y eso es lo que más ayuda al
jugador a planear.

Lo que la rompe está medido en tus propias simulaciones:
- "La cuidadosa llega a Circuito casi igual que diez horas; falta que las horas pesen en la carrera"
  (DISENO §18). Si repartir las horas de otra manera no cambia dónde terminas, el plan semanal es
  decorativo. El plan es el eslabón que el jugador controla cada trimestre; si no mueve nada visible, la
  cadena se corta justo donde empieza.
- "Postular al Fondo topa en 2,7 veces en 10 años" (DISENO §24). La cadena larga y aspiracional casi nunca
  dispara. Una meta que se ve y no se alcanza en 40 rondas no sostiene anticipación: se vuelve ruido.
- Las tres políticas comparables (`diez_horas`, `cuidadosa`, `sampledelica`) terminan con 14% de Game Over
  y 41 a 44% en Circuito. Caminos distintos que convergen al mismo lugar es la definición de un sistema
  plano: una vez que el jugador lo nota, deja de planear y solo tira.

### 2.2 Tensión: la más fuerte
El test del "pero" se cumple por todos lados, y es la mejor parte del diseño:
- Horas para la música, pero esas horas se las quitas a tu gente, al descanso o a los hábitos, y la soledad
  cuesta motivación.
- Un disco comercial trae energía a la canción, pero puede traer un reclamo dos trimestres después.
- Tocar en Punta Arenas paga, pero el ferry y el viento te cuestan salud y plata.
- Renunciar al trabajo libera horas, pero la caja es derivada de los meses de colchón.

Las tres preguntas de la tensión: ¿sabe su meta? Sí, la etapa y sus hitos están en pantalla. ¿Entiende lo que
pierde? A medias: el Game Over existe, pero con la dificultad suave la política cuidadosa muere 1% de las
veces; la muerte no es la apuesta real. ¿Anticipa los pasos? Débil, por lo dicho en 2.1.

Lo que está en juego de verdad en este juego no es morir: es **el tiempo**. Edad por calendario, renovación
anual del contrato, oyentes que decaen si no publicas. Esa es la apuesta honesta de "vivir de la música" y
el diseño ya la tiene; falta ponerla al frente (ver 2.5).

Sobre el gran fracaso (91–100: motivación −2, credibilidad −1, reputación −1): tu hallazgo de que la
credibilidad −1 es "el freno de la carrera" (quitarla sube Circuito ~20 puntos) dice que el azar de salida
está decidiendo la carrera más que el jugador. El d100 es azar de salida puro; lo que lo vuelve justo es el
azar de entrada que el jugador controla antes (inversión, bono del desafío, habilidad). Hoy esos
modificadores son chicos frente a un 10% fijo de catástrofe. No es un problema de dificultad, es de
atribución: el jugador no puede decirse "fallé porque me preparé mal".

### 2.3 Capas: fantasía 5, mecánica 3, visceral 0
- **Fantasía:** excepcional y específica. Pocas cosas crean más apego que un juego que sabe que tu bajo es
  negro, tu ukelele soprano y tu ferry cruza el estrecho. Esto es atractivo y disfrute, no diversión: atrae
  y enriquece, pero no sostiene el minuto a minuto si la capa mecánica no planea.
- **Mecánica:** muchos sistemas y, para su crédito, se tocan entre sí (semillas de la sampledelia entran a
  crear, crear alimenta publicar, publicar dispara el reclamo; cuidar gente descansa y la red te cuida en un
  imprevisto). El riesgo es confundir cantidad con profundidad: tres mecánicas que se cruzan dan más que
  diez que corren en paralelo. La prueba de profundidad del marco ("¿puede el jugador prepararse de formas
  distintas y ganar igual?") hoy da que no: las formas distintas dan lo mismo.
- **Visceral:** nula por decisión (consola). Correcto no gastar ahí todavía; la previsualización ya mostró
  que una pista del d100 con el umbral pintado enseña la regla sin texto, y eso sí sirve a la claridad.

### 2.4 Sorpresa y revelación de alcance: buena, poco explotada
El diseño ya tiene la estructura correcta de sorpresa: reglas acotadas que luego muestran un alcance mayor.
- El reclamo por un sample llega por un disco que compraste hace dos años: "las reglas aplicaban más lejos de
  lo que creías". Es exactamente la revelación que el marco recomienda.
- Las personas con iniciativa te escriben primero, y la carta del Fondo llega sola si cuidaste a quien podía
  dártela: el jugador descubre que cuidar gente era también jugar la carrera.
- Las variables ocultas con margen de error (calidad de una canción) son una revelación en potencia: "el
  juego sabía algo de tu canción que tú no". Hoy no se nota en la consola.
Falta que la primera revelación llegue temprano (antes de la ronda 8) para que el jugador aprenda que el
sistema es más hondo de lo que ve; si tarda dos años de juego, muchos ya decidieron que es plano.

### 2.5 Claridad: la segunda más débil
Las tres preguntas: ¿qué intento? Sí (etapa e hitos). ¿Qué pierdo? Más o menos. ¿Qué viene después? No.
- La pantalla de ronda imprime ocho bloques antes de la decisión: eventos, etapa, canciones, carrera,
  cambios, vida y carrera, finanzas, plan, gente. Cuarenta rondas de muro de texto cansan antes que el
  sistema. El jugador necesita un tablero de una mirada y después la pregunta.
- Los resultados diferidos (`pendientes`) son el "qué viene después" literal del juego y no están al frente
  como una cola visible: "en dos trimestres se resuelve la playlist; en uno vence el reclamo".
- El plan no muestra su efecto proyectado. Elegir 20 h de producción sin saber qué mueve es elegir a ciegas.

## 3. Bucles de retroalimentación
- Positivo con freno: fracaso → racha −3 → más fracaso, frenado por la pausa (+1) y el impulso. Bien.
- Negativo útil: oyentes que decaen si no publicas; empuja a soltar canciones en vez de acumular
  (la simulación mostró 51 terminadas sin publicar cuando la política no publica: ese freno funciona).
- Espiral de carrera: gran fracaso → credibilidad −1 → el Fondo exige credibilidad mínima → menos hitos →
  menos etapa. Es el bucle que decide la partida y el jugador casi no lo controla. Vale una regla de
  recuperación explícita (cumplir lo prometido devuelve credibilidad) para que sea un bucle y no una pena.

## 4. Las dos palancas de mayor efecto

**1. Que el plan pese, y que se vea pesar.** Es el eslabón que el jugador controla cada trimestre y hoy no
mueve el destino. Dos partes: (a) en el motor, que la diferencia entre políticas con planes distintos se
abra a 10 puntos o más de etapa en 10 años (habilidades que suban los umbrales de sus opciones de forma
visible, y etapas que exijan habilidad además de hitos); (b) en la pantalla del plan, mostrar el efecto
proyectado de cada reparto ("producción 3,4 → 3,8 este trimestre; +2% en opciones de producción"). Se mide
con `npm run sim`: `cuidadosa` y `diez_horas` deben dejar de empatar. Esto arregla incentivo, profundidad y
atribución del azar a la vez.

**2. Poner el tiempo como apuesta y el futuro como cola.** Una línea fija arriba: edad, años en esto, qué
exige la siguiente etapa y cuántos trimestres faltan para la renovación. Debajo, la cola de lo diferido:
qué se resuelve en 1, 2 y 3 trimestres. Con eso el jugador responde "qué viene después" sin leer ocho
bloques, y la apuesta real del juego (los años que pasan) reemplaza al Game Over como fuente de tensión.
La previsualización puede probarlo antes que el motor.

Después de esas dos: una recuperación explícita de credibilidad, y adelantar la primera revelación de
alcance (un reclamo, una carta inesperada) a las primeras ocho rondas.

## 5. Nota sobre el método
Lo anterior sale de leer el diseño y de números que ya tenías del simulador; no se jugó una partida
completa para este review. Dos políticas nuevas en `sim/simular.ts` servirían para confirmar la palanca 1:
"todo a producción" y "todo a difusión" deberían terminar en etapas distintas, y hoy la hipótesis es que no.
