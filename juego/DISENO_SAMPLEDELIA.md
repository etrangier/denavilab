# DISENO_SAMPLEDELIA — buscar, capturar y chopear (propuesta, para aprobar)

Fecha: 2026-12-06. Depende de DISENO_CREAR (vasija de semillas, desafíos, mazo), DISENO_SETUP (capacidad
`samplear`), DISENO_DIRECCION_MUSICAL (estilo "Ambient y sampleo íntimo") y DISENO_FINANZAS_Y_HORAS (pesos y horas).

## 1. La idea en una línea
El sampler no es solo un equipo: es una forma de vivir con los oídos abiertos. El personaje **busca** material
(tiendas de vinilos, ferias, cajas de discos regalados, la radio, su propia familia), **captura** sonidos del
mundo (el viento de Porvenir, el ferry, la micro, una conversación) y **aprende a chopear**: cortar, afinar,
reordenar y hacer algo propio. La sampledelia entra como fuente de semillas, como habilidad que se aprende de
verdad y como escenas con sabor local. Nada de esto reemplaza lo que ya hay: lo alimenta.

## 2. Lo que hay hoy y le sirve
- La vasija de semillas ya acepta semillas con origen y energía (DISENO_CREAR A). Hoy el origen es genérico.
- La capacidad `samplear` existe (EP-133) y el mazo ya tiene cartas de resampleo y de "sample al revés".
- Las tareas de aprender incluyen "resamplea un loop tuyo y córtalo en 8".
- El estilo "Ambient y sampleo íntimo" existe con afinidad.
- Las horas y los pesos ya limitan todo lo demás.

## 3. Tres piezas nuevas

### A. La caja de discos (buscar)
- Una acción trimestral: **"Salir a buscar sonidos"**, con horas y, a veces, pesos.
  - *Tienda de vinilos o feria* (Punta Arenas; desde Porvenir implica ferry y día completo): gastas entre
    $3.000 y $25.000 según lo que encuentres. Cada disco es una **semilla con origen "disco"**, energía al azar
    y un estilo (folclor, cumbia, música docta, bandas sonoras, discos de iglesia, grabaciones de radio local).
  - *Caja regalada / herencia / persa*: cuesta casi nada, energía más dispersa, a veces una joya (crítico).
  - *Pedir a tu gente*: una persona con vínculo alto te presta discos o cassettes familiares (DISENO_RELACIONES):
    semilla con energía alta y una etiqueta `personal` que después pesa en el relato.
- La caja se ve en la consola: cuántos discos, de qué, cuáles ya usaste.
- **Riesgo diferido** (Nanopesos): un sample de disco comercial en una canción publicada puede traer, 1 a 3
  trimestres después, una situación "te escribieron por el sample": bajarla, negociar o reemplazar el sample.
  Los samples de captura propia, de tu gente o de dominio público no tienen ese riesgo. Así el juego enseña la
  diferencia sin sermón.

### B. Capturas de campo (capturar)
- Acción barata en horas, sin pesos: **"Grabar afuera"**. Pide `grabar` o `samplear` (el EP-133 tiene micrófono).
- Lugares con sabor: la costanera con viento, el ferry, la micro, la feria, el patio del instituto, la lluvia
  en el techo de zinc, una conversación (pidiendo permiso). Cada captura es una semilla con origen "captura".
- Las capturas suben la afinidad con "Ambient y sampleo íntimo" y "experimental" (DISENO_DIRECCION_MUSICAL §2).
- Hábito posible: si grabas afuera 3 trimestres seguidos, el personaje "camina escuchando" y las semillas de
  captura llegan solas con energía +1.

### C. Aprender a chopear (habilidad de verdad)
- Nueva rama de desafíos en Parte C (DISENO_CREAR), siempre con notación Do-Re-Mi cuando hay notas:
  - *Encontrar el uno*: dónde empieza el compás en un loop de disco.
  - *Cortar en 8 / en 16*: trozos iguales vs. cortes en transientes.
  - *Afinar un sample*: si el disco está en Do y tu tema en Re, cuántos semitonos subes y qué pasa con el tempo.
  - *Reordenar*: con los mismos 4 trozos, otra frase.
  - *Capas*: un sample de vinilo con ruido + una captura limpia.
- Cada desafío superado sube `produccion` un poco y deja una tarea real corta para el jugador con su EP-133
  (como las tareas de `tareas.json`), con enlace a la guía «K.O. II desde cero» de DenaviLab cuando aplique.
- La Biblioteca suma referencias en palabras propias (sin copiar texto): la historia del sampleo (Schloss,
  *Making Beats*, 2004) y la ética y legalidad del sample (McLeod y DiCola, *Creative License*, 2011).
  Reseñas y enlaces por verificar antes de cargarlas.

## 4. Cómo se junta con el resto
- **Crear:** las semillas de disco y de captura entran a la vasija con su origen; la Experimentación con dos
  orígenes distintos (disco + captura, o disco + instrumento) tiene +5 a la energía (la mezcla de mundos).
- **Finanzas:** buscar discos compite con las cuerdas del bajo y el pasaje del ensayo. Esa tensión es el juego.
- **Relaciones:** los discos prestados y las capturas de conversaciones crean deuda afectiva: devolver, acreditar.
- **Dirección musical:** más capturas → más ambient/experimental; más discos de cumbia → más identidad bailable.
- **Convocatorias:** un fondo de "patrimonio sonoro" o "archivo" aparece solo si tienes capturas o discos locales.
- **Relato:** "Tu año en la vida" menciona el disco que más usaste y el lugar que más grabaste.

## 5. Escenas (para ESCENAS.md, grupo "Sampledelia")
Tienda de vinilos revisando cajas; el ferry con el grabador en alto; la costanera con viento y audífonos;
chopeando en el EP-133 con un vinilo al lado; la aguja sobre el disco y él escuchando con los ojos cerrados;
la abuela/tía pasándole una caja de cassettes; el correo de "te escribieron por el sample"; la radio vieja
sintonizada; la lluvia en el zinc y el micrófono en la ventana; la feria con un parlante sonando cumbia.

## 6. Decisiones (para aprobar)
1. ¿La caja de discos es inventario visible (consola) o solo semillas en la vasija?
2. ¿El riesgo diferido por samples comerciales entra desde el principio o recién en la etapa "Circuito emergente"?
3. ¿Capturas de conversación: solo con permiso explícito en la ficción (opción que cuesta vínculo si no lo pides)?
4. Precios de discos y pasaje del ferry: cifras de juego `sin_verificar` hasta que las confirmes.
5. ¿Los desafíos de chopeo usan audio real (más adelante, fuera de la consola) o solo descripción y Do-Re-Mi por ahora?

Sin aprobar, nada de esto entra al motor; solo las escenas van al catálogo de arte como propuesta.

## 7. Implementación y calibración (2026-12-06)

Aprobado por el dueño el 2026-12-06 ("Aprobado"). Lo que entró al motor:

- **Lugares** en `datos/sampledelia/lugares.json` (9: cuatro para buscar discos, cinco para grabar afuera),
  validados con `zLugar` en `datos/esquema.ts`. Cada lugar dice horas, pesos, cuántos discos trae, si es
  comercial, si es prestado y qué estilos puede traer.
- **Plan:** `buscar` y `grabar` son dos campos nuevos del plan trimestral (`motor/horas.ts`); la consola los
  pregunta con la lista de lugares. Al cierre del trimestre `salirPorSonidos` (`motor/sampledelia.ts`)
  trae los discos a la caja y deja una semilla por disco y por captura, con `fuente` (`disco`, `prestado`,
  `captura`) y `riesgo` si el disco es comercial.
- **Mezcla:** `empezarCancion` toma una segunda semilla de otra fuente cuando la hay; la canción queda con
  `mezcla` y la Experimentación suma `mezclaProb` (5) a su probabilidad.
- **Reclamo diferido:** al publicar, cada canción con `riesgo` tira una sola vez (`base` 5% + `porEtapa` 8% ×
  etapa). Si sale, dos rondas después llegan tres opciones con origen `sampledelia`: bajar la canción
  (pierde 10% de oyentes y motivación −1), negociar ($60.000, 50%) o reemplazar el sample (12 h de
  producción, 70%). Ignorarlo dos rondas lo resuelve mal: se baja y credibilidad −1. Todo toca el área 42
  del Cuaderno.
- **Aprender:** 7 preguntas tema `sampleo` (Do-Re-Mi) y 4 tareas reales de chopeo en `datos/aprender/`.
- **Relato:** "Tu año en la vida" nombra los discos, las capturas y los reclamos del año.
- **Números** en `config/reglas.json` → `sampledelia`. Tests: `test/sampledelia.test.ts` (15). Suite completa:
  360 tests.

### Decisiones tomadas sobre §6
1. La caja de discos es inventario visible: la consola la muestra en la lista de canciones ("Caja").
2. El riesgo entra desde el principio, pero crece con la etapa (5% en Maquetas, 37% en Vivir de la música).
3. Grabar una conversación o pedir discos prestados exige tener a alguien cercano; si no, el plan no se cumple
   y queda un evento `sin_a_quien`. No cuesta vínculo (versión simple; se puede endurecer después).
4. Precios y horas de los lugares son cifras de juego `sin_verificar`.
5. Los desafíos de chopeo son solo texto y Do-Re-Mi; nada de audio por ahora.

Las referencias de la Biblioteca (Schloss 2004; McLeod y DiCola 2011) **no se cargaron**: faltan reseñas
y enlaces verificados.

### Calibración (100 partidas, política `sampledelica`: graba en la costanera cada ronda y va a la feria
las rondas pares)

| Por partida (10 años) | Valor |
|---|---|
| Discos traídos | 36,7 |
| Capturas | 36,7 |
| Canciones terminadas | 45,9 |
| Canciones con mezcla | 44,8 |
| Reclamos | 1,8 |

Resolución de los 178 reclamos: bajar 90, reemplazar 74, negociar 0, ignorados 134 (la política del
simulador no sabe que el reclamo es urgente y a veces elige otra cosa; un jugador humano lo vería).
`npm run sim` con 500 partidas: `sampledelica` termina en Game Over el 14% (igual que `diez_horas`) y
llega a Circuito emergente el 44% (41,5% sin sampledelia). La mecánica abre material sin romper el balance.

**Pendiente del dueño:** revisar las 7 preguntas de `sampleo` como curriculista; confirmar precios de
discos y pasajes si quiere reemplazar los de juego; decidir si pedir a alguien cercano debe costar vínculo.
