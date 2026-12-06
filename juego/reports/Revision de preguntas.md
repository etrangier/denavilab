# Revisión de los desafíos (DISENO_CREAR, parte C)

63 preguntas en `datos/aprender/preguntas.json`, agrupadas por tema y nivel. La respuesta correcta va marcada con ✓.

Para cada una puedes anotar: **OK**, **cambiar** (redacción o respuesta), **mover de nivel** o **sacar**. Al lado del título va el `id`, para que me digas cuál.

Cómo funcionan en el juego: salen al practicar con método o profesor; el nivel 2 se abre a los 12 aciertos y el 3 a los 24; las que aciertas vuelven a 1, 2, 4, 8 y 16 trimestres; si fallas, vuelve al siguiente.

| Tema | Nivel 1 | Nivel 2 | Nivel 3 |
|---|---|---|---|
| Intervalos | 3 | 3 | 2 |
| Escalas | 3 | 3 | 2 |
| Acordes | 3 | 3 | 2 |
| Funciones y cadencias | 2 | 3 | 2 |
| Modos | 0 | 3 | 3 |
| Ritmo y grilla | 3 | 4 | 2 |
| Producción y mezcla | 4 | 4 | 2 |
| Síntesis | 2 | 3 | 2 |

## Intervalos

**1. ¿Cuántos semitonos tiene una tercera mayor?** · nivel 1 · `int_3M`

- 3
- ✓ **4**
- 5
- 7

> Do–Mi: 4 semitonos. La tercera menor (Do–Mi♭) tiene 3; esa diferencia decide si un acorde es mayor o menor.

**2. ¿Qué intervalo hay entre Do y Sol, subiendo?** · nivel 1 · `int_5J`

- Cuarta justa
- Sexta mayor
- ✓ **Quinta justa**
- Tercera mayor

> Do–Sol son 7 semitonos: una quinta justa, el intervalo más estable después de la octava.

**3. ¿Cuántos semitonos tiene una octava?** · nivel 1 · `int_8`

- 8
- 10
- ✓ **12**
- 7

> Una octava son 12 semitonos: la misma nota, al doble de frecuencia.

**4. ¿Qué intervalo hay entre La y Do, subiendo?** · nivel 2 · `int_3m`

- Segunda mayor
- ✓ **Tercera menor**
- Cuarta justa
- Tercera mayor

> La–Si♭–Si–Do: 3 semitonos, una tercera menor. Por eso La menor empieza con La–Do.

**5. Si inviertes una tercera mayor (la nota de abajo pasa arriba), ¿qué intervalo queda?** · nivel 2 · `int_inv`

- Sexta mayor
- Cuarta justa
- Quinta justa
- ✓ **Sexta menor**

> Al invertir, los números suman 9 (3 + 6) y lo mayor se vuelve menor: tercera mayor → sexta menor. Do–Mi (4) y Mi–Do (8) suman 12.

**6. ¿Cuántos semitonos tiene el tritono?** · nivel 2 · `int_tri`

- 5
- ✓ **6**
- 7
- 4

> 6 semitonos (Fa–Si): parte la octava por la mitad. Es la tensión del acorde de dominante, que pide resolver.

**7. ¿Qué intervalo hay entre Mi y Do, subiendo?** · nivel 3 · `int_6m`

- ✓ **Sexta menor**
- Sexta mayor
- Séptima menor
- Quinta aumentada

> Mi a Do son 8 semitonos: sexta menor (es la inversión de Do–Mi, una tercera mayor).

**8. Una quinta justa más una cuarta justa, apiladas, forman...** · nivel 3 · `int_suma`

- Una novena
- Una sexta
- ✓ **Una octava**
- Una séptima

> 7 + 5 = 12 semitonos: una octava. Do–Sol–Do.

## Escalas

**9. ¿Cuál es la fórmula de la escala mayor (T = tono, S = semitono)?** · nivel 1 · `esc_mayor`

- ✓ **T T S T T T S**
- T S T T S T T
- T T T S T T S
- S T T T S T T

> Mayor: T T S T T T S (Do Re Mi Fa Sol La Si Do, solo teclas blancas). (https://learningmusic.ableton.com/)

**10. ¿Qué alteración tiene Sol mayor?** · nivel 1 · `esc_sol`

- Si bemol
- Fa y Do sostenidos
- Ninguna
- ✓ **Fa sostenido**

> Sol mayor tiene un sostenido, Fa♯: así se mantiene la fórmula T T S T T T S desde Sol.

**11. ¿Cuál es el relativo menor de Do mayor?** · nivel 1 · `esc_rel_do`

- Re menor
- Do menor
- Mi menor
- ✓ **La menor**

> La menor: mismas notas que Do mayor, partiendo del 6.º grado.

**12. ¿Cuál es el relativo menor de Fa mayor?** · nivel 2 · `esc_rel_fa`

- La menor
- ✓ **Re menor**
- Si♭ menor
- Do menor

> El 6.º grado de Fa mayor es Re: Re menor comparte el Si♭.

**13. ¿Cuántas notas tiene la escala pentatónica?** · nivel 2 · `esc_penta`

- ✓ **5**
- 6
- 7
- 8

> Cinco. La pentatónica menor de La: La Do Re Mi Sol. Sin semitonos, casi nada suena "mal" sobre ella.

**14. ¿Qué cambia la escala menor armónica respecto de la menor natural?** · nivel 2 · `esc_arm`

- ✓ **Sube medio tono el 7.º grado**
- Sube el 2.º grado
- Sube el 3.er grado
- Baja el 6.º grado

> Sube el 7.º grado (Sol♯ en La menor): aparece la sensible y el acorde de dominante pasa a ser mayor (Mi mayor).

**15. ¿Cuántos bemoles tiene Mi♭ mayor?** · nivel 3 · `esc_mib`

- 1
- 2
- ✓ **3**
- 4

> Tres: Si♭, Mi♭ y La♭.

**16. ¿Qué nota agrega la escala de blues a la pentatónica menor?** · nivel 3 · `esc_blues`

- La sexta mayor
- La segunda mayor
- La séptima mayor
- ✓ **La quinta disminuida (blue note)**

> La ♭5 (Mi♭ en La): la "blue note", una nota de paso que da el color del blues.

## Acordes

**17. Una tríada mayor se forma con...** · nivel 1 · `aco_triada`

- Fundamental, tercera mayor y quinta aumentada
- Fundamental, cuarta y quinta
- Fundamental, tercera menor y quinta justa
- ✓ **Fundamental, tercera mayor y quinta justa**

> Tercera mayor (4 semitonos) + tercera menor (3) = quinta justa. Si cambias la tercera, es menor; si subes la quinta, aumentada.

**18. ¿Qué notas tiene Do mayor?** · nivel 1 · `aco_do`

- Do Mi♭ Sol
- Do Fa La
- ✓ **Do Mi Sol**
- Do Mi Sol♯

> Do Mi Sol. Con Mi♭ sería Do menor; con Sol♯, Do aumentado.

**19. ¿Qué notas tiene La menor?** · nivel 1 · `aco_lam`

- La Re Mi
- ✓ **La Do Mi**
- La Do♯ Mi
- La Do Mi♭

> La Do Mi: tercera menor (La–Do) y quinta justa (La–Mi).

**20. En Do mayor, ¿qué acorde se forma sobre el 2.º grado?** · nivel 2 · `aco_ii`

- Re disminuido
- Re mayor
- Re aumentado
- ✓ **Re menor**

> Re Fa La: Re menor (el ii). En una tonalidad mayor, ii, iii y vi son menores.

**21. Un acorde de séptima de dominante (como Sol7) es...** · nivel 2 · `aco_v7`

- ✓ **Tríada mayor + séptima menor**
- Tríada mayor + séptima mayor
- Tríada menor + séptima menor
- Tríada disminuida + séptima disminuida

> Sol Si Re Fa: entre Si y Fa hay un tritono, la tensión que resuelve a Do.

**22. En una tonalidad mayor, ¿qué grado da un acorde disminuido?** · nivel 2 · `aco_dis`

- ✓ **vii**
- ii
- iii
- vi

> El vii (Si Re Fa en Do mayor): dos terceras menores apiladas.

**23. ¿Qué notas tiene Cmaj7?** · nivel 3 · `aco_maj7`

- ✓ **Do Mi Sol Si**
- Do Mi♭ Sol Si♭
- Do Mi Sol Si♭
- Do Mi Sol La

> Do Mi Sol Si: tríada mayor + séptima mayor. Suena abierto y suave, muy usado en neo soul y lo-fi.

**24. En la primera inversión de Do mayor, ¿qué nota queda en el bajo?** · nivel 3 · `aco_inv`

- Do
- Sol
- Si
- ✓ **Mi**

> Mi Sol Do: la tercera va abajo. Las inversiones suavizan el paso de un acorde al siguiente.

## Funciones y cadencias

**25. En Do mayor, ¿cuál es el acorde de dominante (V)?** · nivel 1 · `fun_dom`

- Fa
- Re menor
- La menor
- ✓ **Sol**

> Sol (el 5.º grado). La dominante crea tensión que pide volver a Do, la tónica.

**26. ¿Cómo queda la progresión I–V–vi–IV en Do mayor?** · nivel 1 · `fun_pop`

- ✓ **Do–Sol–Lam–Fa**
- Do–Lam–Fa–Sol
- Do–Fa–Sol–Lam
- Do–Sol–Fa–Lam

> Do–Sol–Lam–Fa: la progresión más usada del pop. Pruébala en tu teclado en otras tonalidades.

**27. Una frase que termina en el V, sin resolver, es una...** · nivel 2 · `fun_semi`

- ✓ **Semicadencia**
- Cadencia auténtica
- Cadencia plagal
- Cadencia rota

> Semicadencia: deja la pregunta abierta. Útil al final de una estrofa antes del coro.

**28. IV–I (el "amén" de los himnos) es una cadencia...** · nivel 2 · `fun_plagal`

- Frigia
- Auténtica
- Rota
- ✓ **Plagal**

> Plagal: cierre suave, sin la tensión de la dominante.

**29. V–vi en vez de V–I es una cadencia...** · nivel 2 · `fun_rota`

- Plagal
- Semicadencia
- ✓ **Rota (o engañosa)**
- Auténtica

> Rota: el oído espera la tónica y llega el vi. Sirve para alargar una sección o sorprender.

**30. En La menor, con la sensible, el acorde de dominante es...** · nivel 3 · `fun_dom_m`

- ✓ **Mi mayor**
- Sol mayor
- Re menor
- Mi menor

> Mi mayor (Mi Sol♯ Si), de la menor armónica: resuelve con más fuerza a La menor.

**31. ¿Cómo es un ii–V–I en Do mayor?** · nivel 3 · `fun_iiVI`

- Lam–Mi7–Do
- Rem–Lam–Do
- Fa–Sol–Do
- ✓ **Rem7–Sol7–Cmaj7**

> Rem7–Sol7–Cmaj7: el giro básico del jazz. El bajo cae por quintas: Re–Sol–Do.

## Modos

**32. El modo dórico es como el menor natural, pero con...** · nivel 2 · `mod_dor`

- La 2.ª menor
- La 4.ª aumentada
- ✓ **La 6.ª mayor**
- La 7.ª mayor

> La 6.ª mayor lo hace menos triste: suena a funk, jazz o "So What".

**33. El modo mixolidio es como el mayor, pero con...** · nivel 2 · `mod_mix`

- La 3.ª menor
- ✓ **La 7.ª menor**
- La 6.ª menor
- La 4.ª aumentada

> 7.ª menor: el color del rock y del blues mayor.

**34. El modo lidio es como el mayor, pero con...** · nivel 2 · `mod_lid`

- ✓ **La 4.ª aumentada**
- La 3.ª menor
- La 7.ª menor
- La 2.ª menor

> La 4.ª aumentada le da un aire suspendido, de bandas sonoras y sueños.

**35. El modo frigio suena oscuro sobre todo por su...** · nivel 3 · `mod_fri`

- 7.ª mayor
- 4.ª aumentada
- 6.ª mayor
- ✓ **2.ª menor**

> La 2.ª menor, medio tono sobre la tónica: típica del flamenco y del metal.

**36. Si tocas solo teclas blancas de Re a Re, estás en...** · nivel 3 · `mod_re`

- ✓ **Dórico**
- Eólico
- Frigio
- Jónico

> Dórico: el 2.º modo de la escala mayor.

**37. Solo teclas blancas de Sol a Sol es el modo...** · nivel 3 · `mod_sol`

- Lidio
- Eólico
- Locrio
- ✓ **Mixolidio**

> Mixolidio: el 5.º modo.

## Ritmo y grilla

**38. ¿Cómo se llama este patrón de bombo?** · nivel 1 · `rit_4f`

```
Bombo x... x... x... x...
```

- Half time
- Breakbeat
- Boom bap
- ✓ **Four on the floor**

> Bombo en cada negra (pasos 1, 5, 9 y 13): la base del disco, el house y el techno. (https://learningmusic.ableton.com/)

**39. En una grilla de 16 pasos en 4/4, ¿cuánto dura cada paso?** · nivel 1 · `rit_paso`

- Una corchea
- Una blanca
- ✓ **Una semicorchea**
- Una negra

> 16 pasos = 16 semicorcheas = un compás de 4/4. Como los pads del secuenciador del EP-133.

**40. En la grilla de 16, ¿en qué pasos suena la caja de un backbeat?** · nivel 1 · `rit_back`

- 1 y 9
- ✓ **5 y 13**
- 3 y 11
- 4 y 12

> Pasos 5 y 13: los tiempos 2 y 4. Es el backbeat del rock, el pop y el hip hop.

**41. Este hi-hat va en...** · nivel 2 · `rit_8`

```
Hat   x.x. x.x. x.x. x.x.
```

- Negras
- Tresillos
- Semicorcheas
- ✓ **Corcheas**

> Un golpe cada dos pasos: corcheas.

**42. Esta caja sobre un bombo en negras es el patrón de...** · nivel 2 · `rit_dembow`

```
Caja  ...x ..x. ...x ..x.
Bombo x... x... x... x...
```

- ✓ **Dembow (reggaetón)**
- Rock
- House
- Bossa nova

> El dembow: la caja dibuja un 3+3+2 sobre el bombo en negras. Viene del dancehall jamaiquino.

**43. Un hi-hat abierto justo entre los bombos (pasos 3, 7, 11 y 15) es típico de...** · nivel 2 · `rit_off`

```
Hat   ..x. ..x. ..x. ..x.
Bombo x... x... x... x...
```

- Vals
- ✓ **House y disco**
- Trap
- Boom bap

> El "off-beat" del house: el hat entre cada bombo da el empuje para bailar.

**44. A 120 bpm, ¿cuánto dura un compás de 4/4?** · nivel 2 · `rit_bpm`

- 1 segundo
- Medio segundo
- 4 segundos
- ✓ **2 segundos**

> 120 negras por minuto = 2 por segundo; 4 negras = 2 segundos.

**45. ¿Qué sensación da esta grilla?** · nivel 3 · `rit_half`

```
Caja  .... .... x... ....
Bombo x... .... ..x. ....
```

- Shuffle
- Double time
- Four on the floor
- ✓ **Half time**

> Con la caja solo en el paso 9 (tiempo 3), el pulso se siente a la mitad: half time, como en el trap o el dubstep.

**46. ¿Qué hace el swing en un secuenciador?** · nivel 3 · `rit_swing`

- Sube el tempo
- Adelanta el bombo
- Cuantiza todo
- ✓ **Atrasa las semicorcheas pares**

> Atrasa los pasos pares: el groove deja de ser rígido. El lo-fi y el boom bap lo usan mucho.

## Producción y mezcla

**47. Un compresor sirve para...** · nivel 1 · `pro_comp`

- Cambiar el tempo
- Agregar reverberación
- Cambiar la afinación
- ✓ **Reducir el rango dinámico**

> Baja lo que pasa del umbral: lo fuerte y lo suave quedan más cerca.

**48. Un filtro pasa-altos...** · nivel 1 · `pro_hpf`

- Corta los agudos
- ✓ **Deja pasar los agudos y corta los graves**
- Sube el volumen
- Agrega distorsión

> Pasa-altos = pasan los altos. En pads y voces limpia el barro de los graves.

**49. El sidechain clásico de la electrónica baja...** · nivel 1 · `pro_side`

- ✓ **El pad o el bajo cada vez que suena el bombo**
- El máster al final
- La reverb
- El bombo cuando suena la voz

> El bombo "empuja" a los demás: da pulso y espacio en los graves.

**50. Resamplear es...** · nivel 1 · `pro_resample`

- Borrar un sample
- Cuantizar
- Cambiar la frecuencia de muestreo
- ✓ **Grabar la salida de audio y usarla como sample nuevo**

> En el EP-133 puedes samplear lo que suena y volver a tocarlo: aparecen texturas nuevas.

**51. En un compresor, un ratio 4:1 significa...** · nivel 2 · `pro_ratio`

- Baja 4 dB todo
- Sube 4 dB
- ✓ **Por cada 4 dB sobre el umbral sale 1 dB**
- Ataque de 4 ms

> Solo afecta lo que pasa del umbral: 8 dB sobre él salen como 2.

**52. ¿Dónde está el cuerpo del bombo?** · nivel 2 · `pro_bombo`

- Sobre 10 kHz
- ✓ **Entre 50 y 100 Hz**
- En 1 kHz
- Entre 2 y 5 kHz

> Entre 50 y 100 Hz el cuerpo; el "click" del golpe, entre 2 y 5 kHz.

**53. Panear un sonido es...** · nivel 2 · `pro_pan`

- Cambiar su tono
- ✓ **Ubicarlo entre izquierda y derecha**
- Alargarlo
- Subirle el volumen

> El paneo abre espacio: bombo, bajo y voz al centro; lo demás, a los lados.

**54. Una reverb con más pre-delay...** · nivel 2 · `pro_predelay`

- Vuelve todo mono
- Oscurece el sonido
- ✓ **Separa el golpe original de la cola de la sala**
- Acorta la cola

> El golpe queda nítido y la sala llega después: la voz no se ahoga.

**55. Un ataque lento en un compresor deja pasar...** · nivel 3 · `pro_ataque`

- ✓ **El transiente inicial**
- Solo la cola
- Nada
- Solo los graves

> El golpe entra antes de que comprima: más pegada en baterías.

**56. ¿Por qué se compara con una referencia a igual volumen?** · nivel 3 · `pro_ref`

- Para ahorrar CPU
- Porque la referencia es mono
- ✓ **Porque lo más fuerte parece mejor**
- Para cambiar el tempo

> El oído prefiere lo más fuerte; igualando el volumen comparas lo que importa.

## Síntesis

**57. En un sintetizador, el oscilador...** · nivel 1 · `sin_osc`

- ✓ **Genera la onda inicial**
- Filtra frecuencias
- Controla el volumen en el tiempo
- Agrega eco

> Oscilador → filtro → amplificador: el camino básico de la síntesis sustractiva. (https://learningsynths.ableton.com/)

**58. ADSR son las etapas de...** · nivel 1 · `sin_adsr`

- Audio, delay, swing y reverb
- ✓ **Ataque, decaimiento, sostenimiento y relajación**
- Amplitud, distorsión, saturación y ruido
- Arpegio, delay, secuencia y ritmo

> La envolvente: cómo nace, cae, se sostiene y se apaga un sonido. (https://learningsynths.ableton.com/)

**59. La onda diente de sierra...** · nivel 2 · `sin_saw`

- ✓ **Tiene todos los armónicos y suena brillante**
- Es ruido
- Tiene solo armónicos pares
- Tiene solo la fundamental

> Rica en armónicos: ideal para filtrar. La base de pads y bajos clásicos. (https://learningsynths.ableton.com/)

**60. La onda senoidal tiene...** · nivel 2 · `sin_sine`

- Todos los armónicos
- Solo armónicos impares
- Ruido blanco
- ✓ **Solo la fundamental**

> Pura: sin armónicos. Útil para subgraves y bombos 808.

**61. Un LFO sirve para...** · nivel 2 · `sin_lfo`

- Panear fijo
- Generar el sonido principal
- ✓ **Mover un parámetro de forma cíclica y lenta**
- Comprimir

> Un oscilador lento que no se oye: mueve el filtro, el tono o el paneo. (https://learningsynths.ableton.com/)

**62. La onda cuadrada tiene...** · nivel 3 · `sin_square`

- Ningún armónico
- ✓ **Solo armónicos impares**
- Solo armónicos pares
- Todos los armónicos

> Armónicos impares: suena hueca, como un clarinete o un videojuego antiguo.

**63. Subir la resonancia de un filtro...** · nivel 3 · `sin_res`

- Quita los armónicos impares
- ✓ **Realza las frecuencias en torno al corte**
- Baja el volumen
- Corta todos los graves

> Un pico en la frecuencia de corte: el "chillido" del acid al moverla.
