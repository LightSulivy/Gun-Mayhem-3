/**
 * KnockbackSystem — Calcul et application du knockback.
 * 
 * Mécanisme central de Gun Mayhem (identique à Super Smash Bros) :
 * 
 * 1. Un projectile touche un joueur
 * 2. Le knockbackPercent du joueur AUGMENTE (+damage du projectile)
 * 3. Le recul appliqué = force × (1 + knockbackPercent / 100) × SCALING
 * 4. Plus le % est élevé → plus le joueur est propulsé loin
 * 5. Si éjecté hors de l'écran → perte d'une vie
 * 
 * Ce système NE gère PAS les collisions (c'est Phaser qui les détecte).
 * Il est appelé par la GameScene quand un overlap projectile↔joueur est détecté.
 * 
 * @class KnockbackSystem
 */

import Phaser from 'phaser';
import { KNOCKBACK } from '../config.js';

export class KnockbackSystem {
  /**
   * @param {Phaser.Scene} scene - La scène parente (pour les effets visuels)
   */
  constructor(scene) {
    /** @type {Phaser.Scene} */
    this.scene = scene;

    // Créer la texture de particule d'impact
    this.createImpactParticleTexture();
  }

  /**
   * Génère la texture utilisée pour les particules d'impact.
   */
  createImpactParticleTexture() {
    if (this.scene.textures.exists('impact_particle')) return;

    const gfx = this.scene.add.graphics();
    gfx.fillStyle(0xffffff, 1);
    gfx.fillCircle(4, 4, 4);
    gfx.generateTexture('impact_particle', 8, 8);
    gfx.destroy();
  }

  /**
   * Applique le knockback quand un projectile touche un joueur.
   * 
   * @param {Player} player - Le joueur touché
   * @param {Projectile} projectile - Le projectile qui l'a touché
   */
  applyHit(player, projectile) {
    // Ignorer si le joueur est invincible (après respawn)
    if (player.isInvincible) {
      projectile.kill('hit player (invincible)');
      return;
    }

    // Ignorer les auto-hits (touché par ses propres projectiles)
    if (projectile.owner === player) {
      return;
    }

    // 1. Augmenter le knockback %
    player.knockbackPercent += projectile.damage;
    if (player.knockbackPercent > KNOCKBACK.MAX_PERCENT) {
      player.knockbackPercent = KNOCKBACK.MAX_PERCENT;
    }

    // 2. Calculer la force de knockback
    const scaledForce = this.calculateKnockbackForce(
      projectile.knockbackForce,
      player.knockbackPercent
    );

    // 3. Déterminer la direction du knockback
    const direction = this.calculateDirection(player, projectile);

    // 4. Appliquer la vélocité
    player.setVelocity(
      direction.x * scaledForce,
      direction.y * scaledForce - KNOCKBACK.VERTICAL_BOOST // Toujours un peu vers le haut
    );

    // 5. Effets visuels
    this.createImpactEffect(player.x, player.y, projectile.weaponType);
    this.flashPlayer(player);

    // 6. Camera shake proportionnel à la force
    const shakeIntensity = Math.min(scaledForce / 5000, 0.015);
    this.scene.cameras.main.shake(100, shakeIntensity);

    // 7. Émettre l'événement
    this.scene.events.emit('player-hit', {
      player,
      attacker: projectile.owner,
      damage: projectile.damage,
      knockback: scaledForce,
    });

    // 8. Désactiver le projectile
    projectile.kill('hit player');
  }

  /**
   * Calcule la force de knockback en fonction du pourcentage accumulé.
   * 
   * Formule : force × (1 + knockbackPercent / 100 × scaling)
   * 
   * Exemples (avec BASE_FORCE=200, SCALING=1.8) :
   * -   0% → 200
   * -  50% → 380
   * - 100% → 560
   * - 200% → 920
   * 
   * @param {number} baseForce - Force de base du projectile
   * @param {number} percent - Pourcentage de knockback du joueur
   * @returns {number} Force de knockback finale
   */
  calculateKnockbackForce(baseForce, percent) {
    return baseForce * (1 + (percent / 100) * KNOCKBACK.SCALING);
  }

  /**
   * Calcule la direction du knockback (normalisée).
   * Le knockback va dans la direction opposée à l'arrivée du projectile,
   * avec un biais vers le haut pour favoriser l'éjection verticale.
   * 
   * @param {Player} player - Le joueur touché
   * @param {Projectile} projectile - Le projectile
   * @returns {{x: number, y: number}} Direction normalisée
   */
  calculateDirection(player, projectile) {
    // Direction basée sur la position relative
    let dx = player.x - projectile.x;
    let dy = player.y - projectile.y;

    // Normaliser
    const length = Math.sqrt(dx * dx + dy * dy) || 1;
    dx /= length;
    dy /= length;

    // Biais vers le haut (rend les éjections plus spectaculaires)
    dy = Math.min(dy, -0.3);

    // Re-normaliser après le biais
    const newLength = Math.sqrt(dx * dx + dy * dy);
    return {
      x: dx / newLength,
      y: dy / newLength,
    };
  }

  /**
   * Crée un effet de particules à l'impact.
   * La couleur et l'intensité varient selon le type d'arme.
   * 
   * @param {number} x - Position X de l'impact
   * @param {number} y - Position Y de l'impact
   * @param {string} weaponType - Type d'arme pour la couleur
   */
  createImpactEffect(x, y, weaponType) {
    const colorMap = {
      pistol: 0xfbbf24,   // Jaune
      shotgun: 0xf97316,  // Orange
      rocket: 0xef4444,   // Rouge
      smg: 0x38bdf8,      // Bleu clair
    };

    const countMap = {
      pistol: 6,
      shotgun: 8,
      rocket: 15,
      smg: 4,
    };

    const color = colorMap[weaponType] || 0xfbbf24;
    const count = countMap[weaponType] || 6;

    // Burst de particules
    this.scene.add.particles(x, y, 'impact_particle', {
      speed: { min: 80, max: 250 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.8, end: 0 },
      lifespan: { min: 200, max: 500 },
      tint: color,
      blendMode: 'ADD',
      emitting: false,
      quantity: count,
    }).explode(count);
  }

  /**
   * Flash le joueur en blanc pendant un court instant.
   * Feedback visuel immédiat qu'il a été touché.
   * 
   * @param {Player} player - Le joueur touché
   */
  flashPlayer(player) {
    player.setTint(0xffffff);
    this.scene.time.delayedCall(80, () => {
      if (player.active) {
        player.clearTint();
      }
    });
  }
}
