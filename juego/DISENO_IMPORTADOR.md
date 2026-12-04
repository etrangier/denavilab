# DISENO_IMPORTADOR.md — Propuesta

Versión 0.1 · 2026-12-03 · **Para aprobar.** Permite **seguir tu partida a mano** desde donde va, en vez de empezar en diciembre de 2026. Es el punto 3 del `MAPA_PROMPT_DENAVI_LIFE.md`, y también lo que la propuesta de relaciones dejó pendiente: los vínculos de tu adenda.

**Este documento no trae ninguna cifra tuya.** Tus datos (pesos, salud, vínculos) van solo a un archivo local que git ignora. Las marcas **[DECIDIR]** están en §7.

---

## 1. Qué hay y qué falta

| Fuente | Qué trae |
|---|---|
| Prompt "Denavi: Life" §9 | **El estado completo al cierre de la R49**: variables, finanzas, contrato, rescates usados y obra |
| Prompt §10 | Las tiradas de R16 a R49 y las 12 renovaciones. De R1 a R15 solo hay letras: quedan como "desconocido" |
| Prompt §11 y §12 | Los personajes con su rol, y los hilos abiertos |
| Tu adenda | **Los vínculos al cierre de la R53**, reconstruidos del relato |

**Falta el estado de R50 a R53.** Tengo el estado completo de la R49, pero de la R53 solo los vínculos. Ver la decisión 1.

---

## 2. El archivo del snapshot

- **Vive en** `partidas/<nombre>.snapshot.local.json`. La carpeta `partidas/` ya está en el `.gitignore`: nunca sube al repo.
- **Lo escribo yo** desde el prompt y la adenda, y cada dato lleva su **origen** ("prompt §9", "adenda R53") y, si corresponde, la marca **sin verificar**.
- **El motor lo valida con zod**, como el perfil y las reglas.
- **El perfil sigue siendo tu perfil local** (`porvenir.local.json`): el snapshot dice cómo está la partida; el perfil dice quién eres al empezar. La edad sale del perfil y del calendario, como siempre.

---

## 3. Cómo se traducen las escalas de tu partida

Tu partida usó escalas de 0 a 10 que el motor ya reemplazó por cantidades reales. Esta es la traducción:

| En tu partida | En el motor | Regla |
|---|---|---|
| Dinero personal (1–10) | **Pesos** | Se usa el colchón en pesos que trae §9, no el puntaje |
| Deuda | Deudas | Saldo de §9 |
| Motivación, reputación | Igual | Mismo valor |
| Energía y bienestar | Salud | Mismo valor |
| Contactos (14) | Contactos (0–10) | **Tope 10**, marcado: tu partida pasó el tope |
| Horas útiles a la semana | Plan: horas para producir | Mismo valor |
| Teclado y armonía | Teclado y teoría | Mismo nivel, con decimales |
| Sonido | Producción y mezcla | Se ajustan para que el sonido derivado (con tu equipo) dé el mismo valor |
| Voz y letra | Letras | Mismo nivel. Canto queda en 0 (no cantas): la voz sale de tu colaboradora |
| Catálogo (1–10) | Canciones publicadas | **[DECIDIR 3]** |
| Audiencia (1–10) | Oyentes mensuales | **[DECIDIR 3]** |
| Rescates usados | `cuerda.usos` | Reputación 2 de 2; las demás, 0 |
| Fondo incumplido | Penalización del Fondo | −10 |
| Álbum ambient en mezcla | Canciones terminadas sin publicar | 12, con el hilo "falta masterizar" |
| Credibilidad y trabajo | Sin equivalente | **[DECIDIR 4]** |

**Hitos** que salen del historial: primer tema publicado, primera vez en vivo (R15), colaborador (Valeria), postular y ganar el Fondo (R22–R23), lanzamiento con sello ("Estrecho"), fecha fuera de la región (R31), nota en un medio (R32) y libre de deuda (2031). La etapa se calcula con esos hitos, como siempre.

---

## 4. Tu gente

- Los **12 personajes** de §11 y la adenda entran como personas, con el rol de §11 y el vínculo de la adenda.
- **Origen:** "reconstruido del relato, R53".
- **Valeria** entra en pausa ("silencio abierto"). El amigo de Concepción entra con vínculo 4.
- **Faltan la confianza y el año en que se conocieron.** Si no me los das, la confianza queda igual al vínculo y el año queda sin verificar (decisión 5).

---

## 5. El historial

- Las **tiradas de R16 a R49** entran al registro como historia conocida, con dado, umbral y resultado. Las **12 renovaciones**, con su dado.
- **De R1 a R15** queda un evento: "Rondas 1 a 15: elecciones conocidas, detalle desconocido".
- El epílogo y la crónica cuentan la partida desde la R1, no desde la importación.
- **La semilla nueva parte en la importación.** El azar de tu partida a mano no se puede reconstruir; desde la R50, todo queda registrado y se puede repetir como cualquier partida.

---

## 6. Lo que cambia en el motor

- **`motor/importar.ts`:** el esquema del snapshot y `importarPartida(perfil, snapshot, semilla, mundo)`, que arma el estado de la ronda siguiente y prepara su situación.
- **Guardado:** una partida importada se guarda como "snapshot + semilla + jugadas", así que también se puede repetir.
- **Consola:** `npm run motor -- --importar partidas/<nombre>.snapshot.local.json`. Antes de jugar, muestra todo lo marcado sin verificar.
- **Tests:** con un snapshot **inventado** en `test/`, nunca con el tuyo.
- **Calendario:** el prompt dice que la R49 es enero–marzo 2039; para el motor, la R49 es diciembre 2038–febrero 2039, porque la ronda 1 empieza en diciembre de 2026. Ver la decisión 2.

---

## 7. Decisiones (para aprobar)

1. **Desde dónde sigues.** No tengo el estado de R50 a R53, solo los vínculos.
   - **a)** Importo la **R49** y sigues en la **R50**, con los vínculos de la adenda marcados "de la R53". *Recomiendo esta:* puedes jugar hoy.
   - **b)** Me cuentas R50 a R53 (opción, dado y resultado, como en §10) e importo la R53.
2. **El calendario del motor manda:** sigues en la R50 = marzo–mayo 2039. La renovación de diciembre 2039 cae igual al cierre de la R52. *Recomiendo sí.*
3. **Catálogo y audiencia:** tu partida los dejó en 10/10, en una escala que ya sabías que tenía tope. Te pido **las canciones publicadas y los oyentes mensuales de Denavi en la ficción** al cierre de la R49. Si no los tienes, uso la traducción por tramos de la escalera (catálogo 10 = 30 canciones; audiencia 10 = 100.000 oyentes) **marcada sin verificar**. Ojo: 100.000 oyentes mensuales es mucho para un proyecto independiente de Magallanes. *Recomiendo que me des los números.*
4. **Credibilidad y trabajo no existían en tu partida.** Propongo trabajo 7 (12 renovaciones seguidas) y credibilidad 6 (un Fondo ganado, un EP con sello y una playlist, menos un convenio incumplido), **marcados sin verificar**. *Recomiendo sí.*
5. **Confianzas y años:** si me los das, entran; si no, confianza igual al vínculo y año sin verificar. *Recomiendo dármelos al menos para Néstor, Rosario, Teresa, Cecilia, Pablo, Valeria y tu amigo de Concepción.*
6. **Los hilos abiertos** de §12 (masterizar el álbum, reparar con Valeria, el taller en el CFT, el rig frágil) **no entran en el importador**. Serán situaciones del catálogo en una propuesta aparte. *Recomiendo sí,* para no mezclar el traslado de datos con mecánicas nuevas.
