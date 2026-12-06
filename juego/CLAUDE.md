# CLAUDE.md — contexto para retomar el juego

Lee esto antes de tocar `juego/`. Resume lo decidido con el dueño del repo en la conversación donde nació el proyecto (2026-12-03), que no viaja con el repo. El diseño completo está en `DISENO.md`; su §14 dice dónde quedó el H1.

## Qué es

Un simulador por rondas (un trimestre por ronda) de una persona real que intenta **vivir de la música**. El jugador se define a sí mismo al empezar (`npm run motor -- --nueva`). El caso de diseño es el dueño del repo: docente en Magallanes, con trabajo estable, arriendo y deuda, productor aficionado (sampler EP-133, sintes, teclado controlador), con el proyecto Denavi junto a un amigo de Concepción.

Para qué sirve, en sus palabras: 1) aprender música, 2) motivarse a aprender, 3) fantasear con entrar a la música con enfoque realista, 4) crecer personalmente. Aprender estadística jugando es secundario.

## Decisiones tomadas (no volver a preguntar)

- **El protagonista es el jugador mismo**, no un analista de sello. Un prompt intermedio proponía lo del analista y se descartó. De ese prompt solo se tomó la arquitectura: datos auditables, real y ficticio separados, escritorio semanal, estimaciones con error, crónica y simulador.
- **Lo más realista posible.** Toda decisión tiene consecuencias inmediatas o diferidas, y salud y hábitos influyen.
- **Escenarios modestos al inicio** (micrófono abierto, mostrar un tema, subir una maqueta). Las ofertas grandes piden reputación (`condiciones` en el catálogo).
- **Dificultad suave**, sin fin fijo, con Game Over posible.
- **Meta "vivir de la música":** los ingresos musicales netos cubren el costo de vida durante 4 rondas seguidas. Se registra como hito y la partida sigue. La cobertura la calculará `finanzas/` (H4).
- **Variables y narrativa aprobadas** (`DISENO_VARIABLES_Y_NARRATIVA.md`): cantidades reales, estados de 0 a 10 y ocultas; etapas por hitos (Maquetas → Escena local → Circuito emergente → Media jornada → Vivir de la música); la reputación no es crítica y sube solo con hitos; calendario real desde diciembre de 2026; cierre voluntario con epílogo; nombre de trabajo "Denavi: Life".
- **Por ahora nada gráfico ni visual:** solo consola. La PWA con Capacitor viene mucho después.
- **Stack:** TypeScript ejecutado directo con Node ≥ 23.6 (sin compilar: nada de `enum` ni propiedades de parámetro; importar con extensión `.ts`), zod, vitest, `node:sqlite` (H2). Descargas de datos en Python (H3).
- **Forma de trabajo:** cada mecánica nueva parte como una propuesta corta `DISENO_<TEMA>.md` que el dueño aprueba antes de implementarla. Un test por regla. Calibrar con `npm run sim` y reportar los números. Código y textos en español de Chile.

## Reglas que no se rompen

1. **Privacidad: el repo es público.** Los perfiles reales van en `config/perfiles/*.local.json`, que está ignorado por git. Nunca se suben sueldos, deudas, edad ni datos de salud de una persona real. `config/perfiles/ejemplo.json` lleva cifras inventadas.
2. **Personas ficticias.** Todas las personas del juego son ficticias, incluidos los colaboradores reales del jugador: el perfil los guarda solo por su rol y el juego les da otro nombre.
3. **No inventar datos reales.** Lo que no tenga fuente se marca `sin_verificar`. Cada dato real lleva fuente, URL, fecha de consulta y estado.
4. **El motor es puro:** sin DOM, red ni reloj. Recibe un estado y devuelve uno nuevo. El azar sale de la semilla, y cada tirada y cada cambio quedan registrados con su causa. Misma semilla + mismas jugadas = misma partida (hay un test).
5. **Todos los números van en `config/reglas.json`**, validado con zod. Un test exige que coincida con los valores por defecto de `config/reglas.ts`; si cambias un valor por defecto, regenera el JSON.

## Origen de las reglas: la partida a mano "Denavi: Life"

El dueño jugó 15 rondas a mano (dic. 2026 – sep. 2030 en la ficción) con estas reglas, que el motor ya sigue: d100; éxito si el dado ≤ umbral; 1–10 éxito grande (motivación +2); 91–100 fracaso grande (motivación −2, credibilidad −1; desde §22 también reputación −1); racha −3 tras dos fracasos seguidos, que la pausa no rompe; pausa = motivación +1; riesgo 10% + 5% por crítica en rojo, con tope de 25%, y blanco 50/50 entre caja y salud; inversión 1 punto = +10%, sin dejar la caja en 0; "en la cuerda" con 2 usos por variable en suave y una recuperación de 55% o más la ronda siguiente; recurso de apoyo cada 2 rondas como máximo.

**Pendiente de esa partida (DISENO §14):** renovación anual del contrato con su propio dado; habilidades por horas (del nivel n al n+1 cuestan ~30×n horas; −30% con profesor; el doble sin método; ~20 h por trimestre); convocatorias con ventana de fechas (Fondo de la Música); decidir si la reputación es crítica (en la partida a mano lo era); variables que faltan (sonido, voz y letra, catálogo, audiencia); importar la partida (hecho en §21: se importa la R85).

## Dónde quedó y qué sigue

- **Protagonista único y tanda de arte** (`DISENO_PUBLICO.md` §13j y §14): por decisión del dueño el prototipo tiene un solo protagonista (`config/perfiles/arquetipos/protagonista.json`: hombre de 40, sin hijos, trabajo estable, endeudado, sabe poco o nada); los otros tres arquetipos quedan en reserva sin cargarse. Las 54 escenas están redibujadas isométricas con cuatro cuadros (`arte/bocetos/iso.py`, `tanda2_iso.py`) y las 69 situaciones tienen escena. Twine: modo Twine (motor, imágenes y fuentes desde `twine:servir`), `denavi-life.twee` único para importar (juntar/partir), texto animado en el relato, fuente Pixelify Sans (OFL) en título, relato y opciones. Regla de arte: `persona()` devuelve copia; los modificadores nunca tocan el sprite base.
- **Fase 2 del juego para cualquiera, tandas 1 a 4 hechas** (`DISENO_PUBLICO.md` §13): seis finales nombrados de cierre en
  `finales.cierres` (lista ordenada con condiciones: meta, etapa, canciones publicadas, sano), `finalDeCierre` en el motor;
  catálogo nuevo `datos/situaciones/etapas.json` con diez situaciones acotadas por etapa o condición y siete personas con
  arco (ids `rodrigo`, `francisca`, `matias`, `carolina`, `valentina`, `hugo`, `ignacio`); el amigo del carrete pasó a
  llamarse Nicolás Mansilla para no confundirse con el productor. Sim pareado: Game Over igual, Circuito +20 a +26 puntos en todas las políticas (se llega antes a Escena local y se gana más Fondo); el dueño decidió dejar Circuito así (3 de 5 hitos). Oficio 6 para Circuito no cambia nada: ese pendiente queda cerrado. Tanda 2 (§13c): los siete arcos cerrados y tres situaciones de Media jornada (agencia, derechos, taller) con fuentes de ingreso nuevas; 20 situaciones en `etapas.json`. Sim pareado contra la tanda 1: nada se mueve. Los cierres de arco no aparecen en la simulación porque ninguna política cuida a la gente nueva (mínimos bajados a 3 y 4). Política `cuida_nuevos` en el simulador (§13g) para medirlos: los cierres de Hugo, Rodrigo y Francisca aparecen en 4 a 8 % de las partidas; los de Ignacio, Carolina y Valentina siguen en cero (piden Media jornada o dos años de vínculo). Tanda 3: Maquetas y Escena local con 12 situaciones exclusivas cada una (30 en `etapas.json`; `radio` y `telonero` acotadas a Escena local). Tanda 4: Circuito con 20 situaciones exclusivas (40 en `etapas.json`; las de Circuito que estaban abiertas se acotan a etapa 2–3). Tanda 5 propuesta (cuerpo y edad). 391 tests.
- **El juego para cualquiera, fase 1 hecha** (`DISENO_PUBLICO.md` §12): tres arquetipos de inicio en `config/perfiles/arquetipos/`, pantalla de inicio en Twine con arquetipo, semilla y DenaviLab opcional (oculto por defecto), Lato empaquetada con OFL y pasaje de créditos, textos sin el instituto ni instituciones reales. Twine es el prototipo, no se sube a itch.io (la versión real será gráfica). UX minimalista (escena, fecha, puntaje provisional, progreso, relato; el resto en menú), lenguaje llano y situaciones de trabajo acotadas (§4b, §4c). Calibración de los arquetipos en §12: los tres ganables, el más difícil es Volver a empezar (15 % GO por caja); el dueño decidió dejarlo así (es el duro a propósito). Fase 2 (contenido) sigue como propuesta; repo/licencia del juego pendientes. 375 tests.
- **El juego corre en Twine** (`twine/README.md`): el motor se empaqueta con esbuild (`twine/motor-web/entrada.ts` → `twine/build/denavi.js`) y corre dentro de una historia SugarCube 2 (`twine/denavi-prototipo/src/juego.twee`, puente `setup.*` + macro `<<denavi>>`). Los textos (situaciones, opciones, consecuencias, escenas, música) son pasajes que el juego lee en tiempo de juego y vuelven al JSON con `npm run twine:importar`; las reglas siguen en el JSON. `npm run twine:build` compila sin Tweego pero necesita el formato SugarCube 2.37.3 en `twine/formatos/` (descarga con permiso del dueño). Música propia: `arte/musica/README.md` (carpeta ignorada por git). Probado en el navegador (ronda completa, plan semanal, tiradas, historial sincronizado). El relato en Twine parte desde cero (sin publicaciones previas, `desdeCero`). Maquetas (.denavi subidos desde el navegador) y sampledelia (lugares en «Tu semana», caja y reclamos en el HUD, textos en `lugares.twee`) también en Twine. Falta: comprar y vender equipo y soltar ingresos, solo en consola. 368 tests.
- **Horas que pesan hecho** (`DISENO_HORAS_QUE_PESAN.md` §9, sale del fun review en `reports/`): la habilidad modifica 4 por nivel, toda opción del catálogo declara su oficio (o `null`), cada etapa pide un mínimo de oficio (4/5/6/7), el gran fracaso con nivel ≥ 7 solo quita motivación, y la consola proyecta lo que el plan va a mover. 365 tests. Sim pareado: cuidadosa baja 9 puntos en Circuito y diez_horas no cambia (la separación pasó de 3 a 9 puntos); `todo_sonido` 40% en Circuito contra `todo_escena` 10%; Game Over sin cambio.
  - **Pendiente del dueño:** si quiere la separación de 10 puntos, subir el oficio de Circuito de 5 a 6. El plugin `game-design` (studiokit) está instalado a nivel de usuario; `reports/Fun review Denavi Life.md` tiene las dos palancas.
- **Sampledelia hecha** (`DISENO_SAMPLEDELIA.md` §7): buscar discos y grabar afuera desde el plan (`buscar`, `grabar`), caja de discos visible, semillas con fuente, mezcla de orígenes en la Experimentación, reclamo diferido por sample comercial con tres salidas, 7 preguntas de `sampleo` y 4 tareas de chopeo. 360 tests. Sim: `sampledelica` 14% Game Over (igual que `diez_horas`), Circuito 44% vs 41,5%; 1,8 reclamos por partida.
  - **Pendiente del dueño:** revisar las preguntas de `sampleo`; precios de discos y pasajes `sin_verificar`; cargar Schloss 2004 y McLeod & DiCola 2011 a la Biblioteca cuando haya reseñas con fuente.
  - Arte (sin aprobar como parte del juego, solo bocetos): paleta propia «Noche austral», 8 equipos y 21 viñetas en `arte/`; catálogo en `arte/ESCENAS.md`. El juego corre en Twine y los textos se editan ahí: `twine/README.md`.
- **Tu setup hecho** (DISENO §27, `DISENO_SETUP.md` §7): equipo por capacidades, tener vs usar con dominio por equipo, textos con tu equipo (`{secuenciar}`), pedir prestado, comprar y vender (`e` en la consola), averías, habilidad `cuerdas`, fichas técnicas con fuente (`datos/equipos/fichas.json`) y catálogo con precios de juego `sin_verificar`. El setup real del dueño está en su perfil local, con `ficha` por equipo.
  - **Pendiente del dueño:** modelo de la Xenyx (si graba por USB, agregar `grabar` a su ficha), marca del bajo, tamaño del ukelele; confirmar los datos marcados `conflicto` en las fichas; precios de tiendas chilenas con fuente cuando quiera reemplazar los de juego.
- **El acto de crear hecho** (DISENO §26, `DISENO_CREAR.md` §10): canciones con fases y vasija de semillas, Cuaderno de Rubin (78 áreas parafraseadas con página) y Biblioteca, resistencia, las dos dudas, mazo propio de 40 cartas, desconectar, y aprender música de verdad (63 desafíos con repetición espaciada, grilla de 16 pasos, 17 fichas de género, tareas reales). 320 tests.
  - **Pendiente del dueño:** revisar como curriculista `datos/aprender/preguntas.json` (`"revisado": false`; notación Do-Re-Mi en todas, pedida por el dueño) y confirmar los temas "sin verificar" de `datos/aprender/generos.json` y el área 17 de `rubin.json`.
  - Copyright: solo paráfrasis con cita; tus citas textuales van en `config/citas.local.json` (ignorado por git). Nunca copiar cartas de Oblique Strategies.
  - Calibrar con `npm run sim -- --detalle archivo.json` y `npm run comparar -- antes.json despues.json` (comparación pareada; cada subsistema tiene su flujo de azar).
- **Conexión con DenaviLab hecha** (DISENO §25, `DISENO_GUSTOS.md`): los `.denavi` que descargas del taller (`site/app.html`) suben la afinidad de su género y orientan las situaciones. La carpeta va en el perfil local (`musica.denavilab.carpetas`; por defecto `~/Downloads`). 271 tests.
- **Convocatorias hechas** (DISENO §24, `DISENO_CONVOCATORIAS.md`):
  - El Fondo y el concurso del instituto tienen anuncio, ventana y cierre, con carta obligatoria y ventana complementaria.
  - La carta llega sola si cuidas en tu semana a quien puede dártela (decisión del dueño).
  - Hay fórmula del instituto, margen +5 y "Lo que dejaste pasar".
  - 262 tests.
  - Hallazgo: postular al Fondo topa en 2,7 veces en 10 años; lo limitan la etapa y la credibilidad mínima.
  - Sigue: cuerpo, edad, oído y consentimiento de archivo (MAPA, punto 5).
- **Personas con iniciativa hechas** (DISENO §23, `DISENO_PERSONAS_INICIATIVA.md`): te escriben primero, postergaciones cuando alguien te esperaba, invitación pendiente (la cena con Lorena), posturas al reparar, patrones como relato y gente nueva en tu red. 238 tests. Ajuste de calibración confirmado por el dueño: con vínculo bajo 5, un gran fracaso enfría en vez de ser pelea. Sigue: convocatorias con requisitos (MAPA, punto 4).
- **Ajustes de reglas hechos** (DISENO §22, `DISENO_AJUSTES_REGLAS.md`): gran éxito con recompensa extra (el doble de lo bueno; reputación +2 en opciones de carrera), gran fracaso con reputación −1 y credibilidad −1, impulso sobre el tope de la motivación y olvido de la escena si no publicas. 215 tests. Hallazgo: la credibilidad −1 del gran fracaso es el freno de la carrera; quitarla sube Circuito ~20 puntos. Sigue: personas con iniciativa (MAPA, punto 3).
- **Importador hecho** (DISENO §21, `DISENO_IMPORTADOR.md`): `npm run motor -- --importar partidas/<nombre>.snapshot.local.json` sigue la partida a mano desde la ronda siguiente al snapshot. El del dueño (R85, adenda v3) está en `partidas/denavi-life.snapshot.local.json`, ignorado por git: **nunca lo subas**. 204 tests. Lo siguiente, según `MAPA_PROMPT_DENAVI_LIFE.md` (adenda v3): ajustes de reglas (§6b, el tope), personas con iniciativa, convocatorias con requisitos, cuerpo/edad/oído y consentimiento de archivo.
- **Descanso compartido hecho** (DISENO §20, `DISENO_DESCANSO_COMPARTIDO.md`): las horas con tu gente descansan, tu red te cuida en un imprevisto de salud y la soledad cuesta motivación. 195 tests. Quien no cuida pierde 9,8% de las partidas por motivación o salud; quien cuida, 1%. Ojo al comparar simulaciones: entre tandas de 500 partidas con semillas distintas hay ~4 puntos de diferencia en las etapas.
- **Relaciones hechas** (DISENO §19, `DISENO_RELACIONES.md`): personas con vínculo, confianza y estado; cuidado desde el plan; peleas, rupturas y reparaciones; opciones de cuidado; apoyo con nombre; diario de crecimiento. 190 tests. Hallazgo: cuidar con horas baja el Game Over, pero las relaciones casi no tocan la salud. Los vínculos de la R53 (adenda del dueño) esperan al importador del snapshot y van solo al archivo local.
- **Escalera hecha** (DISENO §18, `DISENO_ESCALERA.md`): publicar, oyentes que bajan, fuentes de ingreso, resultados diferidos, Fondo con convenio y playlist; catálogo `datos/situaciones/escalera.json`. 161 tests. Hallazgo: la cuidadosa llega a Circuito casi igual que diez horas; falta que las horas pesen en la carrera.
- **Dirección musical hecha** (DISENO §17, `DISENO_DIRECCION_MUSICAL.md`): afinidad por estilo que mueven producir, escuchar y las opciones; identidad clara, versátil o en búsqueda; situaciones con estilo y edad; línea del año y epílogo. 139 tests.
- **H4 hecho** (DISENO §16, `DISENO_FINANZAS_Y_HORAS.md`): pesos, deuda, caja derivada, empleo (cesantía, búsqueda, media jornada, renuncia), plan semanal de horas, habilidades por horas, hábitos, sonido y voz, ingresos musicales y meta. Edad por calendario. 122 tests. Hallazgo: la música no paga nada todavía; falta la escalera de situaciones con ingresos y la mecánica de publicar.
- **Narrativa hecha** (DISENO §15): calendario, renovación anual, hitos, etapas, reputación por hitos, finales, cierre voluntario y epílogo. 76 tests. Hallazgo: las políticas prudentes no salen de Maquetas (falta balance).
- **H1 hecho:** motor, simulador, consola, 57 tests. El catálogo de situaciones es **provisional**. Hallazgo del simulador: se sobrevive jugando con cuidado, pero la carrera casi no avanza (reputación 0–3 tras 10 años). Falta una escalera de oportunidades.
- **H2:** `datos/` con SQLite, carga por CSV, importador de la base de sonidos del EP-133 y lista de nombres excluidos. La base vive en el computador del dueño (`~/Desktop/133 en denavilab`, solo lectura; 581 sonidos: 313 de fábrica y 268 propios, 9 géneros, 29 roles). Si no está disponible, pídela.
- **H3:** descarga responsable en Python (leer términos y robots.txt antes de escribir nada).
- **H5:** mundo (lanzamientos y conciertos calibrados) y escritorio.

## Comandos

```bash
cd juego
npm install
npm test
npm run tipos
npm run motor            # jugar (pregunta perfil y semilla)
npm run sim              # ~4 minutos con 500 partidas por política (11 políticas)
npm run comparar -- a.json b.json   # comparación pareada de dos --detalle
```
