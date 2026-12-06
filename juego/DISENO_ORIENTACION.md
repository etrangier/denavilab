# DISENO_ORIENTACION.md — Propuesta

Versión 0.1 · 2026-12-06 · **Aprobada el 2026-12-06** (las cinco decisiones de §6; la 1 en su lectura doble y la 5 con
`escena_01`). Hecho el mismo día: §2, §4, §5 y las tandas Maquetas (22 situaciones) Escena local (18; tres cambiaron de
escena para que el dibujo mande: `telonero` → 68, `alumnos_produccion` → 65, `video_que_se_comparte` → 37) Circuito (20; `matias_jingle` → 12) y Media jornada (9; `derechos_autor` → 23) de §3, y las frases de origen en las
situaciones encadenadas cuyo primer encuentro es uno solo y seguro (`rodrigo_mezcla`, `francisca_arreglo`,
`hugo_sesion`, `nicolas_manager`, `valentina_podcast`, `carolina_serie`, `fecha_concepcion`). **La propuesta está
completa.** Sale de la primera prueba del dueño como jugador en Twine (`site/life`):
«no hay mucha relación entre la animación, el relato y la decisión; al juego le falta contexto e introducción para
orientar al jugador». Lo conversado el mismo día ya cerró tres cosas: **segunda persona**, **todo en un solo texto** y
**la escena manda**. Lo que queda por decidir está en §6.

---

## 1. Lo que se ve hoy

- **Inicio** es un párrafo y un botón. En el trimestre 1 ya cae una situación con porcentajes, sin que nadie te haya
  dicho quién eres, qué tienes, qué quieres ni qué hace el dado.
- **La escena y el relato no se hablan.** La escena se elige por un id fijo en el pasaje de la situación
  (`escena: escena_20`) y bajo el dibujo va su propio título del catálogo («Enfermo en cama, el ukelele apoyado en la
  pared»). Después el relato habla de otra cosa (un productor que te escribe). Dos textos compiten y el emote no sigue
  el momento del relato.
- **Las opciones dicen probabilidad y horas, no qué mueven.** La consola proyecta qué sube y qué baja; Twine no.
- **Nada une una ronda con la anterior.** Cuando una situación viene de una decisión tuya (la escalera, los arcos de
  personas), el jugador no lo sabe.

## 2. Prólogo: un solo texto en segunda persona

- Antes del trimestre 1, **un solo pasaje** con la escena de la pieza (`escena_01` o la que mande el dueño) y un texto
  corrido, sin pantallas de reglas ni decisión de práctica. Se lee con el mismo tecleo del relato y termina en
  «Empezar».
- Cuatro párrafos cortos, en este orden: **quién eres** (lo que ya dice el arquetipo `protagonista.json`, en prosa:
  cuarenta, profesor con contrato, arriendo y deuda, sabes poco o nada), **qué tienes** (la pieza, el sampler, el
  teclado, la gente que te rodea con nombre: Schair y uno o dos más de la red inicial), **qué quieres** (vivir de la
  música en diez años, dicho como deseo y no como meta del juego) y **cómo pasa el tiempo** (un trimestre por vez,
  cada tanto pasa algo, eliges, y un dado de cien decide con los números a la vista; si sale mal también se aprende).
- Sin cifras: ni sueldo, ni deuda, ni porcentajes. Las cifras están en el HUD cuando el jugador las quiera.
- El texto vive en un pasaje `Prólogo` de `juego.twee`, editable en Twine como los demás; la pantalla de inicio actual
  (arquetipo, semilla, DenaviLab) se queda detrás de «Empezar una vida» tal como está, y el prólogo va después de ella y
  antes de la primera ronda.

## 3. Cada ronda: un solo texto, escrito desde la escena

- El relato de cada situación pasa a ser **un solo texto** de dos a cuatro frases que junta lo que hoy va en tres
  lugares: **dónde estás** (lo que muestra el dibujo: la pieza de noche con audífonos, la barra del bar, la costanera
  con viento), **qué aprieta** (si viene al caso: el verano, el Fondo que cierra, alguien que te espera) y **qué pasa**
  (la situación de siempre). El texto se escribe mirando el dibujo, por eso «la escena manda»: primero se elige la
  escena por lo que se ve, después se escribe el texto para esa escena.
- **El título de la escena deja de mostrarse bajo el dibujo.** Queda en el catálogo (`arte/escenas.json`) y en el `alt`
  de la imagen. Con esto no hay dos textos compitiendo.
- **Cuando la situación viene de una decisión tuya**, la primera frase lo dice: «Después de mandarle la maqueta a David,
  te escribe…». Esto pide una frase de origen por cada situación encadenada (escalera y arcos de personas).
- **El emote y la pose se eligen por el momento del relato**, no al revés: si el texto es un mensaje que llega, el emote
  es la exclamación o el teléfono; si es cansancio, la gota o el Zz. Donde el dibujo no calce con ninguna redacción
  posible, se cambia la escena asignada, no se fuerza el texto.
- **Por tandas**, en este orden, revisando situación por situación: Maquetas (las que ve todo jugador: `provisional.json`
  y las de etapa 0 de `etapas.json`), Escena local, Circuito, Media jornada. Se edita en Twine (pasajes `Situaciones`) o
  en el JSON y se importa; las dos vías ya existen.

## 4. Las opciones dicen qué mueven

- Bajo el texto de cada opción, en palabras y no en números: «si sale bien: credibilidad; si sale mal: caja». Sale de
  `exito` y `fracaso` del catálogo, que ya existen, con los nombres llanos que usa el HUD. No se inventa nada nuevo:
  es mostrar en Twine lo que la consola ya proyecta.
- La probabilidad y las horas se quedan como están.

## 5. El resultado cierra el círculo

- La pantalla de resultado empieza por el dado y la frase de la opción («Tiraste 42 con 55 de umbral: le mandaste el
  tema») y sigue con la consecuencia, que ya existe. Es un cambio de orden, no de contenido.

---

## 6. Decisiones (para aprobar)

1. **«Todo en un solo texto» lo entendí doble:** el prólogo es un solo pasaje corrido (§2) **y** el relato de cada
   ronda junta lugar, contexto y situación en un solo texto (§3). Confirmar o corregir.
2. **El título de la escena deja de verse bajo el dibujo** (§3). *Recomiendo sí*: es la causa más visible de la
   desconexión.
3. **Las opciones muestran qué mueven, en palabras** (§4). *Recomiendo sí*: es un juego de números a la vista.
4. **Orden de las tandas de reescritura:** Maquetas primero (§3). *Recomiendo sí*: es lo que ve todo jugador.
5. **Escena del prólogo:** `escena_01` (la pieza de noche con el EP-133) u otra que diga el dueño.

Lo que no cambia: ninguna regla ni número de `config/reglas.json`; los tests siguen en 395. Es texto, orden y
presentación.
