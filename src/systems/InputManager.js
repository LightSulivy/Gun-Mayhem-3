/**
 * InputManager — Système de gestion des entrées.
 * 
 * Normalise les différents types d'entrées (clavier, manette, réseau)
 * en un format unifié que le Player peut consommer.
 * 
 * Cela permet de :
 * - Supporter facilement plusieurs types de contrôleurs
 * - Ajouter le multijoueur réseau sans changer le code du Player
 * - Remapper les touches sans toucher à la logique de jeu
 * 
 * Format de sortie :
 * {
 *   left: boolean,
 *   right: boolean,
 *   jump: boolean,
 *   down: boolean,
 *   shoot: boolean,
 * }
 * 
 * @class InputManager
 */

import { KEY_BINDINGS } from '../config.js';

export class InputManager {
  /**
   * @param {Phaser.Scene} scene - La scène Phaser (pour accéder au clavier)
   */
  constructor(scene) {
    /** @type {Phaser.Scene} */
    this.scene = scene;

    /** @type {Object} Touches clavier enregistrées pour chaque joueur */
    this.keys = {};

    // ── Enregistrer les touches pour chaque joueur ──
    this.setupKeyboard();
  }

  /**
   * Configure les bindings clavier pour tous les joueurs.
   * Utilise les mappings définis dans config.js.
   */
  setupKeyboard() {
    const keyboard = this.scene.input.keyboard;

    // Joueur 1 (ZQSD)
    this.keys.player1 = {
      left: keyboard.addKey(KEY_BINDINGS.player1.left),
      right: keyboard.addKey(KEY_BINDINGS.player1.right),
      up: keyboard.addKey(KEY_BINDINGS.player1.up),
      jump: keyboard.addKey(KEY_BINDINGS.player1.jump),
      down: keyboard.addKey(KEY_BINDINGS.player1.down),
      shoot: keyboard.addKey(KEY_BINDINGS.player1.shoot),
    };

    // Joueur 2 (Flèches)
    this.keys.player2 = {
      left: keyboard.addKey(KEY_BINDINGS.player2.left),
      right: keyboard.addKey(KEY_BINDINGS.player2.right),
      up: keyboard.addKey(KEY_BINDINGS.player2.up),
      jump: keyboard.addKey(KEY_BINDINGS.player2.jump),
      down: keyboard.addKey(KEY_BINDINGS.player2.down),
      shoot: keyboard.addKey(KEY_BINDINGS.player2.shoot),
    };
  }

  /**
   * Récupère l'état normalisé des inputs pour un joueur donné.
   * 
   * @param {number} playerIndex - Index du joueur (0 = joueur 1, 1 = joueur 2, etc.)
   * @returns {Object} État normalisé des inputs
   */
  getInput(playerIndex) {
    const playerKey = playerIndex === 0 ? 'player1' : 'player2';
    const keys = this.keys[playerKey];

    if (!keys) {
      // Pas de binding pour ce joueur — retourner un état vide
      return {
        left: false,
        right: false,
        jump: false,
        down: false,
        shoot: false,
      };
    }

    return {
      left: keys.left.isDown,
      right: keys.right.isDown,
      jump: keys.jump.isDown || keys.up.isDown,
      down: keys.down.isDown,
      shoot: keys.shoot.isDown,
    };
  }
}
