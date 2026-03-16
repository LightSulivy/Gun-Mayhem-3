/**
 * Weapon — Représente une arme dans le jeu.
 * 
 * Chaque arme a des caractéristiques uniques :
 * - Dégâts (knockback % ajouté)
 * - Force de knockback (recul appliqué)
 * - Cadence de tir (temps entre chaque tir)
 * - Munitions (-1 = infini pour le pistolet)
 * - Nombre de projectiles par tir (1 normal, 5 pour le shotgun)
 * - Dispersion angulaire (spread)
 * 
 * Le pistolet de base a des munitions infinies.
 * Les autres armes sont ramassées sur la map et ont des munitions limitées.
 * Quand les munitions sont épuisées, le joueur revient au pistolet.
 * 
 * @class Weapon
 */

import { WEAPONS_DATA } from '../data/weaponsData.js';

export class Weapon {
  /**
   * @param {string} id - Identifiant de l'arme : 'm1911', 'ak47', etc.
   */
  constructor(id = 'm1911') {
    const config = WEAPONS_DATA[id];
    if (!config) {
      // Fallback au pistolet de base si l'ID est inconnu
      return new Weapon('m1911');
    }

    /** @type {string} Identifiant unique de l'arme */
    this.id = id;

    /** @type {string} Nom affiché dans le HUD */
    this.displayName = config.displayName;

    /** @type {string} Modèle réel ou custom */
    this.model = config.model;

    /** @type {string} Catégorie (Pistol, Shotgun, etc.) */
    this.category = config.category;

    /** @type {number} Dégâts infligés (knockback % ajouté par tir) */
    this.damage = config.damage;

    /** @type {number} Force de knockback appliquée au joueur touché */
    this.knockbackForce = config.knockbackForce;

    /** @type {number} Temps minimum entre deux tirs (ms) */
    this.fireRate = config.fireRate;

    /** @type {number} Munitions restantes (-1 = infini) */
    this.ammo = config.ammo;

    /** @type {number} Munitions max (pour affichage) */
    this.maxAmmo = config.maxAmmo;

    /** @type {number} Vitesse des projectiles (pixels/seconde) */
    this.projectileSpeed = config.projectileSpeed;

    /** @type {number} Nombre de projectiles par tir */
    this.projectileCount = config.projectileCount || 1;

    /** @type {number} Angle de dispersion en degrés */
    this.spread = config.spread || 0;

    /** @type {number} Taille du projectile (rayon en pixels) */
    this.projectileSize = config.projectileSize || 5;

    /** @type {number} Couleur du projectile */
    this.projectileColor = config.projectileColor || 0xfbbf24;

    /** @type {string} Clé de l'asset sprite */
    this.assetKey = config.assetKey;

    /** @type {string} Type de bullet (pour les collisions/effets) */
    this.type = config.category.toLowerCase().replace(' ', '_');

    /** @type {number} Timestamp du dernier tir */
    this._lastFireTime = 0;
  }

  /**
   * Vérifie si l'arme peut tirer (cadence + munitions).
   * 
   * @param {number} currentTime - Temps actuel (ms)
   * @returns {boolean} true si l'arme peut tirer
   */
  canFire(currentTime) {
    const cooldownOk = (currentTime - this._lastFireTime) >= this.fireRate;
    const ammoOk = this.ammo === -1 || this.ammo > 0;
    return cooldownOk && ammoOk;
  }

  /**
   * Consomme une munition et enregistre le temps de tir.
   * 
   * @param {number} currentTime - Temps actuel (ms)
   * @returns {boolean} true si l'arme est maintenant vide
   */
  fire(currentTime) {
    this._lastFireTime = currentTime;
    if (this.ammo > 0) {
      this.ammo--;
    }
    return this.ammo === 0;
  }

  /**
   * Vérifie si l'arme est vide.
   * Le pistolet (ammo = -1) n'est jamais vide.
   * 
   * @returns {boolean}
   */
  isEmpty() {
    return this.ammo === 0;
  }

  /**
   * Calcule les angles de tir pour tous les projectiles.
   * Pour une arme à 1 projectile, retourne [0].
   * Pour le shotgun (5 projectiles, spread 30°), retourne [-15, -7.5, 0, 7.5, 15].
   * 
   * @returns {number[]} Tableau d'angles en degrés relatifs à la direction de tir
   */
  getFireAngles() {
    if (this.projectileCount === 1) return [0];

    const angles = [];
    const halfSpread = this.spread / 2;
    const step = this.spread / (this.projectileCount - 1);

    for (let i = 0; i < this.projectileCount; i++) {
      angles.push(-halfSpread + step * i);
    }
    return angles;
  }
}
