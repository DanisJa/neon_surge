import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { ScoreManager } from '../utils/ScoreManager.js';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.playerName = data.playerName || 'AAA';
    this.finalScore = data.score || 0;
    this.survivalTime = data.time || 0;
    this.bestCombo = data.bestCombo || 0;
  }

  async create() {
    const { width, height } = this.cameras.main;

    // Background
    this.createStarfield();

    // Game Over title
    const gameOverText = this.add
      .text(width / 2, 80, 'GAME OVER', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '48px',
        fill: '#FF0000',
      })
      .setOrigin(0.5);

    // Pulsing effect
    this.tweens.add({
      targets: gameOverText,
      scale: { from: 1, to: 1.1 },
      duration: 500,
      yoyo: true,
      repeat: -1,
    });

    // Player name
    this.add
      .text(width / 2, 160, this.playerName, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '36px',
        fill: '#FF6600',
        letterSpacing: 10,
      })
      .setOrigin(0.5);

    // Animated score counter
    const scoreDisplay = this.add
      .text(width / 2, 240, '0', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '64px',
        fill: '#00FF00',
      })
      .setOrigin(0.5);

    // Animate score counting up
    this.tweens.addCounter({
      from: 0,
      to: this.finalScore,
      duration: 2000,
      ease: 'Power2',
      onUpdate: (tween) => {
        scoreDisplay.setText(Math.floor(tween.getValue()).toLocaleString());
      },
    });

    // Stats box
    const statsY = 340;
    const statsBox = this.add.rectangle(
      width / 2,
      statsY + 50,
      400,
      150,
      0x222222,
      0.8
    );
    statsBox.setStrokeStyle(2, 0x00ffff);

    // Survival time
    const minutes = Math.floor(this.survivalTime / 60);
    const seconds = this.survivalTime % 60;
    this.add
      .text(width / 2 - 150, statsY, 'TIME:', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: '#00FFFF',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(width / 2 + 150, statsY, `${minutes}:${seconds.toString().padStart(2, '0')}`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: '#FFFFFF',
      })
      .setOrigin(1, 0.5);

    // Best combo
    this.add
      .text(width / 2 - 150, statsY + 35, 'BEST COMBO:', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: '#FFD700',
      })
      .setOrigin(0, 0.5);

    this.add
      .text(width / 2 + 150, statsY + 35, `${this.bestCombo} HITS`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: '#FFFFFF',
      })
      .setOrigin(1, 0.5);

    // Get rank
    const rank = await ScoreManager.getRank(this.finalScore);
    const isTopTen = rank <= 10;

    // Rank display
    this.add
      .text(width / 2 - 150, statsY + 70, 'RANK:', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: isTopTen ? '#FF6600' : '#888888',
      })
      .setOrigin(0, 0.5);

    const rankText = this.add
      .text(width / 2 + 150, statsY + 70, `#${rank}`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: isTopTen ? '#FF6600' : '#FFFFFF',
      })
      .setOrigin(1, 0.5);

    // Top 10 celebration
    if (isTopTen) {
      const celebration = this.add
        .text(width / 2, statsY + 120, 'NEW HIGH SCORE!', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '20px',
          fill: '#FFD700',
        })
        .setOrigin(0.5);

      this.tweens.add({
        targets: celebration,
        alpha: { from: 1, to: 0 },
        duration: 300,
        yoyo: true,
        repeat: -1,
      });

      // Particle celebration
      this.createCelebration();
    }

    // Action buttons
    const buttonY = height - 120;

    // Play Again button
    const playAgainBtn = this.add
      .text(width / 2 - 150, buttonY, '[ PLAY AGAIN ]', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '16px',
        fill: '#00FF00',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.scene.start('NameEntryScene');
      })
      .on('pointerover', function () {
        this.setStyle({ fill: '#FFFFFF' });
      })
      .on('pointerout', function () {
        this.setStyle({ fill: '#00FF00' });
      });

    // Main Menu button
    const menuBtn = this.add
      .text(width / 2 + 150, buttonY, '[ MAIN MENU ]', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '16px',
        fill: '#00FFFF',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.scene.start('MenuScene');
      })
      .on('pointerover', function () {
        this.setStyle({ fill: '#FFFFFF' });
      })
      .on('pointerout', function () {
        this.setStyle({ fill: '#00FFFF' });
      });

    // Auto-return to menu after 30 seconds
    this.time.delayedCall(30000, () => {
      this.scene.start('MenuScene');
    });

    // Keyboard shortcuts
    this.input.keyboard.on('keydown-SPACE', () => {
      this.scene.start('NameEntryScene');
    });

    this.input.keyboard.on('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });

    // Photo opportunity prompt
    this.time.delayedCall(3000, () => {
      const photoPrompt = this.add
        .text(width / 2, height - 50, 'PHOTO OPPORTUNITY!', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '12px',
          fill: '#888888',
        })
        .setOrigin(0.5);

      this.tweens.add({
        targets: photoPrompt,
        alpha: { from: 1, to: 0.3 },
        duration: 1000,
        yoyo: true,
        repeat: -1,
      });
    });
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

  createCelebration() {
    const { width, height } = this.cameras.main;

    // Create multiple particle bursts
    const colors = [0xff6600, 0x00ffff, 0xffd700, 0x00ff00];

    for (let i = 0; i < 5; i++) {
      this.time.delayedCall(i * 300, () => {
        const x = Phaser.Math.Between(100, width - 100);
        const y = Phaser.Math.Between(100, height - 100);
        const color = Phaser.Math.RND.pick(colors);

        const particles = this.add.particles(x, y, 'particle', {
          speed: { min: 100, max: 300 },
          scale: { start: 1.5, end: 0 },
          lifespan: 1000,
          tint: color,
          blendMode: 'ADD',
          quantity: 20,
        });

        this.time.delayedCall(100, () => {
          particles.stop();
        });

        this.time.delayedCall(1500, () => {
          particles.destroy();
        });
      });
    }
  }
}
