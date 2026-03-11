/**
 * GameScene — La scène de jeu principale.
 * 
 * C'est ici que tout le gameplay se déroule :
 * - Création de l'arène (plateformes)
 * - Gestion des joueurs
 * - Boucle de jeu (update)
 * - Détection des conditions de victoire
 * 
 * Flux :
 * 1. create() → Construit l'arène, instancie les joueurs, configure les collisions
 * 2. update() → Chaque frame : récupère les inputs, met à jour les joueurs, vérifie les éliminations
 * 
 * @class GameScene
 * @extends Phaser.Scene
 */

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, ARENAS, PLAYER } from '../config.js';
import { Player } from '../entities/Player.js';
import { InputManager } from '../systems/InputManager.js';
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

    // ── Collisions : joueurs ↔ plateformes ──
    this.physics.add.collider(this.players, this.platforms);

    // ── Système d'input ──
    this.inputManager = new InputManager(this);

    // ── Interface (HUD) ──
    this.hud = new HUD(this, this.players);

    // ── Écouteurs d'événements ──
    this.events.on('player-eliminated', this.onPlayerEliminated, this);
    this.events.on('player-died', this.onPlayerDied, this);

    // ── Texte d'aide (temporaire, Phase 1) ──
    this.createHelpText();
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
   * Affiche un texte d'aide pour les contrôles (temporaire, Phase 1).
   */
  createHelpText() {
    const helpStyle = {
      fontFamily: 'Outfit',
      fontSize: '13px',
      color: '#9ca3af',
      lineSpacing: 6,
    };

    this.add.text(16, GAME_HEIGHT - 80,
      'P1: ZQSD + Espace (saut)\nP2: Flèches + 0 Numpad (saut)',
      helpStyle
    ).setAlpha(0.6);
  }

  /**
   * update — Boucle de jeu principale.
   * Appelée ~60 fois par seconde.
   * 
   * @param {number} time - Temps total écoulé (ms)
   * @param {number} delta - Temps depuis le dernier frame (ms)
   */
  update(time, delta) {
    // Mettre à jour chaque joueur avec ses inputs
    this.players.forEach((player, index) => {
      if (player.isAlive) {
        const input = this.inputManager.getInput(index);
        player.handleInput(input);
      }
    });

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
