# Referencia: Nanopesos (Camila Gormaz, laburatory.itch.io/nanopesos)

Explorado el 2026-12-05 como referencia gráfica y narrativa para Denavi: Life. Nada de aquí se copia: es un análisis de forma.

## Qué es
Twine (Harlowe), 102 pasajes, un mes de vida con sueldo mínimo en Santiago. Dos variables visibles
(día, dinero) y una oculta (salud 0–10). Termina en "Resultados": con cuánto cierras el mes, tu salud
y cuánto recibirás el mes siguiente (descuentos por días no trabajados, bono por quedarte tarde).

## Gráfica
- Fondo #291d2b (ciruela oscuro), texto #ffce96 (crema), enlaces #ff7777 (coral), HUD #52333f.
- Tipografía Lato 16/24 px para la prosa; pixel fonts (Chevy Ray) solo dentro de las ilustraciones.
- Una ilustración por escena, pixel art isométrico de 376 px máx. con `image-rendering: pixelated`:
  la pieza de 17 m², la oficina, el celular con la notificación, la micro, la casa de la abuela.
  Paleta de 5–6 tonos, todo en cálidos oscuros; nunca más de una imagen por pantalla.
- HUD de una línea: "Día N" a la izquierda, "Dinero: $301.000" a la derecha. Nada más.
- Columna única de 400 px, centrada; funciona igual en celular.
- Las decisiones son enlaces dentro de la prosa (coral) o una lista con "> " al inicio.
  Los costos van en negrita dentro de la frase ("sale $3.450") o entre paréntesis en la opción
  ("Irte temprano en micro (-$720)").
- Botón de deshacer arriba a la izquierda.

## Decisión sobre colores (2026-12-06)
Para no copiar la identidad visual de Nanopesos, Denavi: Life toma solo convenciones de género (vista isométrica, pixel art, tipografía de píxeles, texto sobre fondo oscuro) y usa una paleta propia, "Noche austral": fondo #141c2b, texto #e8dcc0, enlaces #6fd3c7, muros azul pizarra, piso madera, acento ámbar #f2b45a. Está definida en `arte/bocetos/pieza.py`; las alternativas descartadas (Turba y musgo, Viento y óxido) quedan en `arte/bocetos/paletas.py`. Los colores de Nanopesos listados arriba son solo referencia de análisis y no se usan.

## Narrativa
- Segunda persona, presente, español de Chile sin exagerar el modismo (micro, colación, bono, CAE,
  gastos comunes, feria, pancito).
- Cada pasaje: 2–4 oraciones de situación, una emoción breve ("te sientes culpable"), y la decisión.
- Micro-decisiones con cifras reales: snack de $990, bolsa de $990, regalo de $7.000 / $3.000 / nada,
  taxi $5.800 vs llegar tarde, bono médico $5.910, lavandería $2.200 vs lavar a mano.
- Consecuencias diferidas y silenciosas: postergar la luz la cobra después con recargo; quedarte en
  cama descuenta $15.000 del sueldo siguiente; no comer baja salud; almorzar con otros la sube.
- La presión social y afectiva es el motor: el cumpleaños, la pizzería, el amigo que te invita,
  la abuela que te pasa $10.000 de su pensión. Rechazar ayuda cuesta salud (ánimo).
- Ningún resultado se explica con números fuera del HUD; el jugador lo deduce.
- El final no juzga: muestra el saldo, la salud y la deuda que arrastras.

## Lo que sugiere para Denavi: Life (cuando llegue lo visual)
1. Un HUD de una línea por trimestre (fecha, caja) y el resto en prosa; los estados 0–10 siguen ocultos.
2. Una sola ilustración por situación (la pieza con el EP-133, el bar del micrófono abierto, el aula,
   el correo del Fondo) y nunca gráficos encima.
3. Las opciones como enlaces en la frase o lista con ">", con el costo en horas o pesos entre paréntesis.
4. Textos de 3 oraciones con una emoción y la decisión; los eventos del registro ya tienen ese tono.
5. La consola actual puede imitar la forma hoy mismo: HUD de una línea, "> " en las opciones y
   el costo entre paréntesis. Esto va como propuesta `DISENO_INTERFAZ.md` antes de tocar nada.

## Material propio del dueño: Friendzoner (RPG Maker MZ, enero de 2023)
Carpeta local `Projects/entrar-a-la-musica/Friendzoner respaldo` (fuera del repo, no se copia nada aquí).
- Formatos RPG Maker: caras 144×144, sprites de caminata 48×48 en hojas de 576×384 (4 direcciones × 3 cuadros),
  pantalla 800×600, fuentes pixel (Pixelade, HelvetiPixel, Minecraftia). Fuentes `.aseprite` de la mayoría.
- Dos estilos conviven: retratos a mano alzada con línea suelta y plano de color (Alex, Helen, Leah, Maxine,
  Ornella, Rolo), y sprites pixel de cuerpo chico y cabeza grande, tipo RPG Maker, con paleta saturada.
- Ya existen piezas reutilizables: "carasituaciones" (viñetas pixel de situaciones: tarjeta de crédito,
  tienda, conversar, calculadora, ahorro), barra de presupuesto (`budget.bar`), estados de día 1..8,
  perfil de personaje como ventana de navegador, pantallas de currículum, interruptores
  `Budget`, `Day`, `creativity.*`, `work.plan.on`. La premisa era una emprendedora de 23 años.
- Lo que aporta a Denavi: Life: el retrato del jugador y de su gente en 144×144 con su trazo, viñetas
  pixel por situación (más baratas que una isométrica entera), y una barra de presupuesto y un contador de
  día que ya calzan con el HUD de una línea.
