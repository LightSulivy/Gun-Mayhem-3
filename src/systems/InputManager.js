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

    // Parcourir tous les joueurs définis dans KEY_BINDINGS
    Object.keys(KEY_BINDINGS).forEach(playerKey => {
        const binding = KEY_BINDINGS[playerKey];
        this.keys[playerKey] = {
            left: keyboard.addKey(binding.left),
            right: keyboard.addKey(binding.right),
            up: keyboard.addKey(binding.up),
            down: keyboard.addKey(binding.down),
            shoot: keyboard.addKey(binding.shoot),
        };
    });
  }

  /**
   * Récupère l'état normalisé des inputs pour un joueur donné.
   * Combine les entrées clavier et manette (gamepad).
   * 
   * @param {number} playerIndex - Index du joueur (0 = joueur 1, 1 = joueur 2, etc.)
   * @returns {Object} État normalisé des inputs
   */
  getInput(playerIndex) {
    const playerKey = `player${playerIndex + 1}`;
    const keys = this.keys[playerKey];
    
    // État par défaut (tout à false)
    const inputState = {
      left: false,
      right: false,
      up: false,
      down: false,
      shoot: false,
    };

    // 1. Appliquer les entrées clavier si configurées
    if (keys) {
      inputState.left = keys.left.isDown;
      inputState.right = keys.right.isDown;
      inputState.up = keys.up.isDown;
      inputState.down = keys.down.isDown;
      inputState.shoot = keys.shoot.isDown;
    }

    // 2. Appliquer les entrées manette (Gamepad) si disponible
    if (this.scene.input.gamepad) {
        const pad = this.scene.input.gamepad.getPad(playerIndex);
        if (pad) {
            // Analog Stick ou D-Pad pour le mouvement
            const threshold = 0.3;
            if (pad.leftStick.x < -threshold || pad.left || pad.DpadLeft) inputState.left = true;
            if (pad.leftStick.x > threshold || pad.right || pad.DpadRight) inputState.right = true;
            
            // Boutons d'action (Standard Mapping)
            // A (ou Croix sur PS) = Bouton 0
            // B (ou Cercle sur PS) = Bouton 1
            // X (ou Carré sur PS) = Bouton 2
            // Y (ou Triangle sur PS) = Bouton 3
            if (pad.buttons[0].pressed || pad.up || pad.DpadUp) inputState.up = true;
            if (pad.buttons[1].pressed || pad.down || pad.DpadDown) inputState.down = true;
            if (pad.buttons[2].pressed || pad.buttons[7].pressed) inputState.shoot = true; // X ou R2 (trigger droit)
        }
    }

    return inputState;
  }
}
