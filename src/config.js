/**
 * Configuration globale du jeu Gun Mayhem 3.
 * 
 * Ce fichier centralise TOUTES les constantes de gameplay.
 * Modifier les valeurs ici affecte tout le jeu.
 * 
 * @module config
 */

/** Dimensions du canvas de jeu */
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

/**
 * Constantes liées au joueur.
 * Contrôlent le mouvement, le saut et le système de vies.
 */
export const PLAYER = {
  /** Vitesse de déplacement horizontal (pixels/seconde) */
  MOVE_SPEED: 300,

  /** Force du saut (vélocité Y, négative = vers le haut) */
  JUMP_FORCE: -520,

  /** Nombre maximum de sauts (2 = double saut) */
  MAX_JUMPS: 2,

  /** Nombre de vies par défaut au début d'un round */
  LIVES: 3,

  /** Durée d'invincibilité après un respawn (ms) */
  RESPAWN_INVINCIBILITY_MS: 2000,

  /** Largeur de la hitbox du joueur (pixels) */
  WIDTH: 48,

  /** Hauteur de la hitbox du joueur (pixels) */
  HEIGHT: 64,

  /** Couleurs des joueurs (jusqu'à 4 joueurs) */
  COLORS: [0x6366f1, 0xf43f5e, 0x22c55e, 0xf59e0b],

  /** Noms des couleurs pour l'affichage */
  COLOR_NAMES: ['Indigo', 'Rose', 'Vert', 'Ambre'],
};

/**
 * Constantes de physique du monde.
 */
export const PHYSICS = {
  /** Gravité appliquée à tous les corps physiques (pixels/seconde²) */
  GRAVITY: 900,
};

/**
 * Zone de mort : si un joueur sort de ces limites, il est éliminé.
 * Les valeurs sont relatives au canvas (négatif = hors écran).
 */
export const KILL_ZONE = {
  TOP: -200,
  BOTTOM: GAME_HEIGHT + 200,
  LEFT: -200,
  RIGHT: GAME_WIDTH + 200,
};

/**
 * Configuration des arènes.
 * Chaque arène définit ses plateformes et points de spawn.
 */
export const ARENAS = {
  classic: {
    name: 'Arène Classique',
    /** 
     * Plateformes : { x, y, width, height }
     * x, y = centre de la plateforme
     */
    platforms: [
      // Plateforme principale (sol)
      { x: 640, y: 580, width: 500, height: 24 },
      // Plateformes flottantes
      { x: 320, y: 430, width: 220, height: 20 },
      { x: 960, y: 430, width: 220, height: 20 },
      // Plateforme haute centrale
      { x: 640, y: 290, width: 180, height: 20 },
    ],
    /** Points de spawn des joueurs */
    spawnPoints: [
      { x: 420, y: 500 },
      { x: 860, y: 500 },
      { x: 320, y: 350 },
      { x: 960, y: 350 },
    ],
  },
};

/**
 * Mapping des touches clavier pour chaque joueur.
 * Joueur 1 : ZQSD + Espace
 * Joueur 2 : Flèches + Entrée
 */
export const KEY_BINDINGS = {
  player1: {
    left: 'Q',
    right: 'D',
    up: 'Z',
    jump: 'SPACE',
    down: 'S',
    shoot: 'A',
  },
  player2: {
    left: 'LEFT',
    right: 'RIGHT',
    up: 'UP',
    jump: 'NUMPAD_ZERO',
    down: 'DOWN',
    shoot: 'SHIFT',
  },
};

/**
 * Configuration Phaser complète.
 * Passée directement à `new Phaser.Game(PHASER_CONFIG)`.
 */
export const PHASER_CONFIG = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-container',
  backgroundColor: '#0f0f1a',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: PHYSICS.GRAVITY },
      // debug: true, // Décommenter pour voir les hitboxes
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};
