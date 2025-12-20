import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { ScoreManager } from '../utils/ScoreManager.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init(data) {
    this.playerName = data.playerName || 'AAA';
    this.playerEmail = data.playerEmail || null;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Initialize game state
    this.score = 0;
    this.lives = CONFIG.PLAYER.LIVES;
    this.multiplier = 1.0;
    this.comboCount = 0;
    this.bestCombo = 0;
    this.currentPhase = 0;
    this.gameTime = 0;
    this.isInvulnerable = false;
    this.hasShield = false;
    this.speedBoostActive = false;
    this.comboLockActive = false;
    this.survivalBonusIndex = 0;

    // Start game in ScoreManager
    ScoreManager.startGame(this.playerName, this.playerEmail);

    // Create starfield background
    this.createStarfield();

    // Create player
    this.createPlayer();

    // Create groups
    this.bullets = this.physics.add.group({
      defaultKey: 'bullet',
      maxSize: 50,
    });

    this.asteroids = this.physics.add.group();
    this.powerups = this.physics.add.group();

    // Create UI
    this.createUI();

    // Set up collisions
    this.physics.add.overlap(
      this.bullets,
      this.asteroids,
      this.hitAsteroid,
      null,
      this
    );

    this.physics.add.overlap(
      this.player,
      this.asteroids,
      this.playerHit,
      null,
      this
    );

    this.physics.add.overlap(
      this.player,
      this.powerups,
      this.collectPowerup,
      null,
      this
    );

    // Input handling
    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.SPACE
    );

    // Fire rate control
    this.lastFired = 0;

    // Spawn timer
    this.spawnTimer = this.time.addEvent({
      delay: CONFIG.PHASES[0].spawnRate,
      callback: this.spawnAsteroid,
      callbackScope: this,
      loop: true,
    });

    // Game timer
    this.gameTimer = this.time.addEvent({
      delay: 1000,
      callback: this.updateGameTime,
      callbackScope: this,
      loop: true,
    });

    // Particle emitter for explosions
    this.particles = this.add.particles(0, 0, 'particle', {
      speed: { min: 50, max: 200 },
      scale: { start: 1, end: 0 },
      lifespan: 500,
      blendMode: 'ADD',
      emitting: false,
    });

    // Create glow effect for player
    this.playerGlow = this.add.graphics();
    this.updatePlayerGlow();
  }

  createStarfield() {
    const { width, height } = this.cameras.main;
    const graphics = this.add.graphics();

    for (let i = 0; i < 150; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height);
      const alpha = Phaser.Math.FloatBetween(0.2, 0.8);
      const size = Phaser.Math.Between(1, 2);

      graphics.fillStyle(0xffffff, alpha);
      graphics.fillCircle(x, y, size);
    }
  }

  createPlayer() {
    const { width, height } = this.cameras.main;

    this.player = this.physics.add.image(width / 2, height / 2, 'player');
    this.player.setOrigin(0.5);
    this.player.setCollideWorldBounds(true);
    this.player.setDrag(100);
    this.player.setMaxVelocity(300);
    this.player.setTint(CONFIG.COLORS.PLAYER);
  }

  createUI() {
    const { width } = this.cameras.main;

    // Score display
    this.scoreText = this.add
      .text(20, 20, 'SCORE: 0', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '20px',
        fill: '#00FF00',
      })
      .setScrollFactor(0)
      .setDepth(100);

    // Multiplier display
    this.multiplierText = this.add
      .text(20, 50, 'x1.0', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '16px',
        fill: '#FFD700',
      })
      .setScrollFactor(0)
      .setDepth(100);

    // Combo display
    this.comboText = this.add
      .text(20, 75, '', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: '#FF6600',
      })
      .setScrollFactor(0)
      .setDepth(100);

    // Lives display
    this.livesContainer = this.add.container(width - 120, 25).setDepth(100);
    this.updateLivesDisplay();

    // Timer display
    this.timerText = this.add
      .text(width / 2, 20, '0:00', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '18px',
        fill: '#00FFFF',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(100);

    // Phase display
    this.phaseText = this.add
      .text(width / 2, 50, 'PHASE: EASY', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '12px',
        fill: '#666666',
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(100);

    // Player name display
    this.add
      .text(width - 20, 60, this.playerName, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: '#FFFFFF',
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(100);

    // Power-up indicators
    this.powerupIndicators = this.add.container(20, 110).setDepth(100);
  }

  updateLivesDisplay() {
    this.livesContainer.removeAll(true);

    for (let i = 0; i < this.lives; i++) {
      const heart = this.add.image(i * 35, 0, 'heart').setScale(0.8);
      this.livesContainer.add(heart);
    }
  }

  update(time, delta) {
    if (!this.player || !this.player.active) return;

    // Player rotation
    const rotationSpeed = CONFIG.PLAYER.ROTATION_SPEED;
    if (this.cursors.left.isDown) {
      this.player.angle -= (rotationSpeed * delta) / 1000;
    } else if (this.cursors.right.isDown) {
      this.player.angle += (rotationSpeed * delta) / 1000;
    }

    // Player movement (thrust forward)
    if (this.cursors.up.isDown) {
      const speed = this.speedBoostActive ? 400 : 200;
      this.physics.velocityFromAngle(
        this.player.angle - 90,
        speed,
        this.player.body.acceleration
      );
    } else {
      this.player.body.acceleration.set(0);
    }

    // Firing
    if (this.spaceKey.isDown && time > this.lastFired + CONFIG.PLAYER.FIRE_RATE) {
      this.fireBullet();
      this.lastFired = time;
    }

    // Update glow position
    this.updatePlayerGlow();

    // Wrap bullets around screen
    this.bullets.children.iterate((bullet) => {
      if (bullet && bullet.active) {
        this.wrapObject(bullet);
      }
    });

    // Update asteroids
    this.asteroids.children.iterate((asteroid) => {
      if (asteroid && asteroid.active) {
        this.wrapObject(asteroid);
        asteroid.angle += asteroid.getData('rotationSpeed') * delta / 1000;
      }
    });

    // Update powerups
    this.powerups.children.iterate((powerup) => {
      if (powerup && powerup.active) {
        this.wrapObject(powerup);
        powerup.angle += 50 * delta / 1000;
      }
    });
  }

  wrapObject(obj) {
    const { width, height } = this.cameras.main;
    const padding = 50;

    if (obj.x < -padding) obj.x = width + padding;
    if (obj.x > width + padding) obj.x = -padding;
    if (obj.y < -padding) obj.y = height + padding;
    if (obj.y > height + padding) obj.y = -padding;
  }

  updatePlayerGlow() {
    if (!this.player) return;

    this.playerGlow.clear();

    if (this.isInvulnerable) {
      this.playerGlow.fillStyle(0xffffff, 0.3);
      this.playerGlow.fillCircle(this.player.x, this.player.y, 40);
    } else if (this.hasShield) {
      this.playerGlow.fillStyle(CONFIG.COLORS.POWERUP_SHIELD, 0.3);
      this.playerGlow.fillCircle(this.player.x, this.player.y, 45);
    }
  }

  fireBullet() {
    const bullet = this.bullets.get(this.player.x, this.player.y, 'bullet');
    if (!bullet) return;

    bullet.setActive(true);
    bullet.setVisible(true);
    bullet.setTint(CONFIG.COLORS.PLAYER);

    const angle = Phaser.Math.DegToRad(this.player.angle - 90);
    bullet.setVelocity(
      Math.cos(angle) * CONFIG.PLAYER.BULLET_SPEED,
      Math.sin(angle) * CONFIG.PLAYER.BULLET_SPEED
    );

    // Auto-destroy bullet after 2 seconds
    this.time.delayedCall(2000, () => {
      if (bullet.active) {
        bullet.setActive(false);
        bullet.setVisible(false);
      }
    });
  }

  spawnAsteroid() {
    const { width, height } = this.cameras.main;

    // Determine size based on phase
    const phase = CONFIG.PHASES[this.currentPhase];
    const sizes = Object.keys(CONFIG.ASTEROIDS.SIZES);
    const size = Phaser.Math.RND.pick(sizes);
    const sizeConfig = CONFIG.ASTEROIDS.SIZES[size];

    // Spawn from edge
    const edge = Phaser.Math.Between(0, 3);
    let x, y;

    switch (edge) {
      case 0: // Top
        x = Phaser.Math.Between(0, width);
        y = -50;
        break;
      case 1: // Right
        x = width + 50;
        y = Phaser.Math.Between(0, height);
        break;
      case 2: // Bottom
        x = Phaser.Math.Between(0, width);
        y = height + 50;
        break;
      case 3: // Left
        x = -50;
        y = Phaser.Math.Between(0, height);
        break;
    }

    const textureKey = `asteroid_${size.toLowerCase()}`;
    const asteroid = this.asteroids.create(x, y, textureKey);

    if (!asteroid) return;

    asteroid.setTint(CONFIG.COLORS.ASTEROID);
    asteroid.setData('size', size);
    asteroid.setData('points', sizeConfig.points);
    asteroid.setData('rotationSpeed', Phaser.Math.FloatBetween(-100, 100));

    // Calculate velocity toward center with randomness
    const centerX = width / 2 + Phaser.Math.Between(-200, 200);
    const centerY = height / 2 + Phaser.Math.Between(-200, 200);
    const angle = Phaser.Math.Angle.Between(x, y, centerX, centerY);

    const speed =
      CONFIG.ASTEROIDS.INITIAL_SPEED *
      phase.speedMultiplier *
      sizeConfig.speed;

    asteroid.setVelocity(
      Math.cos(angle) * speed,
      Math.sin(angle) * speed
    );

    // Random chance to spawn powerup
    if (Math.random() < CONFIG.POWERUPS.SPAWN_CHANCE) {
      this.spawnPowerup();
    }
  }

  spawnPowerup() {
    const { width, height } = this.cameras.main;

    const types = Object.keys(CONFIG.POWERUPS.TYPES);
    const type = Phaser.Math.RND.pick(types);
    const config = CONFIG.POWERUPS.TYPES[type];

    const x = Phaser.Math.Between(100, width - 100);
    const y = Phaser.Math.Between(100, height - 100);

    const textureKey = `powerup_${type.toLowerCase()}`;
    const powerup = this.powerups.create(x, y, textureKey);

    if (!powerup) return;

    powerup.setData('type', type);
    powerup.setData('points', config.points);
    powerup.setData('duration', config.duration);

    // Float effect
    this.tweens.add({
      targets: powerup,
      y: y - 10,
      duration: 1000,
      yoyo: true,
      repeat: -1,
    });

    // Auto-destroy after 10 seconds
    this.time.delayedCall(10000, () => {
      if (powerup.active) {
        powerup.destroy();
      }
    });
  }

  hitAsteroid(bullet, asteroid) {
    // Destroy bullet
    bullet.setActive(false);
    bullet.setVisible(false);

    // Get points
    const points = asteroid.getData('points');
    const size = asteroid.getData('size');

    // Explosion effect
    this.particles.setPosition(asteroid.x, asteroid.y);
    this.particles.setParticleTint(CONFIG.COLORS.ASTEROID);
    this.particles.explode(10);

    // Update combo
    if (!this.comboLockActive) {
      this.comboCount++;
    }

    if (this.comboCount > this.bestCombo) {
      this.bestCombo = this.comboCount;
    }

    // Calculate multiplier
    this.updateMultiplier();

    // Add score
    const scoreGain = Math.floor(points * this.multiplier);
    this.score += scoreGain;
    this.updateScoreDisplay();

    // Update ScoreManager
    ScoreManager.updateScore(scoreGain, this.comboCount);
    ScoreManager.addAsteroidDestroyed();

    // Show floating score
    this.showFloatingScore(asteroid.x, asteroid.y, `+${scoreGain}`);

    // Split large/medium asteroids
    if (size === 'LARGE') {
      this.splitAsteroid(asteroid, 'MEDIUM');
    } else if (size === 'MEDIUM') {
      this.splitAsteroid(asteroid, 'SMALL');
    }

    // Destroy asteroid
    asteroid.destroy();
  }

  splitAsteroid(parent, newSize) {
    const sizeConfig = CONFIG.ASTEROIDS.SIZES[newSize];
    const textureKey = `asteroid_${newSize.toLowerCase()}`;

    for (let i = 0; i < 2; i++) {
      const asteroid = this.asteroids.create(
        parent.x + Phaser.Math.Between(-20, 20),
        parent.y + Phaser.Math.Between(-20, 20),
        textureKey
      );

      if (!asteroid) continue;

      asteroid.setTint(CONFIG.COLORS.ASTEROID);
      asteroid.setData('size', newSize);
      asteroid.setData('points', sizeConfig.points);
      asteroid.setData('rotationSpeed', Phaser.Math.FloatBetween(-100, 100));

      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed =
        CONFIG.ASTEROIDS.INITIAL_SPEED *
        CONFIG.PHASES[this.currentPhase].speedMultiplier *
        sizeConfig.speed *
        1.5;

      asteroid.setVelocity(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed
      );
    }
  }

  playerHit(player, asteroid) {
    if (this.isInvulnerable) return;

    // Check for shield
    if (this.hasShield) {
      this.hasShield = false;
      this.showFloatingScore(player.x, player.y, 'SHIELD!', '#0088FF');
      asteroid.destroy();
      this.updatePowerupIndicators();
      return;
    }

    // Reset combo
    if (!this.comboLockActive) {
      this.comboCount = 0;
      this.updateMultiplier();
    }

    // Lose life
    this.lives--;
    this.updateLivesDisplay();

    // Explosion at player
    this.particles.setPosition(player.x, player.y);
    this.particles.setParticleTint(CONFIG.COLORS.DANGER);
    this.particles.explode(20);

    // Screen shake
    this.cameras.main.shake(200, 0.01);

    // Destroy asteroid
    asteroid.destroy();

    if (this.lives <= 0) {
      this.gameOver();
    } else {
      // Invulnerability period
      this.isInvulnerable = true;
      this.player.setAlpha(0.5);

      this.tweens.add({
        targets: this.player,
        alpha: { from: 0.3, to: 0.8 },
        duration: 100,
        yoyo: true,
        repeat: CONFIG.PLAYER.INVULNERABLE_TIME / 200,
      });

      this.time.delayedCall(CONFIG.PLAYER.INVULNERABLE_TIME, () => {
        this.isInvulnerable = false;
        this.player.setAlpha(1);
      });
    }
  }

  collectPowerup(player, powerup) {
    const type = powerup.getData('type');
    const points = powerup.getData('points');
    const duration = powerup.getData('duration');

    // Add points
    this.score += points;
    this.updateScoreDisplay();
    ScoreManager.updateScore(points);
    ScoreManager.addPowerupCollected();

    // Apply effect
    switch (type) {
      case 'SHIELD':
        this.hasShield = true;
        this.showFloatingScore(player.x, player.y, 'SHIELD!', '#0088FF');
        break;

      case 'SPEED':
        this.speedBoostActive = true;
        this.showFloatingScore(player.x, player.y, 'SPEED!', '#FF0044');
        this.time.delayedCall(duration, () => {
          this.speedBoostActive = false;
          this.updatePowerupIndicators();
        });
        break;

      case 'DIAMOND':
        this.showFloatingScore(player.x, player.y, '+500!', '#FFAA00');
        break;

      case 'COMBO_LOCK':
        this.comboLockActive = true;
        this.showFloatingScore(player.x, player.y, 'COMBO LOCK!', '#FFD700');
        this.time.delayedCall(duration, () => {
          this.comboLockActive = false;
          this.updatePowerupIndicators();
        });
        break;
    }

    this.updatePowerupIndicators();
    powerup.destroy();
  }

  updatePowerupIndicators() {
    this.powerupIndicators.removeAll(true);
    let y = 0;

    if (this.hasShield) {
      const text = this.add.text(0, y, 'SHIELD', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        fill: '#0088FF',
      });
      this.powerupIndicators.add(text);
      y += 15;
    }

    if (this.speedBoostActive) {
      const text = this.add.text(0, y, 'SPEED', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        fill: '#FF0044',
      });
      this.powerupIndicators.add(text);
      y += 15;
    }

    if (this.comboLockActive) {
      const text = this.add.text(0, y, 'COMBO LOCK', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        fill: '#FFD700',
      });
      this.powerupIndicators.add(text);
    }
  }

  updateMultiplier() {
    const thresholds = CONFIG.SCORING.MULTIPLIER_THRESHOLDS;
    let newMultiplier = 1.0;

    for (const threshold of thresholds) {
      if (this.comboCount >= threshold.hits) {
        newMultiplier = threshold.multiplier;
      }
    }

    this.multiplier = newMultiplier;
    this.multiplierText.setText(`x${this.multiplier.toFixed(1)}`);

    // Color based on multiplier
    if (this.multiplier >= 5) {
      this.multiplierText.setStyle({ fill: '#FF0000' });
    } else if (this.multiplier >= 3) {
      this.multiplierText.setStyle({ fill: '#FF6600' });
    } else if (this.multiplier >= 2) {
      this.multiplierText.setStyle({ fill: '#FFD700' });
    } else {
      this.multiplierText.setStyle({ fill: '#FFFFFF' });
    }

    // Update combo text
    if (this.comboCount > 1) {
      this.comboText.setText(`${this.comboCount} HIT COMBO!`);
    } else {
      this.comboText.setText('');
    }

    ScoreManager.updateMultiplier(this.multiplier);
  }

  updateScoreDisplay() {
    this.scoreText.setText(`SCORE: ${this.score.toLocaleString()}`);
  }

  showFloatingScore(x, y, text, color = '#00FF00') {
    const floatText = this.add.text(x, y, text, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '14px',
      fill: color,
    });
    floatText.setOrigin(0.5);
    floatText.setDepth(200);

    this.tweens.add({
      targets: floatText,
      y: y - 50,
      alpha: 0,
      duration: 1000,
      onComplete: () => floatText.destroy(),
    });
  }

  updateGameTime() {
    this.gameTime++;

    // Update timer display
    const minutes = Math.floor(this.gameTime / 60);
    const seconds = this.gameTime % 60;
    this.timerText.setText(
      `${minutes}:${seconds.toString().padStart(2, '0')}`
    );

    // Check for phase change
    for (let i = CONFIG.PHASES.length - 1; i >= 0; i--) {
      if (this.gameTime >= CONFIG.PHASES[i].startTime) {
        if (this.currentPhase !== i) {
          this.currentPhase = i;
          this.onPhaseChange(CONFIG.PHASES[i]);
        }
        break;
      }
    }

    // Check for survival bonus
    const bonuses = CONFIG.SCORING.SURVIVAL_BONUSES;
    if (
      this.survivalBonusIndex < bonuses.length &&
      this.gameTime >= bonuses[this.survivalBonusIndex].seconds
    ) {
      const bonus = bonuses[this.survivalBonusIndex].bonus;
      this.score += bonus;
      this.updateScoreDisplay();
      ScoreManager.updateScore(bonus);

      this.showFloatingScore(
        this.cameras.main.width / 2,
        this.cameras.main.height / 2,
        `SURVIVAL BONUS +${bonus}!`,
        '#00FFFF'
      );

      this.survivalBonusIndex++;
    }
  }

  onPhaseChange(phase) {
    // Update spawn rate
    this.spawnTimer.delay = phase.spawnRate;

    // Update phase display
    this.phaseText.setText(`PHASE: ${phase.name}`);

    // Flash phase change
    const phaseAlert = this.add
      .text(
        this.cameras.main.width / 2,
        this.cameras.main.height / 2,
        `${phase.name} MODE`,
        {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '32px',
          fill: '#FF6600',
        }
      )
      .setOrigin(0.5)
      .setDepth(300);

    this.tweens.add({
      targets: phaseAlert,
      scale: { from: 0.5, to: 1.5 },
      alpha: { from: 1, to: 0 },
      duration: 1500,
      onComplete: () => phaseAlert.destroy(),
    });

    ScoreManager.updatePhase(phase.name);
  }

  gameOver() {
    // Stop timers
    this.spawnTimer.remove();
    this.gameTimer.remove();

    // Stop player
    this.player.setActive(false);
    this.player.setVisible(false);

    // End game in ScoreManager
    ScoreManager.endGame();

    // Transition to game over scene
    this.time.delayedCall(1000, () => {
      this.scene.start('GameOverScene', {
        playerName: this.playerName,
        score: this.score,
        time: this.gameTime,
        bestCombo: this.bestCombo,
      });
    });
  }
}
