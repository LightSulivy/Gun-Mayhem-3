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
    /** Points de spawn d'armes */
    weaponSpawns: [
      { x: 640, y: 250 },
      { x: 320, y: 390 },
      { x: 960, y: 390 },
    ],
  },
};

/**
 * Configuration des armes.
 * Chaque arme a des caractéristiques uniques affectant le gameplay.
 * 
 * - damage : knockback % ajouté quand un projectile touche
 * - knockbackForce : force de base du recul (avant scaling)
 * - fireRate : temps minimum entre deux tirs (ms)
 * - ammo : munitions (-1 = infini pour le pistolet)
 * - projectileSpeed : vitesse du projectile (pixels/seconde)
 * - projectileCount : nombre de projectiles par tir
 * - spread : angle de dispersion total en degrés (pour le shotgun)
 * - projectileSize : rayon du projectile (pixels)
 * - projectileColor : couleur du projectile
 * - displayName : nom affiché dans le HUD
 */
/**
 * Configuration des spawns d'armes.
 */

/**
 * Constantes du système de knockback.
 * Contrôle comment le % accumulé affecte la force de recul.
 */
export const KNOCKBACK = {
  /** Multiplicateur de scaling : force × (1 + percent/100 × SCALING) */
  SCALING: 2.8,

  /** Pourcentage maximum (cap) */
  MAX_PERCENT: 999,

  /** Boost vertical ajouté à chaque knockback (envoie légèrement en l'air) */
  VERTICAL_BOOST: 220,

  /** Durée du stun après un coup (ms) */
  STUN_DURATION: 250,

  /** Facteur de recul pour le tireur (multiplicateur de la force de l'arme) */
  RECOIL_FACTOR: 0.25,
};

/**
 * Configuration du spawn d'armes sur la map.
 */
export const WEAPON_SPAWN = {
  /** Délai avant le premier spawn (ms) */
  INITIAL_DELAY: 5000,

  /** Intervalle entre chaque spawn (ms) */
  INTERVAL: 8000,

  /** Nombre maximum d'armes présentes sur la map */
  MAX_ON_MAP: 2,

  /** Durée de vie d'un pickup avant qu'il disparaisse (ms) */
  LIFETIME: 15000,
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
    down: 'S',
    shoot: 'A',
  },
  player2: {
    left: 'LEFT',
    right: 'RIGHT',
    up: 'UP',
    down: 'DOWN',
    shoot: 'SHIFT',
  },
  player3: {
    left: 'J',
    right: 'L',
    up: 'I',
    down: 'K',
    shoot: 'O',
  },
  player4: {
    left: 'NUMPAD_FOUR',
    right: 'NUMPAD_SIX',
    up: 'NUMPAD_EIGHT',
    down: 'NUMPAD_FIVE',
    shoot: 'NUMPAD_NINE',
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
  pixelArt: true,
  roundPixels: true,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: PHYSICS.GRAVITY },
      // debug: true, // Activated for debugging projectile issue
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    gamepad: true
  }
};

// ── Chargement des touches sauvegardées ──
const savedBindings = localStorage.getItem('gm3_controls');
if (savedBindings) {
    try {
        const parsed = JSON.parse(savedBindings);
        // On fusionne les touches sauvegardées avec les bindings par défaut
        Object.assign(KEY_BINDINGS, parsed);
    } catch (e) {
        console.warn("Impossible de charger les contrôles sauvegardés:", e);
    }
}
