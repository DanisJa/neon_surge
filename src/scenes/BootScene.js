import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { ScoreManager } from '../utils/ScoreManager.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Create loading bar
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const loadingText = this.add.text(width / 2, height / 2 - 50, 'LOADING...', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '20px',
      fill: '#FF6600',
    });
    loadingText.setOrigin(0.5, 0.5);

    // Update progress bar
    this.load.on('progress', (value) => {
      progressBar.clear();
      progressBar.fillStyle(0xff6600, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    // Generate game assets programmatically (no external files needed)
    this.createGameAssets();
  }

  createGameAssets() {
    // Create player ship texture
    const playerGraphics = this.make.graphics({ x: 0, y: 0, add: false });
    playerGraphics.fillStyle(CONFIG.COLORS.PLAYER);
    playerGraphics.beginPath();
    playerGraphics.moveTo(30, 0);
    playerGraphics.lineTo(0, 40);
    playerGraphics.lineTo(10, 30);
    playerGraphics.lineTo(30, 35);
    playerGraphics.lineTo(50, 30);
    playerGraphics.lineTo(60, 40);
    playerGraphics.closePath();
    playerGraphics.fillPath();
    playerGraphics.generateTexture('player', 60, 40);
    playerGraphics.destroy();

    // Create bullet texture
    const bulletGraphics = this.make.graphics({ x: 0, y: 0, add: false });
    bulletGraphics.fillStyle(CONFIG.COLORS.PLAYER);
    bulletGraphics.fillCircle(4, 4, 4);
    bulletGraphics.generateTexture('bullet', 8, 8);
    bulletGraphics.destroy();

    // Create asteroid textures (different sizes)
    this.createAsteroidTexture('asteroid_large', 50);
    this.createAsteroidTexture('asteroid_medium', 30);
    this.createAsteroidTexture('asteroid_small', 15);

    // Create power-up textures
    this.createPowerupTexture('powerup_shield', CONFIG.COLORS.POWERUP_SHIELD);
    this.createPowerupTexture('powerup_speed', CONFIG.COLORS.POWERUP_SPEED);
    this.createPowerupTexture('powerup_diamond', CONFIG.COLORS.POWERUP_DIAMOND);
    this.createPowerupTexture('powerup_combo', CONFIG.COLORS.POWERUP_COMBO);

    // Create particle texture
    const particleGraphics = this.make.graphics({ x: 0, y: 0, add: false });
    particleGraphics.fillStyle(0xffffff);
    particleGraphics.fillCircle(4, 4, 4);
    particleGraphics.generateTexture('particle', 8, 8);
    particleGraphics.destroy();

    // Create heart texture for lives
    const heartGraphics = this.make.graphics({ x: 0, y: 0, add: false });
    heartGraphics.fillStyle(0xff0000);
    heartGraphics.fillCircle(8, 10, 8);
    heartGraphics.fillCircle(22, 10, 8);
    heartGraphics.fillTriangle(0, 12, 30, 12, 15, 30);
    heartGraphics.generateTexture('heart', 30, 30);
    heartGraphics.destroy();
  }

  createAsteroidTexture(key, radius) {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    const points = 8 + Math.floor(Math.random() * 4);
    const size = radius * 2;

    graphics.lineStyle(3, CONFIG.COLORS.ASTEROID);
    graphics.beginPath();

    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const variance = 0.7 + Math.random() * 0.3;
      const x = radius + Math.cos(angle) * radius * variance;
      const y = radius + Math.sin(angle) * radius * variance;

      if (i === 0) {
        graphics.moveTo(x, y);
      } else {
        graphics.lineTo(x, y);
      }
    }

    graphics.closePath();
    graphics.strokePath();
    graphics.generateTexture(key, size, size);
    graphics.destroy();
  }

  createPowerupTexture(key, color) {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    const size = 30;

    // Outer glow
    graphics.fillStyle(color, 0.3);
    graphics.fillCircle(size / 2, size / 2, size / 2);

    // Inner solid
    graphics.fillStyle(color, 1);
    graphics.fillCircle(size / 2, size / 2, size / 3);

    graphics.generateTexture(key, size, size);
    graphics.destroy();
  }

  create() {
    // Initialize score manager with Supabase (if configured)
    ScoreManager.init(CONFIG.SUPABASE.URL, CONFIG.SUPABASE.ANON_KEY);

    // Transition to menu
    this.time.delayedCall(500, () => {
      this.scene.start('MenuScene');
    });
  }
}
