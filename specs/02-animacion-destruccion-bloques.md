# 02 - Animación de destrucción de bloques

**Estado:** Aprobado
**Depende de:** SPEC 01
**Fecha:** 2026-08-10

**Objetivo:** Mostrar la animación de explosión (`EXPLOSION_FRAMES`) en la posición de cada bloque destruido, usando la duración y los colores ya definidos en `assets/spritesheet.js`, sin bloquear el resto del juego.

## Alcance

**Dentro:**
- Reproducir la animación de explosión correspondiente al color del bloque destruido (`EXPLOSION_FRAMES[color]`), en la misma posición y tamaño (32x16) del bloque.
- Duración total de la animación: `EXPLOSION_DURATION` (150ms), repartida en los 4 frames definidos por color.
- Avance de la animación basado en tiempo transcurrido real, no en conteo de frames de `requestAnimationFrame`.
- Soporte para múltiples explosiones simultáneas activas.
- Congelar el avance de las explosiones mientras `gameState.status === 'paused'`.
- Limpiar todas las explosiones activas al llamar `resetGame()` (reinicio tras game over, victoria, o desde la pantalla de inicio).
- El bloque sigue desapareciendo del tablero de forma inmediata en el momento de la colisión (comportamiento actual sin cambios); la animación es un efecto visual superpuesto que no retrasa la eliminación del bloque ni la física de la pelota.

**Fuera (para specs futuros):**
- Nuevos efectos de partículas o animaciones no definidas en el spritesheet existente.
- Animaciones para la paleta o la pelota.
- Cambios en la lógica de colisión, puntaje o vidas (ya implementados en el spec 01).
- Ajustar duración o colores de la animación más allá de los ya definidos en `EXPLOSION_FRAMES` / `EXPLOSION_DURATION`.

## Modelo de datos

- **`explosions`**: array de objetos activos con la forma:
  - `x`, `y`: posición del bloque destruido (esquina superior izquierda)
  - `width`, `height`: 32x16 (tamaño del bloque/frame)
  - `frames`: `EXPLOSION_FRAMES[color]` — array de 4 frames del color del bloque destruido
  - `elapsed`: milisegundos transcurridos de animación; solo avanza mientras `gameState.status === 'playing'`. La explosión se elimina del array cuando `elapsed >= EXPLOSION_DURATION`.

## Plan de implementación

1. Añadir el array `explosions` y una función `createExplosion(block)` invocada desde `updateBlocks()` cuando un bloque se destruye; guarda posición, tamaño, `frames` según el color del bloque y `elapsed = 0`. Verificable: el juego sigue funcionando igual que antes (los bloques desaparecen igual), sin errores en consola ni cambios visibles todavía.
2. Dibujar cada explosión activa con `drawFrame()` usando el frame que corresponde a su `elapsed` (`Math.floor(elapsed / (EXPLOSION_DURATION / frames.length))`), y eliminarla del array cuando `elapsed >= EXPLOSION_DURATION`. Verificable: al romper un bloque se ve la animación de explosión con el color correcto en su posición, y desaparece sola tras ~150ms.
3. Incrementar `elapsed` de cada explosión activa según el tiempo real transcurrido entre frames del bucle principal, solo cuando `gameState.status === 'playing'`. Verificable: pausar la partida (Espacio/P) durante una explosión la deja congelada en el frame actual; al reanudar, continúa desde ahí.
4. Vaciar el array `explosions` dentro de `resetGame()`. Verificable: reiniciar la partida (tras game over, victoria, o desde la pantalla de inicio) no deja explosiones residuales visibles en el tablero.

## Criterios de aceptación

- [ ] Al romper un bloque, se reproduce la animación de explosión de su color en la misma posición donde estaba el bloque.
- [ ] La animación usa los 4 frames definidos en `EXPLOSION_FRAMES` y dura aproximadamente `EXPLOSION_DURATION` (150ms) en total.
- [ ] El bloque desaparece del tablero de forma inmediata al ser golpeado (no se retrasa por la animación).
- [ ] Romper varios bloques en sucesión rápida muestra varias explosiones animándose simultáneamente sin errores.
- [ ] Pausar la partida mientras una explosión está en curso la congela visualmente; al reanudar continúa donde se quedó.
- [ ] Reiniciar la partida (tras game over, victoria, o desde la pantalla de inicio) no deja explosiones visibles del intento anterior.
- [ ] El resto del comportamiento del MVP (colisiones, puntaje, vidas, sonido, high score) sigue funcionando sin regresiones.

## Decisiones tomadas y descartadas

- **Múltiples explosiones simultáneas soportadas** (array) en vez de una sola explosión a la vez: evita que una animación se corte bruscamente si el jugador rompe bloques rápido.
- **Avance por tiempo transcurrido real** en vez de por conteo de frames de `requestAnimationFrame`: consistente en distintos framerates y dispositivos.
- **Congelar explosiones en pausa** en vez de dejarlas seguir: coherente con que el resto del juego (pelota, paleta) también se detiene en pausa.
- **Limpiar explosiones al reiniciar** en vez de dejarlas terminar sobre el tablero nuevo: evita restos visuales confusos de la partida anterior.
- **Reutilizar `EXPLOSION_FRAMES` / `EXPLOSION_DURATION` ya definidos** en `assets/spritesheet.js` sin modificarlos: ya están listos y sus claves coinciden con los colores de `SPRITES.blocks`.

## Riesgos identificados

- Si `elapsed` se incrementa con el delta de tiempo del bucle principal y el usuario cambia de pestaña (el navegador pausa `requestAnimationFrame` en segundo plano), el salto de tiempo al volver podría hacer que una explosión salte directamente a su último frame. Aceptable para este MVP; no se mitiga en este spec.
