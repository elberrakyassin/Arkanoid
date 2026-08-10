const canvas = document.getElementById( 'gameCanvas' );
const ctx = canvas.getContext( '2d' );

const paddle = {
  width: 162,
  height: 14,
  x: ( canvas.width - 162 ) / 2,
  y: canvas.height - 40,
  speed: 7,
};

const ball = {
  radius: 8,
  x: canvas.width / 2,
  y: paddle.y - 8,
  dx: 3,
  dy: -3,
};

const BLOCK_COLS = 8;
const BLOCK_ROWS = 5;
const BLOCK_WIDTH = 32;
const BLOCK_HEIGHT = 16;
const BLOCK_PADDING = 8;
const BLOCK_OFFSET_TOP = 40;
const BLOCK_OFFSET_LEFT = ( canvas.width - ( BLOCK_COLS * BLOCK_WIDTH + ( BLOCK_COLS - 1 ) * BLOCK_PADDING ) ) / 2;
const BLOCK_COLORS = Object.keys( SPRITES.blocks );

const blocks = [];
for ( let row = 0; row < BLOCK_ROWS; row++ ) {
  for ( let col = 0; col < BLOCK_COLS; col++ ) {
    blocks.push( {
      x: BLOCK_OFFSET_LEFT + col * ( BLOCK_WIDTH + BLOCK_PADDING ),
      y: BLOCK_OFFSET_TOP + row * ( BLOCK_HEIGHT + BLOCK_PADDING ),
      width: BLOCK_WIDTH,
      height: BLOCK_HEIGHT,
      color: BLOCK_COLORS[ ( row * BLOCK_COLS + col ) % BLOCK_COLORS.length ],
      destroyed: false,
    } );
  }
}

const explosions = [];

function createExplosion( block ) {
  explosions.push( {
    x: block.x,
    y: block.y,
    width: block.width,
    height: block.height,
    frames: EXPLOSION_FRAMES[ block.color ],
    elapsed: 0,
  } );
}

function updateExplosions( delta ) {
  for ( let i = explosions.length - 1; i >= 0; i-- ) {
    explosions[ i ].elapsed += delta;
    if ( explosions[ i ].elapsed >= EXPLOSION_DURATION ) {
      explosions.splice( i, 1 );
    }
  }
}

const SCORE_PER_BLOCK = 10;

const HIGH_SCORE_KEY = 'arkanoid_highscore';

const gameState = {
  status: 'start',
  lives: 3,
  score: 0,
  highScore: Number( localStorage.getItem( HIGH_SCORE_KEY ) ) || 0,
};

function updateHighScore() {
  if ( gameState.score > gameState.highScore ) {
    gameState.highScore = gameState.score;
    localStorage.setItem( HIGH_SCORE_KEY, gameState.highScore );
  }
}

const bounceSound = new Audio( 'assets/sounds/ball-bounce.mp3' );
const breakSound = new Audio( 'assets/sounds/break-sound.mp3' );

function playSound( audio ) {
  audio.currentTime = 0;
  audio.play().catch( () => {} );
}

let audioCtx = null;

function getAudioContext() {
  if ( !audioCtx ) {
    audioCtx = new ( window.AudioContext || window.webkitAudioContext )();
  }
  if ( audioCtx.state === 'suspended' ) {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone( frequency, duration, type = 'sine' ) {
  const ac = getAudioContext();
  const oscillator = ac.createOscillator();
  const gain = ac.createGain();

  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.value = 0.2;

  oscillator.connect( gain );
  gain.connect( ac.destination );

  oscillator.start();
  oscillator.stop( ac.currentTime + duration / 1000 );
}

function playSweep( startFrequency, endFrequency, duration, type = 'sine' ) {
  const ac = getAudioContext();
  const oscillator = ac.createOscillator();
  const gain = ac.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime( startFrequency, ac.currentTime );
  oscillator.frequency.linearRampToValueAtTime( endFrequency, ac.currentTime + duration / 1000 );
  gain.gain.value = 0.2;

  oscillator.connect( gain );
  gain.connect( ac.destination );

  oscillator.start();
  oscillator.stop( ac.currentTime + duration / 1000 );
}

function playLifeLostSound() {
  playSweep( 440, 220, 250, 'triangle' );
}

function playGameOverSound() {
  playTone( 110, 600, 'sawtooth' );
}

function playWinSound() {
  playTone( 523.25, 150, 'square' );
  setTimeout( () => playTone( 659.25, 150, 'square' ), 150 );
  setTimeout( () => playTone( 783.99, 250, 'square' ), 300 );
}

function playPauseSound() {
  playTone( 440, 100, 'square' );
}

const keys = { left: false, right: false };

window.addEventListener( 'keydown', ( e ) => {
  if ( e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' ) keys.left = true;
  if ( e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' ) keys.right = true;

  if ( e.key === 'p' || e.key === 'P' || e.key === ' ' ) {
    e.preventDefault();
    handleActionKey();
  }
} );

window.addEventListener( 'keyup', ( e ) => {
  if ( e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' ) keys.left = false;
  if ( e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' ) keys.right = false;
} );

function movePaddleTo( clientX ) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const relativeX = ( clientX - rect.left ) * scaleX;
  paddle.x = relativeX - paddle.width / 2;
  clampPaddle();
}

canvas.addEventListener( 'mousemove', ( e ) => movePaddleTo( e.clientX ) );

canvas.addEventListener( 'click', () => {
  if ( gameState.status === 'start' || gameState.status === 'gameover' || gameState.status === 'win' ) {
    resetGame();
  }
} );

canvas.addEventListener( 'touchmove', ( e ) => {
  e.preventDefault();
  movePaddleTo( e.touches[ 0 ].clientX );
}, { passive: false } );

function clampPaddle() {
  if ( paddle.x < 0 ) paddle.x = 0;
  if ( paddle.x + paddle.width > canvas.width ) paddle.x = canvas.width - paddle.width;
}

function resetBallAndPaddle() {
  paddle.x = ( canvas.width - paddle.width ) / 2;
  ball.x = canvas.width / 2;
  ball.y = paddle.y - ball.radius;
  ball.dx = 3;
  ball.dy = -3;
}

function loseLife() {
  gameState.lives--;
  if ( gameState.lives <= 0 ) {
    gameState.status = 'gameover';
    playGameOverSound();
  } else {
    playLifeLostSound();
    resetBallAndPaddle();
  }
}

function resetGame() {
  blocks.forEach( ( block ) => block.destroyed = false );
  explosions.length = 0;
  gameState.lives = 3;
  gameState.score = 0;
  gameState.status = 'playing';
  resetBallAndPaddle();
}

function handleActionKey() {
  if ( gameState.status === 'playing' ) {
    gameState.status = 'paused';
    playPauseSound();
  } else if ( gameState.status === 'paused' ) {
    gameState.status = 'playing';
    playPauseSound();
  } else {
    resetGame();
  }
}

function update( delta ) {
  if ( keys.left ) paddle.x -= paddle.speed;
  if ( keys.right ) paddle.x += paddle.speed;
  clampPaddle();

  if ( gameState.status !== 'playing' ) return;

  updateBall();
  updateBlocks();
  updateExplosions( delta );

  if ( blocks.every( ( block ) => block.destroyed ) ) {
    gameState.status = 'win';
    playWinSound();
  }
}

function updateBall() {
  ball.x += ball.dx;
  ball.y += ball.dy;

  if ( ball.y - ball.radius > canvas.height ) {
    loseLife();
    return;
  }

  if ( ball.x - ball.radius < 0 ) {
    ball.x = ball.radius;
    ball.dx = -ball.dx;
    playSound( bounceSound );
  }
  if ( ball.x + ball.radius > canvas.width ) {
    ball.x = canvas.width - ball.radius;
    ball.dx = -ball.dx;
    playSound( bounceSound );
  }
  if ( ball.y - ball.radius < 0 ) {
    ball.y = ball.radius;
    ball.dy = -ball.dy;
    playSound( bounceSound );
  }

  const hitsPaddle = ball.dy > 0 &&
    ball.y + ball.radius >= paddle.y &&
    ball.y + ball.radius <= paddle.y + paddle.height &&
    ball.x >= paddle.x &&
    ball.x <= paddle.x + paddle.width;

  if ( hitsPaddle ) {
    ball.y = paddle.y - ball.radius;
    ball.dy = -ball.dy;
    playSound( bounceSound );
  }
}

function updateBlocks() {
  for ( const block of blocks ) {
    if ( block.destroyed ) continue;

    const closestX = Math.max( block.x, Math.min( ball.x, block.x + block.width ) );
    const closestY = Math.max( block.y, Math.min( ball.y, block.y + block.height ) );
    const dx = ball.x - closestX;
    const dy = ball.y - closestY;

    if ( dx * dx + dy * dy < ball.radius * ball.radius ) {
      block.destroyed = true;
      gameState.score += SCORE_PER_BLOCK;
      updateHighScore();
      playSound( breakSound );
      createExplosion( block );

      const overlapX = ball.radius - Math.abs( dx );
      const overlapY = ball.radius - Math.abs( dy );
      if ( overlapX < overlapY ) {
        ball.dx = -ball.dx;
      } else {
        ball.dy = -ball.dy;
      }
      break;
    }
  }
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect( 0, 0, canvas.width, canvas.height );

  for ( const block of blocks ) {
    if ( !block.destroyed ) {
      drawSprite( ctx, 'block_' + block.color, block.x, block.y, block.width, block.height );
    }
  }

  for ( const explosion of explosions ) {
    const frameIndex = Math.min(
      Math.floor( explosion.elapsed / ( EXPLOSION_DURATION / explosion.frames.length ) ),
      explosion.frames.length - 1
    );
    drawFrame( ctx, explosion.frames[ frameIndex ], explosion.x, explosion.y, explosion.width, explosion.height );
  }

  drawSprite( ctx, 'paddle', paddle.x, paddle.y, paddle.width, paddle.height );
  drawSprite( ctx, 'ball', ball.x - ball.radius, ball.y - ball.radius, ball.radius * 2, ball.radius * 2 );

  drawHud();

  if ( gameState.status === 'start' ) {
    drawOverlay( 'ARKANOID', 'Espacio o click para empezar' );
  }
  if ( gameState.status === 'paused' ) {
    drawOverlay( 'PAUSA', 'Espacio para continuar' );
  }
  if ( gameState.status === 'gameover' ) {
    drawOverlay( 'GAME OVER', 'Espacio o click para reiniciar' );
  }
  if ( gameState.status === 'win' ) {
    drawOverlay( 'VICTORIA', 'Espacio o click para reiniciar' );
  }
}

function drawHud() {
  ctx.fillStyle = '#fff';
  ctx.font = '14px sans-serif';

  ctx.textAlign = 'left';
  ctx.fillText( 'Vidas: ' + gameState.lives, 10, 20 );

  ctx.textAlign = 'center';
  ctx.fillText( 'Puntaje: ' + gameState.score, canvas.width / 2, 20 );

  ctx.textAlign = 'right';
  ctx.fillText( 'High Score: ' + gameState.highScore, canvas.width - 10, 20 );
}

function drawOverlay( title, subtitle ) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect( 0, 0, canvas.width, canvas.height );

  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';

  ctx.font = '28px sans-serif';
  ctx.fillText( title, canvas.width / 2, canvas.height / 2 - 10 );

  if ( subtitle ) {
    ctx.font = '14px sans-serif';
    ctx.fillText( subtitle, canvas.width / 2, canvas.height / 2 + 20 );
  }
}

let lastTimestamp = null;

function loop( timestamp ) {
  const delta = lastTimestamp === null ? 0 : timestamp - lastTimestamp;
  lastTimestamp = timestamp;

  update( delta );
  draw();
  requestAnimationFrame( loop );
}

loadSpritesheet( () => requestAnimationFrame( loop ) );
