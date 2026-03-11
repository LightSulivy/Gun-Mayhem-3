/**
 * BootScene — Scène de démarrage.
 * 
 * Responsabilités :
 * - Générer les textures de base à la volée (pas besoin de fichiers image pour le prototype)
 * - Afficher un écran de chargement
 * - Transitionner vers la GameScene
 * 
 * Note : On génère les sprites procéduralement (formes géométriques)
 * pour pouvoir travailler sur le gameplay sans dépendre d'assets graphiques.
 * Les vrais sprites seront ajoutés en Phase 6.
 * 
 * @class BootScene
 * @extends Phaser.Scene
 */

import Phaser from 'phaser';
import { PLAYER, WEAPONS } from '../config.js';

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
    this.generateProjectileTextures();
    this.generateWeaponPickupTextures();
    this.generateMuzzleFlashTexture();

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

  /**
   * Génère les textures des projectiles pour chaque type d'arme.
   * Chaque arme a un projectile de couleur et forme différente.
   */
  generateProjectileTextures() {
    Object.entries(WEAPONS).forEach(([type, config]) => {
      const graphics = this.add.graphics();
      const size = config.projectileSize;
      const canvasSize = size * 4;

      if (type === 'rocket') {
        // Roquette : forme allongée avec traînée
        graphics.fillStyle(config.projectileColor, 1);
        graphics.fillRoundedRect(canvasSize / 2 - size * 1.5, canvasSize / 2 - size / 2, size * 3, size, size / 2);
        // Flamme à l'arrière
        graphics.fillStyle(0xfbbf24, 0.8);
        graphics.fillTriangle(
          canvasSize / 2 - size * 1.5, canvasSize / 2 - size / 2,
          canvasSize / 2 - size * 1.5, canvasSize / 2 + size / 2,
          canvasSize / 2 - size * 2.5, canvasSize / 2
        );
      } else if (type === 'shotgun') {
        // Plombs : petit cercle
        graphics.fillStyle(config.projectileColor, 1);
        graphics.fillCircle(canvasSize / 2, canvasSize / 2, size);
        // Glow
        graphics.fillStyle(config.projectileColor, 0.3);
        graphics.fillCircle(canvasSize / 2, canvasSize / 2, size * 1.8);
      } else if (type === 'smg') {
        // SMG : petit tiret rapide
        graphics.fillStyle(config.projectileColor, 1);
        graphics.fillRoundedRect(canvasSize / 2 - size, canvasSize / 2 - size / 2, size * 2, size, size / 2);
        // Glow
        graphics.fillStyle(config.projectileColor, 0.2);
        graphics.fillRoundedRect(canvasSize / 2 - size * 1.5, canvasSize / 2 - size, size * 3, size * 2, size);
      } else {
        // Pistolet : cercle lumineux
        graphics.fillStyle(config.projectileColor, 1);
        graphics.fillCircle(canvasSize / 2, canvasSize / 2, size);
        // Glow autour
        graphics.fillStyle(config.projectileColor, 0.3);
        graphics.fillCircle(canvasSize / 2, canvasSize / 2, size * 2);
      }

      graphics.generateTexture(`bullet_${type}`, canvasSize, canvasSize);
      graphics.destroy();
    });
  }

  /**
   * Génère les textures des pickups d'armes au sol.
   * Icônes simples mais reconnaissables.
   */
  generateWeaponPickupTextures() {
    Object.entries(WEAPONS).forEach(([type, config]) => {
      if (type === 'pistol') return; // Le pistolet n'est pas un pickup

      const graphics = this.add.graphics();
      const s = 32; // Taille du sprite

      // Fond de la boîte
      graphics.fillStyle(0x1e1e38, 0.9);
      graphics.fillRoundedRect(0, 0, s, s, 6);
      graphics.lineStyle(2, config.projectileColor, 0.8);
      graphics.strokeRoundedRect(0, 0, s, s, 6);

      // Icône de l'arme (simplifiée)
      graphics.fillStyle(config.projectileColor, 1);
      if (type === 'shotgun') {
        // Deux tubes
        graphics.fillRect(6, 12, 20, 3);
        graphics.fillRect(6, 17, 20, 3);
        graphics.fillRect(4, 10, 4, 12);
      } else if (type === 'rocket') {
        // Tube large avec pointe
        graphics.fillRect(6, 13, 18, 6);
        graphics.fillTriangle(24, 13, 24, 19, 28, 16);
        graphics.fillRect(4, 11, 4, 10);
      } else if (type === 'smg') {
        // Forme compacte
        graphics.fillRect(8, 12, 16, 4);
        graphics.fillRect(8, 16, 6, 6);
        graphics.fillRect(6, 10, 4, 8);
      }

      graphics.generateTexture(`weapon_${type}`, s, s);
      graphics.destroy();
    });
  }

  /**
   * Génère la texture du flash de tir (muzzle flash).
   */
  generateMuzzleFlashTexture() {
    const graphics = this.add.graphics();
    const size = 16;

    // Étoile brillante
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(size / 2, size / 2, 3);
    graphics.fillStyle(0xfbbf24, 0.6);
    graphics.fillCircle(size / 2, size / 2, 6);
    graphics.fillStyle(0xfbbf24, 0.2);
    graphics.fillCircle(size / 2, size / 2, 8);

    graphics.generateTexture('muzzle_flash', size, size);
    graphics.destroy();
  }
}
