/**
 * GameScene — La scène de jeu principale.
 * 
 * C'est ici que tout le gameplay se déroule :
 * - Création de l'arène (plateformes)
 * - Gestion des joueurs
 * - Système de projectiles (object pool)
 * - Système de knockback
 * - Spawn d'armes
 * - Boucle de jeu (update)
 * - Détection des conditions de victoire
 * 
 * Phase 2 : Ajout du combat (projectiles, knockback, armes).
 * 
 * Flux :
 * 1. create() → Construit l'arène, joueurs, projectiles, collisions
 * 2. update() → Chaque frame : inputs, joueurs, armes, éliminations
 * 
 * @class GameScene
 * @extends Phaser.Scene
 */

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, ARENAS, PLAYER, WEAPONS } from '../config.js';
import { Player } from '../entities/Player.js';
import { Projectile } from '../entities/Projectile.js';
import { InputManager } from '../systems/InputManager.js';
import { KnockbackSystem } from '../systems/KnockbackSystem.js';
import { WeaponSystem } from '../systems/WeaponSystem.js';
import { HUD } from '../ui/HUD.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  /**
   * init — Reçoit les données de la scène précédente.
   * @param {Object} data - Données de configuration du round
   * @param {string} [data.arena='classic'] - Nom de l'arène à charger
   * @param {number} [data.playerCount=2] - Nombre de joueurs
   */
  init(data = {}) {
    this.arenaName = data.arena || 'classic';
    this.playerCount = data.playerCount || 2;
  }

  /**
   * create — Construit la scène de jeu.
   * Appelée une seule fois quand la scène démarre.
   */
  create() {
    // ── Configuration de l'arène ──
    this.arenaConfig = ARENAS[this.arenaName];

    // ── Fond d'écran ──
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'background');

    // ── Particules décoratives (flottantes en arrière-plan) ──
    this.createAmbientParticles();

    // ── Plateformes ──
    this.platforms = this.physics.add.staticGroup();
    this.createPlatforms();

    // ── Joueurs ──
    this.players = [];
    this.createPlayers();

    // ── Pool de projectiles ──
    this.projectiles = this.physics.add.group({
      classType: Projectile,
      maxSize: 100,        // Pool de 100 projectiles max
      runChildUpdate: true, // Appelle preUpdate sur chaque projectile actif
    });

    // ── Système de knockback ──
    this.knockbackSystem = new KnockbackSystem(this);

    // ── Système d'armes (spawn sur la map) ──
    this.weaponSystem = new WeaponSystem(this, this.platforms, this.players);

    // ── Collisions ──
    // Joueurs ↔ Plateformes
    this.physics.add.collider(this.players, this.platforms);

    // Projectiles ↔ Joueurs (overlap, pas collision, pour gérer le knockback)
    this.physics.add.overlap(
      this.projectiles,
      this.players,
      this.onProjectileHitPlayer,
      null,
      this
    );

    // Projectiles ↔ Plateformes (destruction au contact)
    this.physics.add.collider(
      this.projectiles,
      this.platforms,
      this.onProjectileHitPlatform,
      null,
      this
    );

    // ── Système d'input ──
    this.inputManager = new InputManager(this);

    // ── Interface (HUD) ──
    this.hud = new HUD(this, this.players);

    // ── Écouteurs d'événements ──
    this.events.on('player-eliminated', this.onPlayerEliminated, this);
    this.events.on('player-died', this.onPlayerDied, this);
    this.events.on('fire-projectile', this.onFireProjectile, this);

    // ── Texte d'aide ──
    this.createHelpText();

    // ── État du round ──
    this.roundEnded = false;
  }

  /**
   * Crée les plateformes de l'arène à partir de la configuration.
   * Chaque plateforme est un TileSprite pour un look répétitif propre.
   */
  createPlatforms() {
    this.arenaConfig.platforms.forEach((platConfig) => {
      // Créer un TileSprite pour la répétition de texture
      const platform = this.add.tileSprite(
        platConfig.x,
        platConfig.y,
        platConfig.width,
        platConfig.height,
        'platform_tile'
      );

      // Ajouter à la physique en tant que corps statique
      this.physics.add.existing(platform, true); // true = statique

      // Ajuster le corps physique
      platform.body.setSize(platConfig.width, platConfig.height);
      platform.body.setOffset(0, 0);

      this.platforms.add(platform);
    });
  }

  /**
   * Crée les joueurs aux points de spawn de l'arène.
   */
  createPlayers() {
    for (let i = 0; i < this.playerCount; i++) {
      const spawn = this.arenaConfig.spawnPoints[i];
      const player = new Player(this, spawn.x, spawn.y, i);
      this.players.push(player);
    }
  }

  /**
   * Crée des particules flottantes décoratives en arrière-plan.
   * Donne un effet de profondeur et de vie à la scène.
   */
  createAmbientParticles() {
    // Générer une petite texture de particule
    const gfx = this.add.graphics();
    gfx.fillStyle(0x6366f1, 0.3);
    gfx.fillCircle(4, 4, 4);
    gfx.generateTexture('ambient_particle', 8, 8);
    gfx.destroy();

    // Émettre des particules lentes
    this.add.particles(0, 0, 'ambient_particle', {
      x: { min: 0, max: GAME_WIDTH },
      y: { min: 0, max: GAME_HEIGHT },
      lifespan: 6000,
      speedY: { min: -15, max: -5 },
      speedX: { min: -10, max: 10 },
      scale: { start: 0.5, end: 0 },
      alpha: { start: 0.4, end: 0 },
      frequency: 300,
      blendMode: 'ADD',
    });
  }

  /**
   * Affiche un texte d'aide pour les contrôles.
   */
  createHelpText() {
    const helpStyle = {
      fontFamily: 'Outfit',
      fontSize: '13px',
      color: '#9ca3af',
      lineSpacing: 6,
    };

    this.add.text(16, GAME_HEIGHT - 90,
      'P1: ZQSD (mouvement) + Espace (saut) + A (tir)\nP2: Flèches (mouvement) + 0 Numpad (saut) + Shift (tir)',
      helpStyle
    ).setAlpha(0.6);
  }

  /**
   * Callback quand le Player émet l'événement 'fire-projectile'.
   * Crée un projectile depuis le pool.
   * 
   * @param {Object} data - Données du tir
   * @param {number} data.x - Position X de départ
   * @param {number} data.y - Position Y de départ
   * @param {number} data.angle - Angle de tir en degrés
   * @param {Weapon} data.weapon - L'arme qui tire
   * @param {Player} data.owner - Le joueur qui tire
   */
  onFireProjectile(data) {
    // Récupérer un projectile du pool via get() — gère automatiquement la création/réactivation
    const projectile = this.projectiles.get(data.x, data.y, `bullet_${data.weapon.type}`);

    if (!projectile) return; // Pool complet

    // Configurer et lancer le projectile
    const weaponConfig = {
      type: data.weapon.type,
      damage: data.weapon.damage,
      knockbackForce: data.weapon.knockbackForce,
      projectileSpeed: data.weapon.projectileSpeed,
      projectileSize: data.weapon.projectileSize,
      projectileColor: data.weapon.projectileColor,
    };

    projectile.fire(data.x, data.y, data.angle, weaponConfig, data.owner);
  }

  onProjectileHitPlayer(obj1, obj2) {
    // Phaser peut inverser l'ordre des arguments entre un Groupe et un Tableau.
    // On s'assure de récupérer les bonnes entités.
    const projectile = obj1.weaponType ? obj1 : obj2;
    const player = obj1.isAlive !== undefined ? obj1 : obj2;

    if (!projectile || !player) return;

    console.log(`[DEBUG] Overlap détecté: projectile ${projectile.weaponType} et P${player.playerIndex+1}`);

    if (!projectile.active || !player.isAlive) return;

    // Ignorer les auto-hits (le projectile traverse son propre tireur)
    if (projectile.owner === player) return;

    this.knockbackSystem.applyHit(player, projectile);
  }

  /**
   * Callback quand un projectile touche une plateforme.
   * Le projectile est détruit (sauf comportement spécial futur).
   * 
   * @param {Projectile} projectile
   * @param {Phaser.GameObjects.TileSprite} platform
   */
  onProjectileHitPlatform(projectile, platform) {
    if (!projectile.active) return;

    // Petit effet d'impact sur la plateforme
    this.createPlatformImpact(projectile.x, projectile.y, projectile.weaponType);

    projectile.kill('hit platform');
  }

  /**
   * Crée un petit effet de particules quand un projectile touche une plateforme.
   * 
   * @param {number} x
   * @param {number} y
   * @param {string} weaponType
   */
  createPlatformImpact(x, y, weaponType) {
    if (!this.textures.exists('impact_particle')) return;

    const colorMap = {
      pistol: 0x8b8b8b,
      shotgun: 0x8b8b8b,
      rocket: 0xf97316,
      smg: 0x8b8b8b,
    };

    this.add.particles(x, y, 'impact_particle', {
      speed: { min: 30, max: 80 },
      angle: { min: 220, max: 320 },
      scale: { start: 0.4, end: 0 },
      lifespan: 200,
      tint: colorMap[weaponType] || 0x8b8b8b,
      emitting: false,
    }).explode(weaponType === 'rocket' ? 8 : 3);
  }

  /**
   * update — Boucle de jeu principale.
   * Appelée ~60 fois par seconde.
   * 
   * @param {number} time - Temps total écoulé (ms)
   * @param {number} delta - Temps depuis le dernier frame (ms)
   */
  update(time, delta) {
    if (this.roundEnded) return;

    // Mettre à jour chaque joueur avec ses inputs
    this.players.forEach((player, index) => {
      if (player.isAlive) {
        const input = this.inputManager.getInput(index);
        player.handleInput(input);
      }
    });

    // Mettre à jour le système d'armes (spawn de pickups)
    if (this.weaponSystem) {
      this.weaponSystem.update(time);
    }

    // Mettre à jour le HUD
    if (this.hud) {
      this.hud.update();
    }
  }

  /**
   * Callback quand un joueur perd une vie.
   * @param {Object} data - { player, livesRemaining }
   */
  onPlayerDied(data) {
    // Flash de l'écran
    this.cameras.main.flash(200, 255, 100, 100, false);
    // Shake de la caméra
    this.cameras.main.shake(150, 0.005);
  }

  /**
   * Callback quand un joueur est définitivement éliminé.
   * Vérifie si le round est terminé.
   * @param {Object} data - { player }
   */
  onPlayerEliminated(data) {
    const alivePlayers = this.players.filter(p => p.isAlive);

    if (alivePlayers.length <= 1) {
      // Round terminé !
      const winner = alivePlayers[0] || null;
      this.endRound(winner);
    }
  }

  /**
   * Termine le round et affiche le gagnant.
   * @param {Player|null} winner - Le joueur gagnant (null si match nul)
   */
  endRound(winner) {
    this.roundEnded = true;

    // Pause de la physique
    this.physics.pause();

    // Texte de victoire
    const winnerName = winner
      ? `P${winner.playerIndex + 1} gagne !`
      : 'Match nul !';

    const winnerColor = winner
      ? '#' + PLAYER.COLORS[winner.playerIndex].toString(16).padStart(6, '0')
      : '#ffffff';

    const victoryText = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 - 40,
      winnerName,
      {
        fontFamily: 'Outfit',
        fontSize: '64px',
        fontStyle: 'bold',
        color: winnerColor,
        stroke: '#000000',
        strokeThickness: 6,
      }
    ).setOrigin(0.5).setScale(0).setDepth(100);

    // Animation d'apparition
    this.tweens.add({
      targets: victoryText,
      scale: 1,
      duration: 600,
      ease: 'Back.easeOut',
    });

    // Texte "Appuyez pour rejouer"
    const restartText = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 30,
      'Appuyez sur ENTRÉE pour rejouer',
      {
        fontFamily: 'Outfit',
        fontSize: '20px',
        color: '#9ca3af',
      }
    ).setOrigin(0.5).setAlpha(0).setDepth(100);

    this.tweens.add({
      targets: restartText,
      alpha: 1,
      duration: 500,
      delay: 800,
    });

    // Écouter la touche Entrée pour relancer
    this.input.keyboard.once('keydown-ENTER', () => {
      this.scene.restart();
    });
  }
}
