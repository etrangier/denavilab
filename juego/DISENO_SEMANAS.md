# DISENO_SEMANAS.md — Propuesta: el tiempo pasa de semana en semana

Versión 0.1 · 2026-12-14 · **Para aprobar**. Pedido del dueño (2026-12-14): «otra cosa es el paso del tiempo, podrías contar de semana en semana, no por trimestre. No importa si eso extiende el juego». Nada de esto entra al motor sin su visto bueno. Las decisiones están reunidas en §8, cada una con una recomendación.

## 0. Lo que hay hoy (para saber qué se mueve)

- Una ronda es un trimestre: `calendario.mesesPorRonda = 3` y `horas.semanasPorRonda = 13` (`config/reglas.ts`), `periodoDeRonda` y `tocaRenovacion` en `motor/calendario.ts`.
- «Mi semana» es un plan de horas semanales que `horasDelTrimestre` (`motor/horas.ts`) multiplica por 13 al cierre; `producirCanciones` recibe `plan.produccion × semanasPorRonda` (`cerrarRonda`, `motor/partida.ts`).
- Las finanzas se liquidan al cierre por tres meses: `liquidarTrimestre`, `flujoDelTrimestre`, `streamingTrimestre` (`motor/finanzas.ts`), `cobrarFuentes` (`motor/carrera.ts`), acumulador `finanzas.trimestre`, `registrarTrimestre` y los hitos `ingreso_25` e `ingreso_75_dos_rondas`.
- `e.ronda` cuenta trimestres en 30 campos del estado (`motor/tipos.ts`), en la condición `{ "ronda": true, "min" }` del catálogo (`datos/esquema.ts`, DISENO_PUBLICO §4d), en `ofertasEnPausa`, `diferido.rondas`, `fuente.rondas`, `aprendizaje.rondas` de los equipos y en unas 25 claves de `config/reglas.ts` que dicen «rondas» (olvido, hábitos, soledad, confianza, reparación, convenio, resistencia, Leitner, reclamos).
- El simulador juega 40 rondas (10 años) por partida, 500 partidas, 11 políticas, ~4 minutos; varias políticas miran `e.ronda === 1`, `e.ronda === 5`, `e.ronda % 4` (`sim/simular.ts`).
- 105 situaciones en cinco catálogos; 451 tests.

## 1. Qué es una ronda semanal para el relato

La idea: **el jugador vive una semana por turno, pero no toda semana trae una decisión.**

- **Semana con situación.** Igual que hoy: escena, relato, cuatro opciones y la pausa, el dado. El costo en horas de la opción sale de esa semana (hoy se reparte en 13).
- **Semana de rutina.** No pasa nada que pida decidir. El juego la cierra solo con el plan vigente y muestra una línea: «Semana del 14 de diciembre: cuatro horas de ritmos, dos de teclado, cena en casa de Alejandra.» Se puede detener para cambiar el plan («Mi semana» sigue abierto siempre) o pasar varias seguidas con un solo «seguir». Las semanas de rutina seguidas se juntan en un solo resumen al llegar a la siguiente situación: «Tres semanas tranquilas: terminaste un ritmo, la salud sigue en 7, pagaste el arriendo.»
- **Cuánto pasa algo.** Cada semana se tira si llega una situación: probabilidad base `semanas.probSituacion` (propongo **30 %**, una situación cada tres semanas y algo: ~16 al año contra 4 hoy), más 5 por punto de contactos sobre 3 y más 5 por etapa desde Escena local, con tope 60 %. Quien se mueve más vive más cosas; quien está en Maquetas tiene semanas largas.
- **Las situaciones que esperan fecha** (convocatorias, cumplir el hito del convenio, el resultado de un diferido, la renovación, buscar trabajo sin contrato, la recuperación tras quedar en la cuerda) **fuerzan** semana con situación: no dependen del dado.
- **El catálogo se gasta cuatro veces más rápido.** Hoy una partida de 10 años usa 40 situaciones; con esto, unas 160 sobre 105 disponibles (muchas una sola vez). Lo que lo amortigua: las 24 de `momentos.json` y las repetibles del circuito pesan más en semanas donde nada «grande» aparece; y una semana en que ninguna situación cumple condiciones es de rutina, sin texto inventado. Habrá que escribir más situaciones chicas: es el precio del pedido y conviene decirlo desde ya.
- **Lo que el jugador ve:** fechas reales («semana del 7 de diciembre de 2026») en vez de «dic–feb 2027». Ningún texto habla de «rondas» ni de «trimestres»: 67 menciones en el Twine y 23 en la consola se reescriben.

## 2. El plan de horas

- **Se aplica tal cual.** `horas.semanasPorRonda` pasa a **1**: lo que dice «Mi semana» es lo que pasa esa semana. `horasDelTrimestre` se renombra `horasDeLaSemana` y `producirCanciones` recibe `plan.produccion` sin multiplicar. `proyectarPlan` (DISENO_HORAS_QUE_PESAN R5) pasa a proyectar la semana y, aparte, «si sigues así tres meses».
- **La curva de las habilidades no cambia:** del nivel n al n+1 siguen siendo 30 × n horas (`horasParaSubir`, `avanzarNivel`). Con 4 h semanales son las mismas 52 h al trimestre; solo que ahora se ven subir de a poco (3,00 → 3,04 → 3,08…). Un nivel entero nuevo se anuncia la semana que cruza.
- **Lo que sí se recalibra son los plazos en rondas:** `aprendizaje.olvidoTrasRondas` 4 → **52 semanas** y `olvidoPorRonda` 0,1 → **0,1 por 13 semanas** (se aplica al cierre de mes, §5); `dominio.olvidoTrasRondas` 2 → 26; `aprendizaje.rondas` de los equipos (la curva del primer trimestre) → semanas (1 → 13); `resistencia.rondasProfesional` 4 → 52; `crear.impulso` «trabajaste la canción el trimestre anterior» → «la semana anterior» (más fino y más realista: el impulso de verdad dura días, no meses); `rasgo.rondas` 8 → 104; Leitner (`estudio`) en semanas.
- **Las horas de la opción** (`finanzas.trimestre.horasOpcion`, hoy repartidas en 13) salen enteras de la semana en que la eliges: una opción de 30 h en una semana con 20 h libres saca 10 h del sueño esa semana (`efectosDelTiempo` ya lo hace: salud −1 por cada 5 h). Es la consecuencia más visible del cambio y la más honesta: «te quedaste hasta tarde» pesa esa semana. Las opciones con muchas horas (postular al Fondo, 30 h) pueden declarar `semanas: 3` para repartirlas.
- **El plan guardado en una opción** (`semana` de DISENO_SAMPLER_EN_VIVO §3a, `proponerSemana`) rige desde esa misma semana. Sin cambios.

## 3. Finanzas

- **Cada peso en su semana.** El sueldo entra la última semana del mes; el arriendo y los gastos fijos salen la primera; la cuota de la deuda en la semana del día de pago del perfil (`finanzas.deuda.diaPago`, opcional; si falta, la primera semana). `liquidarTrimestre` se parte en `cobrarSueldo`, `pagarFijos`, `pagarCuota`, cada una enganchada a su semana por `calendario`. Nada se liquida «al cierre del trimestre».
- **El acumulador `finanzas.trimestre` pasa a `finanzas.mes`** (pesos al inicio, ingreso y gasto musical del mes, horas de opción). `historial` guarda un asiento **por mes** (`gastoTrimestre` → `gastoMes`).
- **`caja` derivada se recalcula cada semana** con la misma tabla de meses de colchón (`cajaDerivada`, `sincronizarCaja`); es barato y hace que el jugador vea bajar la caja la semana del arriendo y subir la del sueldo. **El flujo** (±1 por excedente o déficit, `flujoDelTrimestre`) se mide **por mes**, al cerrar el mes, para que la semana del arriendo no castigue sola.
- **Streaming** (`streamingTrimestre`) y **fuentes** (`cobrarFuentes`: `pesosMes × mesesPorRonda`) pagan **por mes**, al cierre de mes. `fuente.rondas` (trimestres que dura) pasa a `fuente.meses` (×3 en la migración); `fuente.mesInicio` ya es un mes: sigue igual.
- **Hitos de ingreso:** `ingreso_25` (25 % del gasto en un trimestre) se mide sobre **los últimos 3 meses** del historial; `ingreso_75_dos_rondas` sobre **los últimos 6 meses** (nombre nuevo `ingreso_75_seis_meses`; el id viejo se acepta en partidas guardadas).
- **La inversión personal** (`pesosPorPuntoInversion`, 5 % del sueldo por punto) y el **recurso de apoyo** no cambian de monto; el apoyo pasa de «cada 2 rondas» a **cada 26 semanas**.
- **Sobregiro y última cuota** siguen igual, solo que caen en una semana concreta y el relato lo dice («esta semana pagaste la última cuota»).

## 4. Calendario y convocatorias

- **`motor/calendario.ts` cuenta semanas con fecha real.** La ronda 1 empieza el **lunes 7 de diciembre de 2026** (`calendario.fechaInicio`, en vez de `anioInicio`/`mesInicio`). `inicioDeRonda` devuelve la fecha del lunes; `periodoDeRonda` devuelve `{ anio, mes, semana, texto }` donde el mes es el del lunes y el texto es «semana del 7 de diciembre de 2026». `mesesPorRonda` desaparece; aparecen `tocaCierreDeMes(ronda)` (la última semana cuyo lunes cae en ese mes) y `tocaCierreDeAnio`.
- **Renovación anual:** `tocaRenovacion` pasa a ser «la última semana de noviembre» (`renovacion.mes` = 12 sigue, y se juega la semana antes de que empiece). «Tu año en la vida» (`cerrarAnioVida`), la vasija que envejece y la reflexión del año caen esa misma semana.
- **Convocatorias con fechas:** la ventana deja de ser una lista de meses y pasa a **mes y día de apertura y de cierre** (`ventana: { abre: "03-01", cierra: "05-31" }` en `convocatorias.definiciones`; las de hoy ya se declaran por meses, así que es traducción directa). El **anuncio** llega **8 semanas antes** de abrir (`convocatorias.anuncioSemanas`), en vez de «el trimestre anterior». **Postular con margen** = postular antes de las últimas 4 semanas. **La ventana complementaria** dura 4 semanas. **El resultado** (`resultadoEn: 2` trimestres) pasa a semanas (26 el Fondo, 13 el instituto). La carta al cuidar se tira **cada semana** desde el anuncio con la misma probabilidad: hay que bajarla para que no llegue siempre (§8, pregunta 7).
- **El costo de oportunidad cambia de naturaleza.** Hoy pedir la carta o postular ocupa la única elección del trimestre; con semanas ocupa una semana y sus horas. Es más realista y menos duro; `DISENO_CONVOCATORIAS.md` §9 midió que ese costo bajaba Circuito 4 a 7 puntos. Se vuelve a medir: si postular se vuelve gratis, las horas del anexo suben (30 → 40 h) antes que tocar los dados.
- **Pasos diferidos:** `diferido.rondas` → `diferido.semanas` (×13 en la migración); el convenio del Fondo mide sus plazos en semanas (`rondasPorHito` 2 → 26). «Las ofertas de personas no vuelven en 4 trimestres» → `ofertaNoVuelve` 52 semanas; `ofertasEnPausa` guarda la semana hasta la que no vuelve, mismo mecanismo.
- **Invierno** (`habitos.inviernoMeses`) y la condición `meses` de las situaciones funcionan sin cambio: miran el mes de la semana.

## 5. Salud, motivación y racha a escala semanal

El principio: **lo que depende de una decisión se resuelve esa semana; lo que depende de sostener algo se mira al cierre de cada mes.** Si no, todo lo que hoy mueve ±1 por trimestre movería ±13 al año.

| Hoy (por trimestre) | Propuesta | Dónde |
|---|---|---|
| Descanso bajo el mínimo: salud −1 | Se mide por semana, pero resta **al cierre de mes** si el promedio de las 4 o 5 semanas quedó bajo el mínimo; las horas sacadas del sueño sí pegan en la semana | `efectosDelTiempo` |
| Hábitos: 3 o más durante 2 rondas → +1; 1 o ninguno → −1; abandono → −1 | Se cuentan **por mes**: 3 o más durante **2 meses** → +1; 1 o ninguno un mes → −1; abandonar uno que llevabas 2 meses → −1 | `frutosDelTrimestre` → `frutosDelMes` |
| Pausa: motivación +1 | La pausa en una semana con situación da +1, **una vez por mes** como máximo; las semanas de rutina no son pausa y no dan nada | `jugar`, `r.pausa` |
| Racha −3 tras dos fracasos seguidos | Cuenta **situaciones** seguidas, no semanas: las de rutina no la rompen (igual que la pausa hoy) | `fracasosSeguidos` |
| Riesgo 10 % + 5 % por crítica en rojo, tope 25 %, por ronda | **Por semana con situación**, con la misma probabilidad: con ~16 situaciones al año salen ~2 imprevistos (hoy ~0,5). Alternativa en §8 | `probabilidadRiesgo` |
| En la cuerda: recuperación de 55 % o más la ronda siguiente | **La semana siguiente**, forzando situación | `prepararSituacion` |
| Soledad: −1 cada 4 rondas sin nadie cerca | Cada **12 meses** | `vinculos.soledad` |
| Vínculos: descuido tras N rondas, silencio, confianza +1 cada 4 rondas | Todo en **meses** (×3); una persona te escribe **por mes** como máximo | `motor/vinculos.ts` |
| Olvido de oyentes y reputación tras 8 rondas sin publicar | **24 meses**, revisado al cierre de mes | `olvidoDeOyentes`, `olvidoDeReputacion` |

Motivación en 0, salud en 0, caja en 0 (Game Over) se revisan **cada semana**: `revisarUmbrales` y `variableEnCero` ya son baratos.

## 6. Qué se conserva

- **El d100, los umbrales, 1–10 y 91–100, la inversión, «en la cuerda» con sus dos usos, el perdón desde nivel 7, la compuerta de oficio por etapa:** sin cambio. Un dado por situación, como hoy.
- **Meta «vivir de la música»:** hoy 4 rondas seguidas (`meta.rondasSeguidas`). Propongo **12 meses seguidos** medidos al cierre de mes (`meta.mesesSeguidos`): el ingreso musical neto del mes cubre el gasto del mes. Es el mismo año que hoy, con el riesgo de que un mes flojo la corte; se puede dar un mes de gracia (§8, pregunta 5).
- **Hitos y etapas:** iguales; `hitos[id]` guarda la semana en que se logró (hoy la ronda). Etapas por hitos, no por tiempo: nada cambia.
- **Finales, epílogo, cierre voluntario:** iguales; la línea del año se arma con las 52 semanas.
- **Determinismo:** misma semilla + mismas jugadas = misma partida. Las semanas de rutina también consumen azar (la tirada «¿pasa algo?»), así que las partidas guardadas de hoy **no** se pueden seguir en el modelo nuevo; el importador del snapshot del dueño (R85, en trimestres) se adapta (§9, etapa 8).

## 7. Impacto en el catálogo y el simulador

**Catálogo** (`datos/esquema.ts`, cinco JSON, Twine):
- `etapaMin` / `etapaMax`: sin cambio. `meses`: sin cambio. `peso`, `unaVez`: sin cambio.
- `{ "ronda": true, "min" }` (DISENO_PUBLICO §4d, hoy sin uso): se renombra **`{ "semana": true, "min" }`** y se cuenta en semanas; para los textos que digan «hace meses que…» conviene permitir también `{ "mes": true, "min": 3 }`.
- `diferido.rondas` → `diferido.semanas`; `fuente.rondas` → `fuente.meses`; `aprendizaje.rondas` (equipos) → `aprendizaje.semanas`; condición `fuente` con `min` (trimestres abierta) → meses. Un script `datos/migrar_semanas.ts` hace la conversión (×13 o ×3) una vez y `twee_a_situaciones` la acepta.
- Las opciones con muchas horas ganan `semanas` opcional (§2). Los textos que dicen «este trimestre», «el próximo trimestre», «otro trimestre, quizás» (consecuencias generadas en `prepararSituacion`, `motor/carrera.ts`, `motor/equipo.ts`, `motor/vinculos.ts`) pasan a «este mes» o a fechas.

**Simulador** (`sim/simular.ts`, `sim/cli.ts`):
- `--rondas 40` → **520**. Cada partida juega 13 veces más rondas, pero ~3 de cada 4 son de rutina sin preparar situación: estimo **3 a 4 veces más lento** (~15 minutos con 500 partidas). Propongo bajar el valor por defecto a **200 partidas** (DISENO_DESCANSO_COMPARTIDO anotó ~4 puntos de ruido entre tandas de 500; con 200 serán ~6) y dejar `npm run sim -- --partidas 500` para las decisiones.
- Las políticas que miran la ronda (`e.ronda === 1`, `=== 5`, `% 4 === 2`, `% 2`) pasan a ayudantes `primeraSemana(e)`, `anioDe(e)`, `primeraSemanaDelAnio(e)`; `anio3` se mide en `e.ronda > 156`; `supervivenciaPorAnio` divide por 52; `coberturaUltimoAnio` toma los últimos 12 meses del historial; `valorEnPesos` y `valorDe` usan meses en vez de `mesesPorRonda × rondas`.
- `test/sim-politicas.test.ts` baja a 2 años por política para seguir siendo rápido.
- **Criterio de calibración:** sim pareado antes/después, 200 partidas, mismas semillas, comparado **por año de juego**: Game Over de `cuidadosa` y `diez_horas` dentro de ±3 puntos de hoy; Circuito o más dentro de ±5; `tasaExito` sin cambio (el dado no se toca). Lo que se espera que se mueva: más situaciones vividas, más imprevistos, convocatorias más baratas (§4) y Fondo postulado más veces.

## 8. Preguntas abiertas para el dueño

| # | Pregunta | Opciones | Recomendación |
|---|---|---|---|
| 1 | ¿Toda semana trae situación, o hay semanas de rutina? | (a) una situación por semana, 52 al año; (b) rutina + situación cuando «pasa algo» (§1) | **(b)**: 52 situaciones al año piden un catálogo cinco veces mayor y cansan; la rutina es donde se ve el plan trabajar |
| 2 | ¿Con qué frecuencia pasa algo? | 20 % (~10 al año), 30 % (~16), 50 % (~26) | **30 %**, subiendo con contactos y etapa; se ajusta con el sim |
| 3 | ¿Cómo se juegan las semanas de rutina? | (a) una pantalla por semana, siempre; (b) «seguir» hasta la próxima situación con resumen, deteniéndose si algo cambió (caja baja, nivel nuevo, mes cerrado) | **(b)**, con la pantalla por semana como opción del menú |
| 4 | ¿La meta son 12 meses seguidos o 52 semanas seguidas? | meses / semanas | **12 meses** medidos al cierre de mes; la semana es demasiado ruidosa para un sueldo |
| 5 | ¿Un mes flojo corta la racha de la meta? | sí / un mes de gracia por año | **Un mes de gracia**: la vida real tiene meses sin toques |
| 6 | ¿El riesgo se tira por semana con situación (≈2 imprevistos al año) o se reparte para mantener ~0,5 al año? | por situación / repartido (p_sem = 1 − (1 − p)^(1/13)) | **Por situación**: más vida; se revisa si el Game Over sube más de 3 puntos |
| 7 | ¿La carta al cuidar se tira cada semana con la probabilidad de hoy (llegaría casi siempre) o una vez por mes? | semanal / mensual | **Mensual**, misma fórmula |
| 8 | ¿Las horas de una opción salen enteras de su semana (pueden sacar sueño) o se reparten? | enteras / `semanas` opcional por opción | **Enteras**, con `semanas` donde el relato lo diga (postular, grabar afuera) |
| 9 | ¿Fecha de inicio? | lunes 7 de diciembre de 2026 / lunes 30 de noviembre | **7 de diciembre**: la primera semana cae entera en diciembre, el sueldo llega la cuarta |
| 10 | ¿Partidas de hoy? | se pierden / se convierten | **Se pierden** (el prototipo no tiene jugadores públicos); el snapshot R85 sí se convierte |
| 11 | ¿Se escriben situaciones nuevas en el mismo PR o después? | juntas / después | **Después**, en propuesta aparte, con el sim diciendo cuántas veces se repiten las de hoy |

## 9. Plan de implementación por etapas (una rama, un PR por etapa, tests en verde en cada una)

1. **Reloj.** `motor/calendario.ts` con fechas por semana, `tocaCierreDeMes`, `tocaRenovacion` en la última semana de noviembre; `calendario.fechaInicio`; `horas.semanasPorRonda = 1`; `config/reglas.json` regenerado. Tests: `test/partida.test.ts` (calendario, renovación, edad), `test/config.test.ts`.
2. **Pesos por semana.** `finanzas.mes`, `cobrarSueldo`/`pagarFijos`/`pagarCuota` en su semana, flujo y streaming al cierre de mes, historial mensual, hitos de ingreso sobre 3 y 6 meses, meta en meses. Tests: `test/finanzas.test.ts`, `test/etapas.test.ts`.
3. **Semanas de rutina y relato.** Tirada «¿pasa algo?», situaciones forzadas, resumen de semanas tranquilas, pausa una vez por mes, racha por situaciones, riesgo por situación, apoyo cada 26 semanas, recuperación la semana siguiente. Tests: `test/partida.test.ts`, `test/reglas.test.ts`, `test/azar.test.ts` (determinismo).
4. **Horas y aprendizaje.** `horasDeLaSemana`, producción sin ×13, olvido y dominio en semanas, hábitos y descanso por mes, resistencia, impulso semanal, Leitner. Tests: `test/horas.test.ts`, `test/horas-que-pesan.test.ts`, `test/crear.test.ts`, `test/crear-b.test.ts`, `test/equipo.test.ts`, `test/estudio.test.ts`.
5. **Carrera y convocatorias.** Fuentes por mes, diferidos y convenio en semanas, ventanas por fecha, anuncio 8 semanas antes, margen, complementaria, `ofertaNoVuelve`, olvido de oyentes y reputación por mes. Tests: `test/convocatorias.test.ts`, `test/carrera.test.ts`, `test/restoranes.test.ts`, `test/sampler-en-vivo.test.ts`.
6. **Tu gente.** Plazos de `vinculos` en meses, una persona te escribe por mes, soledad a 12 meses, «Tu año en la vida» con 52 semanas. Tests: `test/vinculos.test.ts`, `test/iniciativa.test.ts`, `test/publico.test.ts`.
7. **Catálogo y textos.** `datos/migrar_semanas.ts`, condición `semana`/`mes`, campo `semanas` en opciones, textos sin «trimestre» (JSON, `juego.twee`, consola), `twine/etiquetas.ts`. Tests: `test/catalogo.test.ts`, `test/twine.test.ts`, `test/narrativa.test.ts`, `test/fragmentos.test.ts`.
8. **Simulador, consola, Twine e importador.** Políticas con `anioDe`, métricas por año, `--rondas 520`, 200 partidas por defecto; pantalla de semana de rutina y «seguir» en Twine y consola; `motor/importar.ts` convierte el snapshot R85 (trimestre n → semana 13n − 12). Tests: `test/sim-politicas.test.ts`, `test/importar.test.ts`, `test/momentos.test.ts`.
9. **Calibración y cierre.** Sim pareado por año con el criterio de §7; tabla en este archivo (§10) y en `CLAUDE.md`; publicación a `site/life/` solo con el «Sí, intégralo» del dueño.

Estimación: tres a cuatro días de trabajo; es el cambio más transversal desde H4, porque toca cada módulo que cuenta rondas. Lo que no entra aquí: situaciones nuevas (pregunta 11), eventos del mundo con fecha (H5) ni el puente con las horas reales de práctica (DISENO_FINANZAS_Y_HORAS §11.7), que con semanas reales por fin tendría sentido y queda anotado como siguiente paso natural.

## 10. Implementado y calibrado (2026-12-13)

Aprobada con las recomendaciones de §8 («apruebo»). Lo que cambió al implementar, porque el simulador o el juego lo pidieron:

- **Sueldo de noviembre.** El sueldo entra la última semana del mes y el arriendo sale la primera: sin el de noviembre en la cuenta, el protagonista partía en sobregiro y perdía por caja sin hacer nada (10 de 40 partidas en dos años solo descansando). Se anota como «Sueldo del mes anterior» en la primera semana.
- **Frecuencia (pregunta 2).** 30 % base con tope 60 daba ~33 decisiones al año, no ~16, y `diez_horas` terminaba en Game Over 87 % de las veces. Quedó en **20 %** base, +2 por contacto sobre 3, +3 por etapa, tope **35** (~25 decisiones al año).
- **Imprevistos (pregunta 6).** Por situación eran −1,1 de salud al año contra −0,13. La probabilidad de siempre (10 a 25 %) se reparte: `riesgo.repartirEn` = 4, p_sem = 1 − (1 − p)^(1/4).
- **Sueño (§5).** Descontar salud cada semana que faltaban horas costaba −4 al año. Ahora las horas que faltan se acumulan y pesan al cerrar el mes, por promedio: una noche larga se absorbe.
- **Seguir** vive en `motor/rutina.ts`. Las partidas guardadas antes no se abren (versión 2 del guardado).

### Simulador

100 partidas por política, 10 años, perfil de ejemplo. «Antes» son 200 partidas del motor trimestral.

| Política | Game Over antes | ahora | Circuito o más antes | ahora |
|---|---|---|---|---|
| `cuidadosa` | 12,5 % | 14 % | 49,5 % | 87 % |
| `diez_horas` | 13 % | 13 % | 56 % | 92 % |
| `todo_sonido` | 10,5 % | 9 % | 53 % | 96 % |
| `todo_escena` | 10 % | 4 % | 18 % | 86 % |
| `valor_esperado` | 18,5 % | 21 % | 51,5 % | 86 % |
| `ambiciosa` | 64,5 % | 99 % | 66,5 % | 69 % |
| `azar` | 46,5 % | 64 % | 21 % | 59 % |

- **Game Over** de `cuidadosa` y `diez_horas`: dentro del criterio de ±3 puntos.
- **Circuito o más: fuera del criterio de ±5.** Hay seis veces más situaciones que antes y la carrera avanza mucho más rápido. Queda para decidir: subir el oficio o los hitos que pide Circuito, o dejarlo así.
- **`ambiciosa` y `azar`** pierden mucho más: quien elige siempre lo más caro o al azar, sin pausa, se quema.
- **Meta:** nadie la alcanza, igual que antes.

### Freno a Circuito (2026-12-13, el dueño: «Sí, frénalo»)

Escena local pide ahora sus **cinco** pasos (eran cuatro). Subir el oficio a 6 o 7 no frenaba nada (90 % o más).

| Política | Game Over antes (trimestres) | ahora | Circuito o más antes | semanal sin freno | ahora |
|---|---|---|---|---|---|
| `cuidadosa` | 12,5 % | 11 % | 49,5 % | 87 % | 41 % |
| `diez_horas` | 13 % | 12 % | 56 % | 92 % | 53 % |
| `todo_sonido` | 10,5 % | 9 % | 53 % | 96 % | 53 % |
| `todo_escena` | 10 % | 4 % | 18 % | 86 % | 51 % |
| `valor_esperado` | 18,5 % | 23 % | 51,5 % | 86 % | 50 % |
| `ambiciosa` | 64,5 % | 99 % | 66,5 % | 69 % | 48 % |
| `azar` | 46,5 % | 65 % | 21 % | 59 % | 18 % |

Siguen fuera del criterio `cuidadosa` (−8,5 en Circuito) y `todo_escena` (+33). Una partida importada con cuatro de los
cinco pasos de Escena local queda ahora en esa etapa.
