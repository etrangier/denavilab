# DISENO_DESCANSO_COMPARTIDO.md — Propuesta

Versión 0.1 · 2026-12-03 · **Aprobada el 2026-12-03** (las 4 decisiones de §5). Resuelve lo que mostró el simulador en DISENO §19: **cuidar a tu gente baja el Game Over, pero no toca la salud ni la motivación** (el Game Over por esas dos queda en 1–2% con o sin relaciones). Hoy las horas con tu gente solo restan descanso. Las marcas **[DECIDIR]** están en §5.

---

## 1. Lo que encontré al medir

- **Con el perfil de ejemplo sobra descanso.** La política cuidadosa descansa 36 horas a la semana y "diez horas" 25. El mínimo sano es 14.
- **Por eso, contar las horas con tu gente como descanso no cambia nada en esas semanas.** Solo pesa en las semanas apretadas: media jornada con 20 horas de música, renunciar con 35 o varias fuentes de ingreso.
- **El Game Over por salud viene de los imprevistos y los hábitos**, no de la falta de descanso. Si las relaciones deben proteger la salud, tienen que actuar **ahí**.

Por eso propongo tres partes chicas en vez de una.

---

## 2. Parte A: el tiempo con tu gente también descansa

- Las horas de vínculos que van a **personas abiertas que cuidas, con vínculo 5 o más y sin una pelea pendiente**, cuentan **la mitad como descanso**.
- Ejemplo: 6 horas con tu hermana y tu socio suman 3 horas a tu descanso de la semana.
- Las horas con alguien con quien estás peleado, o con vínculo bajo, no descansan: cansan como cualquier otra obligación.
- **La consola lo muestra:** "descanso 25 h (3 h con tu gente)".

## 3. Parte B: una red que sostiene

- **"Cercanas"** son las personas abiertas con vínculo 7 o más.
- Cuando un **imprevisto de salud** te toca y tienes **2 o más cercanas**, alguien te cuida: hay un dado de 30% + 10% por cada cercana sobre 2 (tope de 60%) para evitar el golpe. El dado y la persona quedan en el registro: "Carla te llevó al médico y te obligó a descansar".
- **Recuperar salud o motivación** (la opción de la cuerda) suma +3% por cada cercana, hasta +9%.

## 4. Parte C: la soledad también pesa

- Si pasas **4 trimestres seguidos sin ninguna cercana**, la motivación baja −1, y vuelve a bajar cada 4 trimestres mientras sigas así.
- El juego avisa un trimestre antes: "Hace casi un año que no tienes a nadie cerca".
- Es la otra cara de §3: hoy no cuidar a nadie no cuesta nada, y en la vida sí cuesta.

---

## 5. Decisiones (para aprobar)

1. **Parte A: las horas con tu gente cuentan la mitad como descanso** (personas cuidadas, con vínculo 5 o más y sin pelea pendiente). *Recomiendo sí:* es realista y premia cuidar en las semanas apretadas, que es justo cuando más cuesta hacerlo.
2. **Parte B: tu red te cuida en un imprevisto de salud** (30% + 10% por cercana sobre 2, tope 60%) y **ayuda a recuperarte** (+3% por cercana, hasta +9%). *Recomiendo sí:* es lo que falta para que las relaciones toquen la salud.
3. **Parte C: la soledad cuesta motivación** (−1 cada 4 trimestres sin cercanas, con aviso). *Recomiendo sí,* con el aviso, para que no sea un castigo sorpresa.
4. **Meta de calibración:** con las tres partes, "cuida su gente" y la cuidadosa tienen **menos Game Over por motivación o salud que "no cuida"**, sin perder carrera frente a la cuidadosa de hoy (Circuito ~41% a 10 años). *Recomiendo sí.* Si no se cumple, ajusto los porcentajes y te reporto los números antes de hacer commit.

**Implementación:** un commit por parte, un test por regla, y la tabla "Tu gente y tu crecimiento" del simulador antes y después.
