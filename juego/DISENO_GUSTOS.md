# DISENO_GUSTOS.md — Tus gustos desde DenaviLab

Versión 1.0 · 2026-12-04 · **Aprobada por el dueño en dos decisiones** (DISENO §25):
- la conexión es una carpeta de `.denavi`;
- los gustos suben la afinidad y dan sugerencias.

## Qué hace

- **Conexión permanente con el taller.** El juego se conecta con DenaviLab (`site/app.html`, el taller del mismo repo) a través de los `.denavi` que descargas con «⤓ Descargar la maqueta».
  - La consola lee tus carpetas al empezar la partida y antes de cada jugada, así que una maqueta que descargues a mitad de partida cuenta en la jugada siguiente.
  - Por defecto busca en `~/Downloads`. Puedes cambiarlo en tu perfil local con `musica.denavilab.carpetas`. Lee la carpeta y un nivel de subcarpetas.
- **Solo toma la música:** género, banda, tempo, modo (mayor o menor) y ánimo. **Nunca toma la letra ni el título.**
- **Tus gustos en la partida** (`motor/gustos.ts`, que es puro):
  - Cada maqueta nueva sube la afinidad de su género en tu dirección musical, en +0,25, la mitad de lo que suma una canción terminada.
  - Si el género no estaba entre tus estilos, entra en exploración.
  - **Tope 7:** las maquetas solas no te encasillan. Lo demás lo ganas produciendo y escuchando.
  - Cada maqueta se cuenta una sola vez.
- **Las situaciones de un estilo que usas salen más.** El peso de la situación se multiplica por (1 + tu parte de ese género entre tus maquetas). Por ejemplo, si la mitad de tus maquetas son Ambient, una situación de Ambient pesa ×1,5.
- **La consola muestra tu perfil:** "DenaviLab: 12 maquetas · Trip hop 7, Synth pop 3 · bandas: Portishead… · ~86 bpm · 75% en menor", y sugiere qué escuchar.
- **Determinismo:** las maquetas nuevas viajan dentro de la jugada (`jugada.maquetas`). Con la misma semilla y las mismas jugadas, la partida se repite igual.

## Límites

- **No se lee lo que está guardado solo en el navegador:** el autoguardado, las maquetas guardadas con nombre y las estadísticas de uso. Un programa de Node no puede leer el navegador. Si algún día hace falta, se agrega a DenaviLab un botón «Exportar para Denavi: Life». Esa opción quedó descartada por ahora porque cambia el sitio, que se publica desde `main`.
- **Los géneros del taller** (Trip hop, Bedroom pop, IDM…) entran como estilos con ese mismo nombre. No se traducen a los del juego.
- **Privacidad:** la ruta de tus carpetas va en tu perfil local, que git ignora. Las maquetas que viajan en las jugadas guardadas quedan en `partidas/`, que git también ignora.

## Números (`config/reglas.json`, sección `gustos`)

| Regla | Valor |
|---|---|
| `porMaqueta` | 0,25 |
| `tope` | 7 |
| `pesoSituacion` | 1 |

Sin maquetas, el juego queda idéntico: el simulador no cambia.

Tests: `test/gustos.test.ts`, 9 tests.
