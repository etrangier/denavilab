# El camino del sampler: tocar en cafés desde el principio, elegir la máquina y jugar el set

Pedido del dueño (2026-12-13): «extender los relatos y opciones, por ejemplo una opción inicial del jugador podría ser dedicarse a tocar con su sampler en cafés y restaurantes, eligiendo bien un KO II o un Roland SP-404SX, dividiendo su tiempo entre componer beats y luego en vivo elegir entre agregarle efectos o combinarlos». **Aprobada por el dueño el 2026-12-13 («Apruebo, impleméntala») e implementada ese día** (§9); las cinco preguntas de §8 se resolvieron con la primera opción de cada una.

## 1. Lo que hay hoy

- El circuito de los restoranes existe (`DISENO_RESTORANES.md`): micro abierto solo con el sampler → el café de Daniela → el restorán de la costanera → la micro → el parlante → el verano → el dueño nuevo. Pero **no es una decisión del jugador**: aparece cuando el azar saca el micro abierto, y nada antes le dice «este puede ser tu camino».
- La elección de máquina existe en la vitrina (`vitrina_del_sampler`, `momentos.json`), pero contrapone el **SP-404MKII nuevo** con el **SP-404SX usado**. El K.O. II, que es el sampler con el que parte el protagonista, no entra en esa comparación: nunca se elige, se tiene.
- Dividir la semana ya existe: «Mi semana» reparte horas entre producir y practicar cada oficio (`directo` es ensayar en vivo). Lo que falta es que **una opción del relato proponga ese reparto**, para que el jugador no tenga que descubrir el menú.
- En vivo, las opciones dicen *qué estilo* tocas (lo-fi, ambient, deep house), pero no *cómo* lo tocas. Las dos máquinas tienen efectos en vivo (el K.O. II, los efectos de «punch-in»; el SX, sus 29 efectos y el aislador) y las dos dejan encadenar o superponer ritmos, y el juego no lo distingue.

## 2. La idea en una frase

Una situación temprana donde el protagonista **decide** hacer del sampler en cafés su camino (y la semana se le ordena sola), una **elección entre el K.O. II que ya tiene y un SX usado** con consecuencias de juego distintas, un relato de **componer para el circuito**, y en cada noche en vivo la **forma de tocar**: tal cual, con efectos encima, o combinando dos ritmos a la vez.

## 3. Reglas nuevas (pocas, con sus números en `config/reglas.json`)

### 3a. Una opción puede proponer tu semana (`semana` en la opción)

Campo nuevo de opción `semana: { produccion, practica: { directo } , escucha? }`. Al elegirla, el plan semanal queda así **desde el trimestre siguiente** y «Mi semana» lo muestra con la nota «lo decidiste en …»; el jugador lo cambia cuando quiera. No mueve ninguna regla: es la misma mecánica del plan, llenada por el relato. Un test: elegir la opción deja el plan y «Mi semana» lo refleja.

### 3b. Cómo tocas el set (`toque` en la opción en vivo)

Las opciones con `pide: "en_vivo"` pueden declarar `toque: "tal_cual" | "efectos" | "combinar"`. Números en `enVivo.toque`:

| Toque | Qué pide | Modificador | Si sale bien, además | Si sale mal, además |
|---|---|---|---|---|
| tal cual | nada | 0 | — | — |
| efectos | dominio del sampler ≥ 2 (si no, −10, «Todavía no le sacas los efectos») | +5 con oficio `mezcla` ≥ 2 | motivación +1 (te divertiste) | — |
| combinar (dos ritmos a la vez) | dominio ≥ 4 (si no, −15, «Combinar pide más manos de las que tienes») | +5 con oficio `directo` ≥ 3 | contactos +1 (alguien pregunta cómo lo hiciste) y la **dirección** se mueve hacia el estilo de la opción el doble | credibilidad −1 (se notó la costura) |

Es lo único «nuevo» en el motor: `modificadoresDeToque(e, o, r)` en `motor/equipo.ts`, enganchado donde ya va la preparación; cuatro tests (uno por fila con pide, más uno por extra). Se expone en «Opciones en detalle» como las demás causas («Combinar pide más manos…»).

### 3c. El K.O. II y el SX, distintos en el juego

Hoy el K.O. II no tiene entrada propia en el catálogo con `aprendizaje` (rige la regla general). Propongo diferenciarlos sin tocar precios:

| | K.O. II (lo tienes) | SP-404SX usado ($280.000) |
|---|---|---|
| Dominio al empezar el camino | el que lleves (parte en 1 si lo usaste el trimestre 1) | 0, curva de un trimestre al 15 % |
| `efectos` en vivo | pide dominio ≥ 2 | pide dominio ≥ 1 (los efectos están a la mano: 29 botones) → `enVivo.toque.efectos.dominioMinSx` = 1, expresado como `toque.efectosDesde: 1` en el catálogo del equipo |
| `combinar` | pide dominio ≥ 4 | pide dominio ≥ 4 |
| Componer | como hoy | la tarjeta del dueño anterior: `primer_trimestre_con_el_sx` ya existe |
| Transporte | a pilas, mochila | a pilas, mochila (igual) |

En palabras: el K.O. II es más rápido para componer (secuenciador, ya lo conoces), el SX es más rápido para **jugar efectos en vivo** y cuesta plata que al inicio pesa. Se guarda como `toque.efectosDesde` por equipo en `catalogo.json` (por defecto 2); nada más cambia del setup.

## 4. Las situaciones (catálogo `restoranes.json`, que crece de 7 a 12)

1. **`el_camino_del_sampler`** (Maquetas, trimestres 1–4, peso 1.4, condición: equipo con `samplear`; una vez). Escena 82 (armando lo que vas a tocar en el suelo de la pieza). *Una noche en la alfombra, con el K.O. II y una lista de cafés en el celular. Son ocho locales, cuatro cerca de tu casa. Podrías dedicar el año a esto.* Opciones:
   - *Decides que este es tu camino: componer en la semana, tocar los fines de semana* — `semana: { produccion: 6, practica: { directo: 2 } }`, motivación +1, Daniela entra a tu red (`persona: daniela`), y abre el **hito nuevo `camino_del_sampler`** que las situaciones 2 a 5 piden.
   - *Lo mismo, pero primero cambias de máquina: un SX usado* — `compra: sp404sx, usado: true` (si no alcanza, la regla de la vitrina: queda a la vista y no compra), misma `semana`, mismo hito.
   - *Lo pruebas un trimestre sin decidir nada* — `semana: { practica: { directo: 2 } }`, sin hito: el micro abierto con el sampler aparece igual.
   - *Lo tuyo es la pieza, no los cafés* — motivación +1, credibilidad 0, nada más.
2. **`beats_para_el_cafe`** (condición: hito `camino_del_sampler`; repetible, peso 1.0; escena 01 o 47). *Tienes un sábado comprometido y cuarenta minutos de música. Faltan veinte.* Opciones: *cuatro ritmos nuevos, lo-fi, uno por semana* (producción, 8 h, `cantidades: { cancionesTerminadas: 1 }`, Lo-fi), *rehacer los que tienes para que fluyan seguidos* (mezcla, 5 h, +dominio del sampler), *grabar la calle y la cocina y armar el set con eso* (6 h, `capturas` +2, Ambient, `sampledelia`), *tocar con lo que hay y ver qué pasa* (0 h, directo 45 %, credibilidad −1 si sale mal).
3. **`la_noche_en_el_cafe`** (condición: fuente `cafe` o `restoran` activa; repetible, peso 1.2; escena 91 o 89). Es **la situación del cómo**: *El café lleno, la cafetera tapando los graves. Tienes los ritmos de la semana en la máquina y dos horas por delante.* Opciones: *tocarlos tal cual, uno tras otro* (`toque: tal_cual`, 60 %, Lo-fi, ingreso 20.000), *meterles efectos encima: filtro, eco, el aislador* (`toque: efectos`, 50 %, Lo-fi, ingreso 20.000, mezcla), *combinar dos a la vez, el bajo de uno con la batería del otro* (`toque: combinar`, 45 %, Deep house, ingreso 20.000, directo), *bajar el volumen y tocar ambient hasta el cierre* (`toque: tal_cual`, 70 %, Ambient, salud +0, motivación −1 si sale mal: «nadie notó que estabas»).
4. **`el_que_pregunta`** (condición: hito `camino_del_sampler` y contactos ≥ 2; una vez; escena 60). *Al terminar, uno de la mesa del fondo se acerca: también tiene un sampler, y quiere saber cómo lo haces.* Opciones: *le muestras ahí mismo* (contactos +1, vínculo nuevo **Tomás**, persona con arco corto), *le dices que venga el sábado y toquen los dos* (hito `colaborador` si sale bien, 50 %), *le das tu usuario y nada más* (seguro), *te vas, estás cansado* (salud +1).
5. **`dos_maquinas`** (condición: equipos `ep133` y `sp404sx` los dos, hito `camino_del_sampler`; una vez; escena 82). *Las dos máquinas en la alfombra. Caben las dos en la mochila, pero no las dos en las manos.* Opciones: *el K.O. II compone y el SX pone efectos: los conectas en cadena* (`toque: efectos` desde ahora sin pedir dominio → consecuencia: el SX pasa a `toque.efectosDesde: 0` para ti; mezcla 60 %), *te quedas con uno y vendes el otro* (campo nuevo `vende: <id>`, cobra el precio usado; la venta solo existía en consola), *llevas las dos y alternas por noche* (directo 50 %, horas +2), *el SX se queda en casa, para componer* (seguro).

Las cinco con `nota` de autor (DISENO_FRAGMENTOS) y los textos siguiendo `REVISION_LENGUAJE.md` (botones, ritmos, toque, recortar).

## 5. Dónde entra en el juego que ya existe

- `micro_abierto_con_el_sampler` gana la opción *«tocarlo con efectos encima»* (`toque: efectos`); `cafe_de_la_tarde`, `restoran_de_la_costanera` y `el_local_cambia_de_dueno` ganan `toque` en las opciones que ya tienen (tal cual por defecto; «deep house suave hacia el cierre» pasa a `combinar`). Nada cambia de números en ellas.
- La vitrina sigue igual (MKII contra SX): el camino se decide antes, con lo que tienes o con el SX; la vitrina queda para quien ya tocó y quiere renovar.
- El hito `camino_del_sampler` **no entra a ninguna etapa** (no suma pasos): es una llave narrativa, como `colaborador` lo es para arcos. Se declara en `hitos` con `etapa: null`.

## 6. Escenas

Se reutilizan la 82 (el suelo de la pieza), 01 y 47 (componer), 89 y 91 (el café y el restorán), 60 (gente alrededor). **Una escena nueva**: 92, *las dos máquinas en cadena sobre la mesa de la pieza* (el K.O. II y el SX plateado unidos por un cable, los audífonos, la lámpara), isométrica, con el escritorio en su lugar. Tomás: sprite y retrato de la galería que ya existe (un hombre de las caras del dueño sin usar), solo nombre de pila.

## 7. Calibración prevista

Sim pareado con la política `restoranes` (que ya ensaya directo y toma el circuito) y una variante `sampler_sx` que compra el SX en la situación 1. Lo que espero: el circuito se abre un trimestre antes para quien elige el camino (el hito salta el azar del micro abierto), ingreso musical de `restoranes` sin cambio grande, y `combinar` con dominio bajo castigado (más fracasos en el año 1 para `sampler_sx`, que recién aprende). Si `combinar` sube la credibilidad perdida más de 1 punto medio por partida, se baja el castigo a −10.

## 8. Preguntas al dueño antes de implementar

1. **El SX desde el inicio cuesta $280.000** y el protagonista parte endeudado: ¿lo dejamos así (es una decisión con peso real) o la opción 1b lo ofrece a $200.000 «de un amigo del amigo»?
2. **`semana` propone y no obliga**: el plan queda puesto pero se cambia en «Mi semana». ¿De acuerdo, o prefieres que el relato diga «lo decidiste» y no se toque ese trimestre?
3. **Combinar dos ritmos mueve la dirección el doble**: ¿sí, o que solo dé contactos?
4. **Vender desde el relato** (`vende`, situación 5): abre la puerta a vender cualquier equipo desde una opción. ¿Lo quieres, o la situación 5 solo deja «el SX se queda en casa»?
5. Tomás como persona nueva con arco corto (dos situaciones más adelante), ¿o solo un contacto sin nombre?

Con el visto bueno: un día de trabajo (dos reglas chicas, cinco situaciones, `toque` en cuatro existentes, una escena, tests y sim pareado), en la rama `juego/motor-h1`, PR aparte y publicación solo con tu «Sí, intégralo».

## 9. Lo que quedó implementado (2026-12-13)

- **Reglas** (`config/reglas.ts`, `reglas.json` regenerado): `enVivo.toque.efectos` (dominioMin 2, castigo −10, oficio mezcla 2 → +5) y `enVivo.toque.combinar` (dominioMin 4, castigo −15, oficio directo 3 → +5, `direccionVeces` 2). Hito `camino_del_sampler` con `llave: true`: `marcarHito` no suma reputación y ninguna etapa lo cuenta.
- **Opciones** (`datos/esquema.ts`): `toque` («tal_cual», «efectos», «combinar»; solo pesa con `pide: "en_vivo"`), `semana` (produccion, practica, escucha) y `vende` (id del catálogo o de la ficha). Catálogo de equipos: `toque.efectosDesde` (el SX usado: 1). Condición `equipo` también acepta el id de la ficha (así «dos máquinas» pide `ep133`, que viene del perfil y no del catálogo).
- **Motor**: `modificadoresDeToque` en `motor/equipo.ts` (mismo «mejor equipo con en_vivo» que la preparación; con equipo prestado el dominio es 0), `venderPorCatalogo`, `proponerSemana` en `partida.ts` (deja el plan y `plan.propuesto = { ronda, texto }`, evento `semana_propuesta`; `zPlan` lo acepta para que la jugada siguiente no lo rechace), y en `aplicarExito` combinar mueve la dirección `direccionVeces − 1` veces más.
- **Cambio frente a la propuesta**: la semana queda así **desde este trimestre** (el plan de la jugada se aplica antes que la opción, así que lo propuesto rige al cierre), no desde el siguiente. «Dos máquinas › en cadena» no cambia el `efectosDesde` del SX para el jugador (habría sido estado por equipo): da motivación y credibilidad. Tomás entra a la red por la regla de gente nueva al mostrarle ahí mismo; su arco es esa situación más «tocar los dos» (hito colaborador): no hay situaciones posteriores suyas.
- **Catálogo** `restoranes.json`: 12 situaciones. Las cinco nuevas con nota de autor; `toque` puesto en cuatro opciones que ya existían (el café con efectos, el deep house del restorán combinando, el house suave del dueño nuevo con efectos, el verano tal cual).
- **Twine**: «Mi semana» dice en qué trimestre y con qué opción quedó la semana así. Las escenas: 82, 47, 91, 62 reutilizadas y la **92** nueva (`tanda3_iso.py`: las dos máquinas en la alfombra, de noche, con un cable entre ellas). Tomás no tiene sprite ni retrato (solo nombre de pila, como las personas sin dibujo).
- **Simulador**: la política `restoranes` toma el camino, los ritmos nuevos, mostrarle a Tomás y encadenar; `sampler_sx` elige el SX al decidir y combina en el café.
- **Tests**: `test/sampler-en-vivo.test.ts` (14); 449 en total.
- **Calibración** (sim pareado, 200 partidas por política, mismas semillas, arquetipo del prototipo; `antes` = 3ee159a):
  - Game Over sin cambio en todas las políticas salvo `ambiciosa` −8,5 ± 8,0 (mejora, en el borde del intervalo) y `no_cuida` −4,0 ± 3,9: la semana que propone el camino (seis horas de ritmos, dos de ensayo) le ordena el trimestre a quien no ordenaba nada.
  - Circuito o más: `restoranes` +7,5 ± 6,7 (el camino salta el azar del micro abierto y el circuito se abre antes, como se esperaba); el resto dentro del intervalo (`sampledelica` −6,5 ± 9,3, `ambiciosa` +8,0 ± 7,3).
  - `sampler_sx` contra `restoranes` en la misma versión: Game Over 0,5 % contra 0 %, Circuito o más 13,5 % contra 21 %, neto de música al final $427 mil contra $969 mil, salud 8,8 contra 8,7. El SX cuesta $280 mil al inicio y combinar en el café castiga mientras el dominio sea bajo: la decisión pesa como se quería. La credibilidad media al final no baja más de un punto (1,0 contra 1,1), así que el castigo de combinar queda en −15.
