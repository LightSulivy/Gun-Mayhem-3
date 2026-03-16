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
import { PLAYER, KILL_ZONE, KNOCKBACK } from '../config.js';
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
    this._upPressed = false;

    /** @type {Weapon} Arme actuellement équipée */
    this.currentWeapon = new Weapon('m1911');

    /** @type {boolean} Le bouton tir est-il maintenu ? */
    this._shootHeld = false;

    /** @type {number} Timer de stun (ms) - empêche les inputs */
    this.stunTimer = 0;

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

    // ── Indicateur Flèche Hors-Ecran ──
    this.offScreenIndicator = scene.add.graphics()
      .setDepth(200)
      .setVisible(false);

    // ── Sprite de l'arme en main ──
    this.weaponSprite = scene.add.image(x, y, this.currentWeapon.assetKey);
    this.weaponSprite.setOrigin(0.2, 0.5); // Pivot légèrement vers l'arrière pour la main
    this.weaponSprite.setScale(1.0);
    this.weaponSprite.setDepth(this.depth + 1);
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

    // ── Gestion du stun ──
    if (this.stunTimer > 0) {
        this.stunTimer -= this.scene.game.loop.delta;
        // On ralentit moins vite si on est stun (vol plané)
        this.setVelocityX(this.body.velocity.x * 0.98);
        this.updateVisuals();
        return;
    }

    // ── Détection du sol ──
    const wasGrounded = this.isGrounded;
    this.isGrounded = this.body.blocked.down || this.body.touching.down;

    // Reset les sauts quand on est au sol
    if (this.isGrounded) {
      this.jumpsRemaining = PLAYER.MAX_JUMPS;
      
      // Effet de squash à l'atterrissage
      if (!wasGrounded) {
          this.scene.tweens.add({
              targets: this,
              scaleX: 1.2,
              scaleY: 0.8,
              duration: 100,
              yoyo: true,
              ease: 'Quad.easeOut'
          });
      }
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

    // Effet de fumée en courant
    if (this.isGrounded && Math.abs(this.body.velocity.x) > 100 && Math.random() < 0.2) {
        this.createSmoke(this.x, this.y + PLAYER.HEIGHT/2);
    }

    // ── Saut (détection de front montant sur la touche UP) ──
    if (input.up && !this._upPressed) {
      this.jump();
    }
    this._upPressed = input.up;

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

      // Effet de fumée au saut
      this.createSmoke(this.x, this.y + PLAYER.HEIGHT/2);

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
      const fireData = {
        x: fireX,
        y: fireY,
        angle: finalAngle,
        weapon: this.currentWeapon,
        owner: this,
      };

      this.scene.events.emit('fire-projectile', fireData);

      // En mode en ligne, on informe aussi le serveur
      if (this.scene.isOnline && this === this.scene.localPlayer) {
          this.scene.network.sendFire({
              x: fireX,
              y: fireY,
              angle: finalAngle,
              weaponId: this.currentWeapon.id,
              socketId: this.socketId
          });
      }
    });

    // Effet de muzzle flash
    this.createMuzzleFlash(fireX, fireY);
    
    // Éjecter une douille (shell casing)
    this.createShellCasing(fireX - direction * 10, fireY);

    // Recul sur le tireur (style Gun Mayhem : propulsion par le tir)
    const recoilForce = this.currentWeapon.knockbackForce * KNOCKBACK.RECOIL_FACTOR;
    this.setVelocityX(this.body.velocity.x - direction * recoilForce);
    
    // Si on est en l'air, le tir vers le bas ou le haut affecte aussi la vélocité Y
    // (A venir si on ajoute la visée verticale, pour l'instant recul horizontal uniquement)

    // Si l'arme est vide, revenir au pistolet
    if (isEmpty) {
      this.scene.time.delayedCall(200, () => {
        this.equipWeapon(new Weapon('m1911'));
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
   * Crée une douille éjectée lors du tir.
   */
  createShellCasing(x, y) {
    const direction = this.facingRight ? -1 : 1;
    const casing = this.scene.add.image(x, y, 'casing_particle');
    
    this.scene.physics.add.existing(casing);
    casing.body.setVelocity(
        direction * Phaser.Math.Between(50, 150), 
        Phaser.Math.Between(-100, -200)
    );
    casing.body.setAngularVelocity(Phaser.Math.Between(500, 1000));
    casing.body.setBounce(0.3);
    
    // Auto-destruction
    this.scene.time.delayedCall(1000, () => {
        if (!casing.active) return;
        this.scene.tweens.add({
            targets: casing,
            alpha: 0,
            duration: 200,
            onComplete: () => casing.destroy()
        });
    });
  }

  /**
   * Crée un petit nuage de fumée.
   */
  createSmoke(x, y) {
    if (!this.scene.textures.exists('smoke_particle')) return;
    
    const smoke = this.scene.add.image(x, y, 'smoke_particle')
        .setScale(Phaser.Math.FloatBetween(0.4, 0.8))
        .setAlpha(0.6)
        .setDepth(this.depth - 1);
        
    this.scene.tweens.add({
        targets: smoke,
        y: y - 20,
        x: x + Phaser.Math.Between(-10, 10),
        alpha: 0,
        scale: 1.2,
        duration: 400,
        onComplete: () => smoke.destroy()
    });
  }

  /**
   * Équipe une nouvelle arme.
   * 
   * @param {Weapon} weapon - La nouvelle arme à équiper
   */
  equipWeapon(weapon) {
    this.currentWeapon = weapon;

    // Mettre à jour le sprite de l'arme
    if (this.scene.textures.exists(weapon.assetKey)) {
        this.weaponSprite.setTexture(weapon.assetKey);
    }

    // Afficher le nom de l'arme brièvement si ce n'est pas le pistolet
    if (weapon.category !== 'Pistol') {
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
      this.alpha = 1;
    }

    // -- Mise à jour de la position de l'arme --
    if (this.weaponSprite) {
        const direction = this.facingRight ? 1 : -1;
        // Position au niveau de la "main" (milieu du corps, décalé vers l'avant)
        this.weaponSprite.setPosition(this.x + (direction * 5), this.y + 2);
        this.weaponSprite.setFlipX(!this.facingRight);
        this.weaponSprite.setVisible(this.isAlive);
        
        // Petit angle selon si on bouge ou saute
        if (!this.isGrounded) {
            this.weaponSprite.setAngle(direction * 15);
        } else if (Math.abs(this.body.velocity.x) > 10) {
            this.weaponSprite.setAngle(direction * (Math.sin(this.scene.time.now * 0.01) * 5));
        } else {
            this.weaponSprite.setAngle(0);
        }

        // Si on regarde à gauche, on décale l'origine pour que la rotation/flip soit correcte
        this.weaponSprite.setOrigin(this.facingRight ? 0.2 : 0.8, 0.5);
    }

    // -- Gestion de la flèche hors-écran --
    const margin = 30; // Marge du bord de l'écran (pixels)
    const isOutLeft = this.x < 0;
    const isOutRight = this.x > 1280; // GAME_WIDTH
    const isOutTop = this.y < 0;
    const isOutBottom = this.y > 720; // GAME_HEIGHT
    
    if ((isOutLeft || isOutRight || isOutTop || isOutBottom) && this.isAlive) {
        this.offScreenIndicator.setVisible(true);
        this.nameTag.setVisible(false);
        this.percentText.setVisible(false);
        this.weaponText.setVisible(false);

        // Clamp les coordonnées sur les bords de l'écran visible
        let indX = Phaser.Math.Clamp(this.x, margin, 1280 - margin);
        let indY = Phaser.Math.Clamp(this.y, margin, 720 - margin);
        
        // Calculer l'angle vers le vrai joueur
        const angle = Phaser.Math.Angle.Between(indX, indY, this.x, this.y);
        
        this.offScreenIndicator.clear();
        this.offScreenIndicator.fillStyle(PLAYER.COLORS[this.playerIndex], 1);
        this.offScreenIndicator.lineStyle(3, 0x000000, 1);
        
        this.offScreenIndicator.save();
        this.offScreenIndicator.translateCanvas(indX, indY);
        this.offScreenIndicator.rotateCanvas(angle);
        
        // Dessiner le triangle (pointe vers la droite / vers l'angle)
        this.offScreenIndicator.beginPath();
        this.offScreenIndicator.moveTo(20, 0); // Pointe
        this.offScreenIndicator.lineTo(-15, -12);
        this.offScreenIndicator.lineTo(-15, 12);
        this.offScreenIndicator.closePath();
        this.offScreenIndicator.fillPath();
        this.offScreenIndicator.strokePath();
        
        this.offScreenIndicator.restore();
    } else {
        this.offScreenIndicator.setVisible(false);
        this.nameTag.setVisible(this.isAlive);
        this.percentText.setVisible(this.isAlive);
        this.weaponText.setVisible(this.isAlive);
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
   * Réapparaît en tombant du ciel.
   * On prend le X d'un point de spawn aléatoire mais on le place au-dessus de l'écran.
   */
  respawn() {
    const spawnPoints = this.scene.arenaConfig.spawnPoints;
    const spawn = Phaser.Utils.Array.GetRandom(spawnPoints);

    // Positionner au-dessus de l'écran (Y négatif)
    this.setPosition(spawn.x, -100);
    
    // Reset physique
    this.setVelocity(0, 0);
    this.body.setAllowGravity(true);
    
    this.knockbackPercent = 0;
    this.jumpsRemaining = PLAYER.MAX_JUMPS;
    this.isAlive = true;

    // Revenir au pistolet
    this.currentWeapon = new Weapon('m1911');

    // Invincibilité temporaire (plus longue pour couvrir la chute)
    this.isInvincible = true;
    this.scene.time.delayedCall(PLAYER.RESPAWN_INVINCIBILITY_MS + 1000, () => {
      this.isInvincible = false;
    });

    // Effet visuel : Particules de traînée pendant la chute
    const trail = this.scene.add.particles(0, 0, 'impact_particle', {
        follow: this,
        speed: { min: 20, max: 50 },
        scale: { start: 0.6, end: 0 },
        alpha: { start: 0.5, end: 0 },
        lifespan: 400,
        tint: PLAYER.COLORS[this.playerIndex],
        frequency: 50
    });

    // Détruire la traînée une fois au sol
    this.scene.time.addEvent({
        delay: 100,
        repeat: 50,
        callback: () => {
            if (this.isGrounded || !this.isAlive) trail.destroy();
        }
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
    if (this.offScreenIndicator) this.offScreenIndicator.setVisible(false);
    if (this.weaponSprite) this.weaponSprite.setVisible(false);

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
    if (this.offScreenIndicator) this.offScreenIndicator.destroy();
    if (this.weaponSprite) this.weaponSprite.destroy();
    super.destroy(fromScene);
  }
}
