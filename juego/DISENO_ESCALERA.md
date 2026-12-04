# DISENO_ESCALERA.md — Propuesta

Versión 0.1 · 2026-12-03 · **Aprobada el 2026-12-03** (las 6 decisiones de §6). Resuelve lo que mostraron los simuladores: **la música no paga nada, nadie publica y la carrera no sale de Maquetas**. La propuesta tiene dos partes: cuatro mecánicas chicas que faltan (§2) y un catálogo con escalera por etapa (§3). Las marcas **[DECIDIR]** están reunidas en §6.

Todas las personas son ficticias. Los precios, cachés y montos son **valores de juego `sin_verificar`** hasta que H3 traiga fuentes; la consola lo indica.

---

## 1. Metas de calibración (lo que el simulador debe mostrar)

| Política | Meta en 10 años |
|---|---|
| Cuidadosa (sin cambiar su semana) | Se queda en Maquetas o llega a Escena local. Es un hobby sano |
| Diez horas | ~50% llega a Escena local en 3 años; ~20% a Circuito emergente en 10 |
| Media jornada al año 2 | Quiebra mucho **si** la música todavía no paga (como hoy). Si ya llegaste al 50% de tu gasto, es viable |
| Cualquiera | "Vivir de la música" es raro: menos del 5%. Coherente con el dato de tu partida a mano (86,8% gana bajo el mínimo, `sin_verificar`) |

---

## 2. Mecánicas que faltan

### 2.1 Publicar

- **En tu semana** (`h`) eliges cuántas canciones terminadas publicas este trimestre (de 0 a 3).
- **Publicar cuesta** 2 horas por canción y la distribución digital (valor de juego: $25.000 al año, `sin_verificar`).
- **Cada canción publicada trae oyentes nuevos:** 3 × (1 + sonido/10 + difusión/10). Una opción de playlist o de radio lo multiplica.
- Con 5 canciones publicadas se cumple el hito de siempre. **Publicar seguido** (al menos una por semestre) evita la caída de oyentes (§2.2).

### 2.2 Oyentes que suben y bajan

- **Sin publicar nada en 2 rondas, los oyentes bajan 10% por ronda**, con un piso del 30% del máximo que tuviste. La gente se olvida, pero no toda.
- **Tocar en vivo y la difusión** siguen sumando como hoy.

### 2.3 Ingresos que se repiten

- Algunas opciones abren una **fuente de ingreso**: alumnos particulares, un ciclo mensual en un bar, una residencia como DJ, producir para otros.
- **Cada fuente tiene** pesos al mes, horas a la semana y una duración en rondas (o sin fin hasta que la sueltes).
- **Mientras dura**, entra al libro como ingreso musical y sus horas entran a tu semana. Si te pasas de horas, la salud lo paga como ya está definido.
- Una fuente se puede **perder**: si dejas de cumplir, o con un evento de riesgo.
- **Así se puede llegar a "vivir de la música"**: sumando varias fuentes chicas, que es como pasa en la vida real.

### 2.4 Resultados que llegan después

- Algunas opciones no se resuelven en el trimestre: **postular a un fondo** se tira 2 rondas después; un **lanzamiento con sello**, una ronda después.
- El juego **te lo recuerda**: "Lo que postulaste en marzo se resuelve ahora".
- Las **convocatorias tienen ventana de meses**: el Fondo de la Música (ficticio) abre una vez al año (meses por verificar; propongo mayo–junio como valor de juego). Si la dejas pasar, el juego te avisa.

### 2.5 El Fondo y la playlist, con las reglas de tu partida (prompt "Denavi: Life" §5)

- **Fondo de la Música** (ficticio):
  - Probabilidad = 30% + 3% por punto de catálogo sobre 5 + 2% por punto de contactos sobre 4. Se calcula **al postular**.
  - Si te lo ganas, firmas un **convenio con hitos**. Cada hito es una situación con plazo, y tienes **una prórroga**.
  - Si incumples: cierre del convenio, **reintegro** de lo no ejecutado y **−10% en postulaciones futuras**.
  - Un hito vencido cuesta reputación −1.
- **Playlist "Sur Sintético"** (Ignacio, ficticio): 40% + 3% por punto de audiencia sobre 4 + 3% por punto de catálogo sobre 6.
- **"Catálogo" y "audiencia" de tu partida eran escalas de 0 a 10.** Aquí son cantidades reales, así que se traducen a puntos por tramos (por ejemplo, audiencia: 10 oyentes = 2, 100 = 4, 1.000 = 6, 10.000 = 8; catálogo: canciones publicadas / 3, con tope 10). Es una decisión de §6.

---

## 3. La escalera (catálogo nuevo, unas 30 situaciones)

El catálogo provisional queda como base de Maquetas. Se agregan unas **16 situaciones nuevas** y se ajustan las actuales para que paguen y declaren su estilo. Ejemplos por etapa (nombres ficticios, montos de juego):

| Etapa | Situación | Qué abre |
|---|---|---|
| 0 Maquetas | Un productor de Punta Arenas escucha tu maqueta y te da una opinión honesta | Hito "crítica externa"; sube producción |
| 0 | Buscas una voz para tus temas: alguien del coro del instituto | Hito "colaborador"; sube voz |
| 0 | Un amigo te pide música para el video de su emprendimiento ($40.000) | Primer ingreso; versátil |
| 1 Escena local | Un bar de Punta Arenas te ofrece tocar un viernes ($60.000 + pasajes de ferry) | Primer concierto pagado; ferry y clima |
| 1 | Te piden clases particulares de producción (2 alumnos, $50.000 al mes cada uno, 3 h a la semana) | **Fuente de ingreso** |
| 1 | Un ciclo mensual de música electrónica busca residentes | **Fuente de ingreso** (estilo) |
| 1 | Festival de verano en la región (enero y febrero) | Fecha grande local |
| 1 | Convocatoria al Fondo de la Música (ventana anual) | **Resultado diferido** → fondo ganado |
| 2 Circuito emergente | Una fecha en Concepción con tu amigo (pasajes ~$250.000) | Hito "fuera de la región"; vínculos |
| 2 | Un micro sello de Santiago quiere editar un EP | **Resultado diferido** → lanzamiento con sello |
| 2 | Una playlist editorial considera tu tema | Multiplica los oyentes de la publicación |
| 2 | Encargo: música para un documental regional ($400.000) | Ingreso grande; versátil |
| 3 Media jornada | El instituto te ofrece un taller de producción por semestre | **Fuente de ingreso** estable; usa tu trabajo |
| 3 | Gira corta por el sur (5 fechas) | Ingreso y salud; pide edad máxima para trasnochar |
| 3 | Productora te encarga beats para otros artistas | **Fuente de ingreso**; versátil |
| 4 Vivir de la música | Contrato editorial / sincronización de un tema | Ingreso grande ocasional |
| 4 | Agotamiento: llevas un año sin parar | Cuidar la salud o perder fuentes |
| Cualquiera, 50+ años | Te piden ser mentor en un programa para jóvenes | Ingreso y motivación; dirección musical |

Cada situación nueva declara su **etapa**, su **estilo** (si corresponde), si es **versátil**, la **edad** (si corresponde) y sus **pesos y horas**.

---

## 4. Lo que cambia en el motor

- **Plan:** `publicar` (cantidad del trimestre).
- **Estado:**
  - `fuentes` (ingresos que se repiten);
  - `pendientes` (resultados diferidos);
  - `oyentesMax` y la última ronda en que publicaste.
- **Opciones del catálogo:** `fuente` (abre una fuente de ingreso), `diferido` (se resuelve más tarde) y `multiplicaOyentes`.
- **Consola:** tus fuentes de ingreso y lo pendiente, con su fecha.
- **Simulador:** las políticas publican lo que terminan.
- **Tests:** uno por regla.

---

## 5. Orden de implementación

1. Publicar, y oyentes que suben y bajan.
2. Fuentes de ingreso.
3. Resultados diferidos y ventanas.
4. Catálogo por etapas, ajustando los montos con el simulador hasta cumplir las metas de §1.

Un commit por parte.

---

## 6. Decisiones (para aprobar)

1. **Publicar va en el plan, sin dado.** Publicar es decisión tuya; lo incierto es cuántos te escuchan. *Recomiendo sí.*
2. **Oyentes: −10% por ronda tras 2 rondas sin publicar, con piso del 30% del máximo.** *Recomiendo sí.*
3. **Fuentes de ingreso con horas y duración**, que se pueden perder. *Recomiendo sí:* es el camino realista a vivir de la música.
4. **Fondo de la Música (ficticio) con ventana mayo–junio y resultado 2 rondas después**, con montos de juego `sin_verificar` (como referencia, tu partida a mano usó $6 M). *Recomiendo sí.* Las fechas reales se verifican en H3 (tu prompt menciona el calendario 2027).
5. **Fondo y playlist con tus fórmulas** (§2.5), traduciendo catálogo y audiencia a puntos por tramos. *Recomiendo sí.*
6. **Las metas de calibración de §1.** *Recomiendo sí:* son la vara para decir si la escalera funciona.
