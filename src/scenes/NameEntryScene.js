import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { ScoreManager } from '../utils/ScoreManager.js';

export class NameEntryScene extends Phaser.Scene {
  constructor() {
    super({ key: 'NameEntryScene' });
    this.letters = ['A', 'A', 'A'];
    this.currentIndex = 0;
    this.letterTexts = [];
    this.alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    this.email = '';
    this.emailInput = null;
    this.isEmailFocused = false;
  }

  create() {
    // Reset state on scene restart (constructor only runs once)
    this.letters = ['A', 'A', 'A'];
    this.currentIndex = 0;
    this.letterTexts = [];
    this.email = '';
    this.isEmailFocused = false;

    const { width, height } = this.cameras.main;

    // Background
    this.createStarfield();

    // 90s TV style scrolling tickers
    this.createScrollingTickers();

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
      box.setStrokeStyle(3, i === 0 ? 0xff6600 : 0x444444);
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

    // Email section
    const emailY = letterY + 150;

    this.add
      .text(width / 2, emailY - 40, 'EMAIL (OPTIONAL - FOR PRIZES)', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        fill: '#00FFFF',
      })
      .setOrigin(0.5);

    // Email input box
    this.emailBox = this.add.rectangle(width / 2, emailY, 500, 50, 0x222222, 0.8);
    this.emailBox.setStrokeStyle(2, 0x444444);
    this.emailBox.setInteractive({ useHandCursor: true });
    this.emailBox.on('pointerdown', () => this.focusEmailInput());

    // Email text display
    this.emailText = this.add
      .text(width / 2, emailY, 'CLICK TO ENTER EMAIL', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        fill: '#666666',
      })
      .setOrigin(0.5);

    // Create hidden HTML input for email
    this.createEmailInput();

    // Start button
    this.startButton = this.add
      .text(width / 2, height - 100, '[ START GAME ]', {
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

    // Keyboard controls (only when email input is NOT focused)
    this.input.keyboard.on('keydown-UP', () => {
      if (!this.isEmailFocused) this.changeLetter(this.currentIndex, 1);
    });
    this.input.keyboard.on('keydown-DOWN', () => {
      if (!this.isEmailFocused) this.changeLetter(this.currentIndex, -1);
    });
    this.input.keyboard.on('keydown-LEFT', () => {
      if (!this.isEmailFocused) this.moveSelection(-1);
    });
    this.input.keyboard.on('keydown-RIGHT', () => {
      if (!this.isEmailFocused) this.moveSelection(1);
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      if (this.isEmailFocused) {
        // Email focused - start game
        this.confirmName();
      } else {
        // Name selected - move to email
        this.focusEmailInput();
      }
    });
    this.input.keyboard.on('keydown-SPACE', () => {
      if (!this.isEmailFocused) this.confirmName();
    });

    // Direct letter input (only when email input is NOT focused)
    this.input.keyboard.on('keydown', (event) => {
      if (this.isEmailFocused) return;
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

  update(time, delta) {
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

  selectSlot(index) {
    // Blur email input if focused
    if (this.isEmailFocused) {
      this.emailInput.blur();
      this.isEmailFocused = false;
      this.emailBox.setStrokeStyle(2, 0x444444);
      this.updateEmailDisplay();
    }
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
    // Update box highlights - name section is active
    this.letterTexts.forEach((item, i) => {
      const isSelected = i === this.currentIndex;
      item.box.setStrokeStyle(3, isSelected ? 0xff6600 : 0x444444);

      // Stop all tweens on letters
      this.tweens.killTweensOf(item.letter);
      item.letter.setAlpha(1);
    });

    // Dim email box when name is selected
    if (this.emailBox) {
      this.emailBox.setStrokeStyle(2, 0x444444);
    }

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
    // Blur email input if focused
    if (this.isEmailFocused) {
      this.emailInput.blur();
      this.isEmailFocused = false;
      this.emailBox.setStrokeStyle(2, 0x444444);
      this.updateEmailDisplay();
    }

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

  createEmailInput() {
    // Create a hidden HTML input element for email
    this.emailInput = document.createElement('input');
    this.emailInput.type = 'email';
    this.emailInput.placeholder = 'Enter your email';
    this.emailInput.style.position = 'absolute';
    this.emailInput.style.left = '-9999px';
    this.emailInput.style.opacity = '0';
    document.body.appendChild(this.emailInput);

    // Handle input changes
    this.emailInput.addEventListener('input', () => {
      this.email = this.emailInput.value;
      this.updateEmailDisplay();
    });

    // Handle blur
    this.emailInput.addEventListener('blur', () => {
      this.isEmailFocused = false;
      this.emailBox.setStrokeStyle(2, 0x444444);
      // Restore letter selection highlight
      this.updateSelection();
    });
  }

  focusEmailInput() {
    this.isEmailFocused = true;
    this.emailBox.setStrokeStyle(3, 0xff6600);
    this.emailInput.focus();

    // Dim all letter boxes when email is focused
    this.letterTexts.forEach((item) => {
      item.box.setStrokeStyle(3, 0x444444);
      this.tweens.killTweensOf(item.letter);
      item.letter.setAlpha(1);
    });

    // Update placeholder text when focused
    if (!this.email) {
      this.emailText.setText('_');
      this.emailText.setStyle({ fill: '#FFFFFF' });
    }

    // Blink cursor
    if (this.cursorTween) {
      this.cursorTween.remove();
    }
    this.cursorTween = this.tweens.add({
      targets: this.emailText,
      alpha: { from: 1, to: 0.3 },
      duration: 500,
      yoyo: true,
      repeat: -1,
    });
  }

  updateEmailDisplay() {
    if (this.cursorTween) {
      this.cursorTween.remove();
      this.emailText.setAlpha(1);
    }

    if (this.email) {
      // Truncate display if too long
      const displayEmail = this.email.length > 30
        ? this.email.substring(0, 27) + '...'
        : this.email;
      this.emailText.setText(displayEmail + (this.isEmailFocused ? '_' : ''));
      this.emailText.setStyle({ fill: '#FFFFFF' });
    } else if (this.isEmailFocused) {
      this.emailText.setText('_');
      this.emailText.setStyle({ fill: '#FFFFFF' });
    } else {
      this.emailText.setText('CLICK TO ENTER EMAIL');
      this.emailText.setStyle({ fill: '#666666' });
    }

    if (this.isEmailFocused) {
      this.cursorTween = this.tweens.add({
        targets: this.emailText,
        alpha: { from: 1, to: 0.3 },
        duration: 500,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  async confirmName() {
    const playerName = this.letters.join('');

    // Check if name is already taken
    this.startButton.setText('CHECKING...');
    this.startButton.setStyle({ fill: '#FFFF00' });
    this.startButton.disableInteractive();

    const isTaken = await ScoreManager.isNameTaken(playerName);

    if (isTaken) {
      // Show error - name is taken
      this.startButton.setText('[ START GAME ]');
      this.startButton.setStyle({ fill: '#00FF00' });
      this.startButton.setInteractive({ useHandCursor: true });

      // Show error message
      if (this.errorText) {
        this.errorText.destroy();
      }
      this.errorText = this.add
        .text(
          this.cameras.main.width / 2,
          this.cameras.main.height - 60,
          'NAME TAKEN! CHOOSE ANOTHER',
          {
            fontFamily: '"Press Start 2P", monospace',
            fontSize: '12px',
            fill: '#FF0000',
          }
        )
        .setOrigin(0.5);

      // Flash the name boxes red
      this.letterTexts.forEach((item) => {
        item.box.setStrokeStyle(3, 0xff0000);
      });

      // Reset after a moment
      this.time.delayedCall(2000, () => {
        if (this.errorText) {
          this.errorText.destroy();
          this.errorText = null;
        }
        this.updateSelection();
      });
      return;
    }

    // Clean up email input element
    if (this.emailInput && this.emailInput.parentNode) {
      this.emailInput.parentNode.removeChild(this.emailInput);
    }
    if (this.cursorTween) {
      this.cursorTween.remove();
    }

    const playerEmail = this.email.trim() || null;
    this.scene.start('GameScene', { playerName, playerEmail });
  }

  shutdown() {
    // Clean up email input element on scene shutdown
    if (this.emailInput && this.emailInput.parentNode) {
      this.emailInput.parentNode.removeChild(this.emailInput);
    }
  }
}
