# Mejoras hechas a mano

Aquí van los dibujos del juego mejorados en Aseprite (u otro editor), con **el mismo nombre de archivo** que la copia
que está en `arte/aseprite/`: `escena_30.aseprite`, `escena_30--rubia.aseprite`, `base.aseprite` (el protagonista),
`rubia.aseprite` (su retrato), `ok.aseprite` (un emote), `portada.aseprite`. También sirven `.gif` o `.png` exportados
desde Aseprite (los sprites como `base-001.png` y `base-002.png`).

Lo que haya aquí **manda** sobre el dibujo generado por código: `python3 arte/bocetos/aseprite.py --importar` lo
convierte a los archivos que usa el juego, y las tandas (`tanda2_iso.py`, `tanda3_iso.py`, `retratos.py`, …) lo
respetan al regenerarse. Tamaños y cuadros tienen que coincidir con la copia (160×160 y 4 cuadros las escenas, 32×32 y
2 cuadros los sprites, 48×48 los retratos); también se acepta un múltiplo exacto (640×640) y se reduce solo.
Detalles en `arte/ASEPRITE.md`.
