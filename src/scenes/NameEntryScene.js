import Phaser from 'phaser';
import { CONFIG } from '../config.js';

export class NameEntryScene extends Phaser.Scene {
  constructor() {
    super({ key: 'NameEntryScene' });
    this.letters = ['A', 'A', 'A'];
    this.currentIndex = 0;
    this.letterTexts = [];
    this.alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.createStarfield();

    // Title
    this.add
      .text(width / 2, 100, 'ENTER YOUR NAME', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '32px',
        fill: '#FF6600',
      })
      .setOrigin(0.5);

    // Instructions
    this.add
      .text(width / 2, 160, 'USE ARROWS OR CLICK TO SELECT', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '12px',
        fill: '#00FFFF',
      })
      .setOrigin(0.5);

    // Create letter slots
    const startX = width / 2 - 120;
    const letterY = height / 2 - 20;

    for (let i = 0; i < 3; i++) {
      // Letter box
      const box = this.add.rectangle(
        startX + i * 120,
        letterY,
        80,
        100,
        0x222222,
        0.8
      );
      box.setStrokeStyle(3, i === 0 ? CONFIG.COLORS.PLAYER : 0x444444);
      this.letterTexts.push({
        box,
        index: i,
      });

      // Up arrow
      const upArrow = this.add
        .text(startX + i * 120, letterY - 80, '▲', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '24px',
          fill: '#666666',
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.changeLetter(i, 1))
        .on('pointerover', function () {
          this.setStyle({ fill: '#FF6600' });
        })
        .on('pointerout', function () {
          this.setStyle({ fill: '#666666' });
        });

      // Letter
      const letter = this.add
        .text(startX + i * 120, letterY, this.letters[i], {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '48px',
          fill: '#FFFFFF',
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.selectSlot(i));

      this.letterTexts[i].letter = letter;
      this.letterTexts[i].upArrow = upArrow;

      // Down arrow
      const downArrow = this.add
        .text(startX + i * 120, letterY + 80, '▼', {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '24px',
          fill: '#666666',
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.changeLetter(i, -1))
        .on('pointerover', function () {
          this.setStyle({ fill: '#FF6600' });
        })
        .on('pointerout', function () {
          this.setStyle({ fill: '#666666' });
        });

      this.letterTexts[i].downArrow = downArrow;
    }

    // Start button
    this.startButton = this.add
      .text(width / 2, height - 150, '[ START GAME ]', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '24px',
        fill: '#00FF00',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.confirmName())
      .on('pointerover', () => {
        this.startButton.setStyle({ fill: '#FFFFFF' });
      })
      .on('pointerout', () => {
        this.startButton.setStyle({ fill: '#00FF00' });
      });

    // Blink current selection
    this.tweens.add({
      targets: this.letterTexts[0].letter,
      alpha: { from: 1, to: 0.5 },
      duration: 300,
      yoyo: true,
      repeat: -1,
    });

    // Back button
    this.add
      .text(50, 50, '< BACK', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: '#666666',
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.start('MenuScene'))
      .on('pointerover', function () {
        this.setStyle({ fill: '#FF6600' });
      })
      .on('pointerout', function () {
        this.setStyle({ fill: '#666666' });
      });

    // Keyboard controls
    this.input.keyboard.on('keydown-UP', () =>
      this.changeLetter(this.currentIndex, 1)
    );
    this.input.keyboard.on('keydown-DOWN', () =>
      this.changeLetter(this.currentIndex, -1)
    );
    this.input.keyboard.on('keydown-LEFT', () =>
      this.moveSelection(-1)
    );
    this.input.keyboard.on('keydown-RIGHT', () =>
      this.moveSelection(1)
    );
    this.input.keyboard.on('keydown-ENTER', () => this.confirmName());
    this.input.keyboard.on('keydown-SPACE', () => this.confirmName());

    // Direct letter input
    this.input.keyboard.on('keydown', (event) => {
      const key = event.key.toUpperCase();
      if (this.alphabet.includes(key)) {
        this.letters[this.currentIndex] = key;
        this.letterTexts[this.currentIndex].letter.setText(key);
        this.moveSelection(1);
      }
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

  selectSlot(index) {
    this.currentIndex = index;
    this.updateSelection();
  }

  moveSelection(direction) {
    this.currentIndex = Phaser.Math.Wrap(
      this.currentIndex + direction,
      0,
      3
    );
    this.updateSelection();
  }

  updateSelection() {
    // Update box highlights
    this.letterTexts.forEach((item, i) => {
      const isSelected = i === this.currentIndex;
      item.box.setStrokeStyle(3, isSelected ? CONFIG.COLORS.PLAYER : 0x444444);

      // Stop all tweens on letters
      this.tweens.killTweensOf(item.letter);
      item.letter.setAlpha(1);
    });

    // Blink selected letter
    this.tweens.add({
      targets: this.letterTexts[this.currentIndex].letter,
      alpha: { from: 1, to: 0.5 },
      duration: 300,
      yoyo: true,
      repeat: -1,
    });
  }

  changeLetter(index, direction) {
    const currentLetter = this.letters[index];
    let currentPos = this.alphabet.indexOf(currentLetter);
    currentPos = Phaser.Math.Wrap(
      currentPos + direction,
      0,
      this.alphabet.length
    );
    this.letters[index] = this.alphabet[currentPos];
    this.letterTexts[index].letter.setText(this.letters[index]);
  }

  confirmName() {
    const playerName = this.letters.join('');
    this.scene.start('GameScene', { playerName });
  }
}
