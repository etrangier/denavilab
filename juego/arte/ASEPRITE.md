# Ida y vuelta con Aseprite

Pedido del dueño (2026-12-06): poder mejorar a mano todos los dibujos y animaciones del juego y devolverlos al proyecto.

## Qué hay

| Carpeta | Qué es | Quién la escribe |
|---|---|---|
| `arte/aseprite/` | Copia `.aseprite` de todo lo que el juego usa (escenas y variantes, portada, sprites, retratos, emotes), a tamaño real, con cuadros, duraciones, la paleta del juego y una etiqueta «ciclo». | `python3 arte/bocetos/aseprite.py --exportar`. Se regenera entera; no editar aquí. |
| `arte/mejorados/` | Tus versiones mejoradas, con el mismo nombre de archivo. `.aseprite`, `.gif` o `.png`. | Tú. |
| El resto (`vinetas/`, `sprite/`, `retratos/`, `emotes/`) | Lo que el juego carga. | `--importar` y las tandas. |

## El ciclo

1. `python3 arte/bocetos/aseprite.py --exportar` deja la copia al día en `arte/aseprite/`.
2. Abres el archivo en Aseprite, lo mejoras y lo guardas en `arte/mejorados/` con el mismo nombre (o exportas GIF/PNG ahí).
3. `python3 arte/bocetos/aseprite.py --importar` lo convierte a lo que usa el juego y avisa si algo no calza
   (tamaño, número de cuadros). Después `npm run twine:sitio` para verlo en el prototipo.
4. Regenerar una tanda no pisa tus mejoras: `iso.guardar`, `retratos.py`, `emotes_resultado.py` y `personajes.py`
   preguntan por `mejorado(nombre)` y usan tu versión si existe.

## Reglas para que calce

- Mismo tamaño que la copia (o un múltiplo exacto, por ejemplo 640×640 para una escena: se reduce tomando un píxel de cada bloque).
- Mismo número de cuadros: 4 en escenas y portada, 2 en sprites (ojos abiertos y cerrados), 1 en retratos y emotes. Un solo cuadro en una escena vale como animación quieta.
- Capas: las que quieras; al importar se componen las visibles con su opacidad (fusión «normal»). Las ocultas se saltan.
- Las duraciones las fija el juego (400, 400, 250, 400 ms); las del archivo no se usan.
- Las escenas que tienen variantes por personaje (`escena_30--rubia`) son archivos aparte: si mejoras la base, las variantes siguen generadas por código salvo que también las mejores.

## Límites

- La copia es plana (una capa): las escenas se dibujan por código y no existen como capas separadas. Separar fondo, muebles y personajes exigiría tocar el generador.
- El lector no entiende modos de fusión distintos de «normal» ni tilemaps; se avisa y se usa el dibujo por código.
- `python3 arte/bocetos/aseprite.py --probar` comprueba que lo escrito se lee igual.
