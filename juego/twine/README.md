# Twine como mesa de prototipos

Twine sirve para probar **textos y ramas** de las escenas (lo que se lee, los diálogos, el tono). Las reglas
(probabilidades, costos, horas, hitos) siguen viviendo en `datos/situaciones/*.json` y las aplica el motor.
Twine no reemplaza el motor: es el borrador donde el dueño y Claude escriben, y de ahí los textos vuelven al JSON.

## Flujo
1. `node twine/situaciones_a_twee.ts` exporta las situaciones a `denavi-prototipo/src/situaciones.twee`
   (una situación por pasaje, una opción por enlace, los números del motor como nota entre paréntesis).
2. Se editan los textos:
   - en Twine (escritorio o twinery.org): Biblioteca → Importar → elegir el `.twee` (Twine 2.6 o más nuevo los abre).
     Al terminar, Historia → Detalles → Exportar como Twee, y se guarda encima de `src/situaciones.twee`;
   - o directo en el `.twee` como texto, o con Claude a través del servidor MCP `twine-mcp`.
3. `node twine/twee_a_situaciones.ts` muestra qué textos cambiaron respecto del JSON; con `--escribir` los guarda.
   Solo toca `texto` y `consecuencia`; si en Twine se agrega un pasaje nuevo, hay que pasarlo a mano al JSON
   con sus reglas (y su test).
4. `npm test` sigue pasando porque el esquema no cambia.

## Convenciones del .twee
- Nombre del pasaje = `id` de la situación. Pasajes de opción = `id_situacion/id_opcion`.
- Etiquetas: `situacion` + nombre del catálogo (`provisional`, `escalera`), `opcion`, `hub`.
- Formato SugarCube 2 (permite empaquetar las viñetas de `arte/bocetos/vinetas/` dentro del HTML al compilar);
  si se prefiere Harlowe, se cambia en `StoryData`.
- Nada de datos reales del dueño en los textos: la ficción se inspira, no copia (misma regla que el motor).

## twine-mcp (opcional)
Servidor MCP no oficial (MIT, `@unveil-gg/twine-mcp`) que edita `.twee`, revisa enlaces rotos y callejones sin
salida, y compila con Tweego. Instalación: `npm install -g @unveil-gg/twine-mcp` y luego registrar el servidor en
Claude apuntando `TWINE_WORKSPACE_ROOTS` a esta carpeta (`juego/twine`). Tweego no tiene binario para Apple
Silicon: corre con Rosetta (ya instalada en este Mac) o se compila con Go.
