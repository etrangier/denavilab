# DISENO_DIRECCION_MUSICAL.md — Propuesta

Versión 0.2 · 2026-12-03 · **Aprobada el 2026-12-03** (las 5 decisiones de §8). Pedido del dueño: que el juego siga la **evolución musical** del jugador, que también **envejece**, y que el relato cuente sus **gustos y su dirección musical**. Las marcas **[DECIDIR]** están reunidas en §8, cada una con una recomendación.

---

## 1. Lo que ya está hecho (base, sin efectos en el juego)

- **Edad:** sale del perfil (edad al empezar y, si quieres, mes de cumpleaños) y avanza con el calendario. La consola y el epílogo la muestran.
- **Dirección musical en el estado:**
  - Cada estilo tiene una **afinidad** de 0 a 10. Tus estilos parten en 8 para el primero que nombras y van bajando hasta 5. Los que estás probando (`explorando`) parten en 3.
  - Si lo declaras, se guarda tu **rumbo** en tus palabras.
  - Un **historial** guarda fotos para contar la evolución.

---

## 2. Qué mueve la afinidad (lo que haces, no un menú)

| Causa | Efecto |
|---|---|
| **Producir.** El plan semanal dice en qué estilo produces (por defecto, el de mayor afinidad) | Cada canción terminada: +0,5 a ese estilo |
| **Escuchar con atención** (bolsa nueva del plan: horas y un estilo) | Cada 10 horas: +0,25 a ese estilo. Además, esas horas enseñan teoría a la mitad, como aprender haciendo |
| Una opción del catálogo con estilo (tocar en un ciclo de cumbia, producir un encargo de trap) | +0,25 a ese estilo al elegirla |
| Un estilo que no tocas durante 4 rondas | −0,25 por ronda, sin bajar de 1 (nunca se borra del todo) |

- Un estilo **en exploración que llega a 5 pasa a ser tuyo**. Queda como evento: "El french touch ya es parte de tu sonido".
- Puedes agregar un estilo nuevo cuando quieras: entra en exploración, con afinidad 2.
- **Las personas** (colaboradores que te acercan a su estilo) llegan con H5, cuando existan personas con memoria. Aquí solo queda el gancho.

---

## 3. Identidad: clara o versátil

Al cierre de cada ronda se lee tu perfil de estilos:

- **Dirección clara:** tu estilo principal tiene 7 o más, y como máximo otro estilo llega a 6. Las opciones de ese estilo ganan **+3**, porque la escena sabe quién eres.
- **Versátil:** 4 o más estilos con 5 o más. Las opciones marcadas como `versatil` (encargos, clases, producir a otros) ganan **+3**.
- **En búsqueda:** ninguna de las dos. Sin bono. Es normal al principio.

Ninguna de las tres es la correcta, y el juego no las castiga.

---

## 4. Situaciones con estilo

- Una situación u opción del catálogo puede declarar un `estilo`. Tu afinidad con ese estilo es un **modificador visible**, igual que una habilidad: **(afinidad − 5) × 1**, entre −5 y +5. A eso se suma el bono de identidad, si corresponde.
- Si te piden algo de un estilo que no tienes, la opción se puede tomar igual: es más difícil y te enseña ese estilo (+0,25).

---

## 5. La edad

- **No baja probabilidades.** El costo físico ya lo cargan la salud y los hábitos (H4).
- **Las situaciones pueden pedir una edad** (`edadMin` y `edadMax`). Con los años aparecen otras puertas: producir a otros, dar clases, mentorías. Las giras con trasnoche se dejan de ofrecer.
- **El epílogo elige la pregunta según la edad** (menos de 40, de 40 a 49, 50 o más).

---

## 6. El relato

- **Cada diciembre, una línea sobre tu año musical**, armada solo con el registro: "Este año produjiste sobre todo synth pop. El french touch ya es tuyo".
- **Epílogo:** "Partiste haciendo synth pop e indie a los 38. Terminas, a los 45, en electrónica instrumental". Le siguen los momentos en que cambió tu estilo principal.

---

## 7. Cambios técnicos

- **Plan:** `estiloProduccion` y `escucha: { horas, estilo }`.
- **Catálogo:** `estilo` y `versatil` en las opciones; `edadMin` y `edadMax` en las situaciones.
- **Consola:** tus estilos con su afinidad y tu identidad en cada ronda; en el plan (`h`), el estilo en que produces y lo que escuchas.
- **Simulador:** una política que explora un estilo nuevo y otra que se queda en uno, para comparar.
- **Tests:** uno por regla de §2 a §6.

---

## 8. Decisiones (para aprobar)

1. **La bolsa "escuchar con atención" va en el plan semanal.** *Recomiendo sí:* es práctica real y motiva.
2. **Bono de identidad de +3.** *Recomiendo sí*, y lo calibro con el simulador.
3. **Estilos en texto libre, con una lista sugerida** al crear la persona. *Recomiendo sí:* cuando lleguen datos reales (H2), la lista sugerida sirve para compararlos.
4. **Modificador de estilo de (afinidad − 5) × 1.** *Recomiendo sí:* pesa la mitad que una habilidad, porque el gusto ayuda pero no reemplaza el oficio.
5. **El olvido de estilos baja 0,25 por ronda después de 4 sin tocarlos, sin bajar de 1.** *Recomiendo sí.*
