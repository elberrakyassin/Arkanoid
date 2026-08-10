# 01 - MVP jugable de Arkanoid

**Estado:** Aprobado
**Depende de:** Ninguno
**Fecha:** 2026-08-10

**Objetivo:** Construir un MVP jugable de Arkanoid en HTML/CSS/JS sin dependencias externas, con un nivel fijo, paleta, pelota, bloques, sistema de vidas, puntaje y persistencia de high score.

## Alcance

**Dentro:**
- Estructura de archivos: `index.html` + `css/style.css` + `js/game.js`, reutilizando `assets/spritesheet.js`, `assets/spritesheet-breakout.png` y `assets/sounds/*.mp3` ya existentes.
- Canvas HTML5 de 480x600px.
- Un único nivel fijo: grid de bloques de 8 columnas x 5 filas, usando los 7 colores definidos en `SPRITES.blocks` en orden fijo, repitiendo.
- Paleta controlable simultáneamente por teclado (flechas / A-D) y por mouse/touch, sin salir de los límites del canvas.
- Pelota con física de rebote contra paredes, paleta y bloques, dibujada con el sprite `ball`.
- Sistema de vidas: 3 vidas iniciales; se pierde una cada vez que la pelota cae bajo la paleta.
- Puntaje: valor fijo idéntico por cada bloque destruido, visible en el HUD.
- Persistencia del high score en `localStorage`.
- Sonido: `ball-bounce.mp3` en cada rebote de la pelota, `break-sound.mp3` al romper un bloque.
- Estados de partida: inicio, jugando, pausa, game over, victoria (todos los bloques destruidos).
- Pausa (tecla P/Espacio) y reinicio de partida desde game over/victoria sin recargar la página.

**Fuera (para specs futuros):**
- Power-ups (paleta larga, multi-ball, etc.).
- Múltiples niveles o progresión de niveles.
- Animaciones de explosión al romper bloques (ya existen `EXPLOSION_FRAMES` en `assets/spritesheet.js` pero no se activan en este MVP).
- Puntaje distinto por color de bloque.
- Menú de configuración / remapeo de controles.
- Multijugador.
- Ranking online / leaderboard remoto.

## Modelo de datos

- **`gameState`** (objeto de estado global):
  - `status`: `'start' | 'playing' | 'paused' | 'gameover' | 'win'`
  - `lives`: number, inicial `3`
  - `score`: number, inicial `0`
  - `highScore`: number, leído de `localStorage` al cargar
- **`paddle`**: `{ x, y, width, height, speed }`
- **`ball`**: `{ x, y, dx, dy, radius }`
- **`blocks`**: array de `{ x, y, width, height, color, destroyed }`, generado a partir del grid 8x5
- **localStorage**, clave `arkanoid_highscore`: número con el mejor puntaje histórico

## Plan de implementación

1. Crear `index.html` (canvas 480x600, referencias a `css/style.css`, `assets/spritesheet.js` y `js/game.js`), `css/style.css` (centrado, fondo) y `js/game.js` con un loop mínimo que pinta el canvas en negro. Verificable: abrir `index.html` muestra un canvas negro.
2. Cargar el spritesheet y dibujar paleta y pelota estáticas en sus posiciones iniciales con `drawSprite`. Verificable: se ven paleta y pelota en pantalla.
3. Implementar movimiento de la paleta por teclado y por mouse/touch, respetando los límites del canvas. Verificable: la paleta se mueve sin salir del canvas con ambos métodos.
4. Implementar el game loop con `requestAnimationFrame` y el movimiento/rebote de la pelota contra paredes y paleta. Verificable: la pelota rebota indefinidamente sin bloques.
5. Generar el grid de bloques (8x5, colores en orden fijo) y su dibujado; implementar colisión pelota-bloque que marca `destroyed` y hace rebotar la pelota. Verificable: se pueden romper bloques y desaparecen del canvas.
6. Añadir HUD (vidas, puntaje, high score) y lógica de vidas: al caer la pelota bajo la paleta se resta una vida y se reinician las posiciones; al llegar a 0 vidas, `status = 'gameover'`. Verificable: perder las 3 vidas muestra la pantalla de game over.
7. Añadir condición de victoria (todos los `blocks` con `destroyed = true`) y pantalla de victoria. Verificable: romper todos los bloques muestra la pantalla de victoria.
8. Añadir pausa (tecla P/Espacio, solo activa durante `status = 'playing'`) y reinicio de partida desde start/gameover/win. Verificable: se puede pausar, reanudar y reiniciar sin recargar la página.
9. Añadir sonido: reproducir `ball-bounce.mp3` en cada rebote y `break-sound.mp3` al romper un bloque, iniciando el audio tras la primera interacción del usuario. Verificable: se escuchan ambos sonidos en el momento correcto.
10. Persistir el high score en `localStorage` (clave `arkanoid_highscore`): actualizar cuando `score > highScore` y mostrarlo en el HUD y en la pantalla de inicio. Verificable: tras recargar la página, el high score de la partida anterior se conserva.

## Criterios de aceptación

- [ ] Abrir `index.html` en un navegador muestra el canvas con la pantalla de inicio.
- [ ] La paleta se controla con flechas/A-D y con el mouse/touch, sin salir del canvas.
- [ ] La pelota rebota correctamente contra paredes, paleta y bloques.
- [ ] Romper un bloque lo elimina del canvas y suma puntaje al HUD.
- [ ] Perder la pelota resta una vida; al llegar a 0 vidas se muestra "Game Over".
- [ ] Destruir todos los bloques muestra la pantalla de "Victoria".
- [ ] La tecla de pausa detiene y reanuda el juego sin perder el estado de la partida.
- [ ] Se puede reiniciar la partida desde game over/victoria sin recargar la página.
- [ ] Se reproduce `ball-bounce.mp3` en cada rebote y `break-sound.mp3` al romper un bloque.
- [ ] El high score se guarda en `localStorage` y persiste tras recargar la página.

## Decisiones tomadas y descartadas

- **1 nivel fijo sin power-ups**, en vez de múltiples niveles o power-ups desde el inicio: minimiza el alcance del MVP; queda para specs futuros.
- **Controles duales (teclado + mouse/touch)** en vez de uno solo: mejor UX sin coste adicional relevante.
- **Puntaje igual para todos los bloques** en vez de puntaje por color: simplicidad del MVP; puntaje variable queda como mejora futura.
- **Persistencia con `localStorage`** (clave `arkanoid_highscore`) en vez de sin persistencia: da valor de rejugabilidad básico sin necesidad de backend.
- **Estructura de archivos separada** (`css/`, `js/`) en vez de todo en la raíz: mantiene el proyecto organizado sin añadir herramientas de build.
- **Grid 8x5 y canvas 480x600px**: proporción vertical clásica de Arkanoid, coherente con el tamaño de los sprites existentes (bloques 32x16, paleta 162x14).
- **Sin animaciones de explosión**: `EXPLOSION_FRAMES` ya existe en `assets/spritesheet.js` pero no se activa en este MVP; el bloque simplemente desaparece al romperse. Mejora visual futura.

## Riesgos identificados

- Colisión pelota-paleta/bloques mal calculada puede producir "tunneling" (la pelota atraviesa objetos a alta velocidad) — mitigar limitando `dx`/`dy` máximos.
- Los navegadores bloquean el autoplay de audio hasta la primera interacción del usuario — los sonidos deben iniciarse solo después del primer input (ej. click en "Start").
- Coordenadas de mouse/touch mal calculadas en pantallas de distinto tamaño/DPI pueden desalinear el control de la paleta respecto al canvas — usar coordenadas relativas vía `getBoundingClientRect`.
