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
import { GAME_WIDTH, GAME_HEIGHT, ARENAS, PLAYER } from '../config.js';
import { Player } from '../entities/Player.js';
import { WEAPONS_DATA } from '../data/weaponsData.js';
import { Bot } from '../entities/Bot.js';
import { Projectile } from '../entities/Projectile.js';
import { InputManager } from '../systems/InputManager.js';
import { KnockbackSystem } from '../systems/KnockbackSystem.js';
import { WeaponSystem } from '../systems/WeaponSystem.js';
import { Weapon } from '../entities/Weapon.js';
import { HUD } from '../ui/HUD.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  /**
   * init — Récupère les données de configuration envoyées par le menu.
   * @param {Object} data - { arena, players, difficulty, mode, network }
   */
  init(data) {
    this.arenaName = data.arena || 'classic';
    this.playerConfigs = data.players || [{ type: 'human' }, { type: 'bot', difficulty: 'normal' }];
    this.playerCount = this.playerConfigs.length;
    this.players = [];
    this.roundEnded = false;

    // Mode Online
    this.isOnline = data.mode === 'online' || data.isOnline;
    this.network = data.network || null;
    this.remotePlayers = new Map(); // socketId -> Player entity

    // CRUCIAL : Dire au NetworkManager que nous sommes la nouvelle scène
    if (this.isOnline && this.network) {
        this.network.setScene(this);
    }
  }

  /**
   * create — Construit la scène de jeu.
   * Appelée une seule fois quand la scène démarre.
   */
  create() {
    this.cameras.main.fadeIn(300, 0, 0, 0);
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

    // Écouteurs réseau
    if (this.isOnline && this.network) {
        this.events.on('network-game-state', this.onNetworkGameState, this);
        this.events.on('network-fire-projectile', this.onNetworkFireProjectile, this);
        this.events.on('network-weapon-spawn', this.onNetworkWeaponSpawn, this);
        this.events.on('network-weapon-pickup', this.onNetworkWeaponPickup, this);
    }

    // ── Texte d'aide & Bouton Quitter ──
    this.createHelpText();
    this.createQuitButton();

    // ── État du round ──
    this.roundEnded = false;

    // ── Debug Réseau ──
    if (this.isOnline) {
        this.netStatusText = this.add.text(16, 16, 'NET: CONNECTING...', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#fbbf24',
            backgroundColor: '#000000'
        }).setDepth(1000).setScrollFactor(0);
        
        this.packetCount = 0;
    }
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
   * Crée les joueurs aux points de spawn de l'arène en fonction de leur type (human ou bot).
   */
  createPlayers() {
    if (this.isOnline && this.network && this.network.socket) {
        console.log(`[NETWORK] Mon ID : ${this.network.socket.id}`);
        console.log(`[NETWORK] Configs reçues :`, this.playerConfigs);

        this.playerConfigs.forEach((config, i) => {
            // Dans le futur, config pourrait être un objet en ligne aussi
            const socketId = typeof config === 'string' ? config : (config.id || i);
            const spawn = this.arenaConfig.spawnPoints[i];
            const player = new Player(this, spawn.x, spawn.y, i);
            player.socketId = socketId;
            
            if (socketId === this.network.socket.id) {
                this.localPlayer = player;
                console.log(`[NETWORK] Joueur ${i} (P${i+1}) est LOCAL (le mien)`);
            } else {
                this.remotePlayers.set(socketId, player);
                console.log(`[NETWORK] Joueur ${i} (P${i+1}) est DISTANT`);
            }
            
            this.players.push(player);
        });
    } else {
        // Mode local / Solo
        for (let i = 0; i < this.playerCount; i++) {
            const spawn = this.arenaConfig.spawnPoints[i];
            const config = this.playerConfigs[i];
            let player;
            
            if (config.type === 'bot') {
                player = new Bot(this, spawn.x, spawn.y, i, config.difficulty || 'normal');
            } else {
                player = new Player(this, spawn.x, spawn.y, i);
            }
            
            this.players.push(player);
        }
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

    this.add.text(16, GAME_HEIGHT - 60,
      'Supporte jusqu\'à 4 joueurs (Clavier & Manettes)',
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
    const type = data.weapon.type || 'pistol';
    
    // Récupérer un projectile du pool
    const projectile = this.projectiles.get(data.x, data.y, `bullet_${type}`);

    if (!projectile) return;

    // Utiliser les stats de l'arme qui tire
    const weaponConfig = {
      type: type,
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
      if (player.active) {
        if (this.isOnline) {
            // Sécurité : Si l'ID n'était pas prêt au create(), on ré-essaye ici
            if (!this.localPlayer && this.network.socket.id) {
                this.checkLocalPlayer();
            }

            // Uniquement si c'est notre perso
            if (player === this.localPlayer) {
                const input = this.inputManager.getInput(0); // On prend tjs P1 en ligne
                player.handleInput(input);
                
                // Envoyer position + état + input au serveur
                this.network.sendInput({
                    x: player.x,
                    y: player.y,
                    facingRight: player.facingRight,
                    knockback: player.knockbackPercent,
                    lives: player.lives,
                    isInvincible: player.isInvincible,
                    weaponId: player.currentWeapon.id,
                    ...input
                });
            }
            // Les remote players sont mis à jour via onNetworkGameState
        } else {
            // Mode local
            const input = this.inputManager.getInput(index);
            player.handleInput(input);
        }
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

    // Mettre à jour les infos réseau
    if (this.isOnline && this.network && this.netStatusText) {
        const ping = this.network.latency;
        this.netStatusText.setText(`PING: ${ping}ms | PACKETS: ${this.packetCount}`);
        
        // Changer la couleur selon la qualité du ping
        if (ping < 50) this.netStatusText.setColor('#10b981'); // Vert
        else if (ping < 120) this.netStatusText.setColor('#fbbf24'); // Jaune
        else this.netStatusText.setColor('#ef4444'); // Rouge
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
   * Vérifie si le round est terminé (1 camp restant).
   * @param {Object} data - { player }
   */
  onPlayerEliminated(data) {
    const alivePlayers = this.players.filter(p => p.isAlive);

    // Regrouper par type (bot vs human)
    const aliveHumans = alivePlayers.filter(p => !p.isBot);
    const aliveBots = alivePlayers.filter(p => p.isBot);

    // Cas 1 : Tout le monde est mort (Équité parfaite)
    if (alivePlayers.length === 0) {
        this.endRound(null);
        return;
    } 

    // Cas 2 : Un seul survivant absolu (Victoire FFA)
    if (alivePlayers.length === 1) {
        this.endRound(alivePlayers[0]);
        return;
    }

    // Cas 3 : Les deux camps (Humains vs Bots)
    // S'il n'y a plus de bots, mais encore plusieurs humains -> FFA entre humains, on continue.
    // S'il n'y a plus d'humains, mais encore plusieurs bots -> Les bots ont gagné collectivement.
    if (aliveHumans.length === 0 && aliveBots.length > 0) {
        // Les bots gagnent collectivement (on envoie la brigade de bots)
        this.endRound(aliveBots);
    } 
    // Si on est dans un mode type Campagne (Humain vs IA), et que l'humain gagne, 
    // on attend qu'il n'y ait PLUS de bots pour arrêter. 
    // MAIS si c'est du local multiplayer (Humain vs Humain), ils doivent s'entretuer.
  }

  /**
   * Termine le round et affiche le gagnant.
   * @param {Player|Array<Player>|null} winner - Le/les joueurs gagnants (null si match nul)
   */
  endRound(winner) {
    this.roundEnded = true;

    // Pause de la physique
    this.physics.pause();

    // Texte de victoire
    let winnerName = 'Match nul !';
    let winnerColor = '#ffffff';
    let actualWinner = null;

    if (winner && Array.isArray(winner) && winner.length > 0) {
        if (winner[0].isBot) {
            winnerName = 'LES BOTS GAGNENT !';
            winnerColor = '#ef4444'; // Rouge pour les bots
        } else {
            winnerName = 'VICTOIRE !';
            winnerColor = '#3b82f6'; // Bleu pour les humains
        }
        actualWinner = winner[0]; // On envoie le premier de la liste au ResultScene
    } 
    else if (winner && !Array.isArray(winner)) {
        winnerName = `P${winner.playerIndex + 1} gagne !`;
        winnerColor = '#' + PLAYER.COLORS[winner.playerIndex].toString(16).padStart(6, '0');
        actualWinner = winner;
    }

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

    // Passer vers l'écran de résultats au bout de 2.5 secondes
    this.time.delayedCall(2500, () => {
      this.scene.start('ResultScene', {
          winner: actualWinner,
          matchConfig: { 
            arena: this.arenaName, 
            players: this.playerTypes,
            difficulty: this.difficulty 
          }
      });
    });
  }

  /**
   * Reçoit l'état du serveur et synchronise les joueurs distants.
   */
  onNetworkGameState(serverPlayers) {
    if (this.netStatusText) {
        this.packetCount++;
        this.netStatusText.setText(`NET: CONNECTED | PACKETS: ${this.packetCount}`);
        this.netStatusText.setColor('#10b981');
    }

    serverPlayers.forEach(serverPlayer => {
        if (serverPlayer.id === this.network.socket.id) return; // Skip local

        const remotePlayer = this.remotePlayers.get(serverPlayer.id);
        if (remotePlayer) {
            // Synchronisation de la position
            remotePlayer.setPosition(serverPlayer.x, serverPlayer.y);
            
            // Synchronisation de l'état
            remotePlayer.knockbackPercent = serverPlayer.knockback;
            remotePlayer.lives = serverPlayer.lives;
            remotePlayer.facingRight = serverPlayer.facingRight;
            remotePlayer.isInvincible = serverPlayer.isInvincible;

            // Si l'arme a changé sur le serveur, on l'équipe visuellement
            if (remotePlayer.currentWeapon.id !== serverPlayer.weaponId) {
                remotePlayer.equipWeapon(new Weapon(serverPlayer.weaponId));
            }

            // Mise à jour visuelle forcée (direction, clignotement, etc.)
            remotePlayer.updateVisuals();
        }
    });
  }

  /**
   * Tente d'identifier le joueur local si ce n'était pas fait.
   */
  checkLocalPlayer() {
    this.players.forEach(player => {
        if (player.socketId === this.network.socket.id) {
            this.localPlayer = player;
            // Retirer de remotePlayers s'il y était par erreur
            this.remotePlayers.delete(player.socketId);
            console.log(`[NETWORK] Local player identifié tardivement: ${player.socketId}`);
        }
    });
  }

  /**
   * Appelé quand un autre joueur tire (reçu via le réseau).
   */
  onNetworkFireProjectile(data) {
    // Transformer le weaponId en objet weapon complet pour avoir les stats exactes
    const weaponData = new Weapon(data.weaponId || 'm1911');
    const remotePlayer = this.remotePlayers.get(data.socketId) || null;
    
    this.onFireProjectile({
        x: data.x,
        y: data.y,
        angle: data.angle,
        weapon: weaponData,
        owner: remotePlayer
    });

    // Optionnel : Effet visuel au bout du canon pour les autres
    if (remotePlayer) {
        remotePlayer.createMuzzleFlash(data.x, data.y);
    }
  }

  /**
   * Appelé quand le serveur fait spawner une arme.
   */
  onNetworkWeaponSpawn(data) {
    if (this.weaponSystem) {
        this.weaponSystem.spawnSpecificWeapon(data.x, data.y, data.weaponId, data.spawnId);
    }
  }

  /**
   * Appelé quand un autre joueur ramasse une arme.
   */
  onNetworkWeaponPickup(data) {
    if (this.weaponSystem) {
        // 1. Identifier qui a ramassé et l'équiper (indépendamment du sprite)
        if (data.socketId === this.network.socket.id) {
            // C'est MOI
            if (this.localPlayer) {
                this.localPlayer.equipWeapon(new Weapon(data.weaponId));
                console.log(`[NETWORK] J'ai équipé l'arme : ${data.weaponId}`);
            }
        } else {
            // C'est un AUTRE
            const remotePlayer = this.remotePlayers.get(data.socketId);
            if (remotePlayer) {
                remotePlayer.equipWeapon(new Weapon(data.weaponId));
                console.log(`[NETWORK] Joueur distant a équipé : ${data.weaponId}`);
            }
        }

        // 2. Supprimer le pickup visuel s'il existe encore (pour les autres clients)
        const pickup = this.weaponSystem.findPickupById(data.spawnId);
        if (pickup) {
            this.weaponSystem.despawnPickup(pickup);
        }
    }
  }

  /**
   * Crée un bouton pour quitter la partie en cours.
   */
  createQuitButton() {
    const btn = this.add.container(GAME_WIDTH - 80, 40);
    
    const bg = this.add.graphics();
    bg.fillStyle(0xef4444, 1);
    bg.fillRoundedRect(-60, -20, 120, 40, 8);
    
    const txt = this.add.text(0, 0, 'QUITTER', {
        fontFamily: 'Outfit',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff'
    }).setOrigin(0.5);
    
    btn.add([bg, txt]);
    btn.setDepth(2000).setScrollFactor(0);
    
    const zone = this.add.zone(0, 0, 120, 40).setInteractive({ cursor: 'pointer' });
    btn.add(zone);
    
    zone.on('pointerdown', () => {
        if (this.isOnline && this.network && this.network.socket) {
            this.network.socket.disconnect();
        }
        this.scene.start('MenuScene');
    });

    zone.on('pointerover', () => {
        bg.clear();
        bg.fillStyle(0xf87171, 1);
        bg.fillRoundedRect(-65, -22, 130, 44, 8);
    });

    zone.on('pointerout', () => {
        bg.clear();
        bg.fillStyle(0xef4444, 1);
        bg.fillRoundedRect(-60, -20, 120, 40, 8);
    });
  }
}
