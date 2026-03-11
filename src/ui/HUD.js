/**
 * HUD — Heads-Up Display (interface en jeu).
 * 
 * Affiche les informations essentielles pendant le gameplay :
 * - Vies restantes de chaque joueur (icônes)
 * - Pourcentage de knockback
 * - Nom/couleur du joueur
 * - Arme actuelle et munitions (Phase 2)
 * 
 * Le HUD se positionne en bas de l'écran, avec un panneau par joueur.
 * 
 * @class HUD
 */

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, PLAYER } from '../config.js';

export class HUD extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene - La scène parente
   * @param {Player[]} players - Tableau des joueurs à afficher
   */
  constructor(scene, players) {
    super(scene);

    /** @type {Player[]} */
    this.players = players;

    /** @type {Object[]} Éléments visuels pour chaque joueur */
    this.playerPanels = [];

    scene.add.existing(this);
    this.setDepth(50); // Au-dessus du jeu, en dessous des menus

    this.createPanels();
  }

  /**
   * Crée les panneaux HUD pour chaque joueur.
   * Disposés horizontalement en bas de l'écran.
   */
  createPanels() {
    const panelWidth = 220;
    const panelHeight = 80;
    const totalWidth = this.players.length * panelWidth + (this.players.length - 1) * 20;
    const startX = (GAME_WIDTH - totalWidth) / 2;
    const y = GAME_HEIGHT - panelHeight - 12;

    this.players.forEach((player, index) => {
      const x = startX + index * (panelWidth + 20);
      const panel = this.createPlayerPanel(player, x, y, panelWidth, panelHeight);
      this.playerPanels.push(panel);
    });
  }

  /**
   * Crée un panneau individuel pour un joueur.
   * 
   * @param {Player} player - Le joueur
   * @param {number} x - Position X du panneau
   * @param {number} y - Position Y du panneau
   * @param {number} width - Largeur du panneau
   * @param {number} height - Hauteur du panneau
   * @returns {Object} Références aux éléments visuels du panneau
   */
  createPlayerPanel(player, x, y, width, height) {
    const color = PLAYER.COLORS[player.playerIndex];
    const colorHex = '#' + color.toString(16).padStart(6, '0');

    // Fond du panneau (semi-transparent)
    const bg = this.scene.add.graphics();
    bg.fillStyle(0x000000, 0.5);
    bg.fillRoundedRect(x, y, width, height, 10);
    bg.lineStyle(2, color, 0.8);
    bg.strokeRoundedRect(x, y, width, height, 10);
    this.add(bg);

    // Indicateur de couleur (petite barre à gauche)
    const colorBar = this.scene.add.graphics();
    colorBar.fillStyle(color, 1);
    colorBar.fillRoundedRect(x + 6, y + 6, 6, height - 12, 3);
    this.add(colorBar);

    // Nom du joueur
    const nameText = this.scene.add.text(x + 20, y + 6, `P${player.playerIndex + 1}`, {
      fontFamily: 'Outfit',
      fontSize: '16px',
      fontStyle: 'bold',
      color: colorHex,
    });
    this.add(nameText);

    // Pourcentage de knockback (gros)
    const percentText = this.scene.add.text(x + width - 16, y + 18, '0%', {
      fontFamily: 'Outfit',
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(1, 0.5);
    this.add(percentText);

    // Icônes de vies (petits carrés)
    const livesContainer = this.scene.add.container(x + 20, y + 32);
    const livesIcons = [];
    for (let i = 0; i < PLAYER.LIVES; i++) {
      const lifeIcon = this.scene.add.graphics();
      lifeIcon.fillStyle(color, 1);
      lifeIcon.fillRoundedRect(i * 20, 0, 16, 16, 3);
      livesContainer.add(lifeIcon);
      livesIcons.push(lifeIcon);
    }
    this.add(livesContainer);

    // Texte de l'arme actuelle (Phase 2)
    const weaponText = this.scene.add.text(x + 20, y + height - 20, 'Pistolet', {
      fontFamily: 'Outfit',
      fontSize: '11px',
      color: '#9ca3af',
    });
    this.add(weaponText);

    // Texte des munitions
    const ammoText = this.scene.add.text(x + width - 16, y + height - 20, '∞', {
      fontFamily: 'Outfit',
      fontSize: '11px',
      color: '#9ca3af',
    }).setOrigin(1, 0);
    this.add(ammoText);

    return {
      bg,
      nameText,
      percentText,
      livesIcons,
      livesContainer,
      weaponText,
      ammoText,
      player,
    };
  }

  /**
   * Met à jour le HUD chaque frame.
   * Synchronise les valeurs affichées avec l'état réel des joueurs.
   */
  update() {
    this.playerPanels.forEach((panel) => {
      const player = panel.player;

      // Mettre à jour le pourcentage
      panel.percentText.setText(`${player.knockbackPercent}%`);

      // Couleur du pourcentage selon la gravité
      if (player.knockbackPercent < 50) {
        panel.percentText.setColor('#ffffff');
      } else if (player.knockbackPercent < 100) {
        panel.percentText.setColor('#fbbf24');
      } else if (player.knockbackPercent < 150) {
        panel.percentText.setColor('#f97316');
      } else {
        panel.percentText.setColor('#ef4444');
      }

      // Mettre à jour les icônes de vies
      panel.livesIcons.forEach((icon, lifeIndex) => {
        icon.setAlpha(lifeIndex < player.lives ? 1 : 0.15);
      });

      // Mettre à jour l'arme actuelle (Phase 2)
      if (player.currentWeapon) {
        panel.weaponText.setText(player.currentWeapon.displayName);

        // Munitions
        if (player.currentWeapon.ammo === -1) {
          panel.ammoText.setText('∞');
          panel.ammoText.setColor('#9ca3af');
        } else {
          panel.ammoText.setText(`${player.currentWeapon.ammo}/${player.currentWeapon.maxAmmo}`);
          // Rouge si peu de munitions
          if (player.currentWeapon.ammo <= 2) {
            panel.ammoText.setColor('#ef4444');
          } else {
            panel.ammoText.setColor('#fbbf24');
          }
        }
      }

      // Estomper le panneau si le joueur est éliminé
      if (!player.isAlive) {
        panel.bg.setAlpha(0.3);
        panel.nameText.setAlpha(0.3);
        panel.percentText.setAlpha(0.3);
        panel.livesContainer.setAlpha(0.3);
        panel.weaponText.setAlpha(0.3);
        panel.ammoText.setAlpha(0.3);
      }
    });
  }
}
