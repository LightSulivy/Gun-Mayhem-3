/**
 * Player — Entité joueur.
 * 
 * Représente un personnage jouable dans l'arène.
 * Gère le mouvement, le saut, le double saut, et la détection de direction.
 * 
 * Hérite de Phaser.Physics.Arcade.Sprite pour bénéficier de :
 * - La physique arcade (gravité, vélocité, collisions)
 * - Le rendu automatique dans la scène
 * - Les animations (futures)
 * 
 * Utilisation :
 *   const player = new Player(scene, x, y, playerIndex);
 *   // Dans la game loop :
 *   player.handleInput(inputState);
 * 
 * @class Player
 * @extends Phaser.Physics.Arcade.Sprite
 */

import Phaser from 'phaser';
import { PLAYER, KILL_ZONE } from '../config.js';

export class Player extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene - La scène Phaser parente
   * @param {number} x - Position X de spawn
   * @param {number} y - Position Y de spawn
   * @param {number} playerIndex - Index du joueur (0-3), détermine la couleur
   */
  constructor(scene, x, y, playerIndex = 0) {
    super(scene, x, y, `player_${playerIndex}`);

    /** @type {number} Index du joueur (0-3) */
    this.playerIndex = playerIndex;

    /** @type {number} Nombre de sauts restants (reset quand on touche le sol) */
    this.jumpsRemaining = PLAYER.MAX_JUMPS;

    /** @type {boolean} Regarde-t-il à droite ? */
    this.facingRight = true;

    /** @type {number} Vies restantes */
    this.lives = PLAYER.LIVES;

    /** @type {boolean} Est-il vivant ? */
    this.isAlive = true;

    /** @type {boolean} Est-il invincible ? (après respawn) */
    this.isInvincible = false;

    /** @type {number} Pourcentage de knockback accumulé (style Smash Bros) */
    this.knockbackPercent = 0;

    /** @type {boolean} Est-il au sol ? (mis à jour chaque frame) */
    this.isGrounded = false;

    /** @type {boolean} Le bouton saut était-il déjà pressé ? (pour détecter le front montant) */
    this._jumpPressed = false;

    // ── Ajouter le sprite à la scène et à la physique ──
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // ── Configuration du corps physique ──
    this.body.setSize(PLAYER.WIDTH - 8, PLAYER.HEIGHT - 4); // Hitbox légèrement plus petite que le sprite
    this.body.setOffset(4, 4);
    this.setCollideWorldBounds(false); // On gère la kill zone nous-même
    this.body.setMaxVelocityY(800); // Limite la vitesse de chute

    // ── Indicateur visuel du joueur (numéro au-dessus) ──
    this.nameTag = scene.add.text(x, y - 45, `P${playerIndex + 1}`, {
      fontFamily: 'Outfit',
      fontSize: '14px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    // ── Indicateur de knockback % ──
    this.percentText = scene.add.text(x, y - 28, '0%', {
      fontFamily: 'Outfit',
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);
  }

  /**
   * Traite l'input normalisé et applique le mouvement.
   * Appelée chaque frame par la GameScene.
   * 
   * @param {Object} input - État des inputs normalisés
   * @param {boolean} input.left - Se déplacer à gauche
   * @param {boolean} input.right - Se déplacer à droite
   * @param {boolean} input.jump - Sauter
   * @param {boolean} input.down - Descendre (futur : traverser plateforme)
   * @param {boolean} input.shoot - Tirer (Phase 2)
   */
  handleInput(input) {
    if (!this.isAlive) return;

    // ── Détection du sol ──
    this.isGrounded = this.body.blocked.down || this.body.touching.down;

    // Reset les sauts quand on est au sol
    if (this.isGrounded) {
      this.jumpsRemaining = PLAYER.MAX_JUMPS;
    }

    // ── Mouvement horizontal ──
    if (input.left) {
      this.setVelocityX(-PLAYER.MOVE_SPEED);
      this.facingRight = false;
      this.setFlipX(true);
    } else if (input.right) {
      this.setVelocityX(PLAYER.MOVE_SPEED);
      this.facingRight = true;
      this.setFlipX(false);
    } else {
      // Décélération (pas d'arrêt instantané)
      this.setVelocityX(this.body.velocity.x * 0.8);
      if (Math.abs(this.body.velocity.x) < 10) {
        this.setVelocityX(0);
      }
    }

    // ── Saut (détection de front montant pour éviter le maintien) ──
    if (input.jump && !this._jumpPressed) {
      this.jump();
    }
    this._jumpPressed = input.jump;

    // ── Mise à jour des indicateurs visuels ──
    this.updateVisuals();

    // ── Vérification kill zone ──
    this.checkKillZone();
  }

  /**
   * Effectue un saut si possible (sauts restants > 0).
   * Consomme un saut du compteur.
   */
  jump() {
    if (this.jumpsRemaining > 0) {
      this.setVelocityY(PLAYER.JUMP_FORCE);
      this.jumpsRemaining--;

      // Petit effet visuel : compression/étirement (squash & stretch)
      this.scene.tweens.add({
        targets: this,
        scaleX: 0.85,
        scaleY: 1.15,
        duration: 80,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }
  }

  /**
   * Met à jour la position du nametag et du pourcentage au-dessus du joueur.
   */
  updateVisuals() {
    this.nameTag.setPosition(this.x, this.y - 45);
    this.percentText.setPosition(this.x, this.y - 28);
    this.percentText.setText(`${this.knockbackPercent}%`);

    // Couleur du pourcentage : blanc → jaune → rouge selon le %
    if (this.knockbackPercent < 50) {
      this.percentText.setColor('#ffffff');
    } else if (this.knockbackPercent < 100) {
      this.percentText.setColor('#fbbf24');
    } else if (this.knockbackPercent < 150) {
      this.percentText.setColor('#f97316');
    } else {
      this.percentText.setColor('#ef4444');
    }

    // Clignotement si invincible
    if (this.isInvincible) {
      this.setAlpha(Math.sin(this.scene.time.now * 0.01) * 0.3 + 0.7);
    } else {
      this.setAlpha(1);
    }
  }

  /**
   * Vérifie si le joueur est sorti de la kill zone.
   * Si oui, perd une vie et respawn.
   */
  checkKillZone() {
    if (
      this.x < KILL_ZONE.LEFT ||
      this.x > KILL_ZONE.RIGHT ||
      this.y < KILL_ZONE.TOP ||
      this.y > KILL_ZONE.BOTTOM
    ) {
      this.die();
    }
  }

  /**
   * Le joueur perd une vie.
   * Si des vies restent, il respawn. Sinon, il est éliminé.
   */
  die() {
    this.lives--;
    this.knockbackPercent = 0;

    if (this.lives > 0) {
      this.respawn();
    } else {
      this.eliminate();
    }

    // Émettre l'événement pour le HUD et les autres systèmes
    this.scene.events.emit('player-died', {
      player: this,
      livesRemaining: this.lives,
    });
  }

  /**
   * Réapparaît à un point de spawn aléatoire.
   * Temporairement invincible.
   */
  respawn() {
    const arenaConfig = this.scene.arenaConfig;
    const spawnPoints = arenaConfig.spawnPoints;
    const spawn = Phaser.Utils.Array.GetRandom(spawnPoints);

    this.setPosition(spawn.x, spawn.y);
    this.setVelocity(0, 0);
    this.knockbackPercent = 0;
    this.jumpsRemaining = PLAYER.MAX_JUMPS;
    this.isAlive = true;

    // Invincibilité temporaire
    this.isInvincible = true;
    this.scene.time.delayedCall(PLAYER.RESPAWN_INVINCIBILITY_MS, () => {
      this.isInvincible = false;
    });
  }

  /**
   * Élimine définitivement le joueur du round.
   */
  eliminate() {
    this.isAlive = false;
    this.setVisible(false);
    this.setActive(false);
    this.body.enable = false;
    this.nameTag.setVisible(false);
    this.percentText.setVisible(false);

    this.scene.events.emit('player-eliminated', {
      player: this,
    });
  }

  /**
   * Nettoyage quand le joueur est détruit.
   */
  destroy(fromScene) {
    if (this.nameTag) this.nameTag.destroy();
    if (this.percentText) this.percentText.destroy();
    super.destroy(fromScene);
  }
}
