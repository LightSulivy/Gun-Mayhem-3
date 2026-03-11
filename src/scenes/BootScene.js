/**
 * BootScene — Scène de démarrage.
 * 
 * Responsabilités :
 * - Générer les textures de base à la volée (pas besoin de fichiers image pour le prototype)
 * - Afficher un écran de chargement
 * - Transitionner vers la GameScene
 * 
 * Note : En Phase 1, on génère les sprites procéduralement (rectangles colorés)
 * pour pouvoir travailler sur le gameplay sans dépendre d'assets graphiques.
 * Les vrais sprites seront ajoutés plus tard.
 * 
 * @class BootScene
 * @extends Phaser.Scene
 */

import Phaser from 'phaser';
import { PLAYER } from '../config.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  /**
   * preload — Rien à charger depuis le disque pour le prototype.
   * Les textures sont générées dans create().
   */
  preload() {
    // Futur emplacement pour le chargement des vrais assets
    // this.load.spritesheet('player', 'assets/sprites/player/player.png', { ... });
  }

  /**
   * create — Génère les textures procédurales et passe à la GameScene.
   */
  create() {
    this.generatePlayerTextures();
    this.generatePlatformTexture();
    this.generateBackgroundTexture();

    // Transition vers la scène de jeu
    this.scene.start('GameScene');
  }

  /**
   * Génère une texture rectangulaire pour chaque joueur.
   * Chaque joueur a une couleur distincte définie dans config.js.
   */
  generatePlayerTextures() {
    PLAYER.COLORS.forEach((color, index) => {
      const graphics = this.add.graphics();
      
      // Corps principal
      graphics.fillStyle(color, 1);
      graphics.fillRoundedRect(0, 0, PLAYER.WIDTH, PLAYER.HEIGHT, 6);
      
      // Visière / yeux (petit rectangle blanc)
      graphics.fillStyle(0xffffff, 0.9);
      graphics.fillRect(PLAYER.WIDTH * 0.55, PLAYER.HEIGHT * 0.2, PLAYER.WIDTH * 0.3, PLAYER.HEIGHT * 0.15);
      
      // Petit détail de couleur plus foncée en bas (bottes)
      const darkerColor = Phaser.Display.Color.IntegerToColor(color).darken(30).color;
      graphics.fillStyle(darkerColor, 1);
      graphics.fillRect(4, PLAYER.HEIGHT * 0.75, PLAYER.WIDTH - 8, PLAYER.HEIGHT * 0.25);
      graphics.fillRoundedRect(4, PLAYER.HEIGHT * 0.75, PLAYER.WIDTH - 8, PLAYER.HEIGHT * 0.25, { bl: 6, br: 6, tl: 0, tr: 0 });

      // Générer la texture
      graphics.generateTexture(`player_${index}`, PLAYER.WIDTH, PLAYER.HEIGHT);
      graphics.destroy();
    });
  }

  /**
   * Génère la texture des plateformes.
   * Style moderne avec dégradé et bord lumineux en haut.
   */
  generatePlatformTexture() {
    const graphics = this.add.graphics();
    const w = 32;
    const h = 32;

    // Corps de la plateforme (gris foncé)
    graphics.fillStyle(0x2a2a3e, 1);
    graphics.fillRect(0, 4, w, h - 4);

    // Surface brillante (ligne en haut)
    graphics.fillStyle(0x6366f1, 1);
    graphics.fillRect(0, 0, w, 4);

    // Léger highlight
    graphics.fillStyle(0x818cf8, 0.5);
    graphics.fillRect(0, 0, w, 2);

    graphics.generateTexture('platform_tile', w, h);
    graphics.destroy();
  }

  /**
   * Génère un fond d'écran avec un dégradé et des étoiles.
   */
  generateBackgroundTexture() {
    const graphics = this.add.graphics();
    const w = 1280;
    const h = 720;

    // Dégradé vertical (du bleu très foncé au noir)
    for (let y = 0; y < h; y++) {
      const ratio = y / h;
      const r = Math.floor(8 + ratio * 7);
      const g = Math.floor(8 + ratio * 5);
      const b = Math.floor(20 + ratio * 15);
      graphics.fillStyle(Phaser.Display.Color.GetColor(r, g, b), 1);
      graphics.fillRect(0, y, w, 1);
    }

    // Étoiles (petits points lumineux aléatoires)
    const rng = new Phaser.Math.RandomDataGenerator(['gunmayhem3']);
    for (let i = 0; i < 120; i++) {
      const x = rng.between(0, w);
      const y = rng.between(0, h * 0.7);
      const size = rng.between(1, 3);
      const alpha = rng.realInRange(0.3, 0.9);
      graphics.fillStyle(0xffffff, alpha);
      graphics.fillCircle(x, y, size);
    }

    graphics.generateTexture('background', w, h);
    graphics.destroy();
  }
}
