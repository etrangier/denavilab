# DISENO.md — Simulador: entrar a la industria de la música

Versión 0.3 · 2026-12-03 · **Borrador para aprobar. No hay código todavía.**

Eres tú: la persona que defines al empezar (edad, trabajo, ingresos, deuda, conocimiento musical, equipo, publicaciones). El caso de diseño es un docente de Magallanes con trabajo estable, contrato anual, arriendo y deuda, que hoy le dedica una o dos horas a la semana a la música. Tienes un K.O. II EP-133, una Donner D1, una Donner B1, un Akai MPK mini plus y un manejo rudimentario de instrumentos. Con un amigo de Concepción tienes **Denavi**: 5 canciones y 3 oyentes.

**La meta es vivir de la música.** El juego es lo más realista posible: cada decisión cuesta horas, plata, salud o vínculos; aprender tiene una curva; el trabajo estable pesa; la salud y los hábitos influyen, y lo que hagas deja huella en tu vida personal. La partida no tiene fin fijo, pero puede terminar en Game Over. Dificultad: **suave**.

Del prompt del sello tomo la **arquitectura** (datos auditables, lo real separado de lo ficticio, escritorio semanal, estimaciones con error, crónica), no el papel de analista.

Las marcas **[DECIDIR]** bloquean el hito indicado.

---

## Para qué sirve el juego

| Propósito | Cómo lo cumple el diseño |
|---|---|
| **1. Aprender música** | Cada habilidad del juego tiene ejercicios reales fuera de la pantalla: progresiones de 2 a 4 acordes que luego amplías, patrones en el EP-133 con tus propios sonidos y kits, retos de producción por género. Las situaciones enseñan oficio (qué es un master, cómo funciona una distribuidora, qué cobra la SCD) con una línea de explicación. Puede enlazar con tu DenaviLab para practicar acordes y maquetas. |
| **2. Motivación para aprender** | **Puente con la vida real (opcional):** registras las horas que practicaste de verdad durante la semana, y esas horas suben tu habilidad en el juego con la misma curva de aprendizaje. Si practicas en la vida real, tu personaje avanza. El juego nunca castiga no registrar: solo deja de usar ese impulso. |
| **3. Fantasear con enfoque realista** | Datos reales con fuente, probabilidades honestas y consecuencias diferidas. La fantasía es "¿qué pasaría si…?", no "todo sale bien". |
| **4. Crecimiento personal** | Salud, hábitos y vínculos pesan tanto como la música. Al cierre de cada temporada, "Mi historia" muestra qué decidiste, qué pasó y qué aprendiste, y te deja una pregunta para pensar (no para responder al juego). Los pronósticos con puntaje de Brier te muestran si te sobreestimas o te subestimas. |

Aprender estadística jugando queda como un propósito secundario, en las explicaciones de una línea.

---

## 0. Qué no encontré

El código del juego de fútbol no está en este computador (busqué en Documents, Desktop y Downloads). Diseño desde tus descripciones. Si existe en otro lado, pásamelo y el H1 pasa de "escribir" a "portar".

---

## 1. Principios

1. **Realismo antes que diversión fácil.** Las probabilidades salen de datos o se marcan `sin_verificar`. Ningún éxito es regalado: si una decisión es mala en la vida real, en el juego también.
2. **Toda decisión tiene consecuencias**, inmediatas y diferidas. Cada efecto queda en la crónica con su causa, y una decisión puede volver rondas después ("pediste permiso sin goce de sueldo en marzo; en diciembre, al renovar, la jefatura lo recuerda").
3. **Lo real y lo ficticio van separados.** Tus datos reales (sueldo, deuda, equipo, sonidos, Denavi, ubicación) van en `datos_reales.sqlite`, con fuente, fecha y estado. **Todas las demás personas son ficticias**, incluido tu amigo de Concepción, que en el juego tendrá otro nombre y otra personalidad construida desde lo que contaste: buen amigo, sin interés real en formalizar. Una lista de nombres excluidos impide que un nombre generado coincida con una persona real.
4. **Auditable y reproducible.** Azar con semilla. Cada tirada guarda el umbral base, los modificadores con su causa, el dado y el resultado.
5. **Parámetros en configuración** (JSON validado con zod), con un test que compara el JSON con los valores por defecto.
6. **Se aprende estadística jugando**: cada concepto se explica en una línea.

---

## 2. Tu punto de partida (`config/perfil.json`, editable)

| Dato | Valor | Estado |
|---|---|---|
| Edad | (del perfil) | la declara el jugador |
| Ciudad | (del perfil) | la declara el jugador |
| Trabajo | (del perfil); en el caso de diseño, **contrato anual que se renueva** | la declara el jugador |
| Sueldo | (del perfil), líquido o bruto | lo declara el jugador |
| Deuda | (del perfil), con cuota mensual | la declara el jugador; **tasa y plazo** [DECIDIR · H4] |
| Vivienda | Arriendo | verificado; **monto** [DECIDIR · H4] |
| Ahorros, otros gastos fijos | — | [DECIDIR · H4] o se estiman como `sin_verificar` |
| Horas actuales en música | (del perfil) | las declara el jugador |
| Familia | (del perfil) | la declara el jugador |
| Equipo | EP-133 K.O. II, Donner D1, Donner B1, Akai MPK mini plus | verificado |
| Sonidos | 581 en tu base (370 cargados en el aparato) | verificado (base del EP-133, 2026-10-09) |
| Géneros de partida | Electrónica, synth pop británico, indie, ambient | verificado |
| Habilidades | Producción con experiencia; teclado de 2–4 acordes; no cantas ni escribes letras | verificado |
| Publicaciones | Proyectos, canciones y oyentes; los colaboradores reales solo con su rol | las declara el jugador |

---

## 3. Meta, fin y Game Over

- **Meta: vivir de la música.** Propuesta de medida: tus ingresos musicales netos cubren tu costo de vida (arriendo, gastos, cuota de la deuda) **durante 4 rondas seguidas**. Al lograrlo se registra como hito mayor y la partida sigue. [DECIDIR · H1]
- **Sin fin fijo.** Una ronda es un trimestre y una temporada es un año. Cada diciembre se juega la **renovación del contrato** en el instituto, con probabilidad según tu variable `trabajo`.
- **Game Over:** una variable crítica llega a 0 (ver §4), con la red de seguridad de la dificultad suave.
- **Dificultad suave:** racha −3; dos usos de "en la cuerda" por variable; recurso de apoyo cada 2 rondas.

---

## 4. Variables

Escala 0–10, salvo que se indique otra. Alertas 🟡 ≤3 y 🔴 ≤2.

**Vida personal**

| Variable | Qué mide | Crítica (Game Over en 0) |
|---|---|---|
| `caja` | Tu liquidez en pesos reales, contando la deuda; el 0–10 es un resumen | Sí: no puedes pagar arriendo ni cuota |
| `trabajo` | Cumplimiento y relación con la jefatura; pesa en la renovación anual | Sí: sin contrato y sin ingreso musical |
| `salud` | Energía, sueño, condición física, hábitos | Sí: una crisis te saca del juego |
| `motivacion` | Ganas de seguir | Sí: abandonas la música |
| `vinculos` | Amistades, familia, pareja si llega | No, pero en rojo baja la motivación |

**Carrera musical**

| Variable | Qué mide | Crítica |
|---|---|---|
| `reputacion` | Parte en 0. Sube solo con hitos: lanzar, tocar en vivo, una reseña, una playlist editorial, ganar un fondo | No |
| `audiencia` | Oyentes reales: un número (parte en 3), no un puntaje | No |
| `catalogo` | Canciones terminadas y publicadas (parte en 5) | No |
| `contactos` | Red en la escena: Porvenir, Punta Arenas, Concepción, Santiago | No |
| `credibilidad` | Si te toman en serio quienes deciden | No |

**Salud y hábitos:** `salud` no muestra el peso corporal como número. Muestra sus efectos: energía para trasnochar produciendo, aguante en una gira, más riesgo si duermes poco varias rondas seguidas. Hay hábitos que se eligen y se sostienen (dormir, moverte, comer, alcohol, pantallas), y sostenerlos cuesta horas que salen de la música. Un hábito sostenido sube `salud` lentamente; uno abandonado la baja más rápido de lo que subió.

---

## 5. Tiempo y habilidades

**Tu semana tiene 168 horas.** El trabajo, dormir, comer y los traslados se llevan la mayor parte. Lo que queda es tu presupuesto; el perfil dice cuántas horas usas hoy en música. Subir esas horas sale de algún lado: descanso, hábitos, vínculos o trabajo. Ahí está el dilema central.

Cada habilidad tiene un nivel 0–10 con progreso fraccionario. El avance por hora **disminuye a medida que mejoras** (ley de potencia de la práctica, la idea clásica de Newell y Rosenbloom, 1981; por verificar antes de calibrar) y sube con práctica deliberada, con profesor o con feedback.

| Habilidad | Partida | Cómo sube | Qué desbloquea |
|---|---|---|---|
| Producción y secuenciación | Media-alta (ya produjiste) | Horas en el EP-133 y la DAW; terminar temas | Calidad oculta de cada tema |
| Teclado | Rudimentaria (2–4 acordes) | Práctica; clases en Punta Arenas u online | Más acordes, tocar en vivo sin pista |
| Mezcla y master | Por definir | Práctica; cursos | Sonar como un lanzamiento profesional |
| Canto | 0 | Clases; es lento y puede no llegar | Ser tu propia voz |
| Letras | 0 | Taller; práctica | Temas sin colaborador |
| Difusión y redes | Por definir | Horas; prueba y error | Audiencia por lanzamiento |
| Directo | Bajo | Ensayos; tocar en vivo | Público y reputación |

**Las decisiones de fondo:**
- **Denavi o solista.** Tu amigo de Concepción es buena persona y escribe y canta, pero no quiere formalizar. Puedes insistirle, seguir como hobby a la distancia, buscar otra voz o hacer música instrumental (ambient y electrónica no necesitan voz).
- **Aprender o sumar a alguien.** Aprender a cantar o escribir es lento e incierto. Sumar a alguien es más rápido, pero cuesta plata o reparto y te hace depender de otra persona.
- **El trabajo.** Reducir jornada, pedir permisos o renunciar libera horas a cambio de caja y estabilidad, con la deuda encima.

---

## 6. Estructura de una ronda (un trimestre)

1. **Resultado de la ronda anterior**, con sus causas.
2. **Tabla de estado** con alertas.
3. **Asignación de horas por semana**: trabajo, práctica, producción, difusión, conciertos, salud, vínculos, descanso.
4. **Escritorio**: correos, ofertas, facturas, bases de fondos. Algunos traen una falla oculta.
5. **Situación con una persona que llega**: 4 opciones + pausa, cada una con probabilidad, costo y efectos de éxito y fracaso, inmediatos y diferidos.
6. **Cierre**: finanzas del trimestre, eventos de riesgo, crónica.

---

## 7. Equivalencias con la arquitectura del sello

| Pieza | En tu juego |
|---|---|
| `motor/` d100, rachas, pausa, riesgo, "en la cuerda", Game Over | Igual (§8). |
| `mundo/` | Escena real (salas, festivales, radios y fondos de Magallanes, Concepción y Santiago) con artistas, programadores y colaboradores ficticios. Los "partidos" son **lanzamientos** (reproducciones de cola pesada: unos pocos temas se llevan casi todo) y **conciertos** (público según la sala real y tu audiencia). |
| Atributos ocultos con estimación | **No sabes cuán bueno es tu tema.** Ves una estimación con intervalo 95% que se angosta con feedback: mostrarlo, tocarlo en vivo, publicarlo. Tampoco conoces la calidad real de un colaborador hasta trabajar con él. |
| Finanzas | En pesos y por mes: sueldo, arriendo, cuota de la deuda, gastos, equipo, clases, mezcla, traslados (ferry o vuelo Porvenir–Punta Arenas), regalías, streaming, entradas, fondos. |
| `escritorio/` | Distribuidoras, "promoción" pagada en playlists (algunas son fraude), contratos con cláusulas, bases de fondos, facturas, ofertas para tocar, créditos de consumo. La falla oculta se revela al cerrar la semana, con su contrafactual. |
| `personas/` | Tu amigo de Concepción (con otro nombre), posibles vocalistas y letristas, mezcladores, programadores de sala, curadores de playlist, un sello pequeño, tu jefatura en el instituto, amistades, familia. Cada uno con prioridades, confianza en ti y memoria. |
| `equipo/` | Gente que sumas: vocalista, letrista, diseñador, mánager. Currículum que puede traer una falla y una referencia que la desmiente. |
| Infraestructura 0–3 | Home studio (parte con tu equipo actual), tratamiento acústico, monitores, sala de ensayo. Comprar cuesta caja; vender equipo es posible. |
| `prestigio/` + Brier | Antes de cada lanzamiento pronosticas cómo le irá; el puntaje de Brier te muestra si te sobreestimas. |
| `progreso/` | Gráficos ASCII de caja, deuda, horas, salud, audiencia y habilidades. |
| `cronica/`, "Mi historia" | Relato armado con plantillas desde los eventos, sin inventar nada. |
| `sim/` | Miles de partidas con políticas distintas ("hobby de fin de semana", "10 horas a la semana sin tocar el trabajo", "media jornada al año 2", "renunciar") para calibrar que el juego no sea imposible ni regalado. |

---

## 8. Reglas del motor (desde tu especificación; todo parametrizable)

- d100: éxito si la tirada ≤ umbral. 1–10 es éxito grande (efectos extra); 91–100 es fracaso grande (motivación −2, credibilidad −1).
- Racha: dos fracasos seguidos bajan las probabilidades (−3 en suave) hasta un éxito. La pausa no la rompe.
- Compromiso total: un fracaso normal no baja la motivación; solo el fracaso grande o el segundo fracaso seguido (−1). El fracaso grande no suma el −1 de la racha.
- Evento de riesgo cada ronda: 10% + 5% por variable crítica en rojo, tope 25%. Un segundo dado decide el blanco (salud, trabajo, caja, equipo, vínculos).
- "En la cuerda": una crítica en 2 o menos no llega a 0 de un golpe; queda en 1. Dos usos por variable en suave. La ronda siguiente trae una opción de recuperación ≥55%.
- Recurso de apoyo: con 2+ críticas en rojo, una en la cuerda o 3 fracasos seguidos. Nunca es seguro, siempre cuesta (horas, plata, un favor que debes) y en suave aparece como máximo cada 2 rondas.
- Inversión personal: 1 punto = +10% a la opción elegida. ¿Cuántos pesos vale 1 punto? Propuesta: 5% de tu sueldo mensual. [DECIDIR · H1]

**Propuestas por defecto (se cambian en `reglas.json`):**
1. Un éxito grande rompe la racha igual que uno normal.
2. El umbral efectivo se limita a 5–95, para que nada sea seguro ni imposible.
3. La semilla se ve en "Mi historia", para repetir la partida.
4. "Realista" y "extrema" quedan configuradas pero sin calibrar hasta que las pidas.

---

## 9. Datos reales

`datos_reales.sqlite`; cada fila con `fuente`, `url`, `fecha_consulta`, `estado` y `licencia`. La carga por CSV está siempre disponible; la descarga se hace en Python (H3).

**Importante:** los términos de uso los saqué de resultados de búsqueda, sin leer cada página. En H3 leo términos y robots.txt antes de escribir cualquier descarga. Hasta entonces todo va `sin_verificar`.

| Dato | Fuente | Estado |
|---|---|---|
| Tu sueldo, deuda, arriendo, horas, equipo, Denavi | Tú | verificado |
| Tus sonidos, géneros y kits | Tu base del EP-133 (copia de solo lectura; el JSON tiene 581 sonidos, no 582) | verificado |
| Asistencia a conciertos en Chile | [Estadísticas Culturales, Informe Anual 2024](https://www.patrimoniocultural.gob.cl/sites/www.patrimoniocultural.gob.cl/files/2026-01/Estadisticas-Culturales.-Informe-Anual-2024.pdf) (INE + Ministerio) | sin_verificar |
| Salas y espacios culturales | [Catastro de infraestructura cultural](https://www.cultura.gob.cl/redcultura/publicaciones/catastro-de-infraestructura-cultural-publica-y-privada/) | sin_verificar |
| Pago por reproducción, tramos de ingreso | [Spotify Loud & Clear 2026](https://newsroom.spotify.com/2026-03-11/loud-and-clear-music-economics-highlights/) | sin_verificar |
| Tipo de cambio (equipo importado, plataformas en dólares) | [Banco Central, API BDE](https://si3.bcentral.cl/estadisticas/Principal1/Web_Services/documentacion.html) (requiere registro) | sin_verificar |
| Lanzamientos por género, nombres excluidos | [MusicBrainz](https://musicbrainz.org/doc/About) (datos principales CC0) | sin_verificar |
| Ferry y vuelos Porvenir–Punta Arenas | Sitios de las empresas | sin_verificar, carga manual |
| Fondos (Fondo de la Música y otros) | Bases del Ministerio de las Culturas | sin_verificar |
| Clases, estudio y mezcla en Magallanes | Sin fuente pública clara; tus cotizaciones | sin_verificar |
| Curva de aprendizaje, efectos del sueño y los hábitos | Literatura (ley de potencia de la práctica, estudios de sueño) | por revisar antes de calibrar |

---

## 10. El contexto influye (modificadores visibles)

| Contexto | Ejemplo |
|---|---|
| Aislamiento geográfico | Tocar en Punta Arenas exige ferry o vuelo: horas y plata; con mal tiempo se cancela |
| Temporada | Invierno magallánico: menos público, más horas en casa para producir, más riesgo para la salud si no te mueves |
| Economía | Dólar alto: equipo, plugins y plataformas más caros |
| Trabajo | Cierres de semestre, acreditación, renovación de diciembre: menos horas libres, más peso de `trabajo` |
| Deuda | Si la cuota se atrasa, sube la deuda y baja `caja` |
| Fondos públicos | Calendario de convocatorias; postular cuesta horas; rendir mal cuesta `credibilidad` |
| Plataformas | Cambios en el pago por reproducción o en los algoritmos |

---

## 11. Stack y estructura

- TypeScript ejecutado con Node (el computador tiene **v26.8.2**) sin compilar; sin `enum` ni propiedades de parámetro. vitest, zod, `node:sqlite` (datos reales y partidas en bases separadas).
- `motor/` sin DOM, red ni reloj; PRNG con semilla.
- Una consola por sistema (`npm run motor`, …) que también acepta órdenes por la entrada estándar. Después, PWA con Capacitor para iOS.
- Python para descargas (el computador tiene 3.9.6; propongo 3.12 en H3).

```
entrar-a-la-musica/
  config/     perfil.json, reglas.json, esquemas zod
  motor/      rondas, d100, rachas, red de seguridad
  sim/        simulador de balance
  datos/      CSV → sqlite; real y ficticio separados; importador del EP-133
  descarga/   Python (H3)
  mundo/ escritorio/ personas/ habilidades/ finanzas/ salud/ prestigio/ progreso/ cronica/ partida/
  consola/
```

---

## 12. Hitos

| Hito | Contenido | Terminado cuando |
|---|---|---|
| **H1** | `motor/` + `sim/` + `config/` + consola mínima | Un test por regla de §8; misma semilla y mismas jugadas = misma partida; el simulador da la tasa de Game Over en suave por política |
| H2 | `datos/`: sqlite, CSV, importador del EP-133, perfil real, nombres excluidos | Conteos del EP-133 verificados contra tu carpeta (581; 313/268; 9 géneros; 29 roles) |
| H3 | `descarga/` responsable | Términos de cada fuente leídos y anotados en `DISENO_DESCARGA.md` |
| H4 | `finanzas/` + `habilidades/` + `salud/` | Tu mes real cuadra en pesos; curva de aprendizaje y efectos de hábitos con fuente |
| H5 | `mundo/` + `escritorio/` | Lanzamientos y conciertos calibrados contra la referencia real |
| Después | personas, equipo, infraestructura, prestigio, gráficos, crónica | Cada uno con su `DISENO_<TEMA>.md` aprobado |

---

## 13. Pendiente

**Bloquean H1:**
1. Medida de "vivir de la música" (§3).
2. Cuántos pesos vale 1 punto de inversión personal (§8).

**Bloquean H4:**
3. Sueldo líquido o bruto, arriendo, ahorros y otros gastos fijos.
4. Cuota mensual, tasa y plazo de la deuda.

**Pueden esperar:**
5. Puente con la vida real: ¿lo quieres desde el principio (desde H4, con las habilidades) o más adelante? ¿Y cuánto pesa una hora real frente a una hora del juego?
6. Si los demos (french touch, recoil, pads) entran como "estilos en exploración".
7. Nombre del juego.

---

## 14. Estado del H1 (2026-12-03)

**Hecho:** `motor/` (azar con semilla, reglas, partida), `config/` (reglas y perfil validados con zod), `datos/` (catálogo provisional de 14 situaciones, recuperación y apoyo), `sim/` y `consola/`. Hay 57 tests en verde y `tsc` sin errores.

- **La persona se define primero.** `npm run motor -- --nueva` pregunta edad, profesión, contrato, ingreso, deuda, ahorros, vivienda, horas, energía, conocimiento musical por habilidad, estilos, referentes, instrumentos y publicaciones. Los colaboradores se guardan solo con su rol, nunca con su nombre real. De ahí salen los valores iniciales; tu perfil queda como ejemplo en `config/perfiles/<alias>.local.json` (fuera de git); el repo trae `config/perfiles/ejemplo.json` con cifras inventadas.
- **Escenarios según la etapa:** al partir desconocido aparecen micrófonos abiertos, mostrar un tema, subir una maqueta y el aniversario del instituto. El bar en Punta Arenas pide reputación 2 o más; la radio, 1 o más.
- **Probabilidad honesta:** como 1–10 siempre es éxito grande y 91–100 siempre es fracaso grande, la probabilidad real va de 10% a 90%. El umbral se limita a ese rango, así lo que ves es lo que hay.

**Reglas alineadas con tu partida a mano ("Denavi: Life", R1–R15):**
- Éxito grande: motivación +2 (antes +1).
- Pausa: motivación +1 (antes salud +1).
- Blanco del riesgo: 50% caja, 50% salud (antes repartido entre cinco variables).
- Inversión: no puede dejar la caja en 0, contando el costo de la opción.

**Simulación** (2.000 partidas por política, 10 años, suave, catálogo provisional; sin referencia real todavía):

| Política | Game Over en 10 años | Sigue en juego al año 5 |
|---|---|---|
| Valor esperado | 6,9% | 98,6% |
| Cuidadosa | 5,1% | 99,5% |
| Segura (siempre lo más probable) | 66,3% | 81,4% |
| Al azar | 80,5% | 68,6% |
| Ambiciosa (todo a la carrera, invierte todo) | 100% | 1,9% |

Lectura: jugar con cuidado sobrevive y apostar todo quiebra, como debería ser. **El problema** es que la carrera casi no avanza: la reputación promedio queda entre 0 y 3 después de 10 años. El catálogo provisional no tiene una escalera de carrera, y la meta depende de las finanzas (H4).

**Pendientes que salen de tu partida a mano (para H4 y después):**
1. **Renovación anual del contrato** con su propio dado (base ~90%, modificada por energía y desempeño).
2. **Habilidades por horas:** subir del nivel n al n+1 cuesta ~30×n horas; −30% con profesor; el doble sin método; ~20 horas por trimestre.
3. **Convocatorias con ventana** (Fondo de la Música): eventos con fecha que el motor recuerda, para no perder tres años seguidos.
4. **Reputación crítica o no:** en tu partida tenía red de seguridad (gastaste sus dos rescates en R2–R3). Aquí no es crítica. [DECIDIR]
5. **Variables de tu partida que faltan:** sonido, voz y letra, catálogo, audiencia y horas útiles.
6. **Anclas reales que usaste** (86,8% de los artistas chilenos gana bajo el sueldo mínimo; música grabada en Chile 2025: US$119,8 M; umbral de 1.000 streams en Spotify; US$0,003–0,005 por stream): entran como `sin_verificar` hasta tener la fuente.
7. **Libro de pesos:** ingreso, gastos básicos, cuota y arriendo vienen del perfil de cada jugador (el perfil real no se sube al repo).
8. **Retomar "Denavi: Life" desde la ronda 16** importando el snapshot, con las rondas 1–14 marcadas como "desconocido".

---

## 15. Narrativa implementada (2026-12-03)

Implementa lo aprobado en `DISENO_VARIABLES_Y_NARRATIVA.md`, salvo la parte económica y las horas (H4). Hay 76 tests en verde.

- **Calendario real:** la ronda 1 es dic 2026 – feb 2027 y la ronda 16 es sep–nov 2030, como en la partida a mano.
- **Renovación anual** al cierre de la ronda que termina en noviembre, solo con contrato a plazo fijo. Es un d100 propio: base 90, más 2 por cada nivel de trabajo sobre 5 y 1 por cada nivel de salud sobre 5. Si no te renuevan: trabajo −5, caja −2, y la ronda siguiente trae la opción de buscar trabajo.
- **Hitos:** 16 en total. Unos los marca una opción (al elegirla o solo si sale bien) y otros se cumplen solos al llegar a una cantidad (10, 100 o 1.000 oyentes; 5 canciones publicadas). **La reputación sube solo con hitos**, +1 cada uno, una sola vez; el catálogo ya no da reputación directa. Lo que el perfil trae al empezar cuenta como hito, pero no suma reputación.
- **Etapas:** se pasa con 3 hitos de la etapa actual. Las situaciones piden etapa mínima y máxima, y pueden tener una ventana de meses (para convocatorias).
- **Cantidades:** oyentes, canciones publicadas y canciones terminadas sin publicar.
- **Finales:** Game Over con nombre (Quiebre, El cuerpo dijo basta, Quemado, Sin red) y cierre voluntario ("Músico de fin de semana" si la motivación y la salud son 5 o más). El epílogo sale solo del registro, sin inventar nada.

**Simulación** (1.000 partidas por política, 10 años): las políticas prudentes **nunca salen de Maquetas**. Para ellas, las opciones de carrera cuestan salud y no compensan; las partidas al azar llegan a "Escena local" en un 48%. Además, la renovación anual (~10% de no renovar) volvió al trabajo la causa principal del Game Over en las políticas prudentes (≈26–29% en 10 años). Las dos cosas son tareas de balance del catálogo y de las finanzas (H4 y H5), no del motor.

---

## 16. H4: finanzas y horas (2026-12-03)

Implementa `DISENO_FINANZAS_Y_HORAS.md` (aprobado). 122 tests.

- **Pesos:** el libro liquida cada trimestre el sueldo, el arriendo, los gastos, las cuotas (sistema francés, con la tasa del perfil, calculada desde las cuotas restantes o una tasa de juego `sin_verificar`) y el interés del sobregiro. Al pagar la última cuota se marca el hito "Libre de la deuda".
- **Caja derivada:** meses de colchón más el flujo del trimestre. Calibración con la partida a mano (snapshot v2: colchón de ~21 M = caja 10): se agregó un tramo, de 12 a 24 meses = 8 y más de 24 = 9, más el flujo. Pasar el límite del sobregiro es caja 0; si la cuerda rescata, el exceso pasa a un crédito de emergencia.
- **Trabajo:** si no te renuevan, el sueldo se corta y hay cesantía por 2 rondas; cada ronda puedes buscar trabajo. La jornada es parte del plan: media jornada (mitad del sueldo y de las horas, trabajo −1) o renuncia.
- **Horas:** plan semanal (práctica por habilidad, producción, difusión, vínculos y hábitos); se cambia con `h` en la consola. Si el descanso no alcanza, baja la salud, y si te pasas de tus horas libres, salen del sueño.
- **Habilidades** con decimales y la curva de 30 × n horas (pinta ×2, profesor ×0,7, que cuesta clases); se aprende haciendo y el olvido es lento.
- **Hábitos:** 3 o más durante 2 rondas dan salud +1; con 1 o ninguno, −1; abandonar uno, −1; en invierno, moverse importa.
- **Sonido y voz** derivadas; streaming e ingresos y gastos musicales; meta y hitos de ingreso calculados.
- **Edad** por calendario y **dirección musical** en el estado (base; propuesta en `DISENO_DIRECCION_MUSICAL.md`).

**Simulación** (300 partidas por política, 10 años, perfil de ejemplo con cifras inventadas):
- Jugar con cuidado ahorra: el saldo final promedio es de 25 a 28 M y la deuda queda casi pagada, en línea con la partida a mano.
- **Media jornada al año 2 quiebra en el 96% de los casos y renunciar en el 69%:** con un sueldo de 1 M y un gasto de 850 mil, la mitad del sueldo no alcanza y la música todavía no paga.
- **"Diez horas" sube la habilidad media de 2,6 a 4,9** y termina unas 48 canciones, sin más Game Over que la política cuidadosa.
- **El ingreso musical es casi cero en todas las políticas**: el catálogo provisional no tiene opciones que paguen. Nadie llega a la meta. La escalera de situaciones (con cachés, fondos y clases que paguen) es lo que falta. No hay ninguna canción publicada nueva: falta la mecánica de publicar.

---

## 17. Dirección musical (2026-12-03)

Implementa `DISENO_DIRECCION_MUSICAL.md` (aprobado). 139 tests.

- **Afinidad por estilo:**
  - Producir: +0,5 por canción terminada en el estilo del plan.
  - Escuchar con atención: +0,25 cada 10 horas; además enseña teoría.
  - Opciones con estilo: +0,25.
  - Olvido: −0,25 por ronda después de 4 rondas sin tocar el estilo, sin bajar de 1.
- **Estilos nuevos:** entran en exploración y pasan a ser tuyos al llegar a 5.
- **Identidad** (clara, versátil o en búsqueda): da +3 a las opciones del estilo principal o a las opciones versátiles. La afinidad modifica la probabilidad de las opciones con estilo en (afinidad − 5) × 1.
- **Edad:** las situaciones pueden tener `edadMin` y `edadMax`; el epílogo elige la pregunta según la edad.
- **Relato:** cada diciembre, una línea sobre tu año musical; el epílogo cuenta de dónde partiste y dónde terminas, con los cambios de estilo principal.

**Simulación** (200 partidas por política, 10 años):
- Las políticas que solo producen su estilo principal terminan el 100% con **dirección clara**: el principal sube a 10 y lo demás se olvida hasta 1.
- **"Explorar"** (producir y escuchar un estilo nuevo) cambia de estilo principal en el 97,5% de las partidas.
- **Ser versátil cuesta un esfuerzo deliberado**, que es lo que se buscaba. Si se siente muy duro, el olvido (−0,25) es el parámetro a ajustar.
- El catálogo provisional todavía no tiene opciones con estilo: el bono de identidad recién va a pesar con la escalera de situaciones.

## 18. Escalera (2026-12-03)

Implementa `DISENO_ESCALERA.md` (aprobado). 161 tests.

- **Mecánicas** (`motor/carrera.ts`): publicar desde el plan, sin dado; oyentes que bajan tras 2 rondas sin publicar; fuentes de ingreso con pesos, horas y duración, que se pierden si no das abasto o con un imprevisto; resultados diferidos con la probabilidad congelada; el Fondo de la Música con fórmula, ventana mayo–junio, convenio con hitos, prórroga y penalización; la playlist "Sur Sintético" con su fórmula.
- **Catálogo:** `datos/situaciones/escalera.json` (17 situaciones de las etapas 0 a 4, más una para 50 años o más) se une con el provisional. El Fondo del provisional pasó a la ventana y la fórmula. El id `pausa` queda reservado.
- **Consola:** fuentes, pendientes con fecha, convenio, aviso de oyentes que bajan y qué abre cada opción. En `h`: cuántas canciones publicas y qué fuentes sueltas.
- **Simulador:** todas las políticas publican lo que terminan; el valor esperado cuenta los pesos (una fuente vale hasta un año de pago si te alcanzan las horas); la cuidadosa cumple los hitos del convenio.
- **Calibración:** Escena local pide 4 de sus 5 hitos (antes 3), porque publicar 5 canciones y llegar a 100 oyentes ya salían solos.

**Simulación (500 partidas por política, 10 años, perfil de ejemplo):**

| Política | Game Over | ≥ Escena local al año 3 | ≥ Circuito al año 10 | Fondo ganado | Música / gasto, último año | Neto música, 10 años |
|---|---|---|---|---|---|---|
| cuidadosa | 15,0% | 61,2% | 42,0% | 21,8% | 8,3% | $2,8 M |
| diez_horas | 19,4% | 62,8% | 42,8% | 29,0% | 10,0% | $3,5 M |
| media_jornada | 96,2% | 42,4% | 3,6% | 4,6% | 0,6% | $0,05 M |
| explorar | 16,6% | 55,6% | 43,6% | 32,8% | 8,9% | $3,1 M |

**Frente a las metas de §1 de la propuesta:**
- ✅ "Vivir de la música" es raro: 0% en todas las políticas (meta < 5%).
- ✅ La media jornada al año 2 quiebra si la música no paga (96%).
- ✅ Diez horas llega a Escena local en 3 años en el 63% de los casos (meta ~50%).
- ❌ **Circuito emergente a 10 años:** 43% con diez horas (meta ~20%), y la cuidadosa llega casi igual (42%), cuando debía quedarse en Escena local. Causa: los hitos de etapa salen de las opciones del catálogo, y la cuidadosa los persigue; las horas casi no los mueven. Ver la pregunta abierta abajo.
- La música ya paga algo: ~$3 M netos en 10 años, entre 8% y 10% del gasto en el último año.
- El Game Over alto de "segura" (73%) viene de antes: es igual con y sin la escalera.

**Pregunta abierta para el dueño:** cómo hacer que las horas pesen en la carrera. Opciones: que los hitos de Escena local y Circuito pidan cantidades que dependen de las horas (oyentes, canciones), o que las situaciones grandes pidan habilidad mínima en sus condiciones.

## 19. Relaciones y crecimiento personal (2026-12-03)

Implementa `DISENO_RELACIONES.md` (aprobado, 6 decisiones). 190 tests.

- **Motor** (`motor/vinculos.ts`): personas con vínculo, confianza, estado (abierto, en pausa, cerrado) e historia. Cuidar desde el plan (`cuidar`, hasta 3 personas, 2 h a la semana cada una: +0,5). Olvido con piso de la mitad de la confianza; pausa tras 8 trimestres de silencio; confianza +1 por año con el vínculo en 6 o más. Peleas con un fracaso grande, conversación difícil, ruptura si la evitas 2 trimestres, reparación una vez al año. Opciones de cuidado (conversación, reparación, retomar, visita, cena de gratitud) que ocupan la jugada. Apoyo con nombre (`textoPersona` en `datos/redes.json`). Diario de crecimiento: resiliencia (cada 3 entradas, el fracaso grande quita 1 de motivación menos), canciones con afinidad doble el trimestre en que procesas una ruptura o reparación, "Tu año en la vida" cada diciembre y el epílogo.
- **"Vínculos" es derivada** del promedio de tus 3 vínculos abiertos más altos. Sin personas en el perfil, todo sigue como antes.
- **Catálogo:** `persona.id` en las situaciones de Ignacio, Matías y tu amigo de Concepción; la playlist pide a Ignacio con vínculo 4 o más. Un efecto sobre "vínculos" sin persona: lo bueno va a quien cuidas con el vínculo más bajo; lo malo, a tu persona más cercana.
- **Perfil de ejemplo:** 4 personas inventadas. La consola pregunta tu gente al crear la persona, la muestra cada ronda y te deja elegir a quién cuidas en `h`.
- **Pendiente:** los vínculos de la R53 entran con el importador del snapshot (MAPA, punto 3), solo en el archivo local.
- **Bug corregido en el simulador:** la política cuidadosa tomaba cualquier opción fuera de la situación como recuperación; con las opciones de cuidado, elegía visitas en vez de buscar trabajo (renunciar subía a 98% de Game Over).

**Simulación (500 partidas por política, 10 años):**

| Política | Game Over | GO por motivación o salud | ≥ Circuito al año 10 | Rupturas | Diario | Cercanas al final |
|---|---|---|---|---|---|---|
| cuidadosa (6 h para 3 personas) | 15,4% | 1,8% | 41,0% | 0,19 | 1,7 | 2,9 |
| cuida_su_gente (además conversa, repara, retoma y agradece) | 21,0% | 1,4% | 28,6% | 0,00 | 1,8 | 3,0 |
| no_cuida (0 h, nunca cuida) | 20,8% | 1,0% | 41,6% | 0,20 | 1,3 | 0,0 |

**Frente a la meta (§9.6 de la propuesta):**
- ✅ **Cuidar con horas** baja el Game Over (15,4% contra 20,8%) con la misma carrera (41,0% contra 41,6% en Circuito).
- 🟡 **Elegir las opciones de cuidado** evita las rupturas (0 contra 0,2 por partida), pero cuesta jugadas: 13 puntos menos de Circuito. Es el costo de oportunidad que pide la decisión 5.
- ❌ El Game Over por motivación o salud no baja (1–2% en las tres). Las relaciones casi no tocan la salud: solo el apoyo, la cena y la resiliencia. Pregunta abierta: que las horas con tu gente cuenten en parte como descanso.

## 20. Descanso compartido, red que sostiene y soledad (2026-12-03)

Implementa `DISENO_DESCANSO_COMPARTIDO.md` (aprobado, 4 decisiones). 195 tests.

- **A.** Las horas con quienes cuidas (vínculo 5 o más, sin pelea pendiente) cuentan la mitad como descanso. La consola lo muestra: "descanso 39 h (3 h con tu gente)".
- **B.** Con 2 o más cercanas (vínculo 7 o más), un imprevisto de salud se evita con un dado de 30% + 10% por cercana sobre 2 (tope 60%), registrado como tirada `red` con quién te cuidó. Recuperar salud o motivación suma +3% por cercana, hasta +9%.
- **C.** Sin ninguna cercana: aviso a los 3 trimestres y motivación −1 cada 4.

**Simulación (500 partidas por política, 10 años):**

| Política | Game Over | GO por motivación o salud | ≥ Circuito al año 10 |
|---|---|---|---|
| cuidadosa (6 h para 3 personas) | 16,0% | 1,2% | 36,8% |
| cuida_su_gente | 20,8% | 1,0% | 31,6% |
| no_cuida | 25,8% | **9,8%** | 35,6% |

**Frente a la meta (§5.4):**
- ✅ Quienes cuidan pierden por motivación o salud 1,0–1,2% de las partidas, contra 9,8% de quien no cuida (antes de esta parte: 1,8% contra 1,0%). "No cuida" pasa a perder sobre todo por motivación (38% de sus Game Over).
- ✅ **Sin pérdida de carrera:** con las mismas semillas, la cuidadosa llega a Circuito en 37,8% con las tres partes y 36,8% sin ninguna. El 41% de §19 era de otra tanda de semillas: la diferencia entre tandas de 500 partidas ronda los 4 puntos.

## 21. Importador de la partida a mano (2026-12-03)

Propuesta aprobada: `DISENO_IMPORTADOR.md` (v0.2, las 7 decisiones). Código: `motor/importar.ts`.

- **Snapshot:** un JSON validado con zod (`zSnapshot`) con el estado al cierre de una ronda: variables, pesos, deudas, habilidades, cantidades, hitos con su ronda, rescates usados, fuentes, estilos, personas con nota, hilos abiertos como notas, historial (tramos desconocidos, tiradas, renovaciones, eventos) y la lista de lo **sin verificar**. Debe declararse `"ficticio": true`. El del dueño vive solo en `partidas/*.snapshot.local.json`, que git ignora.
- **`importarPartida(perfil, snapshot, semilla, mundo)`** arma la ronda siguiente sobre el perfil (edad, equipo y colaboradores salen de ahí); las personas vienen del snapshot, no del perfil. La etapa se recalcula con los hitos y los umbrales. La historia conocida entra como eventos (`tipo: 'historia'`), y las renovaciones como `renovacion` en la ronda en que se tiraron, para que el epílogo las cuente.
- **Repetible:** snapshot + semilla + jugadas = la misma partida (`reconstruirImportada`, con test).
- **Consola:** `npm run motor -- --importar partidas/<nombre>.snapshot.local.json`. Antes de jugar muestra lo sin verificar y los hilos abiertos. La partida guardada anota la ruta del snapshot.
- **Tests:** 9, con un snapshot inventado (`test/datos/snapshot_inventado.json`).

**Hallazgo al cargar la R85:** la partida entra en **Media jornada** (los hitos de la partida a mano cumplen Maquetas, Escena local y Circuito). Lo único que falta para la última etapa es el ingreso musical, que la partida a mano nunca modeló: con 15.000 oyentes y sin fuentes pagadas, la música no cubre el gasto. Es coherente con la adenda v3 (§6.2: el dinero estaba topado mientras el colchón bajaba).

## 22. Ajustes de reglas: gran éxito, gran fracaso y tope (2026-12-03)

Propuesta aprobada: `DISENO_AJUSTES_REGLAS.md` (las 5 decisiones, más la calibración de su §7). Es el punto 2 del orden de la adenda v3.

- **Gran éxito:** lo bueno del éxito se duplica (efectos positivos e ingreso, no los costos), motivación +2 y, en una opción de carrera, reputación +2 (`esDeCarrera`). Si la opción trae su propio éxito grande, manda ese.
- **Gran fracaso:** motivación −2, reputación −1 y credibilidad −1, más los efectos de la opción.
- **Impulso:** lo que la motivación sube sobre 10 se guarda (tope 3) y se gasta primero cuando baja. La consola lo muestra junto a la motivación.
- **Olvido de la escena:** 8 trimestres sin publicar, reputación −1, y otra cada 4; piso 3; aviso un trimestre antes.
- 215 tests (11 nuevos en `test/ajustes.test.ts`).

**Hallazgo:** la credibilidad −1 del gran fracaso era el freno escondido de la carrera. Sin ella, la cuidadosa llegaba a Circuito en 57% (contra 37%). La tabla está en `DISENO_AJUSTES_REGLAS.md` §7.

## 23. Personas con iniciativa (2026-12-04)

Propuesta aprobada: `DISENO_PERSONAS_INICIATIVA.md` (las 6 decisiones, más la calibración de su §9). Es el punto 3 del orden de la adenda v3.

- **Te escriben primero:** una persona por trimestre como máximo (abierta, vínculo 5+, 2 trimestres sin verte; 15% + 5% por punto sobre 5, tope 40%). Responder cuesta 2 horas y lleva +10. Tras 2 mensajes sin respuesta deja de escribirte hasta que la busques. La tirada usa el azar de la partida (tipo `iniciativa`).
- **Postergaciones:** solo cuando alguien te esperaba (te escribió, conversación pendiente, invitación pendiente). −5 por vez a las opciones con esa persona (tope −20) y vínculo −1 cada 3. Al ir, el contador vuelve a 0.
- **Invitación pendiente:** trae la cena con Lorena al motor; se ofrece hasta que vayas.
- **Posturas:** la conversación difícil y la reparación vienen sin justificarte (+15) o explicando tus razones (−15; si falla, la pelea sigue o la reparación espera el doble).
- **Patrones:** evitación productiva y "corregir o controlar" en "Tu año en la vida" y en el epílogo; romper el patrón deja una entrada en el diario.
- **Gente nueva:** quien aparece en una situación y te va bien entra a tu red (vínculo 3, tope 20). El catálogo marca las instituciones (`institucion: true`), que no entran.
- **Calibración (confirmada por el dueño):** con vínculo bajo 5, un gran fracaso enfría la relación en vez de ser pelea (sin esto, las peleas se multiplicaban por seis).
- 238 tests (`test/iniciativa.test.ts`).

## 24. Convocatorias con requisitos (2026-12-04)

Propuesta aprobada: `DISENO_CONVOCATORIAS.md` (las 5 decisiones, más la calibración de su §9). Es el punto 4 del orden de la adenda v3.

- **El Fondo de la Música y el concurso de talleres del instituto ya no salen en el sorteo.** Son convocatorias con calendario: el anuncio llega un trimestre antes, después viene la ventana y al final el cierre. Reemplazan a `fondo_musica` y `taller_instituto`.
- **La carta de respaldo:**
  - Es obligatoria. Se la pides a alguien con vínculo 3 o más: 50% + 5% por punto de vínculo + su confianza.
  - Si cuidas en tu semana a alguien que puede dártela, llega sola al cierre, con el mismo dado.
  - Si sale mal, no hay pelea.
  - Postular sin la carta es inadmisible: gastas las horas y no hay dado.
- **La ventana complementaria:** si la ventana se cierra sin postular, hay 30% de que se abra una más, de un solo trimestre.
- **La fórmula del instituto:** 50% + 3% por punto de reputación sobre 6 + 5% si la carta es de un aliado (vínculo 7 o más). El taller empieza en marzo.
- **Postular con margen suma +5.** Tus patrones con las convocatorias (empezar por lo incómodo, dejar la ventana a medio camino, avisar a tiempo) aparecen en "Tu año en la vida", en el diario y en el epílogo.
- **Lo que dejaste pasar:** ventanas cerradas y ofertas de personas, con su probabilidad y su valor esperado. Las ofertas de personas no vuelven en 4 trimestres.
- **Calibración:**
  - La cuidadosa llega a Circuito 44,4% de las veces (antes 39,8%), y su Game Over pasa de 14,4% a 15,4%.
  - Postula al Fondo 2,7 veces en 10 años (antes 0,6). La meta era 3, pero ese es el techo con los requisitos de entrada.
- 262 tests (`test/convocatorias.test.ts`).

## 25. Tus gustos desde DenaviLab (2026-12-04)

Decidido por el dueño: `DISENO_GUSTOS.md`. El juego queda conectado con el taller DenaviLab del mismo repo mediante los `.denavi` que descargas.
- La consola los lee de tus carpetas (por defecto `~/Downloads`) al empezar y antes de cada jugada.
- Solo toma la música: género, banda, tempo, modo y ánimo; nunca la letra.
- Cada maqueta nueva sube la afinidad de su género (+0,25, hasta 7). Las situaciones de los estilos que más usas salen más, y la consola te muestra tu perfil y te sugiere qué escuchar.
- Las maquetas viajan en la jugada, así que la partida sigue siendo determinista. Sin maquetas, todo queda igual.
- 271 tests (`test/gustos.test.ts`).

## 26. El acto de crear y aprender música (2026-12-05)

Aprobado por el dueño: `DISENO_CREAR.md` (detalle y calibración en su §10). Inspirado en Rick Rubin, *El acto de crear* (Diana, 2023), con solo paráfrasis citadas por área y página, y en otra literatura listada en la Biblioteca.
- **Azar por subsistema** y comparación pareada (`npm run comparar`): las mecánicas nuevas no corren las tiradas del resto.
- **Parte A:** la canción con fases (experimentación, construcción, finalización), la vasija de semillas, el loop atascado, el cajón y el rasgo experimentador o finalizador. La energía de la canción mueve sus oyentes.
- **Parte D:** el Cuaderno de Rubin (78 áreas) con una reflexión cada diciembre, y la Biblioteca del músico (`b` en la consola).
- **Parte B:** la resistencia (pérdida media de 6–7% de las horas de producción), las dos dudas, un mazo propio de 40 cartas con técnicas reales, desconectar (`plan.para`) y la pausa que destraba.
- **Parte C:** 63 desafíos con repetición espaciada e intercalado (+2 a la tirada si aciertas), la grilla de 16 pasos, 17 fichas de género y 14 tareas reales con autoreporte. El contenido espera la revisión del dueño como curriculista.
- 320 tests.

## 27. Tu setup: tener y usar, comprar y vender (2026-12-05)

Aprobado por el dueño: `DISENO_SETUP.md` (implementación y calibración en su §7).
- **Capacidades en vez de marcas:** el juego mira qué puedes hacer con tu equipo (samplear, secuenciar, sintetizar, teclas, cuerdas, grabar, mezclar, monitorear, en vivo). Los textos nombran tu equipo; lo que pide algo que no usas, lo pides prestado.
- **Tener no es usar:** cada trimestre eliges qué equipos usas; las horas de producción se reparten entre ellos y suben su dominio (foco contra amplitud).
- **Comprar y vender** desde la consola (`e`), con luna de miel, curva de aprendizaje, patrón de compras y averías. Precios de juego `sin_verificar` hasta tener fuente.
- **Fichas técnicas** con fuente, fecha y estado (`datos/equipos/fichas.json`); los manuales se enlazan, no se copian.
- **Habilidad nueva:** cuerdas.

## 28. Horas que pesan (2026-12-06)

Propuesta y calibración en `DISENO_HORAS_QUE_PESAN.md`. Nace del fun review (`reports/Fun review Denavi Life.md`):
el plan semanal era decorativo porque políticas distintas terminaban igual. Cinco reglas: la habilidad pesa 4 por
nivel, toda opción declara su oficio, cada etapa pide un mínimo de oficio, fallar preparado no quita credibilidad,
y el plan muestra lo que va a mover. La separación entre `cuidadosa` y `diez_horas` pasó de 3 a 9 puntos en Circuito.
