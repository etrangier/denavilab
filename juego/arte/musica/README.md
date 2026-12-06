# Tu música en las escenas

Pon aquí tus archivos de audio (`.mp3`, `.ogg` o `.wav`) y asígnalos a una escena. El juego en Twine los
reproduce en bucle cuando esa escena está en pantalla; la consola no reproduce audio.

Cómo asignar una pista:
1. Copia el archivo a esta carpeta, por ejemplo `arte/musica/pieza-noche.mp3`.
2. Abre el pasaje de la escena en Twine (`twine/denavi-prototipo/src/escenas.twee`, pasajes `escena_NN` y `pieza`)
   y escribe la ruta en la línea `musica:`; por ejemplo `musica: arte/musica/pieza-noche.mp3`.
3. `npm run twine:importar` guarda el cambio en `arte/escenas.json`; `npm run twine:build` copia el archivo al
   compilado y arma el HTML.

Qué escena suena cuándo: cada situación puede nombrar su escena en la primera línea de su pasaje
(`/* ... · escena: escena_43 */`); si no nombra ninguna, suena la de `pieza`.

Esta carpeta está ignorada por git salvo este README: el repo es público y la música es tuya. Si quieres subir
una pista, quítala del `.gitignore` a propósito.
