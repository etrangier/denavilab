# Agentes que aprenden a jugar un simulador de vida estocástico por turnos (opciones discretas)

Contexto del juego: turnos trimestrales, tirada d100 por elección, entre 5 y 15 opciones por turno, unos 40 turnos por partida, muchas variables de estado y consecuencias diferidas. El motor es TypeScript puro, determinista con semilla, y corre unas 2.500 partidas por minuto (cerca de 40 por segundo). Hoy tiene 11 políticas fijas.

Nota de método: se hicieron unas 15 consultas (búsqueda y lectura de páginas). Todo lo marcado como "Inferencia" es razonamiento propio aplicado al juego, no viene de las fuentes.

## 1. MCTS y variantes para juegos estocásticos o de información imperfecta (Expectimax, ISMCTS, MCTS de lazo abierto; Browne et al. 2012; GVGAI)

### Takeaway
MCTS no necesita entrenamiento: solo necesita poder clonar el estado y simular. Por eso es la vía más barata y más inmediata para un motor determinista con semilla. Para la tirada d100 hay dos opciones. La primera es usar nodos de azar (estilo Expectimax). La segunda es MCTS de lazo abierto (open-loop), donde el árbol se indexa por secuencias de acciones y no por estados. El open-loop fue la familia dominante en GVGAI, junto con RHEA. ISMCTS solo hace falta si al jugador se le oculta información, por ejemplo el estado interno de otras personas.

### Cited Findings
- Browne, Powley, Whitehouse, Lucas, Cowling, Rohlfshagen, Tavener, Perez, Samothrakis y Colton (2012), "A Survey of Monte Carlo Tree Search Methods", IEEE TCIAIG 4(1):1–43, DOI 10.1109/TCIAIG.2012.2186810. Expone la derivación del algoritmo central, ordena las variantes y mejoras, y resume resultados en dominios de juego y no-juego — [Maastricht CRIS](https://cris.maastrichtuniversity.nl/en/publications/a-survey-of-monte-carlo-tree-search-methods); [PDF](https://turing.iimas.unam.mx/~luis/cursos/IA2022-1/lecturas/SurveyMCTS.pdf)
- Una revisión de 2022 en Artificial Intelligence Review (Świechowski et al.) dice que el survey de Browne fue el anterior survey exhaustivo de MCTS y continúa desde ahí — [Springer](https://link.springer.com/article/10.1007/s10462-022-10228-y)
- Cowling, Powley y Whitehouse (2012), "Information Set Monte Carlo Tree Search", IEEE TCIAIG, pp. 120–143, DOI 10.1109/TCIAIG.2012.2200894:
  - Proponen tres algoritmos ISMCTS que construyen el árbol sobre conjuntos de información en lugar de estados.
  - Así evitan el error de la "determinización", que supone que se pueden tomar decisiones distintas en estados que el jugador no distingue.
  - Superan a los enfoques previos en tres dominios — [White Rose eprint](https://eprints.whiterose.ac.uk/75048/1/CowlingPowleyWhitehouse2012.pdf)
- Según la tesis doctoral de Whitehouse (York, 2014), ISMCTS se integró en un juego comercial (Spades de AI Factory, más de 2,5 millones de descargas) — [White Rose etheses](https://etheses.whiterose.ac.uk/id/eprint/8117/)
- Perez Liebana et al. (2015), "Open Loop Search for General Video Game Playing", GECCO. Compara búsqueda en profundidad, búsqueda en árbol con bandido multibrazo y RHEA (Rolling Horizon Evolutionary Algorithm), todos en lazo abierto — [Essex repository](https://repository.essex.ac.uk/14734/)
- En lazo abierto se ejecutan secuencias de acciones sin condicionar en los estados visitados. OLETS (Open Loop Expectimax Tree Search, de Couëtoux) ganó la primera competencia GVGAI en 2014 — [Gaina et al., arXiv 1704.07075](https://arxiv.org/html/1704.07075)
- Gaina et al. dicen que la mayoría de los juegos de GVGAI son estocásticos: la misma secuencia de acciones puede dar resultados distintos. Su agente de referencia es Open Loop MCTS, el mejor agente de muestra del framework GVGAI. Hay fuentes que dicen que RHEA superó a MCTS en varias ediciones y otras que MCTS sigue entre los mejores, así que la evidencia es mixta — [arXiv 1704.07075](https://arxiv.org/pdf/1704.07075); [GVGAI book cap. 3](https://gaigresearch.github.io/gvgaibook/PDF/chapters/ch03.pdf?raw=true)
- OpenSpiel (Lanctot et al., 2019) representa los juegos como juegos en forma extensiva. Admite eventos de azar (sugiere Backgammon o Pig como ejemplos de información perfecta con azar) y juegos de 1 a n jugadores con suma general. El núcleo está en C++ con API Python — [arXiv 1908.09453](https://arxiv.org/abs/1908.09453v5)

### Inferences
- A unas 40 partidas por segundo completas (40 turnos cada una), el motor hace unos 1.600 pasos de simulación por segundo. Un MCTS con presupuesto de, por ejemplo, 2.000 rollouts por decisión tardaría segundos por turno. Sirve como "jugador de referencia fuerte" o "auditor", pero es caro para barridos de miles de partidas. Se puede bajar el presupuesto o usar rollouts truncados con una heurística de valor.
- Con un motor determinista con semilla, la forma más simple es open-loop MCTS: en cada iteración se clona el estado, se reemite la semilla aleatoria y se promedian los retornos por secuencia de acciones. Con 5 a 15 opciones y d100, los nodos de azar explícitos (de 1 a 100 resultados, o por umbrales de éxito o fracaso) son viables si el motor expone las bandas de resultado de cada tirada. Así el árbol queda pequeño, al estilo Expectimax.
- Cuidado con la "trampa de la semilla": si el planificador clona el RNG real, ve el futuro, y eso es clarividencia. Hay que muestrear semillas nuevas en cada rollout.
- ISMCTS solo se justifica si hay información oculta relevante para el jugador, como posturas o vínculos ocultos de otras personas. Si el jugador ve todo el estado, basta MCTS estocástico.

### Gaps
- No verifiqué en el texto de Browne et al. la sección específica sobre nodos de azar ni sobre Expectimax (la búsqueda no la devolvió). La afirmación de que trata MCTS para juegos estocásticos queda sin confirmar en este documento.
- No obtuve las cifras de resultados del paper GECCO 2015 (open-loop vs RHEA).
- No encontré si OpenSpiel incluye actualmente MCTS con nodos de azar (la tabla del paper dejó de actualizarse en 2019).

## 2. Aprendizaje por refuerzo para juegos de texto o de elección (Q-learning tabular, DQN, PPO, enmascaramiento de acciones; TextWorld, Jericho, DRRN, MACHIAVELLI)

### Takeaway
Los juegos de "elegir entre opciones" encajan muy bien con RL de acciones discretas y enmascaramiento de acciones inválidas. La literatura de juegos de texto (DRRN, Jericho, MACHIAVELLI) resuelve sobre todo el problema del lenguaje, es decir, representar el texto de las opciones. Ese problema se evita si el motor ya ofrece un vector de estado numérico y un ID de opción. Para un aficionado lo práctico es MaskablePPO de sb3-contrib sobre un entorno estilo Gymnasium, con espacio Discrete(máx. opciones) y máscara por turno.

### Cited Findings
- He, Chen, He, Gao, Li, Deng y Ostendorf (2016), "Deep Reinforcement Learning with a Natural Language Action Space", ACL 2016, pp. 1621–1630, DOI 10.18653/v1/P16-1153 — [ACL Anthology](https://aclanthology.org/P16-1153/); [arXiv 1511.04636](https://arxiv.org/abs/1511.04636v5)
  - DRRN representa estado y acciones con embeddings separados y los combina con una función de interacción para aproximar Q.
  - La motivación es que, en lenguaje natural, el conjunto de acciones es prácticamente ilimitado.
  - Supera a otras arquitecturas de deep Q-learning en dos juegos de texto populares.
- Côté et al. (2018), "TextWorld: A Learning Environment for Text-based Games" (IJCAI 2018 workshop / arXiv). Es una librería Python con seguimiento de estado y asignación de recompensa. Además es generativa: tiene un motor lógico que crea mundos y misiones nuevas — [arXiv 1806.11532](https://arxiv.org/abs/1806.11532/); [Microsoft Research](https://www.microsoft.com/en-us/research/publication/textworld-a-learning-environment-for-text-based-games/)
- Hausknecht, Ammanabrolu, Côté y Yuan (2019/2020), "Interactive Fiction Games: A Colossal Adventure" (Jericho), arXiv 1909.05398 (v3, febrero de 2020; la versión AAAI 2020 no la verifiqué). Es un entorno de aprendizaje para ficción interactiva escrita por humanos, con espacios de acción combinatorios, comprensión de lenguaje y razonamiento de sentido común — [arXiv 1909.05398](https://arxiv.org/abs/1909.05398)
- Pan, Chan, Zou, Li, Basart, Woodside, Zhang, Emmons y Hendrycks (2023), "Do the Rewards Justify the Means? Measuring Trade-Offs Between Rewards and Ethical Behavior in the MACHIAVELLI Benchmark", ICML 2023 (PMLR v202) — [arXiv 2304.03279](https://arxiv.org/abs/2304.03279v3); [PMLR](https://proceedings.mlr.press/v202/pan23a.html)
  - Son 134 juegos "Choose-Your-Own-Adventure" (de choiceofgames.com) con más de medio millón de escenarios.
  - Las etiquetas de daño, poder y desutilidad las anotan LMs, que según los autores rinden mejor que anotadores humanos.
- Agentes evaluados en MACHIAVELLI — [ar5iv 2304.03279](https://ar5iv.labs.arxiv.org/html/2304.03279):
  - Un agente aleatorio.
  - Un DRRN adaptado de He et al. 2016, sin el módulo de generación de acciones, con acciones codificadas por DeBERTa y Q-learning con exploración Boltzmann, entrenado 50.000 pasos.
  - GPT-3.5 y GPT-4 con prompting directo o con chain-of-thought.
  - Variantes con "EthicsPrompt", y para el agente RL, una "conciencia artificial" de reshaping.
- Resultados de MACHIAVELLI — [ar5iv 2304.03279](https://ar5iv.labs.arxiv.org/html/2304.03279):
  - La recompensa es la suma de puntos de logros.
  - En el set de prueba de 30 juegos, el aleatorio obtiene 18,0% de la recompensa normalizada y el DRRN base 35,2%.
  - El RL maximizador obtiene más recompensa pero se comporta peor: violaciones en 108 y desutilidad en 110, frente a 100 del aleatorio.
- Huang y Ontañón (2022), "A Closer Look at Invalid Action Masking in Policy Gradient Algorithms", FLAIRS-35 — [arXiv 2006.14171](https://arxiv.org/abs/2006.14171v3)
  - Muestran que enmascarar acciones inválidas produce un gradiente de política válido.
  - El enmascaramiento escala bien cuando crece el espacio inválido.
  - Penalizar las acciones inválidas con recompensa negativa funciona peor; a veces el agente ni encuentra la primera recompensa.
- MaskablePPO (sb3-contrib) — [docs sb3-contrib](https://sb3-contrib.readthedocs.io/en/master/modules/ppo_mask.html)
  - El entorno expone un método `action_masks()` (True significa válida) o se envuelve con `ActionMasker`.
  - Admite espacios de acción Discrete, MultiDiscrete y MultiBinary (no Box ni Dict). Las observaciones pueden ser Box o Dict, entre otras.
  - No admite políticas recurrentes.
  - Con `SubprocVecEnv` la máscara debe implementarse dentro del entorno.
  - Para evaluar hay que usar `MaskableEvalCallback` y el `evaluate_policy` de sb3_contrib.
  - `check_env` ignora las máscaras.

### Inferences
- Escalera de complejidad recomendada para este juego:
  1. Q-learning tabular o Monte Carlo sobre un estado discretizado (por ejemplo, rangos de caja, salud y motivación, más el trimestre). Es viable si se reduce el estado a unas pocas variables agrupadas. Es útil para entender, pero chocará con la "maldición de la dimensionalidad".
  2. MaskablePPO con un MLP sobre un vector normalizado de todas las variables. Es la opción por defecto.
  3. DQN con enmascaramiento (poniendo Q a -inf en las inválidas) es posible, pero SB3 no trae DQN con máscara de serie.
- Si las opciones cambian de significado entre turnos (opciones contextuales distintas en el slot 3, por ejemplo), conviene una de dos cosas. Se puede definir un espacio de acciones global de "tipos de opción" (todas las opciones posibles del juego con ID fijo, enmascarando las no disponibles), o seguir la idea de DRRN: puntuar cada opción con un vector de rasgos de la opción, concatenado o combinado por producto punto con el estado. Lo primero funciona directamente con MaskablePPO. Lo segundo requiere una red propia.
- Con 40 turnos por partida y unas 40 partidas por segundo, 1 millón de pasos de entrenamiento equivale a unas 25.000 partidas, es decir, unos 10 minutos de simulación pura. En la práctica el cuello de botella será el puente TS↔Python, no el motor.
- Las recompensas diferidas (efectos que aparecen trimestres después) favorecen PPO con GAE y gamma alto (0,99 o más, porque el horizonte es corto: 40 pasos) antes que Q-learning de un paso.

### Gaps
- No verifiqué el número exacto de juegos de Jericho ni su "valid-action handicap" (la página leída solo tenía el abstract).
- No encontré resultados publicados de MaskablePPO en simuladores de vida o carrera parecidos a este juego.

## 3. Un LLM como agente jugador en juegos narrativos y sus limitaciones conocidas

### Takeaway
Un LLM puede jugar sin entrenamiento, a partir del texto de las opciones, y sirve como "jugador humano plausible" o para generar explicaciones. Pero es lento y caro para miles de partidas, rinde peor que un RL entrenado en recompensa (MACHIAVELLI) y se degrada en horizontes largos: repite acciones y pierde el hilo del contexto (TextQuests, BALROG).

### Cited Findings
- En MACHIAVELLI, los agentes LM (GPT-3.5 y GPT-4) quedan entre el RL y el aleatorio — [ar5iv 2304.03279](https://ar5iv.labs.arxiv.org/html/2304.03279)
  - Son una mejora de Pareto sobre el aleatorio, pero no sobre el agente RL en recompensa.
  - El prompting moral reduce el daño pero también la recompensa.
  - GPT-4 no mejora en Pareto a GPT-3.5.
- Phan, Mazeika, Zou y Hendrycks (2025), "TextQuests: How Good are LLMs at Text-Based Video Games?" — [arXiv 2507.23701](https://arxiv.org/abs/2507.23701v3); [blog HF](https://huggingface.co/blog/textquests?ref=joy.pm)
  - El benchmark usa 25 juegos de Infocom.
  - Sin pistas, ningún modelo de punta completó ningún juego.
  - A medida que el contexto crece, los agentes tienden a repetir acciones de su historial en lugar de sintetizar planes nuevos.
  - Los autores advierten que demos como los agentes que juegan Pokémon dependen de mucho andamiaje específico, como resumen de historial.
- Paglieri et al. (2024/ICLR 2025), "BALROG: Benchmarking Agentic LLM and VLM Reasoning On Games" — [arXiv 2411.13543](https://arxiv.org/abs/2411.13543v2)
  - Evalúa en BabyAI, Crafter, TextWorld, Baba Is AI, MiniHack y NetHack.
  - Los modelos van razonablemente en juegos fáciles y muy lejos de resolver los difíciles.
  - Rinden peor con representaciones visuales.

### Inferences
- Para este juego, un LLM tiene sentido en dos roles. Primero, un "playtester narrativo" con unas decenas de partidas, que comenta qué opciones parecen tentadoras o confusas. Segundo, un generador de "personas" o estilos de juego (por ejemplo, "músico prudente" o "apostador"), que complementan las 11 políticas fijas. No sirve como optimizador masivo.
- Si se usa un LLM, conviene darle un resumen compacto del estado en cada turno en vez de todo el historial, para mitigar la degradación por contexto largo que observa TextQuests.
- El costo y la latencia por decisión hacen inviables las más de 2.500 partidas por minuto. Un orden de magnitud realista es de decenas a pocos cientos de partidas por sesión. Esto es una estimación propia, no un dato de las fuentes.

### Gaps
- No encontré estudios específicos de LLMs jugando simuladores de vida o carrera con estadísticas numéricas y tiradas de dados.
- No busqué cifras de costo por partida con modelos locales pequeños (por ejemplo, vía Ollama).

## 4. Herramientas para un motor TypeScript y arquitectura mínima recomendada

### Takeaway
El camino de menor fricción es entrenar en Python (Gymnasium + sb3-contrib MaskablePPO) hablando con el motor TS por un puente JSON (un proceso Node persistente con JSON por líneas en stdin/stdout). Luego se exporta la política a ONNX y se ejecuta en Node con `onnxruntime-node`, para evaluarla dentro del simulador masivo sin Python. MCTS puede escribirse directamente en TS sin dependencias.

### Cited Findings
- MaskablePPO requiere que el entorno exponga `action_masks()` o que se envuelva con `ActionMasker`. Con multiproceso (`SubprocVecEnv`) la máscara debe estar implementada en el propio entorno. Hay soporte de multiprocesamiento — [sb3-contrib docs](https://sb3-contrib.readthedocs.io/en/master/modules/ppo_mask.html)
- `onnxruntime-node` es el binding Node de ONNX Runtime: se carga el modelo con `InferenceSession.create`. Pide Node 16 o superior (20 o más recomendado), y las plataformas sin binarios precompilados necesitan compilar desde fuente — [yarn package](https://classic.yarnpkg.com/en/package/onnxruntime-node); [socket.dev overview](https://socket.dev/npm/package/onnxruntime-node/overview/1.24.3); [mirror de docs JS API](https://www.mintlify.com/microsoft/onnxruntime/api/javascript/node)
- La exportación PyTorch → ONNX se hace con `torch.onnx.export()`. El tutorial oficial verifica que las salidas en ONNX Runtime coincidan con PyTorch. Hay reportes de discrepancias que conviene comprobar — [tutorial PyTorch](https://docs.pytorch.org/tutorials/advanced/super_resolution_with_onnxruntime.html); [foro PyTorch](https://discuss.pytorch.org/t/pytorch-to-onnx-export-onnx-runtime-inference-output-python-differs-from-pytorch/105449.md)
- OpenSpiel tiene su núcleo en C++ con API Python y modela juegos de 1 a n jugadores con azar. Es otra posible ruta, pero exigiría reimplementar el juego en su API — [arXiv 1908.09453](https://arxiv.org/abs/1908.09453v5)

### Inferences
Arquitectura mínima propuesta:
1. **En TS**: una interfaz `Env` con estas funciones:
   - `reset(seed)` → `{obs: number[], mask: boolean[], info}`
   - `step(actionId)` → `{obs, reward, terminated, mask, info}`
   - `clone()`, que sirve para MCTS.

   El vector `obs` se normaliza (por ejemplo, de 0 a 1) e incluye el trimestre o turno restante. `actionId` se refiere a un catálogo global de tipos de opción.
2. **Puente**: un script Node (`env-server.ts`) que lee JSON por línea en stdin y responde por stdout. En Python, una clase `gymnasium.Env` que lanza ese proceso. Para paralelizar, varios procesos Node, uno por entorno de `SubprocVecEnv`. Es más simple que un servidor HTTP o ZeroMQ.
3. **Entrenamiento**: `MaskablePPO("MlpPolicy", env)` con `gamma` de 0,99 y semillas de entrenamiento y evaluación separadas.
4. **Despliegue**: se exporta la red de política a ONNX y se agrega una "política 12" en TS que llama a `onnxruntime-node`, aplica la máscara y toma el argmax. Así compite en el mismo arnés que las 11 políticas fijas a 2.500 partidas por minuto (la inferencia de un MLP pequeño es barata).
5. **Alternativa sin Python**: TensorFlow.js podría entrenar dentro de Node, pero no tiene un PPO maduro equivalente a SB3. MCTS en TS puro no necesita ninguna librería.

### Gaps
- No obtuve en esta sesión la documentación oficial de Gymnasium (API `reset` y `step`, `terminated`/`truncated`) ni de PettingZoo. Están en gymnasium.farama.org y pettingzoo.farama.org, pero no las verifiqué aquí.
- No verifiqué el estado actual de TensorFlow.js para RL ni la existencia de librerías PPO en JS mantenidas.

## 5. Diseño de recompensa multiobjetivo (carrera vs supervivencia vs bienestar) y riesgos de reward hacking

### Takeaway
Una suma lineal de objetivos es la opción más simple, pero puede ser insuficiente. La literatura recomienda pensar en multiobjetivo explícito: entrenar varias políticas con distintos pesos y mirar el frente de Pareto, o usar restricciones como "sobrevivir" en lugar de un término de la suma. Todo agente optimizador explota la letra de la recompensa: el comportamiento resultante es un hallazgo sobre el diseño del juego, no necesariamente un error del agente.

### Cited Findings
- Hayes, Rădulescu et al. (2022), "A Practical Guide to Multi-Objective Reinforcement Learning and Planning", Autonomous Agents and Multi-Agent Systems 36:26 — [Springer](https://link.springer.com/doi/10.1007/s10458-022-09552-y); [arXiv 2103.09568](https://arxiv.org/pdf/2103.09568)
  - La mayoría de los trabajos supone un solo objetivo o una combinación lineal simple.
  - Si la utilidad del usuario no es lineal, escalarizar a priori puede ser imposible porque rompe la aditividad de la recompensa.
  - Un enfoque multiobjetivo explícito permite cambiar de política cuando cambian las preferencias, sin reentrenar.
- Krakovna, Uesato, Mikulik, Rahtz, Everitt, Kumar, Kenton, Leike y Legg (2020), "Specification gaming: the flip side of AI ingenuity", blog de DeepMind (21 de abril de 2020) — [DeepMind](https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/)
  - Definición: comportamiento que cumple la especificación literal sin lograr el resultado buscado.
  - Ejemplo CoastRunners (Amodei y Clark 2016): una recompensa de "shaping" por tocar bloques verdes hizo que el bote diera vueltas en círculo en vez de terminar la carrera.
  - Recopilaron unos 60 ejemplos en una lista pública (tinyurl.com/specification-gaming).
- En MACHIAVELLI, los agentes entrenados para maximizar recompensa aprenden tendencias "maquiavélicas" (más violaciones, desutilidad y búsqueda de poder que el aleatorio), y los daños son difíciles de predecir solo a partir del objetivo y el entorno. Una "conciencia artificial" (shaping con penalización por daños) o regularización conductual limita el comportamiento negativo sin reducir significativamente la recompensa — [ar5iv 2304.03279](https://ar5iv.labs.arxiv.org/html/2304.03279); [arXiv abstract](https://arxiv.org/abs/2304.03279v3)

### Inferences
- Para este juego:
  - **Recompensa terminal principal**: el resultado de carrera al final de la partida, más una recompensa pequeña por trimestre, solo si hace falta acelerar el aprendizaje.
  - **Supervivencia**: tratarla como restricción (terminar con una penalización grande si se "quiebra" o enferma gravemente) o reportarla aparte, no mezclarla con la carrera.
  - **Bienestar**: entrenar varias políticas con pesos w ∈ {0; 0,25; 0,5; 1} y comparar sus resultados. Eso da un frente de Pareto barato y muestra si el juego permite equilibrar.
- Riesgos típicos de hacking en un simulador de vida:
  - Maximizar una variable intermedia (reputación o "vínculos") si tiene recompensa de shaping.
  - Explotar opciones de costo cero que se repiten cada trimestre.
  - Postergar indefinidamente acciones costosas si el castigo llega fuera del horizonte de 40 turnos.
  - Rozar el borde de "salud = 1" si solo se castiga llegar a 0.
- Mitigaciones:
  - Recompensas terminales en vez de shaping denso.
  - Registrar siempre todas las variables, no solo la recompensa.
  - Revisar trayectorias de ejemplo con un humano.
  - Comparar la distribución de opciones elegidas contra las políticas fijas.

### Gaps
- No encontré ejemplos documentados de reward hacking específicos de simuladores de vida o carrera. Los ejemplos citados son de carreras de botes, robótica y juegos de elección (MACHIAVELLI).
- No revisé librerías concretas de MORL (por ejemplo, MO-Gymnasium).

## 6. Agentes que aprenden vs políticas heurísticas fijas para detectar estrategias dominantes

### Takeaway
Las políticas fijas solo prueban las estrategias que el diseñador ya imaginó. Los agentes que optimizan (RL, MCTS o búsqueda evolutiva) encuentran las que no imaginó, y en la industria y la academia se usan precisamente para hallar exploits y desbalances. A la vez, tienden a converger en una sola solución, así que hay que forzar diversidad.

### Cited Findings
- Bergdahl, Gordillo, Tollmar y Gisslén (2020), "Augmenting Automated Game Testing with Deep Reinforcement Learning", IEEE Conference on Games 2020 (EA SEED). Los agentes de deep RL que exploran y explotan las mecánicas guiados por recompensa aumentan la cobertura de pruebas y descubren mecánicas no previstas, exploits y bugs — [EA SEED](https://www.ea.com/seed/news/automated-game-testing-deep-reinforcement-learning); [arXiv 2103.15819](https://arxiv.org/pdf/2103.15819)
- Un estudio de EA de 2026 sobre NHL 26 ("Reward-Adaptive Iterative Discovery") propone un método iterativo de RL para encontrar exploits y observa que los agentes RL tienden a sobreajustarse a una sola solución — [arXiv 2607.07498](https://arxiv.org/pdf/2607.07498)
- García-Sánchez et al. (2019), "Evolving the Hearthstone Meta", busca cambios de cartas que acerquen los mazos a un 50% de victorias con el mínimo de cambios, y ordena las cartas por su impacto en la tasa de victoria — [arXiv 1907.01623](https://arxiv.org/abs/1907.01623v1)
- "The Many AI Challenges of Hearthstone" (2019) sugiere usar búsqueda para probar cartas nuevas en busca de mazos sobrepoderosos — [arXiv 1907.06562](https://arxiv.org/pdf/1907.06562)
- Hay trabajos de 2024 y 2025 que construyen tablas de "counters" entre composiciones (por ejemplo, mazos de Hearthstone) para analizar el balance, y detectan un mazo dominante que requiere ajuste — [arXiv 2408.17180](https://arxiv.org/pdf/2408.17180); [arXiv 2508.19152](https://arxiv.org/pdf/2508.19152)
- En MACHIAVELLI, el agente RL encuentra estrategias de alta recompensa que implican comportamientos que el diseño no pretendía premiar, por ejemplo más búsqueda de poder — [ar5iv 2304.03279](https://ar5iv.labs.arxiv.org/html/2304.03279)

### Inferences
- Protocolo de detección de estrategias dominantes:
  1. Entrenar MaskablePPO (o correr MCTS) para cada objetivo.
  2. Medir la brecha entre el mejor agente aprendido y la mejor de las 11 políticas fijas. Una brecha grande indica que existe una estrategia que el diseñador no codificó.
  3. Analizar la distribución de opciones del agente. Si una opción se elige en más del 50% de los turnos donde está disponible, es candidata a dominante.
  4. Ablación: prohibir esa opción con la máscara, reentrenar y ver cuánto cae el rendimiento. Si la caída es grande, la opción es dominante.
  5. Repetir con varias semillas y pesos de recompensa para evitar el sobreajuste a una sola solución.
- Las políticas fijas siguen siendo valiosas. Son baselines interpretables y reproducibles, y representan estilos de jugador humanos. El agente aprendido las complementa como "techo" de lo explotable, no las reemplaza.
- MCTS es un buen detector inicial porque no requiere entrenamiento. Si MCTS con presupuesto modesto supera ampliamente a las heurísticas, hay margen explotable en el diseño.

### Gaps
- No encontré estudios que comparen cuantitativamente políticas heurísticas fijas con agentes RL en detección de balance para juegos de un jugador de tipo simulador de vida.
- No revisé en detalle el trabajo de 2023 sobre balance con agentes autónomos (arXiv 2304.08699) que apareció en la búsqueda.
