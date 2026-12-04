# DISENO_AJUSTES_REGLAS.md — Propuesta

Versión 0.1 · 2026-12-03 · **Aprobada el 2026-12-03** (las 5 decisiones de §6). Es el punto 2 del orden de la adenda v3 (`MAPA_PROMPT_DENAVI_LIFE.md`): sus reglas vigentes (§6b) y la primera falla de diseño (§6.1, escalas topadas). Las marcas **[DECIDIR]** están en §6.

---

## 1. Lo que ya está igual que en tu partida

- d100, éxito si el dado ≤ umbral.
- Racha: dos fracasos seguidos, −3 hasta el siguiente éxito. La pausa no la rompe.
- Pausa: sin dado de decisión, motivación +1. El riesgo y la renovación se tiran igual.
- Renovación en diciembre (base 90%), un trimestre por ronda, opciones + pausa.

**Esto no cambia.**

## 2. Lo que es distinto hoy

| Regla | Tu partida (§6b) | Motor hoy |
|---|---|---|
| Gran éxito (1–10) | Motivación +2, el efecto y **una recompensa extra** | Motivación +2 y el efecto. Ninguna de las 124 opciones del catálogo trae recompensa extra |
| Gran fracaso (91–100) | Motivación −2 y **reputación −1**, sumados a los efectos de la opción | Motivación −2 y **credibilidad −1** (lo que decía la partida de 15 rondas) |
| Tope | Dinero, reputación, motivación, catálogo y audiencia topados en 10 | Pesos y oyentes ya son abiertos. **Motivación y reputación siguen de 0 a 10** |

## 3. Lo que medí

- **Motivación en 10:** con 200 partidas de 10 años por política, entre el **21% y el 29% de las rondas** se juegan con la motivación en el tope (segura 25%, ambiciosa 21%, cuidadosa 27%, diez horas 29%). En esas rondas, la pausa y el gran éxito no dan nada.
- **Reputación en 10:** casi nunca (0–6% de las rondas). Al cabo de 10 años queda entre 2,6 (segura) y 6,8 (ambiciosa). Hoy la reputación solo sube con hitos, y **nunca baja sola**: la escena no te olvida, aunque dejes de publicar diez años.
- **Tu partida importada** entra con las dos en 10.

---

## 4. Propuesta

### A. El gran éxito trae una recompensa extra
- **Lo bueno del éxito se duplica:** los efectos positivos y el ingreso. Los costos no.
- **Más motivación +2,** como ahora.
- **En una opción de carrera, además, reputación +1.** Una opción es de carrera si abre una fuente de ingreso, publica, usa una fórmula (Fondo, playlist) o su éxito sube contactos o credibilidad. Es la única forma de ganar reputación además de los hitos, y el contrapeso del olvido (D).
- Una opción del catálogo puede seguir trayendo su propio gran éxito, que reemplaza a esta regla.
- Ejemplo: "Aceptas a los dos alumnos" con gran éxito → credibilidad +2 (en vez de +1), motivación +2 y reputación +1, porque abre una fuente de ingreso. Una opción con ingreso de una vez (el taller de cuatro sábados) cobra el doble.

### B. El gran fracaso cuesta reputación, como en tu partida
- **Motivación −2 y reputación −1,** sumados a los efectos de fracaso de la opción.
- **La credibilidad −1 se va.**
- La resiliencia del diario sigue suavizando la motivación del gran fracaso.

### C. La motivación sobre el tope se guarda como impulso
- Lo que suba la motivación por encima de 10 se guarda como **impulso**, con un tope de 3.
- Cuando la motivación baje, el impulso **se gasta primero**: un gran fracaso con 2 de impulso te deja la motivación en 10, sin el −2.
- **La consola lo muestra:** "Motivación 10 (+2 de impulso)".
- Así la pausa y el gran éxito valen algo aunque estés en 10. Es realista: una buena racha te protege del siguiente golpe, pero no para siempre.

### D. La escena te olvida si dejas de aparecer
- Si pasas **8 trimestres sin publicar**, la reputación baja −1, y vuelve a bajar cada 4 trimestres mientras sigas sin publicar.
- **Nunca baja de 3** por olvido: lo que hiciste no se borra entero.
- El juego avisa un trimestre antes: "Hace casi dos años que no publicas: la escena empieza a olvidarte".
- Con esto, la reputación en 10 se gana **y se mantiene**: deja de ser un tope donde quedarse quieto.

---

## 5. Lo que no entra aquí

- **Las convocatorias con requisitos y la fórmula del CFT** (§6.6 y §6.7): van en "convocatorias", el punto 4 del MAPA.
- **El costo de lo que dejas pasar** (§6.4): también en "convocatorias".
- **Contactos sobre 10** (tu partida llegó a 20): entran en "personas con iniciativa", porque los contactos van a salir de tu gente.

---

## 6. Decisiones (para aprobar)

1. **Parte A: el gran éxito duplica lo bueno del éxito, y en una opción de carrera suma reputación +1.** *Recomiendo sí:* es tu regla, y da una fuente de reputación que se repite.
2. **Parte B: el gran fracaso cuesta motivación −2 y reputación −1, y deja de bajar la credibilidad.** *Recomiendo sí:* es como jugaste 85 rondas.
3. **Parte C: la motivación sobre 10 se guarda como impulso (tope 3) y se gasta primero cuando la motivación baja.** *Recomiendo sí.* La alternativa es que la pausa en 10 suba la salud, pero no resuelve el gran éxito.
4. **Parte D: sin publicar 8 trimestres, la reputación baja −1, y −1 cada 4 más, con piso 3 y aviso.** *Recomiendo sí.*
5. **Meta de calibración.** Con las cuatro partes, frente a hoy:
   - el Game Over de la cuidadosa no sube más de 2 puntos;
   - llegar a Circuito no baja más de 4 puntos (el ruido entre tandas);
   - la reputación a 10 años de quien publica seguido no baja.

   *Recomiendo sí.* Si no se cumple, ajusto los números y te los reporto antes de hacer commit.

**Implementación:** un commit por parte, un test por regla, y la tabla del simulador antes y después. Tu partida importada se vuelve a probar con las reglas nuevas.

---

## 7. Calibración (2026-12-03)

Con las cuatro partes tal como se aprobaron, la meta de reputación no se cumplía. El simulador, quitando una parte a la vez, mostró que la causa era la parte B: sin la credibilidad −1, llegar a Circuito subía 19 puntos (la credibilidad era el freno escondido de la carrera), y con la reputación −1, la reputación final caía unos 2 puntos. **El dueño eligió:**

- **Gran fracaso: motivación −2, reputación −1 y credibilidad −1** (la credibilidad se mantiene).
- **Gran éxito en una opción de carrera: reputación +2** (no +1).

Resultado (500 partidas por política, 10 años; mismas semillas):

| Política | Game Over antes → ahora | Circuito o más antes → ahora | Reputación final antes → ahora | Motivación final antes → ahora |
|---|---|---|---|---|
| cuidadosa | 16,0% → 14,6% | 36,8% → 38,6% | 5,6 → 4,2 | 7,0 → 8,0 |
| diez horas | 14,0% → 12,8% | 45,0% → 46,4% | 6,1 → 4,8 | 7,3 → 8,2 |
| no cuida | 25,8% → 22,0% | 35,6% → 38,6% | 5,3 → 4,2 | 4,3 → 5,2 |
| ambiciosa | 86,2% → 84,8% | 43,0% → 43,6% | 6,6 → 7,0 | 6,7 → 7,2 |

- ✅ El Game Over baja en todas las políticas.
- ✅ La carrera queda igual de difícil (dentro del ruido de ~4 puntos).
- ❌, aceptado: la reputación queda ~1,3 puntos más baja, porque ahora puede bajar.
- **Tu partida importada (R85),** jugando con cuidado 5 años (200 partidas): Game Over 1%, reputación 8,9, motivación 8,4 con 1,1 de impulso guardado.
