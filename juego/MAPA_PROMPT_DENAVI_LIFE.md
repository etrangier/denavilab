# Mapa: prompt "Denavi: Life" frente a lo que ya existe

2026-12-03. El dueño pegó un prompt que resume **49 rondas** de su partida a mano y pide construir "Denavi: Life" desde cero. Este mapa compara cada punto con el motor de `juego/` (139 tests).

Los datos personales del prompt (edad, peso, sueldo, deuda, colchón) **no van al repo**: viven solo en `config/perfiles/*.local.json`.

| § del prompt | Pide | Estado en `juego/` |
|---|---|---|
| 0 Qué es | Rondas, 4 opciones + pausa, dificultad suave, Game Over | ✅ Hecho (H1) |
| 1 Protagonista | El jugador mismo, definido primero | ✅ Creación de persona y perfil local |
| 2 Equipamiento | Roles del EP-133, D1, B1 y MPK; el rig en vivo como **cadena de sync con puntos de falla** | 🟡 El equipo suma a `sonido`. **Falta** la cadena de sync y sus fallas en vivo |
| 3 Carpeta del EP-133 | Importador a JSON/SQLite, solo lectura | ⏳ Es H2 (pendiente) |
| 4 Variables | Escala abierta: dinero en pesos, audiencia en oyentes reales | ✅ Caja derivada de pesos (H4), oyentes y canciones reales. **Calibración:** tu partida usó ~$1,1 M por punto de dinero; la nuestra usa meses de colchón |
| 5 Dados | d100 | ✅ El prompt pide `secrets`; usamos un azar con semilla para poder **repetir** la partida, con registro de cada tirada. Es la decisión de H1 y se mantiene |
| 5 Gran éxito | Motivación +2 **y una recompensa extra** (energía +1 o reputación +1) | 🟡 Solo motivación +2. **Diferencia** |
| 5 Gran fracaso | Motivación −2 y **reputación −1** | 🟡 Usamos **credibilidad −1**, porque la reputación sube solo con hitos. **Diferencia** |
| 5 Racha | El segundo fracaso cuesta −1 de motivación **una sola vez** | 🟡 Hoy cuesta −1 en cada fracaso desde el segundo. **Diferencia** |
| 5 Riesgo, pausa, inversión, rescate, apoyo | Como en tu partida | ✅ Hecho |
| 5 Renovación | Base ~90%, con **contexto institucional** (recortes) | 🟡 Base 90 con trabajo y salud. **Falta** el contexto institucional |
| 5 Habilidades | 30×n horas, profesor −30%, sin método ×2 | ✅ Hecho (H4) |
| 5 Horas | **El verano austral (ene–mar) da más horas** | 🟡 Las horas están (H4). **Falta** el verano |
| 5 Fondo de la Música | 30% + 3% por punto de catálogo sobre 5 + 2% por punto de contactos sobre 4, al postular; convenio con hitos, una prórroga, reintegro y −10% si incumples | ⏳ Entra en la escalera (`DISENO_ESCALERA.md` §2.5) |
| 5 Playlist "Sur Sintético" | 40% + 3% por punto de audiencia sobre 4 + 3% por punto de catálogo sobre 6 | ⏳ Entra en la escalera |
| 5 Consecuencias institucionales | Un hito vencido del Fondo = reputación −1 | ⏳ Entra en la escalera |
| 6 Anclas reales | 86,8%; 76,8%; 53,1%; US$119,8 M; Spotify | 🟡 Usadas como `sin_verificar` hasta H3 |
| 7 Edad | Envejecer (54–55 en 2039) | ✅ Edad por calendario |
| 7 Dirección musical | Ejes pop / ambient-sampler / experimental que abren o cierran oportunidades | 🟡 Hecha por **estilos con afinidad** e identidad. Los tres ejes del prompt se pueden derivar agrupando estilos. **Diferencia de forma** |
| 7 Cuerpo | Recuperación más lenta con la edad, imprevistos de salud más caros, giras largas penalizadas, rodilla con rutina | 🟡 Hábitos y salud (H4). **Falta** el efecto de la edad en el cuerpo. La dirección musical aprobada dice que la edad no baja probabilidades; esto la modifica |
| 8 Formato de ronda | Narración breve, tabla con cambios, alertas, 4 opciones + pausa con horas y pesos, nota de inversión y advertencias | ✅ La mayoría ya está. **Falta** la narración en prosa de la ronda anterior (hoy es una lista de causas) |
| 9 Estado al cierre de R49 (ene–mar 2039) | Retomar desde ahí | ⏳ **Importador de snapshot:** carga el estado de la R49 con las rondas 1–15 marcadas como "desconocido" |
| 10 Historial | 49 rondas con dados, y renovaciones | ⏳ Entra al registro importado, como historia conocida |
| 11 Personajes | Diez personas ficticias con hilos | ⏳ Personas con memoria (H5). Por ahora, nombres en el catálogo |
| 12 Hilos abiertos | Álbum ambient, Valeria, taller en el CFT, rig frágil, Fondo incumplido (−10%) | ⏳ Situaciones de la escalera para la etapa en que estás |
| 13 Lecciones | Opción de recuperación para la reputación ≤2; presión económica después de la deuda (costos que suben, salud, riesgo laboral); las colaboraciones sin compromiso se enfrían; los festivales ruidosos no te sirven; cerrar piezas pide una regla creativa | 🟡 La presión económica ya existe en parte (H4, pesos constantes). **Falta** el resto |
| 14 Arquitectura | Núcleo separado de la narración, libro en pesos, habilidades por horas, datos reales vs ficticios, catálogo, CLI y después web, guardado con semilla y registro, tests, README | ✅ Es exactamente la arquitectura de `juego/` |

**Lectura:** cerca del 80% ya existe, y la arquitectura de §14 es la misma de `juego/`. Lo que falta cabe en el proyecto actual como propuestas cortas, en este orden:
1. **Escalera**, con tus fórmulas del Fondo y la playlist, el convenio y la reputación vencida.
2. **Ajustes de reglas** para que el motor juegue como tu partida: gran éxito con recompensa extra, gran fracaso con reputación −1, el −1 de la racha una sola vez y una recuperación para la reputación ≤2.
3. **Importador del snapshot de la R49**, para seguir tu partida desde la R50.
4. **Cuerpo y edad:** recuperación más lenta, salud más cara, rodilla, giras.
5. **Rig en vivo:** la cadena de sync y sus fallas.
6. **Verano austral** con más horas, y renovación con contexto institucional.
7. **Narración en prosa** de cada ronda.

---

## Adenda v3 (R54 → R85), pegada el 2026-12-03

El dueño siguió su partida a mano hasta la **R85 (verano de 2048 en la ficción)** y pegó una adenda con el estado, los vínculos, la línea de tiempo, el eje musical, patrones del jugador y 11 fallas de diseño. La adenda pide "diseñar el motor desde cero"; ya se decidió **integrar en `juego/`**, que es un motor nuevo, hecho desde cero para este proyecto. Los datos del estado van solo al snapshot local (`DISENO_IMPORTADOR.md`).

| Adenda v3 | Pide | Estado en `juego/` |
|---|---|---|
| §6.1 Escalas topadas | Pesos, oyentes, reputación con rendimientos decrecientes | ✅ Pesos y oyentes reales; la motivación sobre 10 se guarda como impulso y la reputación baja si dejas de publicar (DISENO §22) |
| §6.2 Patrimonio en pesos | Gastos, ingresos y eventos en pesos | ✅ H4 |
| §6.3 Horas | Presupuesto de horas por trimestre; el taller suma horas fijas | ✅ Plan semanal, horas por opción y fuentes con horas fijas |
| §6.4 Costo de oportunidad | Renunciar a otras opciones con consecuencias visibles | ✅ DISENO §24: cada paso de una convocatoria ocupa el trimestre; "Lo que dejaste pasar" con su valor esperado en "Tu año en la vida"; las ofertas de personas no vuelven en 4 trimestres |
| §6.5 Probabilidades contextuales | ±5–10 según contexto, como modificadores explícitos | 🟡 Modificadores visibles por habilidad, estilo, vínculo, confianza y fórmula. La iniciativa de la otra persona (+10) y la demora (postergaciones) están en DISENO §23 |
| §6.6 Oportunidades con caducidad | Fecha límite y requisitos (carta, anexo) | ✅ DISENO §24: convocatorias con anuncio, ventana y cierre, carta obligatoria (sin ella, inadmisible) y ventana complementaria. El anexo va dentro de la postulación |
| §6.7 Adjudicación del CFT | 50% + 3% por punto de reputación sobre 6 + 5% por carta de aliado | ✅ DISENO §24: concurso de talleres del instituto con tu fórmula |
| §6.8 Dado de evento | ≤10 evento; 1–50 dinero, 51–100 energía | ✅ Igual (10% base, 50/50 caja y salud) |
| §6.9 Personas con iniciativa y memoria | Escriben y dejan de insistir; contador de postergaciones; reparar solo sin justificarse | ✅ DISENO §23 |
| §6.10 Oído | Variable ligada a la edad y a la dirección musical | ⏳ Entra en "cuerpo y edad" (punto 4 de este mapa) |
| §6.11 Consentimiento de archivo | No publicar voces de terceros sin permiso | ⏳ Falta |
| §6b Reglas | Gran éxito con recompensa extra; gran fracaso con reputación −1 | ✅ DISENO §22 (el gran fracaso mantiene además la credibilidad −1, por calibración) |
| §4 Eje musical | Niveles por eje, evolución hacia el ambient cálido | ✅ Son los estilos con afinidad. "Pedagogía/taller" no es un estilo: en el motor es la identidad versátil |
| §5 Patrones del jugador | Evitación productiva, corregir y controlar, avisar a tiempo, devueltos como relato | ✅ DISENO §23 y §24: evitación, corregir o controlar, empezar por lo incómodo (la carta antes que el texto) y avisar a tiempo (postular con margen) |

**Orden propuesto desde aquí:**
1. **Importador de la R85**, para seguir tu partida (`DISENO_IMPORTADOR.md` v0.2).
2. **Ajustes de reglas** (§6b y §6.1): gran éxito con recompensa extra, gran fracaso con reputación −1, y qué hacer con la motivación y la reputación en el tope.
3. **Personas con iniciativa** (§6.9 y §5): escriben primero, cuentan tus postergaciones, la reparación sin justificarse y los patrones como relato.
4. **Convocatorias con requisitos** (§6.6, §6.7 y §6.4): carta y anexo, la fórmula del CFT y el costo de lo que dejas pasar.
5. **Cuerpo, edad y oído** (§6.10).
6. **Consentimiento de archivo** (§6.11).
