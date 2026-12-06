# DISENO_HORAS_QUE_PESAN.md — Propuesta
Versión 0.1 · 2026-12-06 · **Para aprobar**. Sale de la palanca 1 del fun review
(`reports/Fun review Denavi Life.md`): el plan semanal es lo que el jugador controla cada trimestre y hoy
casi no cambia dónde termina la carrera. Sin aprobar, nada de esto entra al motor.

## 1. El problema, con números
- DISENO §18: "la cuidadosa llega a Circuito casi igual que diez horas; falta que las horas pesen en la
  carrera". Sigue así: `diez_horas` 41,5% en Circuito, `sampledelica` 44%, las tres con 14% de Game Over.
- Caminos distintos que convergen al mismo lugar: una vez que el jugador lo nota, deja de planear y solo tira.

## 2. Por qué pasa (lo que hay hoy)
1. **El modificador de habilidad es chico.** `habilidad.porNivel` = 2: nivel 3 resta 4 al umbral, nivel 7
   suma 4. Con 4 h semanales de producción (52 h al trimestre) subir del 3 al 4 cuesta 90 h: dos trimestres.
   En diez años de buen plan se ganan unos 6 a 8 puntos de umbral. Frente a un d100 con 10% fijo de gran
   fracaso, es ruido.
2. **Solo 45 de 116 opciones del catálogo declaran habilidad.** Las otras 71 ignoran tu oficio por completo:
   da lo mismo saber tocar para "tocar en el bar".
3. **Las etapas se cruzan solo con hitos**, y los hitos son eventos o umbrales de oyentes. Puedes llegar a
   Circuito emergente sin que ninguna habilidad haya pasado de 3.
4. **El plan no muestra su efecto.** Eliges 20 h a ciegas; nunca ves "esto me dio +1 en producción".

## 3. Propuesta (cinco reglas)

### R1. La habilidad pesa el doble
`habilidad.porNivel` 2 → **4**. Nivel 3: −8; nivel 5: 0; nivel 7: +8; nivel 9: +16. El tope sigue siendo
`umbralMax` 90, así que no se vuelve automático. La inversión personal (10 por punto, máximo 3) deja de ser
el único modificador grande: prepararse rinde tanto como pagar.

### R2. Toda opción de carrera declara su oficio
Las 71 opciones sin `habilidad` reciben una según lo que piden: tocar → `directo`; grabar, producir, mandar
maquetas → `sonido`; difundir, postular, negociar → `difusion`; cantar → `voz`. Las que no piden oficio
(decir que no, descansar, pedir plata) quedan sin habilidad, y se marcan con `"habilidad": null` para que el
test sepa que fue decisión y no olvido. El reparto exacto va en la implementación, opción por opción, y se
revisa contigo antes de cargarlo.

### R3. Compuerta de oficio por etapa
Además de los hitos, cada etapa pide un mínimo en **alguna** aptitud de carrera (`sonido`, `directo`,
`difusion`, `voz`): Escena local **4**, Circuito emergente **5**, Media jornada **6**, Vivir de la música
**7**. Se muestra en la línea "para avanzar" de la consola junto a los hitos, para que la cadena se vea:
horas → nivel → etapa. Nueva clave `etapas[i].oficio` en `config/reglas.json`.

### R4. Fallar preparado no es fallar improvisando
Si la opción tiene habilidad y tu nivel en ella es **7 o más**, el gran fracaso (91–100) sigue quitando
motivación −2 pero **no quita credibilidad ni reputación**: la escena ve a alguien que sabe y tuvo una mala
noche. Nueva clave `fracasoGrande.perdonDesdeNivel` = 7. Esto ataca el freno que ya mediste (la credibilidad
−1 decide la carrera) sin quitarle el riesgo al jugador que improvisa.

### R5. El plan muestra lo que va a mover
Al armar el plan, la consola imprime la proyección del trimestre con las mismas funciones que usa el cierre:
`producción 3,4 → 3,8 (+0,4) · directo 2,0 → 2,0 · sonido 3,1 → 3,3 · umbral en opciones de sonido: −4 → −3`.
Sin regla nueva: una función pura `proyectarPlan(e, plan, m)` que devuelve lo que `cerrarRonda` aplicaría a
las habilidades. Un test exige que la proyección coincida con lo que luego pasa de verdad.

## 4. Lo que no cambia
El d100, las bandas de crítico, la racha, la pausa, la inversión, las horas por nivel (30×n) y el olvido.
No se agregan horas: se hace que las que ya repartes importen.

## 5. Tests (uno por regla)
- R1: con nivel 7 en la habilidad de la opción, `probabilidadMostrada` sube 8 sobre la base; con nivel 3, baja 8.
- R2: ninguna opción del catálogo queda con `habilidad` indefinida (o es una aptitud válida, o `null`).
- R3: con los hitos cumplidos pero sin aptitud ≥ 4, la etapa no avanza y el evento dice qué falta; con una
  aptitud en 4, avanza.
- R4: dado 95 en una opción con nivel 7: motivación −2, credibilidad y reputación intactas; con nivel 6, −1 ambas.
- R5: `proyectarPlan` de un plan dado coincide con las habilidades tras `cerrarRonda` con ese plan (misma semilla).
- Determinismo: la suite existente sigue en verde (360 tests) y `config/reglas.json` se regenera.

## 6. Calibración y criterio de éxito
Dos políticas nuevas en `sim/simular.ts`: `todo_sonido` (8 h de producción, nada de difusión ni directo) y
`todo_escena` (8 h de directo y difusión, nada de producción). Se corre `npm run sim -- --detalle` antes y
después y se compara con `npm run comparar`.
- Éxito: `cuidadosa` y `diez_horas` se separan **10 puntos o más** en Circuito emergente a 10 años; `todo_sonido`
  y `todo_escena` consiguen **hitos distintos** (más publicaciones una, más conciertos pagados la otra).
- Guardas: Game Over de `diez_horas` dentro de ±3 puntos de hoy (14%); ninguna política pasa de 65% en
  Circuito; la política `azar` no mejora.
- Si R3 deja a la cuidadosa atascada en Maquetas, el mínimo de Escena local baja de 4 a 3 antes que tocar R1.

## 7. Riesgos
- Inflación de carrera si R1 y R4 juntas suavizan demasiado: por eso la guarda del 65%.
- R2 es la regla con más texto que revisar (71 opciones); se puede aprobar aparte.
- R5 es solo consola; la previsualización web puede mostrarla antes para ver si se entiende.

## 8. Decisiones (para aprobar)
1. ¿R1 a 4 por nivel, o algo intermedio (3)?
2. ¿Los mínimos de R3 (4 / 5 / 6 / 7) o más suaves (3 / 4 / 5 / 6)?
3. ¿R4 perdona desde nivel 7, o desde 6?
4. ¿R2 se aprueba ahora con el reparto por verbo, o quieres ver la lista de 71 antes?
5. ¿Las dos políticas nuevas del simulador se quedan en `npm run sim` (sube el tiempo de ~4 a ~5 minutos)?

## 9. Implementación y calibración (2026-12-06)

Aprobado por el dueño el 2026-12-06 tal como estaba. Entró todo:
- R1 `habilidad.porNivel` = 4 (`config/reglas.ts`, JSON regenerado).
- R2 las 71 opciones sin oficio ahora lo declaran (30 con aptitud, 41 con `null` a propósito); el esquema acepta
  `null` y un test exige que ninguna quede sin la clave.
- R3 `etapas[i].oficio` = 0 / 4 / 5 / 6 / 7; `avanzarEtapas` y la meta lo respetan; la consola lo muestra en
  "para avanzar" con tu mejor aptitud; si tienes los hitos y no el oficio, queda un aviso `oficio_N`.
- R4 `perdonGranFracaso.desdeNivel` = 7; `granFracasoDe` en `motor/partida.ts`.
- R5 `proyectarPlan` en `motor/horas.ts` (pura, misma cuenta que `practicar`); la consola la imprime al cerrar el plan.
- Políticas nuevas `todo_sonido` y `todo_escena` en el simulador. Tests: `test/horas-que-pesan.test.ts` (5) y tres
  tests viejos ajustados al nuevo peso. Suite: 365 tests.

### Números (500 partidas por política, 10 años, comparación pareada con las mismas semillas)

| Política | Circuito o más, antes | después | diferencia (IC 95%) | Game Over antes → después |
|---|---|---|---|---|
| diez_horas | 45,2% | 44,6% | −0,6 ± 3,3 | 13,0% → 11,8% |
| cuidadosa | 42,4% | 33,4% | −9,0 ± 3,6 | 16,2% → 14,8% |
| sampledelica | 44,4% | 38,2% | −6,2 ± 3,3 | 16,0% → 15,4% |
| azar | 16,2% | 11,0% | −5,2 ± 2,6 | 61,6% → 60,8% |
| todo_sonido | — | 44,2% | — | 12,0% |
| todo_escena | — | 10,2% | — | 14,8% |

- **Separación cuidadosa / diez_horas:** de 3 puntos a **9 puntos** en Circuito (39,4% contra 30,4% en la
  etapa exacta). El criterio pedía 10 o más: quedó a un punto, dentro del intervalo. La diferencia la hace la
  compuerta de oficio (R3): quien reparte menos horas de música se queda en Escena local (45% contra 39%).
- **todo_sonido y todo_escena consiguen hitos distintos:** la primera llega a Circuito el 39,8%; la segunda se
  queda en Escena local el 70% porque sin producir no hay canciones que publicar ni oyentes. El plan ya decide.
- **Guardas:** Game Over de diez_horas 11,8% (dentro de ±3 del 13%); ninguna política pasa de 65% en Circuito
  (máximo 39,8%); `azar` no mejora (baja 5 puntos). El éxito de las tiradas sube 1 a 4 puntos por R1 y R4.
- Decisión abierta para el dueño: si quiere los 10 puntos completos, el camino más limpio es que el oficio de
  Circuito emergente suba de 5 a 6 (se mide con la misma comparación pareada), no tocar R1.
