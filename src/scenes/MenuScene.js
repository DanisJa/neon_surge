import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { ScoreManager } from '../utils/ScoreManager.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
    this.attractMode = false;
    this.idleTimer = null;
    this.demoAsteroids = [];
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background stars
    this.createStarfield();

    // 90s TV style scrolling tickers
    this.createScrollingTickers();

    // Title
    this.titleText = this.add
      .text(width / 2, 120, 'NEON SURGE', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '64px',
        fill: '#FF6600',
        stroke: '#FF8800',
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    // Add glow effect to title
    this.tweens.add({
      targets: this.titleText,
      alpha: { from: 0.8, to: 1 },
      duration: 1500,
      yoyo: true,
      repeat: -1,
    });

    // Subtitle
    this.add
      .text(width / 2, 190, 'CLASSIC ARCADE EXPERIENCE', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: '#00FFFF',
      })
      .setOrigin(0.5);

    // High scores display
    this.createHighScoreDisplay();

    // Press start text
    this.startText = this.add
      .text(width / 2, height - 100, 'PRESS SPACE OR CLICK TO START', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '18px',
        fill: '#00FF00',
      })
      .setOrigin(0.5);

    // Blink effect
    this.tweens.add({
      targets: this.startText,
      alpha: { from: 1, to: 0 },
      duration: 500,
      yoyo: true,
      repeat: -1,
    });

    // Controls info
    this.add
      .text(width / 2, height - 50, 'ARROWS: ROTATE | SPACE: FIRE', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '12px',
        fill: '#666666',
      })
      .setOrigin(0.5);

    // Input handlers
    this.input.keyboard.on('keydown-SPACE', this.startGame, this);
    this.input.on('pointerdown', this.startGame, this);

    // Start idle timer for attract mode
    this.resetIdleTimer();

    // Admin hotkey
    this.input.keyboard.on('keydown-A', (event) => {
      if (event.ctrlKey && event.shiftKey) {
        this.showAdminPanel();
      }
    });

    // Demo asteroids in background
    this.createDemoAsteroids();
  }

  createStarfield() {
    const { width, height } = this.cameras.main;
    const graphics = this.add.graphics();

    for (let i = 0; i < 100; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height);
      const alpha = Phaser.Math.FloatBetween(0.3, 1);
      const size = Phaser.Math.Between(1, 2);

      graphics.fillStyle(0xffffff, alpha);
      graphics.fillCircle(x, y, size);
    }
  }

  createScrollingTickers() {
    const { width, height } = this.cameras.main;
    const tickerText = 'BY STRINTECH \u2022 BY STRINTECH \u2022 BY STRINTECH \u2022 BY STRINTECH \u2022 BY STRINTECH \u2022 BY STRINTECH \u2022 BY STRINTECH \u2022 BY STRINTECH \u2022 ';

    // Top ticker bar background
    this.add.rectangle(width / 2, 15, width, 30, 0x000000, 0.7);

    // Top ticker - scrolling LEFT
    this.topTicker = this.add.text(0, 15, tickerText + tickerText, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      fill: '#FF6600',
    }).setOrigin(0, 0.5);

    // Bottom ticker bar background
    this.add.rectangle(width / 2, height - 15, width, 30, 0x000000, 0.7);

    // Bottom ticker - scrolling RIGHT
    this.bottomTicker = this.add.text(0, height - 15, tickerText + tickerText, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      fill: '#00FFFF',
    }).setOrigin(0, 0.5);
    this.bottomTicker.x = -this.bottomTicker.width / 2;
  }

  async createHighScoreDisplay() {
    const { width, height } = this.cameras.main;
    const scores = await ScoreManager.getTopScores(5);

    // High scores title
    this.add
      .text(width / 2, 260, 'HIGH SCORES', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '20px',
        fill: '#FFD700',
      })
      .setOrigin(0.5);

    // Score list
    const startY = 310;
    const lineHeight = 35;

    if (scores.length === 0) {
      this.add
        .text(width / 2, startY + 50, 'NO SCORES YET', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '14px',
          fill: '#666666',
        })
        .setOrigin(0.5);
    } else {
      scores.forEach((score, index) => {
        const y = startY + index * lineHeight;
        const rankColors = ['#FFD700', '#C0C0C0', '#CD7F32', '#00FFFF', '#00FFFF'];

        // Rank
        this.add
          .text(width / 2 - 200, y, `#${index + 1}`, {
            fontFamily: '"Press Start 2P", monospace',
            fontSize: '16px',
            fill: rankColors[index] || '#00FFFF',
          })
          .setOrigin(0, 0.5);

        // Name
        this.add
          .text(width / 2 - 100, y, score.name || '???', {
            fontFamily: '"Press Start 2P", monospace',
            fontSize: '16px',
            fill: '#FFFFFF',
          })
          .setOrigin(0, 0.5);

        // Score
        this.add
          .text(width / 2 + 100, y, score.score.toLocaleString(), {
            fontFamily: '"Press Start 2P", monospace',
            fontSize: '16px',
            fill: '#00FF00',
          })
          .setOrigin(0, 0.5);
      });
    }
  }

  createDemoAsteroids() {
    const { width, height } = this.cameras.main;

    // Create some floating asteroids for visual interest
    for (let i = 0; i < 5; i++) {
      const size = Phaser.Math.RND.pick(['small', 'medium', 'large']);
      const textureKey = `asteroid_${size}`;

      const asteroid = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        textureKey
      );

      asteroid.setAlpha(0.3);
      asteroid.setTint(CONFIG.COLORS.ASTEROID);

      this.demoAsteroids.push({
        sprite: asteroid,
        vx: Phaser.Math.FloatBetween(-30, 30),
        vy: Phaser.Math.FloatBetween(-30, 30),
        rotation: Phaser.Math.FloatBetween(-0.5, 0.5),
      });
    }
  }

  update(time, delta) {
    const { width, height } = this.cameras.main;

    // Move demo asteroids
    this.demoAsteroids.forEach((a) => {
      a.sprite.x += (a.vx * delta) / 1000;
      a.sprite.y += (a.vy * delta) / 1000;
      a.sprite.rotation += (a.rotation * delta) / 1000;

      // Wrap around screen
      if (a.sprite.x < -50) a.sprite.x = width + 50;
      if (a.sprite.x > width + 50) a.sprite.x = -50;
      if (a.sprite.y < -50) a.sprite.y = height + 50;
      if (a.sprite.y > height + 50) a.sprite.y = -50;
    });

    // Animate scrolling tickers (90s TV style)
    const tickerSpeed = 100;
    if (this.topTicker) {
      this.topTicker.x -= (tickerSpeed * delta) / 1000;
      if (this.topTicker.x <= -this.topTicker.width / 2) {
        this.topTicker.x = 0;
      }
    }
    if (this.bottomTicker) {
      this.bottomTicker.x += (tickerSpeed * delta) / 1000;
      if (this.bottomTicker.x >= 0) {
        this.bottomTicker.x = -this.bottomTicker.width / 2;
      }
    }
  }

  resetIdleTimer() {
    if (this.idleTimer) {
      this.idleTimer.remove();
    }

    this.idleTimer = this.time.delayedCall(CONFIG.ATTRACT.IDLE_TIMEOUT, () => {
      this.startAttractMode();
    });
  }

  startAttractMode() {
    this.attractMode = true;
    // Could add demo gameplay here
    console.log('Attract mode started');
  }

  startGame() {
    if (this.idleTimer) {
      this.idleTimer.remove();
    }
    this.scene.start('NameEntryScene');
  }

  showAdminPanel() {
    // Simple admin confirmation
    if (confirm('Clear all scores?')) {
      ScoreManager.clearAllScores();
      this.scene.restart();
    }
  }
}
