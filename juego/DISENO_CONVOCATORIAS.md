# DISENO_CONVOCATORIAS.md — Propuesta

Versión 0.2 · 2026-12-04 · **Aprobada e implementada** (DISENO §24; calibración en §9). Es el punto 4 del orden de la adenda v3 (`MAPA_PROMPT_DENAVI_LIFE.md`):
- oportunidades con caducidad y requisitos (§6.6);
- la fórmula de adjudicación del CFT (§6.7);
- el costo de lo que dejas pasar (§6.4);
- tu tercer patrón, "avisar a tiempo y empezar por lo incómodo (carta antes que texto)" (§5).

Las marcas **[DECIDIR]** están en §8.

---

## 1. Lo que medí

Con 200 partidas de 10 años por política:

| Política | El Fondo aparece (veces en 10 años) | Postulas | Ventanas que se cierran sin postular | Éxito al elegir una opción de situación | Ofertas de personas que dejas pasar |
|---|---|---|---|---|---|
| cuidadosa | 1,4 | 0,6 | 5,1 | 67% | 13% |
| diez horas | 1,5 | 0,7 | 4,8 | 66% | 13% |
| ambiciosa | 1,6 | 1,6 | 2,5 | 78% | 0% |
| segura | 0 | 0 | 0 | 82% | 4% |

- **El Fondo depende de la suerte.** Es una situación más del sorteo, así que en 10 ventanas aparece una o dos veces. Las otras se cierran sin que hayas podido postular, y el juego igual te avisa "no postulaste".
- **Postular es un solo trimestre:** eliges la opción y listo. No hay carta, ni anexo, ni plazo que se te pueda pasar.
- **Lo que dejas pasar no se ve.** Si eliges otra cosa, la oferta simplemente desaparece.
- **Muchos éxitos fáciles:** dos de cada tres opciones salen bien. La adenda lo dice así: faltan costos de oportunidad.
- **En tu partida:**
  - perdiste la ventana del CFT en 2044 y en 2045;
  - en 2046 la postulación fue inadmisible porque faltó la carta;
  - perdiste también la ventana complementaria;
  - ganaste en 2047, postulando con margen.

  Nada de eso puede pasar hoy en el motor.

---

## 2. Parte A: las convocatorias tienen calendario y requisitos

- **Una convocatoria es un objeto con fechas,** no una situación del sorteo:
  - **Anuncio:** un trimestre antes de abrir, el juego avisa: "En marzo abre el Fondo de la Música: cierra en junio y pide una carta de compromiso".
  - **Ventana:** los trimestres en que puedes postular.
  - **Cierre:** si no postulaste, queda en "Lo que dejaste pasar" (parte D).
- **Requisitos:**
  - **La carta.** Se la pides a una persona de tu red con vínculo 3 o más. Cuesta 2 horas. La probabilidad es 50% + 5% por punto de vínculo, y la confianza suma como siempre. Pedirla cuenta como verla. Si falla, no alcanzó a mandártela y puedes volver a pedirla. Vale solo para la convocatoria de ese año.
  - **El anexo** va dentro de la postulación: son las horas de formular (proyecto, presupuesto, programa).
- **Postular** es la opción con la fórmula y el dado. Aparece durante toda la ventana. **Si te falta la carta, la opción lo dice ("sin la carta: será inadmisible").** Si la eliges igual, gastas las horas, no hay dado y queda registrado como inadmisible. Es tu R78.
- **Mientras una convocatoria está abierta,** sus pasos pendientes aparecen como opciones, dos como máximo: pedir la carta y postular. Compiten con todo lo demás: **cada paso ocupa la única elección del trimestre.** Ese es el costo de oportunidad principal.
- **Ventana complementaria:** si la ventana se cerró sin una postulación válida, hay 30% de que se abra una complementaria al trimestre siguiente, de un solo trimestre. Si ya tenías la carta, la conservas.
- **Las dos convocatorias de esta propuesta:**

  | Convocatoria | Anuncio | Ventana | Resultado | Fórmula | Si ganas |
  |---|---|---|---|---|---|
  | **Fondo de la Música** (ficticio) | dic–feb | mar–may y jun–ago | 2 trimestres después | La de hoy: 30% + catálogo + contactos, y la penalización si incumpliste | Convenio con hitos, como hoy |
  | **Concurso de talleres del instituto** (el CFT de tu partida) | mar–may | jun–ago y sep–nov | el trimestre siguiente | La de tu partida (parte B) | Taller desde marzo, como fuente de ingreso con horas fijas |

  - **En el Fondo, Daniela sigue:** postular con su ayuda cuesta $150.000 y menos horas.
  - Las fechas del instituto son de juego (sin verificar). Las del Fondo ya están marcadas así.
- **Las situaciones `fondo_musica` y `taller_instituto` dejan de salir en el sorteo:** las reemplazan estas convocatorias **[DECIDIR]**. El festival de verano y la residencia del ciclo siguen siendo ofertas.

## 3. Parte B: la fórmula del instituto, la de tu partida

- **Probabilidad = 50% + 3% por punto de reputación sobre 6 + 5% si la carta es de un aliado.**
- **Un aliado** es alguien de tu red con vínculo 7 o más. Con vínculo de 3 a 6, la carta vale, pero no suma.
- Se muestra como cualquier modificador: "Tu reputación (8, sobre 6) +6", "Carta de una aliada (Teresa) +5".
- Con la reputación en 10 y la carta de Teresa queda en 67%, cerca de los ~64 de tu R84.

## 4. Parte C: avisar a tiempo y empezar por lo incómodo

- **Postular con margen suma +5:** es postular antes del último trimestre de la ventana. "Postulaste con margen" aparece como modificador.
- **Tus patrones,** como en DISENO §23: cada diciembre en "Tu año en la vida" y en el epílogo, sin efecto en las probabilidades.
  - **Empezar por lo incómodo:** pediste la carta antes de formular. "Pediste la carta a Teresa antes de escribir una línea."
  - **Dejar la ventana a medio camino:** empezaste los requisitos y no postulaste. "Tenías la carta del Fondo y dejaste cerrar la ventana."
  - **Avisar a tiempo:** si postulas con margen después de haber perdido una ventana, queda una entrada en tu diario, como al romper un patrón: "Esta vez postulaste con margen".

## 5. Parte D: lo que dejas pasar se ve

- **"Lo que dejaste pasar"** es un registro nuevo. Entra ahí:
  - una convocatoria que se cerró sin una postulación válida;
  - una oferta de carrera de una persona (con ingreso, fuente o fórmula) en un trimestre en que elegiste otra cosa.

  Cada una se anota con su probabilidad y su valor esperado. Por ejemplo: "El Fondo (41%: ~$370.000 de los $900.000 en honorarios)" o "La residencia en el ciclo (55%, $80.000 al mes por un año)".
- **"Tu año en la vida"** lo resume en diciembre: "Este año dejaste pasar 3 oportunidades, con un valor esperado de ~$1,2 M. Elegiste: la pausa, la mezcla, la cena con Lorena." No es un castigo: es el precio visible de lo que elegiste.
- **Las ofertas de personas no esperan.** Si dejas pasar la oferta de una persona, esa situación no vuelve durante 4 trimestres: llamaron a otra persona.
- Las instituciones no dejan de llamarte: la convocatoria vuelve el año siguiente.

---

## 6. Lo que cambia en el resto

- **Consola:** una sección "Convocatorias" en cada ronda. Por ejemplo: "Fondo de la Música · cierra en junio · carta ✓ (Beto) · falta postular".
- **Simulador:**
  - la cuidadosa y diez horas piden la carta en el anuncio y postulan con margen si no hay algo urgente;
  - la ambiciosa postula siempre, tenga o no la carta;
  - "no cuida" no pide cartas, así que no puede postular.
- **Importador:** el snapshot puede traer convocatorias en curso y ventanas perdidas. Tu R85 no trae ninguna abierta (el taller ya está adjudicado y corre desde marzo de 2048); trae como historia tus ventanas perdidas de 2044, 2045 y 2046.
- **Reglas:** todos los números en `config/reglas.json` (`convocatorias`). Las fechas y montos de juego quedan marcados sin verificar.
- **Tests:** un test por regla.

## 7. Lo que no entra aquí

- **Festival de verano y residencia como convocatorias:** quedan como ofertas, y se pueden convertir después con la misma mecánica.
- **Contexto institucional en la renovación** (recortes): va aparte.
- **Bajar la probabilidad de las opciones:** no se toca. El costo viene de los pasos que ocupan trimestres y de lo que dejas pasar, no de dados más duros.

---

## 8. Decisiones (para aprobar)

1. **Parte A: convocatorias con anuncio, ventana, cierre y carta obligatoria;** postular sin carta es inadmisible; ventana complementaria con 30%. El Fondo y el concurso del instituto **reemplazan** a sus situaciones del sorteo. *Recomiendo sí:* hoy el Fondo depende de la suerte, y la carta es lo que pasó en tu partida.
2. **Parte B: la fórmula del instituto:** 50% + 3% por punto de reputación sobre 6 + 5% si la carta es de un aliado (vínculo 7 o más). *Recomiendo sí:* es tu fórmula.
3. **Parte C: postular con margen suma +5,** y tres patrones como relato (empezar por lo incómodo, dejar la ventana a medio camino y avisar a tiempo), con una entrada en el diario al avisar a tiempo. *Recomiendo sí.* El +5 es mío, no de tu partida: si prefieres, el margen queda solo como relato.
4. **Parte D: "Lo que dejaste pasar"** con su valor esperado en "Tu año en la vida", y las ofertas de personas que no vuelven en 4 trimestres. *Recomiendo sí.*
5. **Meta de calibración:**
   - la cuidadosa postula al Fondo 3 veces o más en 10 años (hoy 0,6);
   - su Game Over no sube más de 2 puntos;
   - llegar a Circuito no baja más de 4 puntos. Si sube, te lo reporto: postular deja de depender de la suerte.

   *Recomiendo sí.* Si no se cumple, ajusto los números y te los reporto antes de hacer commit.

**Implementación:** un commit por parte, un test por regla y la tabla del simulador antes y después. Tu partida importada se vuelve a probar.

---

## 9. Implementación y calibración (2026-12-04)

Las cinco decisiones quedaron aprobadas tal cual. Hubo dos ajustes de calibración que no estaban en la propuesta: el primero lo hice yo y el segundo lo decidió el dueño.

- **Si pedir la carta sale mal, no hay pelea.** Antes, un gran fracaso al pedirla era pelea, y las peleas de la cuidadosa subían de 0,19 a 0,53. Ahora simplemente no alcanzó a mandártela: el vínculo no baja y puedes volver a pedirla.
- **La carta llega sola si cuidas a esa persona** (decisión del dueño). Si en tu semana cuidas a alguien con vínculo 3 o más, al cierre de cada ronda se tira el mismo dado de pedirla, desde el anuncio hasta el cierre. Es la persona que cuidas con más vínculo, y el dado es 50% + 5% por punto de vínculo + su confianza. Si sale, la carta llega sin ocupar el trimestre. Si no cuidas a nadie que pueda dártela, pedirla sigue ocupando el trimestre ("carta antes que texto"). Va en `convocatorias.carta.alCuidar` y la consola lo avisa: "puede llegarte sola si sigues cuidando a X".
  - **Por qué:** pedir la carta ocupaba el 22% de los trimestres y bajaba Circuito 4 a 7 puntos, porque había menos conciertos y notas.

**Simulador**, 500 partidas por política, 10 años, mismas semillas:

| Política | Game Over | Circuito o más | Postulaciones al Fondo | Ganan el Fondo | Peleas |
|---|---|---|---|---|---|
| cuidadosa, antes | 14,4% | 39,8% | 0,6 | 18% | 0,19 |
| cuidadosa, con convocatorias | 15,4% | 44,4% | 2,7 | 51% | 0,14 |
| diez horas, antes | 13,2% | 44,8% | 0,7 | 32% | — |
| diez horas, con convocatorias | 13,2% | 45,4% | 3,0 | 60% | 0,16 |
| no cuida, antes | 19,8% | 38,2% | — | 20% | — |
| no cuida, con convocatorias | 17,0% | 19,0% | 0 | 0% | 0,24 |

- **Metas:**
  - Game Over: +1 punto. ✅
  - Circuito o más: no baja, sube 4,6 puntos (postular deja de depender de la suerte). ✅
  - Postular al Fondo 3 veces o más: queda en 2,7. ❌ Es el techo: la cuidadosa postula a casi todos los Fondos en que puede. En 10 años, el Fondo no se le abre 3,8 años porque sigue en Maquetas, 1,8 porque su credibilidad está bajo 3 y 0,9 porque ya tiene un convenio. Subirlo pediría bajar esos requisitos, que no estaban en la propuesta.
- **"No cuida" no pide cartas en el simulador**, así que nunca postula al Fondo, y llega mucho menos a Circuito.
- **Tu partida importada** (R85, la cuidadosa, 5 años, 200 partidas):

  | Resultado | Valor |
  |---|---|
  | Game Over | 0% |
  | Postulaciones resueltas | 7,3 |
  | Cartas | 9,4 |
  | Talleres del instituto ganados | 2,7 |
  | Convenios del Fondo | 1,7 |
  | Ventanas nuevas perdidas | 1,4 |

**Notas de implementación:**
- Sin nadie con vínculo 3 o más, la carta se pide a una institución que te conoce, con 40%.
- La confianza suma 1 por punto a la carta.
- El importador trae solo las ventanas perdidas (`carrera.ventanasPerdidas`), no convocatorias en curso.
- El taller ganado empieza en marzo (`fuente.mesInicio`): antes no paga ni ocupa horas.
- Las fechas, el pago del taller y el costo de la ayuda de Daniela quedan en `convocatorias.sinVerificar`.
- 262 tests (`test/convocatorias.test.ts`).
