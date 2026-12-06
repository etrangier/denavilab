# Review UX/UI de la previsualización (mirada de gamedev), 2026-12-06

Sobre `arte/previsualizacion/index.html` (artefacto «Denavi: Life, previsualización»). Es un boceto, no el
juego; el review mira la pantalla de ronda como si fuera la pantalla real, porque ahí se decide si el
jugador entiende y siente el bucle: leer la situación, comparar opciones, tirar, ver consecuencias.

## Hallazgos y qué se hizo

| # | Hallazgo | Por qué importa | Aplicado en el boceto |
|---|---|---|---|
| 1 | Los estados 0–10 (salud, motivación) eran solo números. | Un número no se lee de reojo; una barra sí, y el color avisa cuando entras en zona roja (riesgo por crítica en rojo, DISENO). | Barras de 10 segmentos con color por zona (rojo ≤ 3, ámbar ≤ 5). |
| 2 | La tirada no cambiaba nada en pantalla. | Sin consecuencia visible el d100 es decorativo; el jugador necesita ver el delta (caja −$30.000, salud −1, motivación +2) en el momento. | El resultado aplica los costos y efectos al HUD, con el delta flotando sobre cada valor y la barra moviéndose. |
| 3 | El porcentaje iba escondido en la línea gris de detalle. | Es el dato principal para decidir y no se podía comparar entre opciones de un vistazo. | Columna de probabilidad alineada a la derecha, en grande; los costos como fichas (horas, pesos, salud). |
| 4 | La regla del d100 estaba explicada en texto. | El juego quiere enseñar probabilidad jugando; una pista de 1 a 100 con el umbral pintado y el dado cayendo enseña sin leer. | Pista con zona de éxito, zonas de crítico (1–10, 91–100) y marcador del dado. |
| 5 | La tirada era instantánea. | El "momento del dado" es la tensión del juego; medio segundo de números corriendo basta. Respetar `prefers-reduced-motion`. | Conteo breve antes de fijar el resultado; sin animación si el sistema lo pide. |
| 6 | "Otra ronda" no avanzaba el tiempo. | El trimestre es la unidad del juego; si no cambia, la pantalla no cuenta una historia. | "Siguiente trimestre" avanza ronda, mes y repone las horas libres. |
| 7 | Las horas libres no se veían como presupuesto. | Cada opción gasta horas de un total de ~20; es el recurso que estructura el plan semanal. | Las fichas de horas se marcan en rojo si no alcanzan, y el HUD descuenta al elegir. |
| 8 | Solo mouse. | En consola el juego se juega con números; la página debe responder igual. | Teclas 1–4 eligen, Enter pasa al siguiente trimestre. |
| 9 | En pantallas angostas la pieza isométrica empuja el texto bajo el pliegue. | Lo primero que debe verse es quién te habla y qué te ofrece. | Debajo de 720 px la pieza se achica (máximo 260 px de alto) y el texto queda a la vista. |
| 10 | Quien habla no tiene cara. | Las personas son el motor de las situaciones; un nombre sin rostro pesa poco. | No aplicado: pide retratos pixel de las personas ficticias (una tanda aparte en ESCENAS.md). |
| 11 | La pieza no refleja el estado. | Con el tiempo la habitación debería mostrar el setup que tienes, la hora del día y el desorden de un trasnoche. | No aplicado: es trabajo de arte (variantes de la pieza por equipo y por hora). |
| 12 | Falta el plan de horas, que es el corazón del bucle. | La ronda real empieza repartiendo horas (música, trabajo, gente, descanso) y recién después vienen las situaciones. | No aplicado: fuera del alcance del boceto; va en la siguiente pantalla a prototipar. |

## Lo que sigue, si se aprueba lo gráfico
1. Pantalla del plan trimestral con barras arrastrables de horas.
2. Retratos de 16×16 para las personas del catálogo (ficticias).
3. Variantes de la pieza: por equipo comprado, de día/noche, con cama deshecha cuando la salud baja.
4. Un registro de la ronda ("qué pasó") al pie, con el mismo texto que ya escribe el motor en `registro.eventos`.
