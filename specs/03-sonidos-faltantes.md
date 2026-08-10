# 03 - Sonidos faltantes

**Estado:** Aprobado
**Depende de:** SPEC 01
**Fecha:** 2026-08-10

**Objetivo:** Añadir sonido sintetizado con Web Audio API para los eventos del juego que aún no tienen sonido: perder una vida, game over, victoria y pausa/reanudar.

## Alcance

**Dentro:**
- Generar los 4 sonidos nuevos con Web Audio API (osciladores), sin añadir archivos `.mp3` nuevos al repositorio.
- **Perder una vida:** suena cuando la pelota cae bajo la paleta y `gameState.lives` baja pero queda por encima de 0.
- **Game over:** suena cuando `gameState.lives` llega a 0 y `status` pasa a `'gameover'`. En ese caso solo suena el de game over (no se solapa con el de perder vida).
- **Victoria:** suena cuando todos los bloques quedan destruidos y `status` pasa a `'win'`.
- **Pausa/reanudar:** el mismo sonido corto se reproduce tanto al pausar como al reanudar la partida.
- Uso de un único `AudioContext` compartido y creado de forma perezosa, reutilizando el hecho de que el juego ya requiere una interacción del usuario (click/tecla) para empezar (spec 01), lo que evita el bloqueo de audio por política de autoplay.
- Los sonidos existentes (`ball-bounce.mp3`, `break-sound.mp3`, spec 01) no se modifican.

**Fuera (para specs futuros):**
- Música de fondo o loops.
- Control de volumen o mute en la UI.
- Nuevos archivos de audio (`.mp3`/`.wav`) añadidos al repositorio.
- Efectos de sonido para power-ups o niveles.

## Modelo de datos

Esta spec no introduce estructuras de datos persistentes. Añade estado en memoria y funciones:
- **`audioCtx`**: instancia única de `AudioContext`, creada de forma perezosa en el primer uso (patrón: crear solo si no existe todavía).
- **`playTone(frequency, duration, type)`**: función genérica que crea un oscilador + nodo de ganancia, los conecta a `audioCtx.destination`, reproduce el tono durante `duration` y lo detiene.
- **`playLifeLostSound()`, `playGameOverSound()`, `playWinSound()`, `playPauseSound()`**: funciones concretas que llaman a `playTone()` con parámetros distintos por evento.

## Plan de implementación

1. Crear un `AudioContext` compartido (perezoso, se instancia en el primer uso) y una función genérica `playTone(frequency, duration, type)` que crea un oscilador y un nodo de ganancia, los conecta, reproduce el tono y lo detiene al terminar `duration`. Verificable: invocarla manualmente desde la consola del navegador reproduce un tono audible sin romper el resto del juego.
2. Definir las 4 funciones concretas (`playLifeLostSound`, `playGameOverSound`, `playWinSound`, `playPauseSound`) usando `playTone()` con frecuencias/duraciones distintas por evento (ej. perder vida: tono corto descendente; game over: tono grave sostenido; victoria: arpegio ascendente de 2-3 notas; pausa: blip corto). Verificable: cada función reproduce un sonido distinto y reconocible al invocarla manualmente desde la consola.
3. Conectar `playLifeLostSound()` y `playGameOverSound()` en `loseLife()`: si tras restar la vida `lives > 0` suena `playLifeLostSound()`; si `lives <= 0` suena solo `playGameOverSound()`. Verificable: perder una vida sin llegar a 0 suena el tono de vida perdida; perder la última vida solo suena el de game over, sin solaparse.
4. Conectar `playWinSound()` en el punto de `update()` donde `gameState.status` pasa a `'win'`. Verificable: destruir todos los bloques reproduce el sonido de victoria.
5. Conectar `playPauseSound()` en `handleActionKey()`, reproduciéndose tanto al pasar a `'paused'` como al volver a `'playing'`. Verificable: pausar y reanudar la partida reproducen el mismo sonido corto en ambos casos.

## Criterios de aceptación

- [ ] Perder una vida (sin llegar a 0) reproduce un sonido distinto al de rebote/rotura de bloque.
- [ ] Perder la última vida (game over) reproduce el sonido de game over, sin solaparse con el de perder vida.
- [ ] Destruir todos los bloques (victoria) reproduce un sonido de victoria distinto a los demás.
- [ ] Pausar la partida reproduce un sonido corto; reanudarla reproduce el mismo sonido.
- [ ] Los sonidos existentes de rebote y rotura de bloque (spec 01) siguen funcionando sin cambios.
- [ ] No se añaden archivos de audio nuevos al repositorio; todos los sonidos nuevos se generan por código con Web Audio API.
- [ ] El resto del comportamiento del juego (specs 01 y 02) sigue funcionando sin regresiones.

## Decisiones tomadas y descartadas

- **Web Audio API (osciladores) en vez de archivos `.mp3` nuevos**: no depende de conseguir o asignar assets de audio adicionales; los sonidos se generan por código.
- **Un único `AudioContext` compartido y perezoso** en vez de crear uno nuevo por sonido: evita el límite de contextos de audio del navegador y reduce overhead.
- **En la última vida perdida solo suena "game over"**, no "perder vida" + "game over" solapados: evita ruido confuso al superponer dos sonidos en el mismo instante.
- **Mismo sonido para pausar y reanudar** en vez de dos distintos: simplicidad, menos funciones que mantener.
- **Sin control de volumen/mute en esta spec**: queda fuera de alcance; se puede añadir en un spec futuro de opciones/configuración.

## Riesgos identificados

- Los navegadores requieren que el `AudioContext` se cree o reanude tras un gesto del usuario. Como el juego ya exige click/tecla para empezar (spec 01), el primer uso debería caer dentro de esa interacción, pero conviene llamar `audioCtx.resume()` si `audioCtx.state === 'suspended'` antes de reproducir cualquier tono, para evitar fallos silenciosos en algunos navegadores.
