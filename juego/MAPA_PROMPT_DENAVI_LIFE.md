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
| 5 Fondo de la Música | 30% + 3% por punto de catálogo sobre 5 + 2% por punto de contactos sobre 4, al postular; convenio con hitos, una prórroga, reintegro y −10% si incumples | ⏳ Entra en la escalera (`DISENO_ESCALERA.md` §2.4) |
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
