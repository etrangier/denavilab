# DISENO_FINANZAS_Y_HORAS.md — Propuesta (H4)

Versión 0.1 · 2026-12-03 · **Aprobada el 2026-12-03** (las 7 decisiones de §11). Cubre lo que `DISENO_VARIABLES_Y_NARRATIVA.md` dejó para H4: pesos, deuda, caja derivada, horas, habilidades por horas, hábitos, `sonido` y `voz`, ingresos musicales y la meta. Las marcas **[DECIDIR]** están reunidas en §11, cada una con una recomendación.

Ninguna cifra personal entra al repo. Los números de abajo son del perfil de ejemplo (inventados) o valores de juego marcados `sin_verificar`.

---

## 1. Principio

El trimestre se juega en **pesos y horas**. Los estados de 0 a 10 que tiran dados (`caja`, `salud`) se **calculan** a partir de esas cantidades al cierre de cada ronda. Ya no se mueven a mano. Así cada cambio tiene una causa que se puede leer: "caja bajó de 4 a 3 porque pagaste 180.000 por la mezcla y tu colchón quedó en 0,8 meses".

---

## 2. El libro de pesos (un trimestre = 3 meses)

Al **cierre** de cada ronda se liquidan los tres meses:

| Entra | Sale |
|---|---|
| Sueldo líquido × 3 (si tienes contrato) | Arriendo × 3 |
| Ingresos musicales del trimestre (§7) | Otros gastos fijos × 3 |
| Préstamos del recurso de apoyo | Cuota de la deuda × 3 |
| | Gastos de las opciones elegidas (en pesos) |
| | Gastos de los hábitos (gimnasio, por ejemplo) y de las clases |

`pesos` (tu saldo disponible) = saldo anterior + entradas − salidas. Todo queda en el registro con su causa, como las tiradas.

**Pesos constantes.** No hay IPC ni reajustes automáticos: inventar inflación sería inventar datos. Los cambios de precio llegan como **eventos con fecha** ("el arriendo sube 40.000 desde marzo"), que el catálogo puede traer y que se ven en la crónica. **[DECIDIR 1]**

### Ejemplo (perfil de ejemplo, cifras inventadas)

Sueldo 1.000.000; gastos 400.000; cuota 200.000. Excedente: 400.000 al mes, 1.200.000 al trimestre. Si en el trimestre pagas una mezcla de 150.000, el saldo sube 1.050.000.

---

## 3. La deuda

- La deuda guarda **saldo, cuota mensual y tasa mensual**. Con eso se amortiza mes a mes (sistema francés: la cuota fija paga primero el interés y el resto baja el saldo).
- **El día en que se paga la última cuota** es un hito ("Libre de la deuda") y libera la cuota del gasto mensual.
- **Si el saldo no alcanza para pagar el mes**, lo que falta se cubre con **sobregiro** (deuda de consumo nueva, con una tasa más alta). El sobregiro tiene un límite: si lo pasas, no pagaste el arriendo o la cuota, y eso es `caja` = 0 (Quiebre), con la red "en la cuerda" de siempre.
- **Ofertas del banco** (refinanciar, un avance) llegan como situaciones del catálogo: bajan la cuota y alargan el plazo, o te dan plata hoy y más deuda.

La tasa y el plazo reales de tu deuda van **solo en tu perfil local**. Si no los pones, el juego usa una tasa de juego `sin_verificar` y lo dice en pantalla. **[DECIDIR 2]**

---

## 4. `caja` derivada

```
gasto mensual = arriendo + otros gastos + cuota
meses de colchón = pesos / gasto mensual
```

| Meses de colchón | caja |
|---|---|
| sobregiro pasado del límite | 0 |
| bajo 0 (usando sobregiro) | 1 |
| 0 a 0,5 | 2 |
| 0,5 a 1 | 3 |
| 1 a 2 | 4 |
| 2 a 3 | 5 |
| 3 a 6 | 6 |
| 6 a 12 | 7 |
| sobre 12 | 8 |

Más el **flujo**: si el trimestre te dejó excedente, +1; si te dejó en déficit, −1 (entre 0 y 10). Tener poco ahorro pero sueldo estable y excedente no es lo mismo que estar en la cuerda.

**Qué cambia respecto de hoy:** hoy la deuda total resta al colchón inicial. Con el libro de pesos, la deuda ya pesa todos los meses a través de la cuota. Restarla también del colchón la contaría dos veces. Propongo que el colchón cuente solo el saldo disponible. **[DECIDIR 3]**

**Opciones del catálogo y la inversión:**
- Las opciones dicen su costo en **pesos** (`costoPesos`), no en puntos de caja. Son precios de mercado y por eso son fijos, no dependen de tu sueldo. Mientras no tengan fuente (H2/H3), van como valores de juego `sin_verificar`.
- La **inversión personal** cuesta en pesos: 1 punto = +10% = 5% de tu sueldo mensual, como proponía DISENO §8. No puede dejarte en sobregiro.
- Mientras el catálogo se reescribe, un efecto antiguo de `caja ±1` se traduce a ± medio mes de gasto.

---

## 5. Las horas

**Tu semana tiene 168 horas.** Del perfil salen las fijas: sueño, trabajo (horas de contrato más lo que te llevas a la casa), traslados, comidas y tareas de la casa. Lo que queda es tu **tiempo libre**. Cada ronda lo repartes en un **plan semanal**:

| Bolsa | Qué hace |
|---|---|
| Música: práctica (por habilidad) | Sube habilidades (§6) |
| Música: producción | Termina canciones y sube producción y mezcla |
| Música: difusión | Sube oyentes y la habilidad difusión |
| Hábitos | §8 |
| Vínculos | Por debajo de lo mínimo, `vinculos` baja 1; con tiempo de sobra, sube |
| Descanso | Lo que sobra. Por debajo de lo mínimo, la salud baja |

- **El plan se mantiene** de una ronda a otra. Se cambia con la orden `h`, solo cuando quieres. Al empezar se usa el del perfil (tus horas de música actuales).
- **Las opciones cuestan horas además de pesos** ("te quedas hasta tarde" = 20 horas que salen de la música este trimestre). Si una opción pide más horas de las que tienes libres, salen del sueño: cada 5 horas por semana sobre lo libre baja la salud 1 al cierre.
- Un trimestre son 13 semanas. Las horas se muestran por semana, que es como uno piensa su tiempo.

---

## 6. Habilidades por horas

Las habilidades pasan a tener decimales (teclado 4,3). Para tirar dados se usa la parte entera; el modificador sigue siendo (nivel − 5) × 2.

**Curva (de tu partida a mano):** subir del nivel *n* al *n+1* cuesta **30 × n horas** de práctica.
- Del 0 al 1 se usa *n* = 0,5, o sea 15 horas, para que empezar no sea gratis. **[DECIDIR 4]**
- **Con profesor:** 30% menos de horas (y la clase cuesta pesos al mes).
- **Con método** (curso, libro o plan propio): curva normal.
- **A tu pinta:** el doble de horas.
- Ejemplo: teclado del 2 al 3 = 60 horas con método. A 2 horas por semana, son dos trimestres y un poco más.

**Lo que se aprende sin practicar:** producir sube producción y mezcla a la mitad de velocidad. Tocar en vivo sube directo. Difundir sube difusión.

**Olvido:** cuatro rondas seguidas sin tocar una habilidad la bajan 0,1 por ronda, sin bajar nunca del nivel entero que alcanzaste. **[DECIDIR 5]**

---

## 7. Ingresos musicales y la meta

Cada opción y cada evento pueden traer **ingresos musicales** en pesos: entradas, cachés, fondos, clases, encargos y streaming.
- **Streaming:** oyentes mensuales × reproducciones por oyente × pago por reproducción × tipo de cambio. Las tres cifras son `sin_verificar` (tu partida usó US$0,003–0,005 por reproducción). Con 3 oyentes da casi cero, y está bien que se vea así.
- **Ingreso musical neto** = ingresos musicales − gastos musicales del trimestre.
- **Meta "vivir de la música"** (`metaCubre`): el ingreso musical neto mensual cubre tu gasto mensual durante 4 rondas seguidas. Ya existe el gancho en el motor; H4 lo llena.
- **Hitos de ingreso de las etapas:** 25% del gasto (Circuito emergente) y 75% durante 2 rondas (Media jornada) se vuelven calculables.
- **"Sin red"** (trabajo en 0): se gatilla solo si el ingreso musical no cubre tu gasto.

---

## 8. Hábitos y salud

Cinco hábitos (aprobados): **sueño, movimiento, alimentación, alcohol y pantallas de noche**.

| Hábito | Se sostiene con | Cuesta |
|---|---|---|
| Sueño | Dormir las horas del perfil o más | Horas (sale del tiempo libre) |
| Movimiento | 2 o más horas por semana | Horas; pesos si es gimnasio |
| Alimentación | Cocinar en vez de comprar | Horas |
| Alcohol | Poco o nada | Nada, pero los carretes de la escena lo tientan |
| Pantallas de noche | Cortar antes de dormir | Horas de producción nocturna |

- Al cierre de cada ronda se suman los hábitos sostenidos. **Con 3 o más sostenidos durante 2 rondas seguidas, salud +1. Con 1 o ninguno, salud −1.** Abandonar uno que llevabas dos rondas baja la salud 1 de inmediato: se pierde más rápido de lo que se gana.
- **Invierno** (jun–ago): sin movimiento, el riesgo de salud sube 5 puntos.
- La salud nunca muestra el peso corporal. Muestra efectos: aguante, sueño y energía para trasnochar.

---

## 9. `sonido` y `voz` (derivadas)

- **`sonido`** = promedio de producción y mezcla + equipo (0 a 1 según lo que tengas: sampler, sintetizador, controlador, interfaz y monitores), con tope de 10.
- **`voz`** = la mejor voz disponible: tu canto o la voz de quien colabore contigo esa ronda. En H4 solo existe tu canto más un colaborador vocal que el perfil declara por su rol. Las personas que se suman llegan con H5.
- Las opciones del catálogo pueden pedir `sonido` o `voz` en vez de una habilidad.

---

## 10. Cambios en el perfil, la consola y el simulador

**Perfil** (los campos nuevos tienen valores por defecto, así que los perfiles actuales siguen sirviendo):
- `trabajo.horasSemana`, `tiempo.horasSueno`, `tiempo.horasFijas` (traslados, comidas, casa).
- `finanzas.deuda` pasa a `{ saldo, cuotaMensual, tasaMensual?, cuotasRestantes? }`.
- `habitos` iniciales y `aprendizaje` (a tu pinta, con método o con profesor) por habilidad.

**Consola:**
- Al cierre, el libro del trimestre: entradas, salidas y saldo, con separador de miles.
- El plan de horas de la semana; la orden `h` lo cambia.
- Cada opción muestra su costo en pesos y horas antes del dado.

**Simulador:** políticas por plan de horas, las de DISENO §6: "hobby de fin de semana", "10 horas sin tocar el trabajo", "media jornada al año 2" y "renunciar". Se reportan saldo final, deuda, habilidades y causas de Game Over.

**Tests:** uno por regla. Amortización, sobregiro y su límite, tramos de caja, flujo, curva de habilidades (0→1, profesor, a tu pinta), olvido, horas sobre lo libre, hábitos (subida lenta y caída rápida), streaming, meta y reproducibilidad con semilla.

---

## 11. Decisiones (para aprobar)

1. **Pesos constantes**, sin IPC; las subidas llegan como eventos con fecha. *Recomiendo sí:* evita inventar inflación.
2. **Tasa de la deuda:** la real va en tu perfil local; si falta, se usa una tasa de juego `sin_verificar` que se ve en pantalla. *Recomiendo sí.*
3. **El colchón cuenta solo el saldo disponible**; la deuda pesa por la cuota. *Recomiendo sí:* si no, la deuda se cuenta dos veces.
4. **Del nivel 0 al 1, 15 horas.** *Recomiendo sí.*
5. **Olvido lento** (0,1 por ronda después de 4 sin práctica, sin bajar del entero). *Recomiendo sí:* realista sin castigar.
6. **Si no te renuevan el contrato:** el sueldo se corta desde la ronda siguiente. La opción de buscar trabajo aparece cada ronda hasta que encuentres uno (la probabilidad depende de `trabajo` y `credibilidad`). Durante dos rondas hay un ingreso parcial de cesantía, con un porcentaje `sin_verificar`. *Recomiendo sí.* Ojo: esto hace la no renovación mucho más dura que hoy, y el simulador lo va a mostrar.
7. **Puente con la vida real** (registrar tus horas reales de práctica): *recomiendo dejarlo para después de H4.* Primero que la curva funcione en el juego; después se conecta con tus horas reales, a 1 hora real = 1 hora de juego.

**Datos que necesito para tu perfil local** (no van al repo): arriendo actual, saldo, tasa y cuotas restantes de la deuda, ahorros, horas de trabajo por semana (contando lo que te llevas a la casa) y horas de sueño.

**Orden de implementación propuesto:** (a) libro de pesos, deuda y caja derivada; (b) horas y plan semanal; (c) habilidades por horas; (d) hábitos; (e) derivadas, ingresos musicales y meta; (f) simulador y calibración. Un commit por parte, con los tests en verde.
