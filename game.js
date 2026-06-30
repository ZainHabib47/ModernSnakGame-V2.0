/**
 * Cyber Arcade - Neon Snake Core Game Engine
 */

// Grid Configuration
const GRID_SIZE = 22; // 22x22 cells

// Game States
const STATE_MENU = 0;
const STATE_PLAYING = 1;
const STATE_PAUSED = 2;
const STATE_GAMEOVER = 3;

// Food Types
const FOOD_NORMAL = 'normal';
const FOOD_GOLDEN = 'golden';
const FOOD_GHOST = 'ghost';

class Game {
  constructor() {
    this.state = STATE_MENU;
    
    // Canvas Elements
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.bgCanvas = document.getElementById('bg-canvas');
    this.bgCtx = this.bgCanvas.getContext('2d');
    
    // UI Elements
    this.screens = {
      menu: document.getElementById('screen-menu'),
      game: document.getElementById('screen-game'),
      gameover: document.getElementById('screen-gameover')
    };
    
    this.hud = {
      score: document.getElementById('hud-score'),
      multiplier: document.getElementById('hud-multiplier'),
      multiplierBar: document.getElementById('multiplier-bar'),
      level: document.getElementById('hud-level'),
      powerup: document.getElementById('hud-powerup'),
      powerupBar: document.getElementById('powerup-bar')
    };
    
    this.overlays = {
      pause: document.getElementById('pause-overlay')
    };
    
    this.buttons = {
      start: document.getElementById('btn-start'),
      retry: document.getElementById('btn-retry'),
      menu: document.getElementById('btn-menu'),
      audio: document.getElementById('btn-audio'),
      audioOn: document.getElementById('svg-audio-on'),
      audioOff: document.getElementById('svg-audio-off')
    };

    this.stats = {
      finalScore: document.getElementById('final-score'),
      finalMultiplier: document.getElementById('final-multiplier'),
      finalLevel: document.getElementById('final-level'),
      highScoreDisplay: document.getElementById('menu-high-score'),
      newHighScoreBanner: document.getElementById('new-high-score-banner')
    };
    
    // Game Loop Timing
    this.lastTime = 0;
    this.accumulator = 0;
    this.tickInterval = 100; // ms per tick (default standard)
    
    // Theme Colors (matched with style.css definitions)
    this.themes = {
      cyberpunk: {
        primary: '#ff007f',
        secondary: '#00f0ff',
        bg: '#0b0c10',
        grid: 'rgba(31, 40, 51, 0.4)',
        glow: '#ff007f'
      },
      matrix: {
        primary: '#39ff14',
        secondary: '#008000',
        bg: '#050805',
        grid: 'rgba(15, 28, 15, 0.4)',
        glow: '#39ff14'
      },
      retro: {
        primary: '#ffb000',
        secondary: '#805800',
        bg: '#0f0a00',
        grid: 'rgba(36, 24, 0, 0.4)',
        glow: '#ffb000'
      },
      vaporwave: {
        primary: '#bd00ff',
        secondary: '#00e5ff',
        bg: '#10061e',
        grid: 'rgba(40, 18, 69, 0.4)',
        glow: '#bd00ff'
      }
    };
    this.activeTheme = 'cyberpunk';
    
    // Game Parameters
    this.snake = [];
    this.direction = { x: 0, y: 0 };
    this.nextDirection = { x: 0, y: 0 };
    this.inputQueue = [];
    this.foods = [];
    this.obstacles = [];
    this.particles = [];
    this.bgParticles = [];
    
    // Gameplay Stats
    this.score = 0;
    this.highScore = parseInt(localStorage.getItem('snake_highscore') || '0', 10);
    this.multiplier = 1.0;
    this.multiplierTimer = 0; // decays when active
    this.multiplierDuration = 4000; // 4s window to chain foods
    this.level = 1;
    this.difficulty = 'medium';
    this.gameMode = 'classic';
    
    // Power-up States
    this.powerup = {
      type: null,
      timeLeft: 0,
      duration: 0
    };
    
    // Visual FX
    this.screenShake = { duration: 0, intensity: 0 };
    this.pulseAnimationTime = 0;
    
    // Init Core
    this.initEvents();
    this.initBackgroundCanvas();
    this.updateHighScoreDisplay();
    this.applyAudioUI();
    this.animateBackground();
  }

  // Set up all UI controls, buttons, touches, and keys
  initEvents() {
    // Menu Theme Buttons
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.setTheme(btn.dataset.theme);
      });
    });

    // Game Mode Selection
    document.getElementsByName('game-mode').forEach(radio => {
      radio.addEventListener('change', (e) => {
        this.gameMode = e.target.value;
      });
    });

    // Difficulty Selectors
    document.getElementsByName('difficulty').forEach(radio => {
      radio.addEventListener('change', (e) => {
        this.difficulty = e.target.value;
      });
    });

    // Action Buttons
    this.buttons.start.addEventListener('click', () => this.startGame());
    this.buttons.retry.addEventListener('click', () => this.startGame());
    this.buttons.menu.addEventListener('click', () => this.showScreen('menu'));
    
    // Audio Toggle
    this.buttons.audio.addEventListener('click', () => {
      const isMuted = audioManager.toggleMute();
      this.applyAudioUI(isMuted);
    });

    // Keyboard Inputs
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));

    // Touch Support (D-pad Controls)
    this.initTouchControls();
    
    // Resize Listener
    window.addEventListener('resize', () => {
      this.resizeCanvas();
      this.resizeBgCanvas();
    });
    
    // Double click / zoom prevention on canvas
    this.canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  // Audio UI Sync
  applyAudioUI(isMuted = audioManager.isMuted) {
    if (isMuted) {
      this.buttons.audioOn.classList.add('hidden');
      this.buttons.audioOff.classList.remove('hidden');
    } else {
      this.buttons.audioOn.classList.remove('hidden');
      this.buttons.audioOff.classList.add('hidden');
    }
  }

  // Dynamic DPI fitting
  resizeCanvas() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    // Square grid aspect ratio constraint
    const size = Math.min(rect.width, rect.height, 500);
    this.canvas.style.width = `${size}px`;
    this.canvas.style.height = `${size}px`;
    
    this.canvas.width = size * dpr;
    this.canvas.height = size * dpr;
    
    this.ctx.scale(dpr, dpr);
    this.ctx.imageSmoothingEnabled = false;
  }

  // High DPI background fitting
  resizeBgCanvas() {
    const dpr = window.devicePixelRatio || 1;
    this.bgCanvas.width = window.innerWidth * dpr;
    this.bgCanvas.height = window.innerHeight * dpr;
    this.bgCtx.scale(dpr, dpr);
  }

  // Initialize and spawn elements of background canvas
  initBackgroundCanvas() {
    this.resizeBgCanvas();
    this.bgParticles = [];
    
    // Spawn digital rain dust particles
    const particleCount = 60;
    for (let i = 0; i < particleCount; i++) {
      this.bgParticles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: Math.random() * 2 + 1,
        speedY: Math.random() * 0.5 + 0.2,
        opacity: Math.random() * 0.3 + 0.1
      });
    }
  }

  // Background Animation Loop (Independent of game updates)
  animateBackground() {
    requestAnimationFrame(() => this.animateBackground());
    
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    this.bgCtx.clearRect(0, 0, width, height);
    
    // Fill deep dark background base
    this.bgCtx.fillStyle = this.themes[this.activeTheme].bg;
    this.bgCtx.fillRect(0, 0, width, height);

    // Draw dynamic tech lines
    this.bgCtx.strokeStyle = this.themes[this.activeTheme].grid;
    this.bgCtx.lineWidth = 0.5;

    const spacing = 60;
    const time = Date.now() * 0.0005;
    const gridOffset = (time * 15) % spacing;

    // Scrolling background grid lines
    this.bgCtx.beginPath();
    for (let x = gridOffset; x < width; x += spacing) {
      this.bgCtx.moveTo(x, 0);
      this.bgCtx.lineTo(x, height);
    }
    for (let y = gridOffset; y < height; y += spacing) {
      this.bgCtx.moveTo(0, y);
      this.bgCtx.lineTo(width, y);
    }
    this.bgCtx.stroke();

    // Digital floating dust particles
    this.bgCtx.fillStyle = this.themes[this.activeTheme].secondary;
    this.bgParticles.forEach(p => {
      this.bgCtx.globalAlpha = p.opacity;
      this.bgCtx.fillRect(p.x, p.y, p.size, p.size);
      
      p.y += p.speedY;
      if (p.y > height) {
        p.y = -10;
        p.x = Math.random() * width;
      }
    });
    this.bgCtx.globalAlpha = 1.0;
  }

  // Set Theme Visual Skins
  setTheme(themeName) {
    if (!this.themes[themeName]) return;
    this.activeTheme = themeName;
    document.body.setAttribute('data-theme-active', themeName);
  }

  // Screen routing states
  showScreen(screenId) {
    Object.keys(this.screens).forEach(key => {
      if (key === screenId) {
        this.screens[key].classList.add('active');
      } else {
        this.screens[key].classList.remove('active');
      }
    });

    if (screenId === 'menu') {
      this.state = STATE_MENU;
      this.updateHighScoreDisplay();
    } else if (screenId === 'game') {
      this.state = STATE_PLAYING;
      this.overlays.pause.classList.add('hidden');
    } else if (screenId === 'gameover') {
      this.state = STATE_GAMEOVER;
      this.stats.finalScore.textContent = this.score.toString().padStart(4, '0');
      this.stats.finalMultiplier.textContent = `${this.multiplier.toFixed(1)}x`;
      this.stats.finalLevel.textContent = this.level.toString().padStart(2, '0');
      
      if (this.score > this.highScore) {
        this.highScore = this.score;
        localStorage.setItem('snake_highscore', this.highScore.toString());
        this.stats.newHighScoreBanner.classList.remove('hidden');
      } else {
        this.stats.newHighScoreBanner.classList.add('hidden');
      }
    }
  }

  // Fetch from Storage
  updateHighScoreDisplay() {
    this.stats.highScoreDisplay.textContent = this.highScore.toString().padStart(4, '0');
  }

  // Initialize Game Loops & Parameters
  startGame() {
    audioManager.init(); // Resume audio context
    
    // Basic settings
    this.score = 0;
    this.multiplier = 1.0;
    this.multiplierTimer = 0;
    this.level = 1;
    this.powerup = { type: null, timeLeft: 0, duration: 0 };
    
    // Set clock interval base on difficulty selection
    if (this.difficulty === 'easy') {
      this.tickInterval = 140;
    } else if (this.difficulty === 'hard') {
      this.tickInterval = 65;
    } else {
      this.tickInterval = 100;
    }
    
    // Initialize Snake position and directions
    const midX = Math.floor(GRID_SIZE / 2);
    const midY = Math.floor(GRID_SIZE / 2);
    this.snake = [
      { x: midX, y: midY },
      { x: midX, y: midY + 1 },
      { x: midX, y: midY + 2 }
    ];
    
    this.direction = { x: 0, y: -1 }; // Start moving up
    this.nextDirection = { x: 0, y: -1 };
    this.inputQueue = [];
    
    this.foods = [];
    this.obstacles = [];
    this.particles = [];
    this.screenShake = { duration: 0, intensity: 0 };
    
    // Spawn initial elements
    this.spawnFood(FOOD_NORMAL);
    this.generateObstacles();
    
    // Update HUD
    this.updateHUD();
    
    // Resize layout
    this.showScreen('game');
    this.resizeCanvas();
    
    // Reset loops
    this.lastTime = performance.now();
    this.accumulator = 0;
    
    // Trigger main loop
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  // Main Loop logic running at fixed intervals independent of FPS
  gameLoop(currentTime) {
    if (this.state === STATE_GAMEOVER) return;

    requestAnimationFrame((t) => this.gameLoop(t));

    // Handle game paused overlay state
    if (this.state === STATE_PAUSED) {
      this.lastTime = currentTime;
      this.draw(); // Keep rendering screen for overlays
      return;
    }

    // Delta time management
    let dt = currentTime - this.lastTime;
    if (dt > 1000) dt = this.tickInterval; // Cap in case of background tab freeze
    this.lastTime = currentTime;

    this.accumulator += dt;

    // Pulse time variable for food animations
    this.pulseAnimationTime += dt;

    // Handle ticks
    while (this.accumulator >= this.tickInterval) {
      this.tick();
      this.accumulator -= this.tickInterval;
    }

    // Frame interpolation updates (particles, screen shake frame countdown)
    this.updateEffects(dt);
    
    // Draw Frame
    this.draw();
  }

  // Core Game Step Tick (Movement, eating, collisions)
  tick() {
    // Process input buffer
    if (this.inputQueue.length > 0) {
      const nextDir = this.inputQueue.shift();
      // Double check to prevent 180-degree immediate turns
      if (!(nextDir.x === -this.direction.x && nextDir.y === -this.direction.y)) {
        this.direction = nextDir;
      }
    }

    // Tick down timers
    this.updatePowerupTimers();
    this.updateMultiplier(this.tickInterval);

    // Calculate next head coordinate
    const head = this.snake[0];
    let nextHead = {
      x: head.x + this.direction.x,
      y: head.y + this.direction.y
    };

    // Edge Phasing / Pass-through borders under Ghost Powerup or Classic Grid Wall Mode
    if (nextHead.x < 0 || nextHead.x >= GRID_SIZE || nextHead.y < 0 || nextHead.y >= GRID_SIZE) {
      if (this.powerup.type === FOOD_GHOST || this.gameMode === 'classic') {
        // Warp around grid borders
        nextHead.x = (nextHead.x + GRID_SIZE) % GRID_SIZE;
        nextHead.y = (nextHead.y + GRID_SIZE) % GRID_SIZE;
      } else {
        // Collision with walls triggers death
        this.triggerCrash();
        return;
      }
    }

    // Collision check: Self impact (bypassable temporarily with ghost linkage phasing)
    const selfHit = this.checkSnakeCollision(nextHead);
    if (selfHit && this.powerup.type !== FOOD_GHOST) {
      this.triggerCrash();
      return;
    }

    // Collision check: Barrier obstacles (bypassable with ghost linkage phasing)
    const obstacleHit = this.checkObstacleCollision(nextHead);
    if (obstacleHit && this.powerup.type !== FOOD_GHOST) {
      this.triggerCrash();
      return;
    }

    // Shift snake body coordinates forward
    this.snake.unshift(nextHead);

    // Verify if head hit food
    let foodEaten = false;
    for (let i = this.foods.length - 1; i >= 0; i--) {
      const food = this.foods[i];
      if (nextHead.x === food.x && nextHead.y === food.y) {
        this.eatFood(food, i);
        foodEaten = true;
        break;
      }
    }

    // If no food was eaten, strip out the snake tail segment
    if (!foodEaten) {
      this.snake.pop();
    }

    // Play rhythmic background beat matching tick rhythm
    audioManager.playBeat();
  }

  // Particles & screen shake time-decay updater
  updateEffects(dt) {
    // Decay screen shake
    if (this.screenShake.duration > 0) {
      this.screenShake.duration -= dt;
      if (this.screenShake.duration <= 0) {
        this.screenShake.duration = 0;
      }
    }

    // Update floating sparks particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * (dt / 16);
      p.y += p.vy * (dt / 16);
      p.alpha -= p.decay * (dt / 16);
      p.size *= 0.96; // Shrink
      
      if (p.alpha <= 0 || p.size < 0.2) {
        this.particles.splice(i, 1);
      }
    }
  }

  // Timer trackers
  updatePowerupTimers() {
    if (this.powerup.type) {
      this.powerup.timeLeft -= this.tickInterval;
      if (this.powerup.timeLeft <= 0) {
        // Power-up ended
        this.powerup.type = null;
        this.powerup.timeLeft = 0;
        
        // Restore default speeds depending on difficulty selection
        this.recalculateSpeed();
      }
    }
  }

  // Decays combo multiplier over time
  updateMultiplier(elapsed) {
    if (this.multiplier > 1.0) {
      // Golden power-up locks/stops multiplier drain
      if (this.powerup.type !== FOOD_GOLDEN) {
        this.multiplierTimer -= elapsed;
        if (this.multiplierTimer <= 0) {
          this.multiplier = Math.max(1.0, this.multiplier - 0.5);
          this.multiplierTimer = this.multiplierDuration;
        }
      }
    } else {
      this.multiplierTimer = 0;
    }
    this.updateMultiplierUI();
  }

  // Apply visual progress changes on HUD
  updateMultiplierUI() {
    this.hud.multiplier.textContent = `${this.multiplier.toFixed(1)}x`;
    
    // Fill percent bar
    let pct = 0;
    if (this.multiplier > 1.0) {
      if (this.powerup.type === FOOD_GOLDEN) {
        pct = 100; // Lock full when Golden kernel is active
      } else {
        pct = (this.multiplierTimer / this.multiplierDuration) * 100;
      }
    }
    this.hud.multiplierBar.style.width = `${pct}%`;
  }

  // HUD and state updates
  updateHUD() {
    this.hud.score.textContent = this.score.toString().padStart(4, '0');
    this.hud.level.textContent = this.level.toString().padStart(2, '0');
    this.updateMultiplierUI();

    // Power-up indicators
    const bar = this.hud.powerupBar;
    const label = this.hud.powerup;
    if (this.powerup.type) {
      label.textContent = this.powerup.type.toUpperCase();
      label.className = `hud-value powerup-active neon-glow-text`;
      label.style.color = this.powerup.type === FOOD_GOLDEN ? '#ffd700' : '#bd00ff';
      label.style.textShadow = this.powerup.type === FOOD_GOLDEN ? '0 0 8px rgba(255, 215, 0, 0.5)' : '0 0 8px rgba(189, 0, 255, 0.5)';
      
      const pct = (this.powerup.timeLeft / this.powerup.duration) * 100;
      bar.style.width = `${pct}%`;
      bar.style.background = this.powerup.type === FOOD_GOLDEN ? '#ffd700' : '#bd00ff';
      bar.style.boxShadow = this.powerup.type === FOOD_GOLDEN ? '0 0 5px #ffd700' : '0 0 5px #bd00ff';
    } else {
      label.textContent = 'NORMAL';
      label.className = 'hud-value powerup-inactive';
      label.style.color = '';
      label.style.textShadow = '';
      bar.style.width = '0%';
    }
  }

  // Speed math updates as levels progress or powerups activate
  recalculateSpeed() {
    let baseSpeed = 100;
    if (this.difficulty === 'easy') baseSpeed = 140;
    if (this.difficulty === 'hard') baseSpeed = 65;

    // Decrease tick rate (higher speed) as levels go up
    const levelModifier = Math.max(0.65, 1 - (this.level - 1) * 0.04);
    let speed = baseSpeed * levelModifier;

    // Golden Kernel speed hack (hyper drive mode brief duration)
    if (this.powerup.type === FOOD_GOLDEN) {
      speed *= 0.55; // Double speed!
    }

    this.tickInterval = Math.max(40, Math.floor(speed));
  }

  // Crash event
  triggerCrash() {
    audioManager.playCrash();
    
    // Extreme screen shake
    this.screenShake = { duration: 600, intensity: 10 };
    
    // Spawn death visual sparks
    const head = this.snake[0];
    const cellSize = this.canvas.width / (window.devicePixelRatio * GRID_SIZE);
    const px = head.x * cellSize + cellSize / 2;
    const py = head.y * cellSize + cellSize / 2;
    this.spawnParticles(px, py, this.themes[this.activeTheme].primary, 40);

    setTimeout(() => {
      this.showScreen('gameover');
    }, 700);
  }

  // Eat Food Event triggers multipliers, sounds, powerups
  eatFood(food, foodIndex) {
    this.foods.splice(foodIndex, 1);

    // Audio SFX
    if (food.type === FOOD_NORMAL) {
      audioManager.playEat();
    } else {
      audioManager.playPowerup();
    }

    // Score addition: base score * multiplier
    let baseScore = 1;
    if (food.type === FOOD_GOLDEN) baseScore = 5;
    
    const addedScore = Math.floor(baseScore * this.multiplier);
    this.score += addedScore;
    
    // Multiplier updates
    if (this.multiplier < 4.0) {
      this.multiplier += 0.5;
    }
    this.multiplierTimer = this.multiplierDuration;

    // Power-up triggers
    if (food.type === FOOD_GOLDEN) {
      this.powerup = {
        type: FOOD_GOLDEN,
        timeLeft: 6000, // 6s duration
        duration: 6000
      };
      this.recalculateSpeed();
    } else if (food.type === FOOD_GHOST) {
      this.powerup = {
        type: FOOD_GHOST,
        timeLeft: 7000, // 7s duration
        duration: 7000
      };
      this.recalculateSpeed();
    }

    // Impact feedback spark particles
    const cellSize = this.canvas.width / (window.devicePixelRatio * GRID_SIZE);
    const px = food.x * cellSize + cellSize / 2;
    const py = food.y * cellSize + cellSize / 2;
    let particleColor = this.themes[this.activeTheme].primary;
    if (food.type === FOOD_GOLDEN) particleColor = '#ffd700';
    if (food.type === FOOD_GHOST) particleColor = '#bd00ff';
    this.spawnParticles(px, py, particleColor, 15);

    // Low screen shake for impact kick
    this.screenShake = { duration: 150, intensity: 3 };

    // Level progression check (every 10 points levels up)
    const prevLevel = this.level;
    this.level = Math.floor(this.score / 10) + 1;
    if (this.level > prevLevel) {
      this.recalculateSpeed();
      this.generateObstacles(); // Regenerate obstacles dynamically on level up
    }

    // Spawn replacement food nodes
    this.spawnFood(FOOD_NORMAL);

    // Spawn special foods randomly based on rates
    const roll = Math.random();
    if (roll < 0.10) {
      this.spawnFood(FOOD_GOLDEN);
    } else if (roll < 0.18) {
      this.spawnFood(FOOD_GHOST);
    }

    // Force HUD paint
    this.updateHUD();
  }

  // Particle Emitter
  spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 2;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 3.5 + 1.5,
        color: color,
        alpha: 1.0,
        decay: Math.random() * 0.03 + 0.015
      });
    }
  }

  // Dynamic Food Spawner with grid safety checks
  spawnFood(type) {
    let attempts = 0;
    let foodPos = null;

    // Cycle placement checks to prevent overlaps
    while (attempts < 100) {
      const x = Math.floor(Math.random() * GRID_SIZE);
      const y = Math.floor(Math.random() * GRID_SIZE);
      
      const onSnake = this.snake.some(segment => segment.x === x && segment.y === y);
      const onObstacle = this.obstacles.some(ob => ob.x === x && ob.y === y);
      const onFood = this.foods.some(food => food.x === x && food.y === y);

      if (!onSnake && !onObstacle && !onFood) {
        foodPos = { x, y };
        break;
      }
      attempts++;
    }

    // Safe fallbacks if grid is full
    if (!foodPos) {
      return;
    }

    this.foods.push({
      x: foodPos.x,
      y: foodPos.y,
      type: type,
      pulseSpeed: type === FOOD_GOLDEN ? 0.015 : type === FOOD_GHOST ? 0.009 : 0.005
    });
  }

  // Obstacle layouts based on sector depths
  generateObstacles() {
    this.obstacles = [];
    if (this.gameMode !== 'obstacles') return;

    const currentLevel = this.level;
    const mid = Math.floor(GRID_SIZE / 2);
    
    // Add blocks safely avoiding the immediate start coordinates in middle of grid
    // Level 1: Corner blocks
    if (currentLevel >= 1) {
      this.addObstacleBlock(2, 2);
      this.addObstacleBlock(3, 2);
      this.addObstacleBlock(2, 3);
      
      this.addObstacleBlock(GRID_SIZE - 3, 2);
      this.addObstacleBlock(GRID_SIZE - 4, 2);
      this.addObstacleBlock(GRID_SIZE - 3, 3);
      
      this.addObstacleBlock(2, GRID_SIZE - 3);
      this.addObstacleBlock(3, GRID_SIZE - 3);
      this.addObstacleBlock(2, GRID_SIZE - 4);
      
      this.addObstacleBlock(GRID_SIZE - 3, GRID_SIZE - 3);
      this.addObstacleBlock(GRID_SIZE - 4, GRID_SIZE - 3);
      this.addObstacleBlock(GRID_SIZE - 3, GRID_SIZE - 4);
    }
    
    // Level 2: Center wall additions
    if (currentLevel >= 2) {
      this.addObstacleBlock(5, mid);
      this.addObstacleBlock(6, mid);
      this.addObstacleBlock(GRID_SIZE - 7, mid);
      this.addObstacleBlock(GRID_SIZE - 6, mid);
    }

    // Level 3+: Vertical inner grids
    if (currentLevel >= 3) {
      this.addObstacleBlock(mid, 5);
      this.addObstacleBlock(mid, 6);
      this.addObstacleBlock(mid, GRID_SIZE - 7);
      this.addObstacleBlock(mid, GRID_SIZE - 6);
    }
  }

  // Safe blocker layout mapper
  addObstacleBlock(x, y) {
    // Verify it doesn't overlap immediate spawn sector
    const midX = Math.floor(GRID_SIZE / 2);
    const inStartZone = Math.abs(x - midX) < 3 && y > midX - 3;
    if (!inStartZone) {
      this.obstacles.push({ x, y });
    }
  }

  // Collisions helpers
  checkSnakeCollision(pos) {
    // Index starts at 1 to allow head to overlapping tails when sliding
    for (let i = 1; i < this.snake.length; i++) {
      if (this.snake[i].x === pos.x && this.snake[i].y === pos.y) {
        return true;
      }
    }
    return false;
  }

  checkObstacleCollision(pos) {
    return this.obstacles.some(ob => ob.x === pos.x && ob.y === pos.y);
  }

  // Keyboard Controller
  handleKeyDown(e) {
    const key = e.key.toUpperCase();
    
    // Toggle system pause state with SPACEBAR
    if (key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      if (this.state === STATE_PLAYING) {
        this.state = STATE_PAUSED;
        this.overlays.pause.classList.remove('hidden');
      } else if (this.state === STATE_PAUSED) {
        this.state = STATE_PLAYING;
        this.overlays.pause.classList.add('hidden');
      }
      return;
    }

    if (this.state !== STATE_PLAYING) return;

    let targetDir = null;
    if (key === 'W' || e.key === 'ArrowUp') {
      targetDir = { x: 0, y: -1 };
    } else if (key === 'S' || e.key === 'ArrowDown') {
      targetDir = { x: 0, y: 1 };
    } else if (key === 'A' || e.key === 'ArrowLeft') {
      targetDir = { x: -1, y: 0 };
    } else if (key === 'D' || e.key === 'ArrowRight') {
      targetDir = { x: 1, y: 0 };
    }

    if (targetDir) {
      e.preventDefault();
      
      // Keystroke Buffer: limit queues to 2 moves to avoid spam inputs
      if (this.inputQueue.length < 2) {
        const lastQueued = this.inputQueue[this.inputQueue.length - 1] || this.direction;
        // Verify move is not immediate reverse path
        if (!(targetDir.x === -lastQueued.x && targetDir.y === -lastQueued.y)) {
          this.inputQueue.push(targetDir);
        }
      }
    }
  }

  // Mobile Controls Overlay Interface
  initTouchControls() {
    const setupBtn = (id, dir) => {
      const btn = document.getElementById(id);
      if (btn) {
        // Handle touch inputs cleanly
        btn.addEventListener('touchstart', (e) => {
          e.preventDefault();
          this.queueDirection(dir);
        }, { passive: false });
        // Mouse click support for simulator tests
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault();
          this.queueDirection(dir);
        });
      }
    };

    setupBtn('btn-up', { x: 0, y: -1 });
    setupBtn('btn-down', { x: 0, y: 1 });
    setupBtn('btn-left', { x: -1, y: 0 });
    setupBtn('btn-right', { x: 1, y: 0 });

    const btnPause = document.getElementById('btn-pause');
    if (btnPause) {
      const toggle = (e) => {
        e.preventDefault();
        if (this.state === STATE_PLAYING) {
          this.state = STATE_PAUSED;
          this.overlays.pause.classList.remove('hidden');
        } else if (this.state === STATE_PAUSED) {
          this.state = STATE_PLAYING;
          this.overlays.pause.classList.add('hidden');
        }
      };
      btnPause.addEventListener('touchstart', toggle, { passive: false });
      btnPause.addEventListener('mousedown', toggle);
    }

    // Tap to resume overlay functionality
    this.overlays.pause.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.state = STATE_PLAYING;
      this.overlays.pause.classList.add('hidden');
    }, { passive: false });
    
    this.overlays.pause.addEventListener('mousedown', () => {
      this.state = STATE_PLAYING;
      this.overlays.pause.classList.add('hidden');
    });

    // Touch Swipe Gestures logic directly on canvas
    let touchStartX = 0;
    let touchStartY = 0;

    this.canvas.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    this.canvas.addEventListener('touchend', (e) => {
      if (this.state !== STATE_PLAYING) return;
      
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;

      const dx = touchEndX - touchStartX;
      const dy = touchEndY - touchStartY;

      // Minimum swipe distance threshold (30px)
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) {
        if (Math.abs(dx) > Math.abs(dy)) {
          // Horizontal swipes
          this.queueDirection({ x: dx > 0 ? 1 : -1, y: 0 });
        } else {
          // Vertical swipes
          this.queueDirection({ x: dy > 0 ? 1 : -1, y: 0 });
        }
      }
    }, { passive: true });
  }

  // Queues directional updates
  queueDirection(dir) {
    if (this.inputQueue.length < 2) {
      const lastQueued = this.inputQueue[this.inputQueue.length - 1] || this.direction;
      if (!(dir.x === -lastQueued.x && dir.y === -lastQueued.y)) {
        this.inputQueue.push(dir);
      }
    }
  }

  // ==========================================================================
  // CANVAS DRAWING ENGINE (NEON AESTHETICS)
  // ==========================================================================
  draw() {
    const width = this.canvas.width / window.devicePixelRatio;
    const height = this.canvas.height / window.devicePixelRatio;
    const cellSize = width / GRID_SIZE;

    this.ctx.save();

    // Handle screen shake displacement shifts
    if (this.screenShake.duration > 0) {
      const shakeX = (Math.random() * 2 - 1) * this.screenShake.intensity;
      const shakeY = (Math.random() * 2 - 1) * this.screenShake.intensity;
      this.ctx.translate(shakeX, shakeY);
    }

    this.ctx.clearRect(0, 0, width, height);

    // Draw grid mesh overlay background
    this.drawGridMesh(width, height, cellSize);

    // Draw Obstacles (Cyber Walls)
    this.drawObstacles(cellSize);

    // Draw Foods (Glow spheres)
    this.drawFoods(cellSize);

    // Draw Snake body and head details
    this.drawSnake(cellSize);

    // Draw Sparks Particles effects
    this.drawParticles();

    this.ctx.restore();
  }

  // Visual helper drawing base cell layout
  drawGridMesh(w, h, cellSize) {
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    
    // Draw columns
    for (let c = 0; c <= GRID_SIZE; c++) {
      this.ctx.moveTo(c * cellSize, 0);
      this.ctx.lineTo(c * cellSize, h);
    }
    
    // Draw rows
    for (let r = 0; r <= GRID_SIZE; r++) {
      this.ctx.moveTo(0, r * cellSize);
      this.ctx.lineTo(w, r * cellSize);
    }
    this.ctx.stroke();

    // Ambient glow effect on grid boundary lines
    this.ctx.strokeStyle = this.themes[this.activeTheme].grid;
    this.ctx.lineWidth = 1.5;
    this.ctx.strokeRect(0, 0, w, h);
  }

  // Neon glowing obstacle wall renders
  drawObstacles(cellSize) {
    this.ctx.save();
    this.ctx.shadowBlur = 8;
    this.ctx.shadowColor = this.themes[this.activeTheme].primary;
    this.ctx.fillStyle = '#1a0510'; // Deep core
    
    this.obstacles.forEach(ob => {
      const px = ob.x * cellSize + 2;
      const py = ob.y * cellSize + 2;
      const size = cellSize - 4;

      // Draw obstacle block
      this.ctx.strokeStyle = this.themes[this.activeTheme].primary;
      this.ctx.lineWidth = 2;
      this.ctx.fillRect(px, py, size, size);
      this.ctx.strokeRect(px, py, size, size);

      // Warning hazard lines cross mark inside obstacle
      this.ctx.beginPath();
      this.ctx.lineWidth = 1;
      this.ctx.moveTo(px, py);
      this.ctx.lineTo(px + size, py + size);
      this.ctx.moveTo(px + size, py);
      this.ctx.lineTo(px, py + size);
      this.ctx.stroke();
    });

    this.ctx.restore();
  }

  // Drawing food items with glow sweeps and pulse scales
  drawFoods(cellSize) {
    this.foods.forEach(food => {
      this.ctx.save();

      // Oscillating scale pulse calculations
      const pulse = Math.sin(this.pulseAnimationTime * food.pulseSpeed) * 0.15 + 0.9;
      const size = (cellSize / 2) * pulse * 0.7;
      const cx = food.x * cellSize + cellSize / 2;
      const cy = food.y * cellSize + cellSize / 2;

      // Assign glows and colors
      let glowColor = this.themes[this.activeTheme].primary;
      let coreColor = '#ffffff';
      let strokeColor = this.themes[this.activeTheme].primary;

      if (food.type === FOOD_GOLDEN) {
        glowColor = '#ffd700';
        coreColor = '#fffbe0';
        strokeColor = '#ffd700';
      } else if (food.type === FOOD_GHOST) {
        glowColor = '#bd00ff';
        coreColor = '#fdf0ff';
        strokeColor = '#bd00ff';
      }

      this.ctx.shadowBlur = 12;
      this.ctx.shadowColor = glowColor;
      
      // Draw outer glowing halo
      this.ctx.fillStyle = strokeColor;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, size + 2, 0, Math.PI * 2);
      this.ctx.fill();

      // Draw center core
      this.ctx.fillStyle = coreColor;
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.restore();
    });
  }

  // Drawing snake gradient trails and gaze eyes
  drawSnake(cellSize) {
    if (this.snake.length === 0) return;

    this.ctx.save();

    // Shadow configuration based on Active Powerups or default theme colors
    let glowColor = this.themes[this.activeTheme].secondary;
    if (this.powerup.type === FOOD_GOLDEN) glowColor = '#ffd700';
    if (this.powerup.type === FOOD_GHOST) glowColor = '#bd00ff';

    this.ctx.shadowBlur = 10;
    this.ctx.shadowColor = glowColor;

    // Draw segments tail-first to layer head above body cleanly
    for (let i = this.snake.length - 1; i >= 0; i--) {
      const segment = this.snake[i];
      const cx = segment.x * cellSize + cellSize / 2;
      const cy = segment.y * cellSize + cellSize / 2;
      
      // Tail shrinking scales
      const shrinkRatio = 1 - (i / this.snake.length) * 0.5;
      const radius = (cellSize / 2) * shrinkRatio * 0.85;

      // Make Ghost Link phasing semitransparent visually
      if (this.powerup.type === FOOD_GHOST) {
        this.ctx.globalAlpha = 0.5 + (0.5 * shrinkRatio);
      } else {
        this.ctx.globalAlpha = 1.0;
      }

      // Dynamic color gradient interpolation head-to-tail
      let color;
      if (this.powerup.type === FOOD_GOLDEN) {
        color = `hsl(48, 100%, ${Math.floor(50 + shrinkRatio * 20)}%)`; // Golden shades
      } else if (this.powerup.type === FOOD_GHOST) {
        color = `hsl(285, 100%, ${Math.floor(50 + shrinkRatio * 20)}%)`; // Purple shades
      } else {
        // Blend from theme primary (head) to secondary (tail)
        const primaryRGB = this.hexToRgb(this.themes[this.activeTheme].primary);
        const secondaryRGB = this.hexToRgb(this.themes[this.activeTheme].secondary);
        
        const r = Math.floor(this.lerp(secondaryRGB.r, primaryRGB.r, shrinkRatio));
        const g = Math.floor(this.lerp(secondaryRGB.g, primaryRGB.g, shrinkRatio));
        const b = Math.floor(this.lerp(secondaryRGB.b, primaryRGB.b, shrinkRatio));
        
        color = `rgb(${r}, ${g}, ${b})`;
      }

      this.ctx.fillStyle = color;
      this.ctx.beginPath();
      
      // Draw rounded segment blocks
      if (i === 0) {
        // Head segment (full circle)
        this.ctx.arc(cx, cy, radius * 1.05, 0, Math.PI * 2);
      } else {
        // Body joints (slightly smaller circle)
        this.ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      }
      this.ctx.fill();

      // Eye details on head (draw specifically on head node)
      if (i === 0) {
        this.drawSnakeEyes(cx, cy, radius, cellSize);
      }
    }

    this.ctx.restore();
    this.ctx.globalAlpha = 1.0;
  }

  // Draw two gaze eyes focusing in current vector motion
  drawSnakeEyes(cx, cy, radius, cellSize) {
    this.ctx.fillStyle = '#ffffff';
    this.ctx.shadowBlur = 0; // Disable shadow glow specifically on pupils
    
    // Locate eye offsets relative to moving vector heading
    const eyeSpacing = radius * 0.45;
    const eyeForward = radius * 0.35;
    const eyeSize = radius * 0.22;

    // Normal to movement vector logic for right/left eye positioning offsets
    const nx = -this.direction.y;
    const ny = this.direction.x;

    const drawSingleEye = (dirSign) => {
      const ex = cx + (this.direction.x * eyeForward) + (nx * eyeSpacing * dirSign);
      const ey = cy + (this.direction.y * eyeForward) + (ny * eyeSpacing * dirSign);
      
      // Draw eyeball
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, eyeSize, 0, Math.PI * 2);
      this.ctx.fill();

      // Draw pupil
      this.ctx.fillStyle = '#000000';
      this.ctx.beginPath();
      this.ctx.arc(ex + (this.direction.x * eyeSize * 0.3), ey + (this.direction.y * eyeSize * 0.3), eyeSize * 0.5, 0, Math.PI * 2);
      this.ctx.fill();
    };

    drawSingleEye(1);  // Right side eye
    drawSingleEye(-1); // Left side eye
  }

  // Render floating sparks particles
  drawParticles() {
    this.particles.forEach(p => {
      this.ctx.save();
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.shadowBlur = 6;
      this.ctx.shadowColor = p.color;
      
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    });
    this.ctx.globalAlpha = 1.0;
  }

  // Math interpolator helper
  lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
  }

  // Conversion helper: hex to RGB objects
  hexToRgb(hex) {
    // Expand shorthand form (e.g. "03F") to full form (e.g. "0033FF")
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);

    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
  }
}

// Start Engine Instantiation
window.addEventListener('DOMContentLoaded', () => {
  window.gameEngine = new Game();
});
