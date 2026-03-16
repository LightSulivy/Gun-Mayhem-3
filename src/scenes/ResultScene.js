/**
 * ResultScene — Écran des résultats de fin de round.
 * 
 * S'affiche quand un joueur gagne.
 * Permet de rejouer ou de retourner au menu.
 * 
 * @class ResultScene
 * @extends Phaser.Scene
 */

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, PLAYER } from '../config.js';

export class ResultScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ResultScene' });
  }

  init(data) {
      this.winner = data.winner;
      // On sauvegarde la config de match pour pouvoir relancer le même setup
      this.lastMatchConfig = data.matchConfig || { arena: 'classic', players: ['human', 'bot'] };
  }

  create() {
    // Fond sombre semi-transparent
    const graphics = this.add.graphics();
    graphics.fillStyle(0x0f172a, 0.9);
    graphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    let winnerColor = '#f8fafc';
    let winnerName = 'ÉGALITÉ';
    let statsText = 'TOUT LE MONDE EST ÉLIMINÉ';

    if (this.winner) {
        winnerColor = '#' + PLAYER.COLORS[this.winner.playerIndex].toString(16).padStart(6, '0');
        winnerName = this.winner.isBot ? `P${this.winner.playerIndex + 1} (BOT) GAGNE !` : `P${this.winner.playerIndex + 1} (HUMAIN) GAGNE !`;
        statsText = `VIES RESTANTES: ${this.winner.lives} | DÉGÂTS: ${Math.floor(this.winner.knockbackPercent)}%`;
    }

    // Titre de victoire
    const victoryText = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT * 0.3,
      winnerName,
      {
        fontFamily: 'Outfit',
        fontSize: '72px',
        fontStyle: 'bold',
        color: winnerColor,
        stroke: '#000000',
        strokeThickness: 8,
      }
    ).setOrigin(0.5).setScale(0);

    // Animation de texte
    this.tweens.add({
      targets: victoryText,
      scale: 1,
      duration: 600,
      ease: 'Back.easeOut',
    });

    // Stats du survivant
    this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT * 0.45,
      statsText,
      {
        fontFamily: 'Outfit',
        fontSize: '24px',
        color: '#f8fafc',
      }
    ).setOrigin(0.5).setAlpha(this.winner ? 0 : 1); // Toujours visible si égalité, sinon animera (wait, j'avais pas fait d'anim pour le texte avant, j'avais juste setAlpha(0)).

    // En fait, je la mets à setAlpha(0) et je la fais apparaître
    const statsTextObj = this.children.list[this.children.list.length - 1]; // le texte ajouté juste avant
    this.tweens.add({
      targets: statsTextObj,
      alpha: 1,
      duration: 500,
      delay: 500
    });

    // Boutons
    this.time.delayedCall(1000, () => {
        this.createButton(GAME_WIDTH / 2, GAME_HEIGHT * 0.65, 'REJOUER CE MATCH', 0x3b82f6, () => {
            this.scene.start('GameScene', this.lastMatchConfig);
        });
        
        this.createButton(GAME_WIDTH / 2, GAME_HEIGHT * 0.65 + 80, 'RETOUR AU MENU', 0x94a3b8, () => {
            this.scene.start('MenuScene');
        });
    });
  }

  /**
   * Crée un bouton interactif réutilisable.
   */
  createButton(x, y, text, color, onClick) {
    const button = this.add.container(x, y);
    button.setAlpha(0);

    const bg = this.add.graphics();
    bg.fillStyle(0x1e293b, 0.9);
    bg.lineStyle(3, color, 1);
    bg.fillRoundedRect(-150, -25, 300, 50, 10);
    bg.strokeRoundedRect(-150, -25, 300, 50, 10);

    const label = this.add.text(0, 0, text, {
      fontFamily: 'Outfit',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#f8fafc',
    }).setOrigin(0.5);

    button.add([bg, label]);

    this.tweens.add({
        targets: button,
        alpha: 1,
        y: y - 10,
        duration: 400,
        ease: 'Cubic.easeOut'
    });

    const hitZone = this.add.zone(0, 0, 300, 50).setInteractive({ cursor: 'pointer' });
    button.add(hitZone);

    hitZone.on('pointerover', () => {
      button.setScale(1.05);
    });

    hitZone.on('pointerout', () => {
      button.setScale(1);
    });

    hitZone.on('pointerdown', onClick);

    return button;
  }
}
