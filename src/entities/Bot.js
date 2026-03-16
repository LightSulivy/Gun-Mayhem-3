/**
 * Bot — Entité contrôlée par l'IA entièrement réécrite.
 * 
 * Hérite de Player. Utilise une machine à états simplifiée pour gérer
 * le ciblage, le déplacement, le tir et la survie.
 * 
 * @class Bot
 * @extends Player
 */

import Phaser from 'phaser';
import { Player } from './Player.js';
import { PLAYER, GAME_WIDTH, GAME_HEIGHT } from '../config.js';

export class Bot extends Player {
  /**
   * @param {Phaser.Scene} scene - La scène Phaser parente
   * @param {number} x - Position X de spawn
   * @param {number} y - Position Y de spawn
   * @param {number} playerIndex - Index du joueur (0-3)
   * @param {string} difficulty - 'easy', 'normal', 'hard'
   */
  constructor(scene, x, y, playerIndex = 1, difficulty = 'normal') {
    super(scene, x, y, playerIndex);
    
    this.isBot = true;
    this.difficulty = difficulty;
    
    // Machine à états : 'IDLE', 'APPROACH', 'COLLECT_CRATE'
    this.state = 'IDLE';

    // Inputs virtuels
    this.simulatedInput = {
      left: false,
      right: false,
      jump: false,
      down: false,
      shoot: false
    };

    /** @type {Player|null} Cible actuelle */
    this.targetPlayer = null;
    
    /** @type {Phaser.GameObjects.Sprite|null} Crate ciblée */
    this.targetCrate = null;

    // Timers
    this.grenadeTimer = 0;
    this.grenadeCooldown = 5000; // 5 secondes entre chaque grenade
    
    // Fréquence de tir selon difficulté
    this.shootProbability = {
        'easy': 0.3,
        'normal': 0.6,
        'hard': 0.95
    }[this.difficulty];

    // Boucle de réflexion (10Hz)
    this.thinkTimer = scene.time.addEvent({
      delay: 100,
      callback: this.think,
      callbackScope: this,
      loop: true
    });
  }

  handleInput(ignoredInput) {
    super.handleInput(this.simulatedInput);
    // Reset les inputs "front montant" attendus par Player
    this.simulatedInput.jump = false;
    this.simulatedInput.shoot = false;
  }

  /**
   * Logique principale de l'IA (Machine à états)
   */
  think() {
    if (!this.isAlive || !this.active) {
      this.resetInputs();
      return;
    }

    this.findTarget();
    this.findNearestCrate();

    // ── Transition d'états ──
    if (this.targetCrate && (this.difficulty === 'hard' || Math.random() > 0.3)) {
      this.state = 'COLLECT_CRATE';
    } else if (this.targetPlayer) {
      this.state = 'APPROACH';
    } else {
      this.state = 'IDLE';
    }

    // ── Exécution de l'état ──
    this.resetInputs();
    
    switch (this.state) {
      case 'COLLECT_CRATE':
        this.executeApproach(this.targetCrate);
        break;
      case 'APPROACH':
        this.executeCombat();
        break;
      case 'IDLE':
        // Ne rien faire de particulier
        break;
    }

    // ── Grenades périodiques ──
    this.manageGrenades();
  }

  /**
   * Logique de combat (approche + tir)
   */
  executeCombat() {
    if (!this.targetPlayer) return;

    const dx = this.targetPlayer.x - this.x;
    const dy = this.targetPlayer.y - this.y;
    const dist = Math.abs(dx);
    const optimalDist = 200;

    // 1. Orientation
    this.facingRight = dx > 0;
    this.setFlipX(!this.facingRight);

    // 2. Déplacement horizontal avec détection de bord
    if (dist > optimalDist) {
        if (dx > 0) this.moveSafely(1);
        else this.moveSafely(-1);
    } else if (dist < optimalDist - 50) {
        // Trop près, on recule si c'est sûr
        if (dx > 0) this.moveSafely(-1);
        else this.moveSafely(1);
    }

    // 3. Sauts (obstacles ou cible en haut)
    if (dy < -60 || this.isBlocked()) {
        this.simulatedInput.jump = true;
    }

    // 4. Tir continu si aligné
    const accuracyZone = { 'easy': 100, 'normal': 60, 'hard': 30 }[this.difficulty];
    if (Math.abs(dy) < accuracyZone && Math.random() < this.shootProbability) {
        this.simulatedInput.shoot = true;
    }
  }

  /**
   * Va vers une entité spécifiée (crate ou joueur sans combat)
   */
  executeApproach(target) {
    const dx = target.x - this.x;
    const dy = target.y - this.y;

    if (dx > 20) this.moveSafely(1);
    else if (dx < -20) this.moveSafely(-1);

    if (dy < -40 || this.isBlocked()) {
        this.simulatedInput.jump = true;
    }
  }

  /**
   * Déplacement horizontal qui s'arrête au bord d'une plateforme
   */
  moveSafely(direction) {
    // Détection de bord : on regarde un peu devant
    const checkX = this.x + direction * 30;
    const hasPlatformAhead = this.scene.platforms.getChildren().some(plat => {
        return checkX >= plat.x - plat.displayWidth/2 && 
               checkX <= plat.x + plat.displayWidth/2 &&
               plat.y >= this.y && plat.y <= this.y + 100;
    });

    // Si on est au sol et qu'il n'y a pas de sol devant, on s'arrête (Edge Detection)
    if (this.isGrounded && !hasPlatformAhead) {
        return; 
    }

    if (direction > 0) this.simulatedInput.right = true;
    else this.simulatedInput.left = true;
  }

  /**
   * Vérifie si le bot est bloqué contre un obstacle
   */
  isBlocked() {
    return (this.simulatedInput.left || this.simulatedInput.right) && 
           Math.abs(this.body.velocity.x) < 5 && 
           this.isGrounded;
  }

  /**
   * Gestion des grenades simplifiée
   */
  manageGrenades() {
    if (!this.targetPlayer) return;
    
    const now = this.scene.time.now;
    if (now > this.grenadeTimer) {
        // Tirer une "grenade"
        const direction = this.targetPlayer.x > this.x ? 1 : -1;
        this.scene.events.emit('fire-projectile', {
            x: this.x + direction * 20,
            y: this.y - 10,
            angle: direction === 1 ? -45 : -135,
            weapon: { 
                type: 'grenade', 
                damage: 20, 
                knockbackForce: 400, // FIX: Ajouté pour éviter le bug NaN
                projectileSpeed: 400, 
                projectileSize: 8, 
                projectileColor: 0xef4444 
            },
            owner: this
        });

        this.grenadeTimer = now + this.grenadeCooldown + Math.random() * 2000;
    }
  }

  findTarget() {
    let closestDist = Infinity;
    this.targetPlayer = null;
    this.scene.players.forEach(p => {
      if (p !== this && p.isAlive) {
        const dist = Phaser.Math.Distance.Between(this.x, this.y, p.x, p.y);
        if (dist < closestDist) {
          closestDist = dist;
          this.targetPlayer = p;
        }
      }
    });
  }

  findNearestCrate() {
    let closestDist = 500; // Rayon de perception
    this.targetCrate = null;
    if (this.scene.weaponSystem && this.scene.weaponSystem.weaponPickups) {
        this.scene.weaponSystem.weaponPickups.getChildren().forEach(crate => {
            if (crate.active) {
                const dist = Phaser.Math.Distance.Between(this.x, this.y, crate.x, crate.y);
                if (dist < closestDist) {
                    closestDist = dist;
                    this.targetCrate = crate;
                }
            }
        });
    }
  }

  resetInputs() {
    this.simulatedInput = { left: false, right: false, jump: false, down: false, shoot: false };
  }

  destroy(fromScene) {
    if (this.thinkTimer) this.thinkTimer.destroy();
    super.destroy(fromScene);
  }
}
