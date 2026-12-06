# DISENO_IMPORTADOR.md — Propuesta

Versión 0.2 · 2026-12-03 · **Aprobada el 2026-12-03** (las 7 decisiones de §7). Permite **seguir tu partida a mano** desde donde va, en vez de empezar en diciembre de 2026.

- **v0.1** importaba la R49.
- **v0.2** importa la **R85**: la adenda v3 trae el estado al cierre de la R85 (verano de 2048 en la ficción).

**Este documento no trae ninguna cifra tuya.** Tus datos de la partida (pesos, edad, salud, vínculos) van solo a un archivo local que git ignora. Las marcas **[DECIDIR]** están en §7.

---

## 1. Qué hay y qué falta

| Fuente | Qué trae |
|---|---|
| Prompt "Denavi: Life" (R49) | Tiradas de R16 a R49, renovaciones hasta 2038, personajes y su rol |
| Adenda de vínculos (R53) | Vínculos de 12 personas |
| **Adenda v3 (R85)** | **El estado al cierre de la R85:** pesos, deuda, motivación, reputación, energía, contactos, oyentes, habilidades, contrato, piezas nuevas, el taller adjudicado, vínculos, eje musical y la línea de tiempo de R54 a R85 |

**Faltan:**
- **Las tiradas de R50 a R53.** Quedan como "desconocido", igual que R1 a R15.
- **Las canciones publicadas.** El catálogo sigue en 10/10.
- **La credibilidad y el trabajo**, que tu partida no usaba.
- **Los vínculos actuales de quienes la adenda v3 no nombra** (Néstor, Rosario, Pablo, Denisse, Marcela, Camila, Ignacio y tu amigo de Concepción). Solo tengo su valor de la R53.

---

## 2. El archivo del snapshot

- **Vive en** `partidas/<nombre>.snapshot.local.json`. La carpeta `partidas/` ya está en el `.gitignore`: nunca sube al repo.
- **Lo escribo yo** desde las tres fuentes. Cada dato lleva su **origen** ("adenda v3 §1", "adenda R53") y, si corresponde, la marca **sin verificar**.
- **El motor lo valida con zod**, como el perfil y las reglas.
- **Es ficción de tu partida, separada de tu perfil real.** El perfil local (`porvenir.local.json`) dice quién eras al empezar, en 2026. El snapshot dice cómo está tu personaje en 2048. La adenda pide no mezclarlos, y no se mezclan.

---

## 3. Cómo se traducen las escalas de tu partida

| En tu partida | En el motor | Regla |
|---|---|---|
| Dinero personal (1–10) | **Pesos** | El colchón en pesos de la adenda v3, no el puntaje |
| Deuda | Deudas | Sin deudas |
| Motivación, reputación | Igual | Mismo valor (los dos en el tope; ver la decisión 6) |
| Energía y bienestar | Salud | Mismo valor |
| Contactos | Contactos (0–10) | **Tope 10**, marcado: tu partida pasó el tope |
| Audiencia | **Oyentes mensuales** | El número de la adenda v3 |
| Catálogo (1–10) | Canciones publicadas | **[DECIDIR 3]** |
| Sonido | Producción y mezcla | Se ajustan para que el sonido derivado (con tu equipo) dé el mismo valor |
| Voz y letra | Letras | Mismo nivel. Canto queda en 0: la voz sale de tus colaboradoras |
| Teclado y armonía | Teclado y teoría | Mismo nivel, con decimales |
| Eje musical (§4 de la adenda v3) | **Estilos con afinidad** | Ambient y sampleo íntimo, colaboración vocal con espacio, pop y synth pop, y experimental, con sus niveles. "Ambient con voz de archivo" entra **explorando**. "Pedagogía/taller" no es un estilo: cuenta para la identidad versátil |
| Contrato renovado hasta diciembre de 2048 | Empleo y renovación | La próxima tirada cae al cierre de la ronda de septiembre–noviembre de 2048 |
| Taller de sampleo adjudicado | **Fuente de ingreso** con horas | Unas 10 horas por trimestre (casi 1 a la semana) durante 2 rondas. El pago no está en la adenda: **[DECIDIR 4]** |
| "Saludos a las estancias" sin publicar | Canción terminada sin publicar | Con la nota "falta permiso de la familia de la locutora" |
| Audiometría con pérdida leve | Nota en el snapshot | Entra como mecánica en "cuerpo, edad y oído" (MAPA) |
| Rescates usados | `cuerda.usos` | Lo último conocido (R49): reputación 2 de 2, marcado sin verificar |

**Hitos** que salen del historial: primer tema publicado, primera vez en vivo, colaborador, postular y ganar el Fondo, lanzamiento con sello ("Estrecho"), fecha fuera de la región, nota en un medio y libre de deuda. La etapa se calcula con esos hitos, como siempre.

---

## 4. Tu gente

| Persona | Vínculo | Estado | Origen |
|---|---|---|---|
| Inés Valdebenito | De la adenda v3 | Abierto (reparado en R77) | Adenda v3 |
| Lorena Quiroga | De la adenda v3 | Abierto. Nota: "cena pendiente, 6 postergaciones" | Adenda v3 |
| Gustavo Alarcón | De la adenda v3 | Abierto | Adenda v3 |
| Valeria Núñez | De la adenda v3 | **Cerrado** (rota en R64, sin intentos de reparación) | Adenda v3 |
| Cecilia Ojeda, Teresa Aguilar | Su valor de la R53 | Abierto ("respeto recuperado", "aliada") | Adenda R53 + v3, **sin verificar** |
| Néstor, Rosario, Pablo, Denisse, Marcela, Camila, Ignacio, tu amigo de Concepción | Su valor de la R53 | Abierto | Adenda R53, **sin verificar para la R85** (decisión 5) |

- **Elvira Soto no entra como persona de tu red:** nunca la conociste. Su permiso es un hilo abierto que pertenece a la mecánica de consentimiento de archivo.
- **Confianza y año en que se conocieron:** si no los tengo, la confianza queda igual al vínculo y el año sin verificar.

---

## 5. El historial

- Las **tiradas de R16 a R49** (del prompt) y las de **R54 a R85** que la adenda v3 trae con dado (R84: 25; R85: 64 contra 60) entran al registro como historia conocida. **Todas las renovaciones** (2027–2047), con su dado.
- Las rondas que la adenda v3 cuenta sin dado entran como eventos de la historia: R64, R69, R76, R77, R78 y siguientes.
- **R1 a R15 y R50 a R53** quedan como "detalle desconocido".
- El epílogo y la crónica cuentan la partida desde la R1.
- **La semilla nueva parte en la importación.** Desde la R86, todo queda registrado y se puede repetir.

---

## 6. Lo que cambia en el motor

- **`motor/importar.ts`:** el esquema del snapshot e `importarPartida(perfil, snapshot, semilla, mundo)`, que arma el estado de la ronda siguiente y prepara su situación.
- **Guardado:** una partida importada se guarda como "snapshot + semilla + jugadas", así que también se puede repetir.
- **Consola:** `npm run motor -- --importar partidas/<nombre>.snapshot.local.json`. Antes de jugar, muestra todo lo marcado sin verificar.
- **Tests:** con un snapshot **inventado** en `test/`, nunca con el tuyo.
- **Calendario:** la adenda dice que la R85 es enero–marzo 2048. Para el motor, la R85 es diciembre 2047–febrero 2048, porque la ronda 1 empieza en diciembre de 2026.

---

## 7. Decisiones (para aprobar)

1. **Importo la R85 y sigues en la R86.** La R49 queda solo como historia. *Recomiendo sí:* es donde va tu partida.
2. **El calendario del motor manda:** la R86 es marzo–mayo 2048, y la renovación de diciembre de 2048 cae al cierre de la ronda de septiembre–noviembre. *Recomiendo sí.*
3. **Canciones publicadas.** Si me das el número, entra. Si no, uso la traducción de la escalera (catálogo 10 = 30 canciones) **marcada sin verificar**. *Recomiendo que me lo des.*
4. **Credibilidad, trabajo y el pago del taller.** No existen en tu partida. Propongo:
   - **trabajo 8**, por 21 renovaciones seguidas y un taller adjudicado;
   - **credibilidad 7**, por el Fondo, el sello, la playlist y la adjudicación del CFT, menos el convenio incumplido;
   - el taller **sin pago extra**, como parte de tu contrato.

   Los tres marcados sin verificar. *Recomiendo sí,* salvo que me digas otra cosa.
5. **Las 8 personas que la adenda v3 no nombra** entran con su valor de la R53, marcadas sin verificar. *Recomiendo sí.* Si en 32 rondas alguien se alejó, dímelo y lo ajusto.
6. **Motivación y reputación entran en 10**, aunque la adenda v3 (§6.1) dice que el tope es una falla. Lo que hacer con el tope va en la propuesta de ajustes de reglas, no aquí. *Recomiendo sí,* para no mezclar el traslado de datos con reglas nuevas.
7. **Los hilos abiertos no entran en el importador como mecánicas:** la cena con Lorena, el permiso de Elvira, las cintas sin forma y Valeria. Quedan como notas del snapshot, y cada uno llega con su propuesta según el orden del `MAPA_PROMPT_DENAVI_LIFE.md`. *Recomiendo sí.*
