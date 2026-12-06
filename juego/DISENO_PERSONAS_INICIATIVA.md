# DISENO_PERSONAS_INICIATIVA.md — Propuesta

Versión 0.1 · 2026-12-04 · **Aprobada el 2026-12-04** (las 6 decisiones de §8). Es el punto 3 del orden de la adenda v3 (`MAPA_PROMPT_DENAVI_LIFE.md`): personas con iniciativa y memoria (§6.9), probabilidades según el contexto (§6.5) y tus patrones devueltos como relato (§5). Las marcas **[DECIDIR]** están en §8.

---

## 1. Lo que medí

Con 200 partidas de 10 años por política:

| Política | Rondas con una opción de tu gente | La eliges | Máximo de rondas seguidas postergando a la misma persona |
|---|---|---|---|
| cuidadosa | 84% | 1% | 27 |
| diez horas | 84% | 1% | 25 |
| cuida su gente | 65% | 23% | 6 |
| no cuida | 92% | 0% | 31 |

- **Postergar a alguien no cuesta nada.** Puedes dejar pasar a la misma persona durante 6 o 7 años y el juego no lo registra.
- **Nadie te busca.** Todas las opciones con tu gente nacen de ti: retomar, visitar, cenar, reparar. En tu partida, Lorena te escribió primero dos veces y a la tercera dejó de insistir.
- **La cena con Lorena no podría pasar hoy en el motor:** la cena solo aparece para agradecer una ayuda.

---

## 2. Parte A: te escriben primero

- Cada trimestre, **una persona como máximo puede escribirte**. Tiene que estar abierta, con vínculo 5 o más, y llevar 2 trimestres o más sin verte.
- **La probabilidad** es 15%, más 5% por cada punto de vínculo sobre 5, con tope de 40%. Así, quien más te quiere te busca más.
- **Aparece como una opción:** "Le respondes a Lorena, que te escribió". Cuesta 2 horas y nada de plata, y lleva **+10, "Ella te buscó primero"**.
- **Si te escribió y no respondes, vuelve a escribirte una vez más.** Después de dos mensajes sin respuesta, **deja de escribir** hasta que tú la busques. Lo recuerda: queda en su historia.

## 3. Parte B: las postergaciones cuentan

- **Una postergación** es un trimestre en que **alguien te esperaba**, su opción estaba en la mesa y elegiste otra cosa. Te espera alguien que:
  - te escribió (parte A);
  - tiene una conversación pendiente contigo después de una pelea;
  - tiene una invitación pendiente, como la cena con Lorena.

  Retomar, visitar o reparar no cuentan: ahí eres tú quien tendría que buscar.
- **Cada postergación resta −5 a las opciones con esa persona**, con un máximo de −20, y se ve como modificador: "La postergaste 3 veces".
- **Cada 3 postergaciones, su vínculo baja −1.**
- **Cuando por fin vas,** el contador vuelve a 0, pero su historia guarda cuántas veces la hiciste esperar.
- **La consola lo muestra en "Tu gente":** "Lorena Quiroga · te espera (6 postergaciones)".
- **Invitación pendiente:** es la forma de traer al motor la cena con Lorena. El importador la carga con sus 6 postergaciones, y la cena aparece como opción hasta que la hagas o se rompa el vínculo.

## 4. Parte C: reparar sin justificarte

- **Cuando hay una conversación difícil o una reparación,** el juego ofrece **dos opciones**, no una:
  - **"Le pides perdón sin justificarte":** +15.
  - **"Le explicas tus razones":** −15. Si falla, la pelea sigue abierta (en la reparación, el próximo intento espera el doble).
- Es lo que pasó en tu partida: con Valeria (R64), el "aunque" arruinó la disculpa; con Inés (R77), reparaste sin justificarte.

## 5. Parte D: tus patrones, devueltos como relato

El motor ya registra todo. Esta parte lo **lee** cada diciembre, en "Tu año en la vida", y en el epílogo:

- **Evitación productiva.** Si en el año postergaste 3 veces o más a alguien que te esperaba mientras elegías opciones de carrera. Por ejemplo: "Este año hiciste esperar a Lorena 4 veces. Elegiste lo concreto: el taller, la mezcla, la postulación".
- **Corregir o controlar.** Si una opción con alguien de vínculo 7 o más terminó en gran fracaso. Por ejemplo: "Volvió a pasar con alguien que quieres: Inés, R76".
- **Romper el patrón.** Si respondes después de 3 postergaciones o más, o reparas sin justificarte. Queda una entrada en tu diario: "Fuiste a ver a Lorena después de hacerla esperar". Así suma resiliencia, como lo demás del diario.

Los patrones **no cambian las probabilidades**: solo te los muestran. El efecto ya lo ponen las partes A a C.

"Avisar a tiempo y empezar por lo incómodo" (tu tercer patrón) necesita convocatorias con plazo y requisitos, así que llega en el punto 4 del MAPA.

## 6. Parte E: tu red crece con personas, no con un número

- En la propuesta anterior quedó pendiente qué hacer con los contactos sobre 10 (tu partida llegó a 20).
- **Propuesta:** cuando una opción con una persona del catálogo que no está en tu red **sale bien**, esa persona **entra a tu red** con vínculo 3 y confianza 3 (por ejemplo, el curador de una playlist o la dueña de un bar).
- **Tope de 20 personas.** Pasado ese número, entra solo si desplaza a alguien en pausa.
- La variable contactos sigue de 0 a 10. Tu red real son las personas, cada una con su nombre y su historia.

---

## 7. Lo que cambia en el resto

- **Simulador:** la cuidadosa y diez horas responden a quien les escribió si ya lo postergaron 2 veces; "no cuida" nunca responde. Esto mide el costo de postergar.
- **Importador:** el snapshot puede traer postergaciones e invitaciones por persona. Tu partida carga a Lorena con 6 postergaciones, dos mensajes sin responder y la cena pendiente.
- **Tests:** un test por regla.

---

## 8. Decisiones (para aprobar)

1. **Parte A: te escriben primero** (15% + 5% por punto de vínculo sobre 5, tope 40%; +10 al responder; dejan de escribir tras 2 mensajes sin respuesta). *Recomiendo sí:* es lo que más falta para que tu gente se sienta viva.
2. **Parte B: las postergaciones cuentan** (−5 por postergación, hasta −20; vínculo −1 cada 3), **solo cuando alguien te esperaba**. *Recomiendo sí:* si contara cada opción que dejas pasar, el castigo sería constante y poco realista.
3. **Parte C: reparar sin justificarte (+15) o explicando tus razones (−15).** *Recomiendo sí.*
4. **Parte D: tus patrones como relato,** sin efecto en las probabilidades, y una entrada en el diario cuando rompes el patrón. *Recomiendo sí.*
5. **Parte E: las personas del catálogo entran a tu red cuando sale bien una opción con ellas** (vínculo 3, tope 20 personas). *Recomiendo sí.* Si prefieres dejarla para después, las partes A a D se sostienen solas.
6. **Meta de calibración:**
   - "no cuida" termina con menos cercanas y más Game Over por motivación o salud que hoy;
   - el Game Over de la cuidadosa no sube más de 2 puntos;
   - llegar a Circuito no baja más de 4 puntos.

   *Recomiendo sí.* Si no se cumple, ajusto los números y te los reporto antes de hacer commit.

**Implementación:** un commit por parte, un test por regla y la tabla "Tu gente y tu crecimiento" del simulador antes y después. Tu partida importada se vuelve a probar.

---

## 9. Calibración (2026-12-04)

**Primera tanda:** las metas se cumplían, pero las **peleas y rupturas se multiplicaron por seis** (cuidadosa: 0,23 → 1,46 peleas por partida). La causa era la parte E: entran unas 7 personas nuevas por partida, con vínculo 3, y un gran fracaso con alguien que apenas conoces se volvía pelea y, sin conversar, ruptura.

**Ajuste (regla nueva, confirmada por el dueño el 2026-12-04):** con vínculo **bajo 5**, un gran fracaso **no es pelea**: la relación se enfría (vínculo −1). Con quien ya hay vínculo, sigue siendo pelea.

**Ajuste del simulador:** "cuida su gente" elegía a su gente casi todos los trimestres (ahora hay más opciones con personas) y su carrera caía de 31% a 8% en Circuito. Ahora responde, conversa, repara y agradece, pero no retoma ni visita a quien no está en su semana.

Resultado (500 partidas por política, 10 años; mismas semillas):

| Política | Game Over antes → ahora | GO por motivación o salud | Circuito o más | Peleas por partida |
|---|---|---|---|---|
| cuidadosa | 14,6% → 14,4% | 0,8% → 0,8% | 38,6% → 39,8% | 0,23 → 0,19 |
| diez horas | 12,8% → 13,2% | 0,4% → 0,4% | 46,4% → 44,8% | 0,25 → 0,20 |
| cuida su gente | 20,2% → 19,0% | 0,8% → 0,6% | 32,8% → 40,4% | 0,20 → 0,22 |
| no cuida | 22,0% → 19,8% | **6,4% → 7,6%** | 38,6% → 38,2% | 0,20 → 0,19 |

- ✅ El Game Over de la cuidadosa no sube.
- ✅ Llegar a Circuito no baja más de 4 puntos.
- ✅ "No cuida" pierde más por motivación o salud (sus cercanas ya estaban en 0).
- **Tu partida importada (R85),** jugando con cuidado 5 años (200 partidas): Game Over 1,5%; la cena con Lorena se hace en la primera ronda, porque ya la habías postergado 6 veces; tu red llega a unas 18 personas.
