/**
 * Projectile — Un projectile tiré par une arme.
 * 
 * Utilise un OBJECT POOL via Phaser.Physics.Arcade.Sprite :
 * - Les projectiles ne sont jamais créés/détruits pendant le jeu
 * - Ils sont activés (fire) et désactivés (kill) selon les besoins
 * - Le pool est géré par le groupe Phaser dans GameScene
 * 
 * Cela évite le garbage collection et améliore les performances,
 * surtout avec des armes à tir rapide comme le SMG.
 * 
 * @class Projectile
 * @extends Phaser.Physics.Arcade.Sprite
 */

import Phaser from 'phaser';

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene - La scène parente
   * @param {number} x - Position X initiale
   * @param {number} y - Position Y initiale
   */
  constructor(scene, x, y) {
    super(scene, x, y, 'bullet_pistol');

    // Force rendering & physics
    scene.add.existing(this);
    scene.physics.add.existing(this);

    /** @type {Player|null} Le joueur qui a tiré ce projectile */
    this.owner = null;

    /** @type {number} Dégâts (knockback % ajouté quand touche un joueur) */
    this.damage = 0;

    /** @type {number} Force de knockback appliquée */
    this.knockbackForce = 0;

    /** @type {string} Type d'arme source (pour les effets visuels) */
    this.weaponType = 'pistol';

    /** @type {number} Durée de vie en ms (auto-destruction si trop vieux) */
    this.lifespan = 3000;

    /** @type {number} Timestamp de création */
    this._spawnTime = 0;
  }

  /**
   * Active et lance le projectile dans une direction.
   * 
   * @param {number} x - Position X de départ
   * @param {number} y - Position Y de départ
   * @param {number} angle - Angle de tir en degrés (0 = droite, 90 = bas)
   * @param {Object} weaponConfig - Configuration de l'arme source
   * @param {number} weaponConfig.damage - Dégâts du projectile
   * @param {number} weaponConfig.knockbackForce - Force de knockback
   * @param {number} weaponConfig.projectileSpeed - Vitesse du projectile
   * @param {number} weaponConfig.projectileSize - Taille du projectile
   * @param {number} weaponConfig.projectileColor - Couleur du projectile
   * @param {string} weaponConfig.type - Type d'arme
   * @param {Player} owner - Le joueur qui tire
   */
  fire(x, y, angle, weaponConfig, owner) {
    // Réactiver le projectile
    this.setActive(true);
    this.setVisible(true);
    this.body.enable = true;
    this.body.reset(x, y);

    // Position et propriétés
    this.owner = owner;
    this.damage = weaponConfig.damage;
    this.knockbackForce = weaponConfig.knockbackForce;
    this.weaponType = weaponConfig.type;
    this._lifespanTimer = 0;

    // Texture selon le type d'arme
    this.setTexture(`bullet_${weaponConfig.type}`);

    // Taille du corps physique
    const size = weaponConfig.projectileSize || 6;
    this.body.setSize(size * 2, size * 2);
    this.body.setOffset(
      (this.width - size * 2) / 2,
      (this.height - size * 2) / 2
    );

    // Vélocité basée sur l'angle
    const radians = Phaser.Math.DegToRad(angle);
    const speed = weaponConfig.projectileSpeed;
    this.setVelocity(
      Math.cos(radians) * speed,
      Math.sin(radians) * speed
    );

    // Les roquettes ont de la gravité, les autres non
    if (weaponConfig.type === 'rocket') {
      this.body.setAllowGravity(true);
      this.body.gravity.y = -600; // Compense partiellement la gravité, arc léger
    } else {
      this.body.setAllowGravity(false);
    }

    // Rotation visuelle pour pointer dans la direction de tir
    this.setRotation(radians);

    // Taille visuelle selon l'arme
    const scaleMap = { pistol: 1, shotgun: 0.7, rocket: 1.5, smg: 0.6 };
    this.setScale(scaleMap[weaponConfig.type] || 1);
  }

  /**
   * Mise à jour chaque frame — vérifie la durée de vie.
   * 
   * @param {number} time - Temps actuel
   * @param {number} delta - Delta time
   */
  preUpdate(time, delta) {
    super.preUpdate(time, delta);

    // Accumuler le temps de vie
    this._lifespanTimer += delta;

    // Auto-destruction si trop vieux
    if (this._lifespanTimer > this.lifespan) {
      this.kill('lifespan');
      return;
    }

    // Désactiver si hors écran (avec marge)
    if (this.x < -100 || this.x > 1380 || this.y < -100 || this.y > 820) {
      this.kill('out of bounds');
    }
  }

  /**
   * Désactive le projectile et le remet dans le pool.
   */
   kill(reason = 'unknown') {
    // Si c'est une roquette, créer une explosion
    if (this.weaponType === 'rocket' && (reason === 'hit player' || reason === 'hit platform')) {
        this.createExplosion(this.x, this.y);
    }
    
    this.setActive(false);
    this.setVisible(false);
    this.body.enable = false;
    this.setVelocity(0, 0);
  }

  /**
   * Crée un effet d'explosion visuel.
   */
  createExplosion(x, y) {
    if (!this.scene.textures.exists('explosion_particle')) return;
    
    // Particules de feu
    this.scene.add.particles(x, y, 'explosion_particle', {
        speed: { min: 50, max: 200 },
        angle: { min: 0, max: 360 },
        scale: { start: 1, end: 0 },
        lifespan: { min: 300, max: 800 },
        gravityY: 100,
        blendMode: 'ADD',
        emitting: false
    }).explode(20);
    
    // Particules de fumée
    this.scene.add.particles(x, y, 'smoke_particle', {
        speed: { min: 20, max: 100 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.5, end: 1.5 },
        alpha: { start: 0.5, end: 0 },
        lifespan: { min: 500, max: 1200 },
        emitting: false
    }).explode(15);
    
    // Camera shake plus fort à l'explosion
    this.scene.cameras.main.shake(200, 0.01);
  }
}
