# DISENO_VARIABLES_Y_NARRATIVA.md — Propuesta

Versión 0.2 · 2026-12-03 · **Aprobada el 2026-12-03** (todas las propuestas de §7). Junta las variables del motor actual (H1) con las de la partida a mano "Denavi: Life" y propone la narrativa general. Las marcas **[DECIDIR]** están reunidas al final.

---

## 1. Principio: tres tipos de variables

La partida a mano mezclaba todo en escalas de 0 a 10. Propongo separar:

1. **Cantidades reales**: se cuentan en pesos, horas, oyentes o canciones. Son la verdad del juego.
2. **Estados de 0 a 10**: resúmenes que se leen de un vistazo y que tiran los dados. Algunos se **derivan** de las cantidades (la caja sale de los pesos); otros se mueven por decisiones (motivación).
3. **Ocultas**: lo que existe pero no ves. El juego te muestra una estimación con un margen de error que se achica con la experiencia.

---

## 2. Cantidades reales

| Variable | Unidad | Cómo se mueve | Nota |
|---|---|---|---|
| `pesos` | CLP | Sueldo, gastos, cuota, ingresos musicales, gastos musicales; cada mes | Fuente de la variable `caja` |
| `deuda` | CLP | Baja con cada cuota; sube si te atrasas o pides crédito | Con tasa y plazo (pendiente) |
| `horas` | horas por semana | Se reparten en cada ronda: trabajo, música, salud, vínculos, descanso | Presupuesto, no puntaje. ~20 h de música por trimestre en tu partida a mano |
| `oyentes` | oyentes mensuales | Lanzamientos, conciertos, difusión; decaen si no publicas | Parte en el número del perfil |
| `catalogo` | canciones | Terminadas, publicadas, inéditas | Cada canción tiene calidad oculta (§4) |
| `ingresoMusical` | CLP por trimestre | Entradas, streaming, cachés, fondos, clases, encargos | Define la meta (§7) |

---

## 3. Estados de 0 a 10

### Vida (críticos: si llegan a 0, Game Over, con la red "en la cuerda")

| Variable | Qué mide | De dónde sale | Si llega a 0 |
|---|---|---|---|
| `caja` | Holgura económica | **Derivada** de los meses de colchón: (pesos − deuda) / gasto mensual | No pagas arriendo ni cuota: quiebre |
| `salud` | Energía, sueño y cuerpo (la "energía y bienestar" de tu partida) | Hábitos sostenidos, trasnoches, estrés, eventos | Crisis de salud: tienes que parar |
| `motivacion` | Ganas de seguir | Éxitos, fracasos (reglas del motor), pausas, vínculos | Dejas la música |
| `trabajo` | Estabilidad laboral | Cumplimiento, permisos, conflictos; pesa en la renovación anual | Sin contrato y sin ingreso musical que lo cubra |

### Vida (no crítico)

| Variable | Qué mide |
|---|---|
| `vinculos` | Amistades, familia, pareja. En rojo baja la motivación cada ronda |

### Carrera (no críticos)

| Variable | Qué mide | Cómo sube |
|---|---|---|
| `reputacion` | Cuánto te conoce la escena | **Solo con hitos** (§6.2): tocar en vivo, lanzar, una reseña, una playlist, un fondo |
| `credibilidad` | Si te toman en serio quienes deciden | Cumplir lo prometido, aciertos, profesionalismo |
| `contactos` | Tu red | Conocer gente y mantenerla (si no la cuidas, decae) |

### Habilidades (0 a 10 con decimales, suben por horas)

De tu partida: subir del nivel *n* al *n+1* cuesta ~30×*n* horas; con profesor, 30% menos; sin método, el doble.

| Habilidad | Equivale en tu partida a |
|---|---|
| Producción y secuenciación | "Sonido" (en parte) |
| Teclado y armonía | "Teclado y armonía" (4,3 al cierre de R15) |
| Mezcla y master | "Sonido" (en parte) |
| Voz | "Voz y letra" (en parte) |
| Letras | "Voz y letra" (en parte) |
| Directo | — |
| Difusión | — |

**"Sonido" y "voz y letra" pasan a ser derivadas:**
- `sonido` = lo que suena tu música: la producción y la mezcla, más la calidad del equipo.
- `voz` = la mejor voz disponible: la tuya o la de quien colabore contigo. Así buscar un vocalista y aprender a cantar compiten por resolver lo mismo.

### Hábitos (se eligen y se sostienen)

Sueño, movimiento, alimentación, alcohol y pantallas de noche. Cada hábito activo cuesta horas por semana y mueve la `salud` lentamente al cierre de cada ronda. Si lo abandonas, la salud cae más rápido de lo que subió.

---

## 4. Ocultas (con estimación y margen de error)

| Oculta | Qué ves | Cómo se achica el error |
|---|---|---|
| Calidad real de cada canción | "Entre 4 y 7" | Mostrarla, tocarla en vivo, publicarla, recibir críticas |
| Calidad real de un colaborador | Lo que dice su currículum | Trabajar con esa persona |
| Apertura y prioridades de cada persona | Su trato contigo | Su memoria de lo que hiciste |
| Fallas en documentos del escritorio | El documento | Revisarlo con horas |

---

## 5. Qué cambia respecto del motor actual (H1)

- `caja` deja de moverse a mano y pasa a derivarse de los pesos (H4).
- Se agregan `pesos`, `deuda`, `horas`, `oyentes`, `catalogo` e `ingresoMusical`.
- Las habilidades empiezan a subir por horas (H4).
- Se agregan `sonido` y `voz` (derivadas) y los hábitos.
- **Reputación:** en tu partida era crítica (gastaste sus dos rescates en R2–R3). Propongo que **no** lo sea: partir desconocido es lo normal, no una amenaza. **[DECIDIR]**

---

## 6. Narrativa general

### 6.1 Premisa

Diciembre de 2026, Magallanes. Tienes trabajo estable, arriendo, una deuda y una carpeta con maquetas. Decides intentarlo en serio: vivir de la música. El juego no promete que lo logres. La mayoría no lo logra (dato por verificar: según la cifra que usaste en tu partida, el 86,8% de los artistas chilenos gana menos del sueldo mínimo). La pregunta del juego no es solo si llegas, sino **quién eres en el camino**: qué aprendiste, a quién tuviste cerca y cómo quedó tu cuerpo.

**Tono:** honesto, cálido, sin épica falsa. Con humor cuando corresponde. Español de Chile. El clima, la distancia y el ferry son parte del relato. Nunca se burla del cuerpo ni de los fracasos.

### 6.2 Etapas (se avanza por hitos, no por tiempo)

| Etapa | Nombre | Qué hay | Se pasa a la siguiente con |
|---|---|---|---|
| 0 | **Maquetas** | Terminar temas, mostrarlos, micrófonos abiertos, aprender | 3 de: primer tema publicado; primera vez en vivo; 10 oyentes mensuales; una crítica externa; un colaborador |
| 1 | **Escena local** | Bares de Punta Arenas, radio comunitaria, ciclos, primeros colaboradores | 3 de: primer concierto con pago; 100 oyentes; 5 canciones publicadas; una nota en un medio; postular a un fondo |
| 2 | **Circuito emergente** | Concepción y Santiago, fondos, playlists, micro sellos, primeros ingresos | 3 de: fondo ganado; 1.000 oyentes; una fecha fuera de la región; un lanzamiento con sello; ingreso musical del 25% de tu gasto |
| 3 | **Media jornada** | Decidir si reduces el trabajo, giras cortas, clases, encargos | Ingreso musical del 75% de tu gasto durante 2 rondas |
| 4 | **Vivir de la música** | La meta: cubre tu costo de vida durante 4 rondas seguidas | — (la partida sigue: mantenerse también cuesta) |

Las situaciones del catálogo piden una etapa mínima (y a veces máxima). Así no te ofrecen Santiago el primer trimestre ni micrófonos abiertos cuando ya llenas salas.

### 6.3 Hilos (arcos que atraviesan la partida)

Cada hilo tiene personas recurrentes que **recuerdan** lo que hiciste.

1. **La voz.** Tu amigo de Concepción (con otro nombre) quiere seguir como hobby. Buscas otra voz, aprendes a cantar o haces música instrumental.
2. **El trabajo.** La renovación de cada diciembre, la jefatura, la tentación de reducir jornada y el costo de los permisos.
3. **La deuda.** La cuota de cada mes, las ofertas del banco y el día en que se termina de pagar.
4. **El cuerpo.** Hábitos, trasnoches, el invierno; la salud como condición para todo lo demás.
5. **Aprender.** Clases, práctica, la curva que se hace más lenta y el puente con tus horas reales de práctica.
6. **Los vínculos.** Amistades de Porvenir, la familia, una posible pareja; la soledad de producir de noche.
7. **La escena.** Programadores, gestoras, radios, un micro sello: gente que se acuerda de si cumpliste.

### 6.4 Calendario

- La partida parte en **diciembre de 2026** y cada ronda es un trimestre con fecha real.
- **Eventos fijos del año**, con ventana de fechas que el motor recuerda: la renovación del contrato (diciembre), la convocatoria del Fondo de la Música (fechas por verificar), la temporada de festivales (verano), el invierno magallánico (más horas en casa, más riesgo para la salud) y el aniversario del instituto.
- Si dejas pasar una ventana, el juego te lo dice: no pierdes tres años de fondos sin enterarte.

### 6.5 Cómo se cuenta cada ronda

1. **Lo que pasó:** un párrafo armado con plantillas desde la crónica, con causas y sin inventar nada. Las consecuencias diferidas se anuncian cuando llegan: "lo que prometiste en marzo vence ahora".
2. **Tu estado.**
3. **La situación:** una persona que llega, con nombre, rol y memoria.
4. **Cuatro opciones y la pausa**, cada una con su costo en horas y pesos.
5. **El dado**, mostrado con sus modificadores.

### 6.6 Finales

No hay un solo final bueno.

| Final | Cuándo | Lectura |
|---|---|---|
| **Vivir de la música** | Se cumple la meta (la partida puede seguir) | Lo lograste; ahora, mantenerlo |
| **Músico de fin de semana** | **Cierras la partida por decisión propia** con motivación y salud sanas | Elegiste la música como parte de la vida, no como sustento. No es una derrota |
| **Quemado** | Motivación en 0 | Lo dejaste; qué te dejó |
| **Quiebre** | Caja en 0 | La plata no dio |
| **El cuerpo dijo basta** | Salud en 0 | Tu salud te obligó a parar |
| **Sin red** | Trabajo en 0 sin ingreso musical | Perdiste el piso |

Cada final cierra con un **epílogo**: qué decidiste, qué aprendiste (habilidades antes y después), a quién tuviste cerca y una pregunta para pensar.

---

## 7. Decisiones (aprobadas el 2026-12-03)

1. La reputación **no** es crítica.
2. Se puede **cerrar la partida por decisión propia**; con motivación y salud sanas, el final es "Músico de fin de semana".
3. **Fecha real desde diciembre de 2026**, con calendario y eventos fijos.
4. Etapas por hitos tal como están en §6.2, con cortes de 25% y 75% del gasto.
5. Hábitos: sueño, movimiento, alimentación, alcohol y pantallas.
6. `sonido` y `voz` son derivadas.
7. Nombre de trabajo: **"Denavi: Life"** (no hubo recomendación; se puede cambiar).

**Orden de implementación:** primero la parte narrativa (calendario, renovación anual, etapas e hitos, reputación por hitos, finales y cierre). Pesos, horas, habilidades por horas, hábitos y derivadas van en H4.
