# El circuito de los restoranes: tocar con el sampler, de fondo, en la ciudad

Pedido del dueño (2026-12-07): "un escenario donde el jugador decide ofrecer tocar en micrófono abierto simplemente con su sampler EP-133 y, dependiendo de si se ha preparado o estudiado, comienza a irle bien en la escena de restoranes tocando música ambient, lo-fi chill, deep house, etc., y luego decide invertir en eso; una iniciativa interesante considerando los costos y facilidad del transporte". **Aprobada por el dueño el 2026-12-07 («Apruebo todo») e implementada ese mismo día** (§9).

## 1. Lo que hay hoy

- Tocar en vivo existe en tres lugares: el micro abierto del centro cultural (`microfono_abierto`, Maquetas), el bar de Jonathan al otro lado del estrecho (`bar_viernes`, con el ferry por tu cuenta) y el club con el ciclo de electrónica (`ciclo_electronica`, de noche, con residencia). No hay nada entre el micro abierto y el bar: ni cafés, ni restoranes, ni tocar de fondo mientras la gente come.
- La probabilidad de una opción en vivo la mueve el oficio `directo` (4 puntos por nivel) y el estilo (afinidad), pero **no el dominio del equipo** ni haber practicado ese trimestre. El dominio por equipo (`DISENO_SETUP.md` §2) solo hace rendir más las horas de producción.
- Los sets en vivo piden la capacidad `en_vivo`; el sampler la tiene. Un set solo con el sampler va a pilas, sin cables ni carga: se lleva en la mochila, en micro. Ese es el argumento del dueño y hoy el juego no lo distingue de cruzar en ferry.

## 2. La idea en una frase

Un arco de siete situaciones donde el protagonista parte tocando solo con el sampler en un micro abierto, y si llega preparado (oficio, dominio del equipo y práctica del trimestre) se abre un circuito de cafés y restoranes de la ciudad que paga poco pero seguido, cuesta casi nada de transporte, y en el que después puede invertir (parlante propio) para crecer hasta la temporada de verano.

## 3. La regla nueva: la preparación cuenta en vivo

Una sola regla nueva, con sus números en `config/reglas.json` (`enVivo.preparacion`):

| Qué | Modificador | Causa que se muestra |
|---|---|---|
| Dominio del equipo con `en_vivo` que usas: 3 o más | +5 | «Dominas tu EP-133 (4)» |
| Dominio 6 o más | +10 (en vez de +5) | ídem |
| Practicaste `directo` 2 h o más a la semana este trimestre | +5 | «Ensayaste este trimestre» |
| El equipo lleva menos de un trimestre contigo (curva) | −10 | «Todavía no conoces tu equipo» |

Se aplica a toda opción con `pide: "en_vivo"` (las de este arco, el bar y el club también), así que la práctica de directo y el dominio por fin pesan donde deben. Tope sumado +15. Con equipo prestado no hay bonificación de dominio. Un test por fila.

## 4. Las situaciones (catálogo nuevo `datos/situaciones/restoranes.json`)

Estilos que cuentan: **Ambient, Lo-fi, House** (de la lista actual) y **Deep house**, que se agrega a `estilosSugeridos`. «Chill» no entra como estilo: es Lo-fi con otro nombre.

1. **`micro_abierto_con_el_sampler`** (Maquetas, repetible, escena 54 o 55 según salga). El micro abierto del centro cultural otra vez; esta vez te anotas solo con el sampler, sin pista ni teclado. Opciones: *set de diez minutos con el sampler* (`pide: en_vivo`, directo, 50 %, estilo Lo-fi), *lo mismo pero avisando que es música de fondo, para que sigan conversando* (55 %, Ambient), *preguntar si puedes tocar mientras la gente llega, antes del programa* (65 %, difusion), *no*. Si sale bien: hito `primera_vez_en_vivo` y la frase de origen: la dueña de un café estaba entre el público.
2. **`cafe_de_la_tarde`** (condición: hito `primera_vez_en_vivo`; etapa 0–1; persona nueva **Daniela**, dueña de un café, entra a tu red). Te ofrece una tarde de sábado: dos horas de fondo, el consumo y veinte mil. Opciones: *aceptar y tocar lo tuyo* (`en_vivo`, directo, Lo-fi, ingreso 20.000), *aceptar y preparar un set largo solo para eso* (horas 6, Ambient, 60 %, ingreso 20.000, motivación +1), *pedir que sea quincenal desde ya* (difusion 40 %, abre fuente `cafe` 40.000/mes, 2 h/semana), *no*.
3. **`restoran_de_la_costanera`** (condición: fuente `cafe` activa o hito en vivo y afinidad Ambient/Lo-fi/House ≥ 5; etapa 1+). El dueño de un restorán te escuchó en el café: jueves y viernes de fondo, volumen bajo, sin hablar. Opciones por estilo: *ambient para la cena* (fuente `restoran` 80.000/mes, 3 h/semana, 4 rondas, Ambient), *deep house suave hacia el cierre* (misma fuente, Deep house, 45 %, +contactos), *negociar: lo mismo por ciento veinte* (difusion 35 %), *solo una noche, a prueba* (ingreso 30.000).
4. **`la_mochila_y_la_micro`** (condición: fuente `restoran` activa; repetible; la escena 18). Un jueves de lluvia: el set entero cabe en la mochila y la micro te deja en la puerta. Es la situación que hace visible la ventaja del transporte: *vas en micro, como siempre* (seguro, salud +0, 0 pesos), *pides que te lleven en auto y pagas la vuelta* (costo 8.000), *te quedas en casa y avisas* (la fuente se enfría: pierde una ronda), *llevas también el teclado, por si acaso* (horas +2, directo 55 %, credibilidad +1).
5. **`invertir_en_el_circuito`** (condición: fuente `restoran` activa; una vez). El restorán no tiene buen sonido y el parlante del local zumba. Opciones: *comprar un parlante portátil a batería y un atril* (`compra: "parlante_portatil"`, equipo nuevo del catálogo: capacidad nueva `amplificar`, 250.000 nuevo / 150.000 usado, `sin_verificar`), *comprarlo usado* (`usado: true`), *pedir uno prestado a Pablo* (persona, prob menor), *seguir con el del local* (cada set tiene 10 % de salir mal por el sonido: se modela con −10 en las opciones en vivo mientras no tengas `amplificar`).
6. **`temporada_de_verano`** (condición: equipo con `amplificar` y fuente `restoran`; meses 12–1 (el dueño, 2026-12-13: «limita la oferta a diciembre y enero»); etapa 1–3). Dos restoranes más y una terraza con turistas te quieren mientras dure la temporada. Opciones: *tomar los tres* (fuente `verano` 200.000/mes, 8 h/semana, 1 ronda; salud −1), *tomar uno y cuidar el cuerpo* (100.000/mes, 4 h), *proponerles un ciclo con otros músicos de la ciudad* (hito `colaborador` si sale bien, credibilidad +1), *no: el verano es para producir*.
7. **`el_local_cambia_de_dueno`** (condición: fuente `restoran` lleva 3 rondas; una vez). El dueño nuevo quiere «algo más alegre». Opciones: *le propones house, pero suave* (House, directo, 55 %, la fuente sigue), *le dices que lo tuyo es esto y te vas* (pierdes la fuente, motivación +1, credibilidad +1), *aceptas tocar cumbia con el sampler* (Cumbia, 45 %, la fuente sigue, la dirección se mueve), *negocias un mes de prueba*.

Las consecuencias nombran el equipo con `{samplear}`: para el dueño sale «tu EP-133»; para otro jugador, su sampler o «algo para samplear».

## 5. Lo que mueve en el motor (resumen técnico)

- `modificadoresDePreparacion(e, o, r)` en `equipo.ts`, llamado desde `modificadoresDe` (`partida.ts`). Lee el dominio del mejor equipo con `en_vivo` en uso, `plan.practica.directo` y `comprado`.
- Capacidad nueva `amplificar` en `zCapacidad` y `NOMBRE_CAPACIDAD`; equipo `parlante_portatil` en `catalogo.json` con ficha `sin_verificar`.
- Catálogo `restoranes.json` en `CATALOGOS` (motor) y en `entrada.ts` (Twine). Daniela como persona nueva con arco, como Rodrigo o Francisca.
- Condición nueva `hito` en `zCondicion` (hoy solo hay variable, persona y equipo): `{ "hito": "primera_vez_en_vivo" }`. Hoy las opciones otorgan hitos (`hitos.exito`, como en `bar_viernes`), pero ninguna situación puede pedirlos como condición.
- Estilo `Deep house` en `estilosSugeridos`.

## 6. Escenas

Se reutilizan la 54 (micro abierto solo con el sampler), la 55, la 26 (tocando para nadie, el barman) y la 18 (la micro). Se dibujaron tres: **89** el restorán de tarde (mesas, parejas comiendo, el protagonista en un rincón con el sampler sobre un atril y la gorra, exterior visible por la ventana), **90** la terraza de verano con turistas y el parlante propio, **91** el café de Daniela (barra, dos mesas, el sampler sobre una mesa chica). Las tres con `exterior()` lleno y Daniela con sprite y retrato propios (una cara nueva de las del dueño, `arte/retratos/fuente/`).

## 7. Calibración prevista

`npm run sim` pareado antes y después, con una política nueva `restoranes` (practica directo 2 h, cuida a Daniela, toma el circuito). Lo que espero: ingresos musicales distintos de cero desde el año 2 para esa política (hoy la música no paga hasta Circuito), Game Over sin cambio, y que las políticas que no ensayan no vean el circuito abrirse. Si el verano sube la salud en rojo más de 3 puntos, se baja la fuente `verano`.

## 8. Preguntas al dueño antes de implementar

1. ~~El protagonista del prototipo no tiene sampler.~~ **Resuelto** (dueño, 2026-12-07: "el EP-133 (K.O. II) es un sampler y estaba en el setup definido al inicio"): el arquetipo del prototipo parte ahora con el EP-133 (`ficha: ep133`, capacidades samplear, secuenciar y en vivo), como el perfil del dueño. El arco no exige comprar nada; la vitrina sigue siendo la opción de renovar.
2. ~~Números de la preparación y de las fuentes.~~ **Resuelto**: como estaban (§3 y §4).
3. ~~«Deep house».~~ **Resuelto**: estilo nuevo en `estilosSugeridos`.
4. ~~Daniela.~~ **Resuelto**: Daniela, con sprite y retrato propios (la cara con vincha y aro de `caras-2.png`).
5. ~~Escenas.~~ **Resuelto**: tres escenas nuevas, 89, 90 y 91 (la 88 ya era la del SX).

Con el visto bueno: un día de trabajo (siete situaciones, la regla, el equipo, tres escenas, tests y calibración), en la rama `juego/motor-h1`.

## 9. Lo que quedó implementado (2026-12-07)

- **Motor.** `enVivo.preparacion` en `config/reglas.ts` (dominioMin 3 → +5, dominioAlto 6 → +10, horasEnsayo 2 → +5, castigoCurva −10, tope 15, sinAmplificar −10) y `modificadoresDePreparacion(e, o, r)` en `motor/equipo.ts`, enganchado en `modificadoresDe`: el dominio es el del mejor equipo con `en_vivo` en uso (nada si la opción es prestada); la curva usa `aprendizaje.rondas` del equipo; el castigo de la curva y el del sonido quedan fuera del tope. El «sonido del local» no se dedujo del lugar: lo declara cada opción con `sonido: "local"` (las del restorán, la micro con teclado, seguir con el del local, el dueño nuevo), y se apaga cuando algo tuyo tiene `amplificar`. Capacidad `amplificar` en `CAPACIDADES` y `NOMBRE_CAPACIDAD`; `parlante_portatil` (tipo `otro`) en `catalogo.json`, sin ficha técnica (precios de juego).
- **Condiciones.** `zCondicion` acepta `hito` (un hito logrado) y `fuente` (una fuente activa; `min` = trimestres desde que se abrió). La condición del restorán quedó como «conoces a Daniela» (`persona: daniela, min: 1`), que implica haber tocado en vivo y en su café; la afinidad por estilo no entró como condición (no existe en el esquema) y se expresa en las opciones por estilo.
- **Soltar una fuente desde una opción.** Campo `suelta: [ids]` en `zOpcion`, aplicado al elegir (`soltarFuentes`), para «le dices que lo tuyo es esto y te vas». «Te quedas en casa y avisas» no enfría la fuente (no hay mecanismo de pausa): cuesta credibilidad −1.
- **Pablo.** «Pedir uno prestado a Pablo» es texto y vínculo (+1/−1): no da `amplificar`, porque el equipo no es tuyo.
- **Molly** lleva id `molly` en el micro abierto con el sampler: si sale bien entra a tu red (en `microfono_abierto` original no tiene id).
- **Arte.** Daniela en `personajes.py` (pelo negro largo, vincha gris con piedra rosada, aro dorado; mapa con colores `G` y `P` nuevos) y en `retratos.py`; escenas 89 a 91 con `local()` (muros cálidos, ventana, repisa de tazas), `mesa_con_gente()` (la gente detrás y la mesa delante, como el sofá de la 60), `pizarra()`, `lampara_colgante()`, `cafetera()` y `macetero()`; la terraza va sobre una tarima de madera isométrica (`prisma` de 30×30×3) por pedido del dueño («no olvides la isométrica»). Hoja de revisión: `arte/bocetos/vinetas/restoranes-hoja.png`.
- **Simulador.** Política `restoranes` (como `cuida_nuevos`, practica directo 2 h y toma el circuito).
- **Calibración** (sim pareado, 200 partidas por política, mismas semillas, arquetipo del prototipo; `antes` = d8ddcb1):
  - Política `restoranes` (como `cuida_nuevos` + ensayo + circuito): Game Over 0 %, neto de música al final $594.852 contra $85.453 de `cuida_nuevos` (la música paga desde el circuito, como se esperaba), habilidad media 2,00 contra 1,25 (el ensayo de directo), salud final 9,0 contra 9,6 (dentro del margen de 3 puntos que fijaba §7: el verano queda como está). Circuito o más 13,5 % contra 10,5 %.
  - Circuito o más sube en las políticas que tocan en vivo: cuidadosa +16,5 ± 7,1, sampledelica +18,5 ± 8,2, explorar +15,5 ± 8,7, todo_sonido +14,5 ± 9,2, compra_equipo +12,5 ± 7,7, cuida_su_gente +11,0 ± 7,5, diez_horas +10,0 ± 9,1; sin cambio en segura, media_jornada, todo_escena, cuida_nuevos y no_cuida. La causa: el arco abre caminos nuevos a `primera_vez_en_vivo`, `primer_concierto_pagado` y `colaborador` (y a ingresos) en Maquetas y Escena local, así que las etapas llegan antes. No es la regla de preparación (que solo mueve probabilidades): es contenido nuevo. Queda a criterio del dueño si acotar el arco (por ejemplo `etapaMin: 1` en el restorán) para frenar eso.
  - Game Over: sin cambio en todas las políticas salvo `ambiciosa`, +9,5 ± 8,6 (30,5 % → 40,0 %, causa salud en el 84 % de los casos): los sets del circuito cuestan salud y horas, y la política que toma siempre lo más rentable se desgasta más. Está en el borde del intervalo; se anota para decidirlo con el dueño (bajar `costo.salud` del set corto o de «tomar los tres»).
- **Tests.** `test/restoranes.test.ts` (16: una fila por regla, condiciones, `suelta`, catálogo, Daniela, fuentes, política). Conteos: 235 opciones con oficio, 400 pasajes de opción. 421 en total.
