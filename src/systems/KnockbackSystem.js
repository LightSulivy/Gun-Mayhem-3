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

    // 4. Appliquer la vélocité (Impulsion pure)
    player.setVelocity(
      direction.x * scaledForce,
      direction.y * scaledForce - KNOCKBACK.VERTICAL_BOOST // Toujours un peu vers le haut
    );

    // 5. Appliquer le stun (perte de contrôle)
    player.stunTimer = KNOCKBACK.STUN_DURATION;

    // 6. Hitstop (petit gel de l'image pour l'impact)
    this.applyHitstop(30);

    // 7. Effets visuels
    this.createImpactEffect(player.x, player.y, projectile.weaponType, player);
    this.flashPlayer(player);

    // 8. Camera shake proportionnel à la force
    const shakeIntensity = Math.min(scaledForce / 4000, 0.025);
    this.scene.cameras.main.shake(120, shakeIntensity);

    // 9. Émettre l'événement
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
    // Dans Gun Mayhem, c'est principalement la vélocité du projectile qui compte
    // On utilise la direction du mouvement du projectile
    const projVelocity = projectile.body.velocity;
    let dx = projVelocity.x;
    let dy = projVelocity.y;

    // Si le projectile est immobile (rare), fallback sur position relative
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
        dx = player.x - projectile.x;
        dy = player.y - projectile.y;
    }

    // Normaliser
    const length = Math.sqrt(dx * dx + dy * dy) || 1;
    dx /= length;
    dy /= length;

    // Biais vers le haut (plus prononcé pour le feeling Gun Mayhem)
    // On veut que les joueurs décollent un peu à chaque coup
    dy = Math.min(dy, -0.4);

    // Re-normaliser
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
  createImpactEffect(x, y, weaponType, player) {
    const colorMap = {
      pistol: 0xfbbf24,   // Jaune
      shotgun: 0xf97316,  // Orange
      rocket: 0xef4444,   // Rouge
      smg: 0x38bdf8,      // Bleu clair
      sniper: 0xffffff,   // Blanc
      special: 0xa855f7,  // Violet
    };

    const countMap = {
      pistol: 10,
      shotgun: 15,
      rocket: 25,
      smg: 6,
      sniper: 20,
      special: 30
    };

    const color = colorMap[weaponType] || 0xfbbf24;
    const count = countMap[weaponType] || 10;
    const playerColor = player ? player.scene.PLAYER_COLORS?.[player.playerIndex] || 0xffffff : 0xffffff;

    // 1. Éclat de l'arme
    this.scene.add.particles(x, y, 'impact_particle', {
      speed: { min: 100, max: 300 },
      angle: { min: 0, max: 360 },
      scale: { start: 1, end: 0 },
      lifespan: { min: 300, max: 600 },
      tint: color,
      blendMode: 'ADD',
       emitting: false
    }).explode(count);

    // 2. "Sang" (particules de la couleur du joueur)
    const bloodCount = Math.floor(count * 1.5);
    this.scene.add.particles(x, y, 'impact_particle', {
      speed: { min: 50, max: 200 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.6, end: 0 },
      lifespan: { min: 400, max: 800 },
      tint: playerColor,
      gravityY: 400,
      emitting: false
    }).explode(bloodCount);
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

  /**
   * Gel temporairement la physique pour accentuer l'impact.
   * 
   * @param {number} duration - Durée en ms
   */
  applyHitstop(duration) {
    this.scene.physics.world.pause();
    this.scene.time.delayedCall(duration, () => {
      this.scene.physics.world.resume();
    });
  }
}
