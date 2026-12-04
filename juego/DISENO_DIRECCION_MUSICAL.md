# DISENO_DIRECCION_MUSICAL.md — Propuesta

Versión 0.1 · 2026-12-03 · **Para aprobar más adelante** (después de H4). Pedido del dueño: que el juego siga la **evolución musical** del jugador, que también **envejece**, y que el relato cuente sus **gustos y su dirección musical**.

## Lo que ya quedó hecho (base, sin efectos en el juego)

- **Edad.** El perfil da la edad al empezar y, si quieres, el mes de cumpleaños (`persona.mesCumpleanos`). El motor calcula tu edad en cada ronda (`edadEnRonda`), y la consola y el epílogo la muestran.
- **Dirección musical en el estado** (`direccion`). Cada estilo del perfil tiene una afinidad de 0 a 10: el primero que nombras parte en 8 y los siguientes van bajando, hasta 5. Los estilos que estás probando (`musica.explorando`) parten en 3. Si lo declaras, se guarda también tu rumbo en tus palabras (`musica.direccion`). Hay un historial para contar la evolución.
- Nada de esto cambia todavía un dado ni una consecuencia.

## Propuesta: cómo evoluciona

1. **La afinidad se mueve con lo que haces, no con un menú.** Producir un tema de un estilo le sube la afinidad. Una canción que funciona en vivo o en oyentes la sube más. Un estilo que no tocas en 4 rondas baja de a poco. Cuando un estilo en exploración llega a 5, pasa a ser tuyo, y eso se anota como evento ("El french touch ya es parte de tu sonido").
2. **Escuchar y estudiar.** Una bolsa opcional del plan semanal, "escuchar con atención" (discos, referentes y análisis), sube la afinidad de lo que eliges y la habilidad de teoría a la mitad. Ahí se cruzan aprender y gustos.
3. **Las personas te mueven.** Un colaborador trae su estilo: trabajar con él acerca tu afinidad a la suya. El relato lo cuenta ("Desde que produces con Rosario, tus temas tienen más guitarra").
4. **Coherencia o dispersión.** Una dirección clara (pocos estilos con afinidad alta) da un bono pequeño en las opciones de carrera de ese estilo (+3 a +5), porque la escena sabe quién eres. Muchos estilos tibios dan versatilidad: más encargos y clases, con menos identidad. Ninguna de las dos es "correcta".
5. **La edad pesa en el relato, no en un castigo.** A los 40 o a los 50, el juego no te baja probabilidades por edad. Cambian las situaciones: menos aguante para giras con trasnoche, más credibilidad para clases y producción a otros, otras preguntas en el epílogo. La salud y los hábitos (H4) ya cargan el costo físico real.
6. **Las situaciones del catálogo declaran un estilo** (`estilo: "synth pop"`). La afinidad que tengas con ese estilo se muestra como modificador visible, igual que una habilidad.
7. **Relato y epílogo.** Cada 4 rondas, una línea sobre tu sonido ("Este año sonaste más oscuro"). Al final: "Partiste haciendo synth pop e indie a los 38; terminas, a los 45, en electrónica instrumental", con los hitos que marcaron cada giro.

## [DECIDIR] cuando toque

1. ¿La bolsa "escuchar con atención" va en el plan semanal? Recomiendo sí: es práctica real y motiva.
2. ¿Cuánto vale el bono de coherencia? Recomiendo +3, que se calibra con el simulador.
3. ¿Los estilos van en una lista cerrada (para comparar con datos reales en H2) o en texto libre? Recomiendo texto libre con una lista sugerida.
