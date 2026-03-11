/**
 * Player — Entité joueur.
 * 
 * Représente un personnage jouable dans l'arène.
 * Gère le mouvement, le saut, le double saut, le tir, et les armes.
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
 * Phase 2 : Ajout du système de tir + armes.
 * 
 * @class Player
 * @extends Phaser.Physics.Arcade.Sprite
 */

import Phaser from 'phaser';
import { PLAYER, KILL_ZONE, WEAPONS } from '../config.js';
import { Weapon } from './Weapon.js';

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

    /** @type {Weapon} Arme actuellement équipée */
    this.currentWeapon = new Weapon('pistol');

    /** @type {boolean} Le bouton tir est-il maintenu ? */
    this._shootHeld = false;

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

    // ── Indicateur d'arme (petit texte sous le nametag) ──
    this.weaponText = scene.add.text(x, y + PLAYER.HEIGHT / 2 + 8, '', {
      fontFamily: 'Outfit',
      fontSize: '10px',
      color: '#9ca3af',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setAlpha(0);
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
   * @param {boolean} input.shoot - Tirer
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

    // ── Tir ──
    if (input.shoot) {
      this.shoot();
    }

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
   * Tente de tirer avec l'arme actuelle.
   * Vérifie la cadence de tir et les munitions.
   * Si l'arme est vide, revient automatiquement au pistolet.
   */
  shoot() {
    const currentTime = this.scene.time.now;

    if (!this.currentWeapon.canFire(currentTime)) return;

    // Consommer la munition
    const isEmpty = this.currentWeapon.fire(currentTime);

    // Calculer le point d'origine du tir (devant le joueur)
    const direction = this.facingRight ? 1 : -1;
    const fireX = this.x + direction * (PLAYER.WIDTH / 2 + 5);
    const fireY = this.y - 5; // Légèrement au-dessus du centre

    // Angle de base (0° = droite, 180° = gauche)
    const baseAngle = this.facingRight ? 0 : 180;

    // Récupérer les angles de dispersion
    const fireAngles = this.currentWeapon.getFireAngles();

    // Créer un projectile pour chaque angle
    fireAngles.forEach(angleOffset => {
      let finalAngle = baseAngle + angleOffset;
      
      // Ajouter un léger aléa pour le SMG
      if (this.currentWeapon.type === 'smg') {
        finalAngle += Phaser.Math.Between(-3, 3);
      }

      // Demander à la GameScene de spawner le projectile
      this.scene.events.emit('fire-projectile', {
        x: fireX,
        y: fireY,
        angle: finalAngle,
        weapon: this.currentWeapon,
        owner: this,
      });
    });

    // Effet de muzzle flash
    this.createMuzzleFlash(fireX, fireY);

    // Léger recul sur le tireur
    this.setVelocityX(this.body.velocity.x - direction * 30);

    // Si l'arme est vide, revenir au pistolet
    if (isEmpty) {
      this.scene.time.delayedCall(200, () => {
        this.equipWeapon(new Weapon('pistol'));
      });
    }
  }

  /**
   * Crée un effet visuel de flash au bout de l'arme.
   * 
   * @param {number} x - Position X du flash
   * @param {number} y - Position Y du flash
   */
  createMuzzleFlash(x, y) {
    if (!this.scene.textures.exists('muzzle_flash')) return;

    const flash = this.scene.add.image(x, y, 'muzzle_flash')
      .setBlendMode('ADD')
      .setScale(1.5)
      .setDepth(10);

    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 2.5,
      duration: 100,
      onComplete: () => flash.destroy(),
    });
  }

  /**
   * Équipe une nouvelle arme.
   * 
   * @param {Weapon} weapon - La nouvelle arme à équiper
   */
  equipWeapon(weapon) {
    this.currentWeapon = weapon;

    // Afficher le nom de l'arme brièvement si ce n'est pas le pistolet
    if (weapon.type !== 'pistol') {
      this.weaponText.setText(weapon.displayName);
      this.weaponText.setAlpha(1);
      this.scene.tweens.add({
        targets: this.weaponText,
        alpha: 0,
        duration: 500,
        delay: 1500,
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
    this.weaponText.setPosition(this.x, this.y + PLAYER.HEIGHT / 2 + 10);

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
   * Revient au pistolet de base.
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

    // Revenir au pistolet
    this.currentWeapon = new Weapon('pistol');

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
    this.weaponText.setVisible(false);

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
    if (this.weaponText) this.weaponText.destroy();
    super.destroy(fromScene);
  }
}
