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
import { PLAYER } from '../config.js';
import { WEAPONS_DATA } from '../data/weaponsData.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  /**
   * preload — On laisse vide puisqu'on génère tout.
   */
  preload() {
    // Les assets sont générés procéduralement dans generateAssetsAndStart()
  }

  /**
   * create — Affiche l'écran visuel de chargement, puis génère les assets, puis change de scène.
   */
  create() {
    const { width, height } = this.scale;

    // ── Éléments de chargement visuels ──
    const loadingText = this.add.text(width / 2, height / 2 - 50, 'CHARGEMENT DES SYSTÈMES', {
        fontFamily: 'Outfit',
        fontSize: '32px',
        color: '#f8fafc',
        fontStyle: 'bold',
        stroke: '#0f172a',
        strokeThickness: 4
    }).setOrigin(0.5);

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x1e293b, 0.8);
    progressBox.fillRoundedRect(width / 2 - 160, height / 2, 320, 30, 8);
    progressBox.lineStyle(2, 0x94a3b8, 1);
    progressBox.strokeRoundedRect(width / 2 - 160, height / 2, 320, 30, 8);

    // Animation des 3 petits points
    let dotCount = 0;
    const dotTimer = this.time.addEvent({
        delay: 400,
        loop: true,
        callback: () => {
            dotCount = (dotCount + 1) % 4;
            loadingText.setText('CHARGEMENT DES SYSTÈMES' + '.'.repeat(dotCount));
        }
    });

    // Faux chargement (vu qu'on génère tout de façon procédurale, ça prend 0 frames)
    // On simule un petit chargement de 1sec pour que le joueur voie que le jeu s'est lancé
    let fakeProgress = 0;
    const loadTimer = this.time.addEvent({
        delay: 30, // Très rapide (30ms au lieu de 200ms) pour ne pas gêner le dev
        repeat: 5,  // x6 coups (0.2 * 5)
        callback: () => {
            fakeProgress += 0.2;
            progressBar.clear();
            progressBar.fillStyle(0x10b981, 1); // Vert d'avancement
            progressBar.fillRoundedRect(width / 2 - 150, height / 2 + 5, 300 * Math.min(fakeProgress, 1), 20, 6);
            
            // À la toute fin du "chargement", on exécute notre fonction de transition
            if (fakeProgress >= 1) {
                dotTimer.destroy();
                console.log("BootScene: Fake loading complete, generating assets...");
                this.generateAssetsAndStart();
            }
        }
    });
  }

  /**
   * Génère les textures procédurales une fois le chargement terminé, puis lance le menu.
   */
  generateAssetsAndStart() {
    console.log("BootScene: Generating textures...");
    // this.generateArenaTextures(); // This line was in the instruction but not in the original code, and no corresponding method exists. Keeping original calls.
    this.generatePlayerTextures();
    this.generatePlatformTexture(); // Renamed from generateObstacleTextures in the instruction to match original
    this.generateBackgroundTexture();
    this.generateProjectileTextures();
    this.generateWeaponPickupTextures();
    this.generateMuzzleFlashTexture();
    this.generateWeaponTextures();
    this.generateEffectTextures();

    console.log("BootScene: Generation complete, transitioning to MenuScene...");
    // Transition propre en fondu
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
        console.log("BootScene: Transitioning now!");
        this.scene.start('MenuScene');
    });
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
    const w = 1278; // 1280 - 2 (marge de texture)
    const h = 718;

    // Fond de base noir profond
    graphics.fillStyle(0x020205, 1);
    graphics.fillRect(0, 0, w, h);

    // Dessiner des nébuleuses (gradients circulaires doux)
    const bubbles = [
        { x: w * 0.2, y: h * 0.3, r: 400, color: 0x4f46e5, alpha: 0.15 },
        { x: w * 0.8, y: h * 0.7, r: 500, color: 0x7c3aed, alpha: 0.12 },
        { x: w * 0.5, y: h * 0.5, r: 600, color: 0x2563eb, alpha: 0.1 }
    ];

    bubbles.forEach(b => {
        for (let r = b.r; r > 0; r -= 10) {
            const alpha = (1 - r / b.r) * b.alpha;
            graphics.fillStyle(b.color, alpha);
            graphics.fillCircle(b.x, b.y, r);
        }
    });

    // Étoiles (petits points lumineux aléatoires)
    const rng = new Phaser.Math.RandomDataGenerator(['gunmayhem3_v2']);
    
    // Étoiles de fond (petites)
    for (let i = 0; i < 300; i++) {
      const x = rng.between(0, w);
      const y = rng.between(0, h);
      const alpha = rng.realInRange(0.1, 0.4);
      graphics.fillStyle(0xffffff, alpha);
      graphics.fillPoint(x, y);
    }

    // Étoiles brillantes (avec petit éclat)
    for (let i = 0; i < 40; i++) {
        const x = rng.between(0, w);
        const y = rng.between(0, h);
        const color = rng.pick([0xffffff, 0xdbeafe, 0xfee2e2]);
        const alpha = rng.realInRange(0.5, 1);
        
        graphics.fillStyle(color, alpha);
        graphics.fillCircle(x, y, 1.5);
        
        // Halo
        graphics.fillStyle(color, alpha * 0.3);
        graphics.fillCircle(x, y, 4);
    }

    graphics.generateTexture('background', w, h);
    graphics.destroy();
  }

  /**
   * Génère les textures des projectiles pour chaque type d'arme.
   * Chaque arme a un projectile de couleur et forme différente.
   */
  generateProjectileTextures() {
    const categories = {
        'pistol': { color: 0xfbbf24, size: 5 },
        'shotgun': { color: 0xf97316, size: 4 },
        'assault_rifle': { color: 0x10b981, size: 5 },
        'smg': { color: 0x38bdf8, size: 3 },
        'sniper': { color: 0xef4444, size: 8 },
        'special': { color: 0xa855f7, size: 8 },
        'lmg': { color: 0x6366f1, size: 5 }
    };

    Object.entries(categories).forEach(([type, config]) => {
      const graphics = this.add.graphics();
      const size = config.size;
      const canvasSize = size * 4;

      if (type === 'special' || type === 'sniper') {
        // Projectiles lourds : forme allongée avec traînée
        graphics.fillStyle(config.color, 1);
        graphics.fillRoundedRect(canvasSize / 2 - size * 1.5, canvasSize / 2 - size / 2, size * 3, size, size / 2);
        // Glow
        graphics.fillStyle(config.color, 0.3);
        graphics.fillCircle(canvasSize / 2, canvasSize / 2, size * 1.5);
      } else if (type === 'shotgun') {
        // Plombs : petit cercle
        graphics.fillStyle(config.color, 1);
        graphics.fillCircle(canvasSize / 2, canvasSize / 2, size);
      } else if (type === 'smg') {
        // SMG : petit tiret rapide
        graphics.fillStyle(config.color, 1);
        graphics.fillRoundedRect(canvasSize / 2 - size, canvasSize / 2 - size / 2, size * 2, size, size / 2);
      } else {
        // Standard : cercle lumineux
        graphics.fillStyle(config.color, 1);
        graphics.fillCircle(canvasSize / 2, canvasSize / 2, size);
        // Glow autour
        graphics.fillStyle(config.color, 0.3);
        graphics.fillCircle(canvasSize / 2, canvasSize / 2, size * 1.8);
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
    // On génère une texture "box" par catégorie pour les pickups
    const categories = ['Pistol', 'Shotgun', 'Assault Rifle', 'SMG', 'Sniper', 'Special', 'LMG'];
    const categoryColors = {
        'Pistol': 0xfbbf24,
        'Shotgun': 0xf97316,
        'Assault Rifle': 0x10b981,
        'SMG': 0x38bdf8,
        'Sniper': 0xef4444,
        'Special': 0xa855f7,
        'LMG': 0x6366f1
    };

    categories.forEach(cat => {
      const graphics = this.add.graphics();
      const s = 36;
      const color = categoryColors[cat] || 0xffffff;

      graphics.fillStyle(0x1e1e38, 0.9);
      graphics.fillRoundedRect(0, 0, s, s, 8);
      graphics.lineStyle(2, color, 0.8);
      graphics.strokeRoundedRect(0, 0, s, s, 8);
      
      // Petit symbole selon catégorie
      graphics.fillStyle(color, 0.3);
      graphics.fillCircle(s/2, s/2, 10);

      graphics.generateTexture(`pickup_box_${cat.toLowerCase().replace(' ', '_')}`, s, s);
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

  /**
   * Génère des textures simples pour chaque arme si les SVGs manquent.
   * On dessine un rectangle coloré avec quelques détails.
   */
  generateWeaponTextures() {
    const categoryColors = {
        'Pistol': 0x94a3b8,        // Gris bleu
        'Shotgun': 0x78350f,       // Brun
        'Assault Rifle': 0x064e3b, // Vert foncé
        'SMG': 0x1e3a8a,           // Bleu foncé
        'Sniper': 0x450a0a,        // Rouge sombre
        'Special': 0x581c87,       // Violet
        'LMG': 0x111827            // Noir/Gris très sombre
    };

    Object.values(WEAPONS_DATA).forEach(weapon => {
        // Ne pas écraser si déjà chargé (même si on sait que les SVGs manquent ici)
        if (this.textures.exists(weapon.assetKey)) return;

        const graphics = this.add.graphics();
        const color = categoryColors[weapon.category] || 0x64748b;
        
        // Dimensions basées sur la catégorie (augmentées pour visibilité)
        let w = 40;
        let h = 12;
        
        if (weapon.category === 'Pistol') { w = 24; h = 14; }
        else if (weapon.category === 'Shotgun') { w = 50; h = 16; }
        else if (weapon.category === 'Sniper') { w = 64; h = 12; }
        else if (weapon.category === 'Assault Rifle') { w = 54; h = 14; }
        else if (weapon.category === 'LMG') { w = 58; h = 18; }
        
        // Corps de l'arme (ombrage simple)
        graphics.fillStyle(color, 1);
        graphics.fillRect(0, 0, w, h);
        
        // Poignée
        graphics.fillRect(5, h, 10, 14);
        
        // Canon (plus sombre)
        const darker = Phaser.Display.Color.IntegerToColor(color).darken(20).color;
        graphics.fillStyle(darker, 1);
        graphics.fillRect(w - 10, 2, 10, h - 4);
        
        // Détail visuel (reflet)
        graphics.fillStyle(0xffffff, 0.2);
        graphics.fillRect(2, 2, w - 4, 2);

        graphics.generateTexture(weapon.assetKey, w, h + 14);
        graphics.destroy();
    });
  }

  /**
   * Génère les textures pour les effets spéciaux (explosions, fumée, impacts).
   */
  generateEffectTextures() {
    // 1. Particule d'impact (petit éclat)
    const impactGfx = this.add.graphics();
    impactGfx.fillStyle(0xffffff, 1);
    impactGfx.fillCircle(4, 4, 4);
    impactGfx.generateTexture('impact_particle', 8, 8);
    impactGfx.destroy();

    // 2. Particule de fumée (cercle flou)
    const smokeGfx = this.add.graphics();
    smokeGfx.fillStyle(0xcccccc, 0.4);
    smokeGfx.fillCircle(8, 8, 8);
    smokeGfx.generateTexture('smoke_particle', 16, 16);
    smokeGfx.destroy();

    // 3. Particule d'explosion (dégradé chaud)
    const expGfx = this.add.graphics();
    expGfx.fillStyle(0xffa500, 1);
    expGfx.fillCircle(8, 8, 8);
    expGfx.fillStyle(0xff4500, 0.7);
    expGfx.fillCircle(8, 8, 6);
    expGfx.generateTexture('explosion_particle', 16, 16);
    expGfx.destroy();

    // 4. Douille (casing) - petit trait jaune
    const casingGfx = this.add.graphics();
    casingGfx.fillStyle(0xfbbf24, 1);
    casingGfx.fillRect(0, 0, 4, 2);
    casingGfx.generateTexture('casing_particle', 4, 2);
    casingGfx.destroy();

    // 5. Particule d'ambiance menu (petit cercle bleu doux)
    const ambGfx = this.add.graphics();
    ambGfx.fillStyle(0x6366f1, 0.4);
    ambGfx.fillCircle(4, 4, 4);
    ambGfx.generateTexture('ambient_particle_menu', 8, 8);
    ambGfx.destroy();
  }
}
