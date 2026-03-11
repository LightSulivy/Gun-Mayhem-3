/**
 * WeaponSystem — Gestion du spawn et ramassage des armes.
 * 
 * Responsabilités :
 * - Faire apparaître des armes à intervalles réguliers sur la map
 * - Gérer le ramassage des armes par les joueurs (overlap)
 * - Afficher un indicateur visuel au-dessus des armes au sol
 * - Animer les armes au sol (flottement, rotation)
 * 
 * Les armes apparaissent sur les points de spawn définis dans la config de l'arène.
 * 
 * @class WeaponSystem
 */

import Phaser from 'phaser';
import { WEAPONS, WEAPON_SPAWN } from '../config.js';
import { Weapon } from '../entities/Weapon.js';

export class WeaponSystem {
  /**
   * @param {Phaser.Scene} scene - La scène parente
   * @param {Phaser.Physics.Arcade.StaticGroup} platforms - Les plateformes (pour la physique)
   * @param {Player[]} players - Les joueurs (pour détecter le ramassage)
   */
  constructor(scene, platforms, players) {
    /** @type {Phaser.Scene} */
    this.scene = scene;

    /** @type {Player[]} */
    this.players = players;

    /** @type {Phaser.Physics.Arcade.Group} Groupe des armes au sol */
    this.weaponPickups = scene.physics.add.group({
      allowGravity: false,
    });

    /** @type {Map<Phaser.GameObjects.Sprite, Object>} Données visuelles associées aux pickups */
    this.pickupData = new Map();

    /** @type {number} Timer du prochain spawn */
    this._nextSpawnTime = scene.time.now + WEAPON_SPAWN.INITIAL_DELAY;

    // Collision : joueurs ↔ pickups d'armes
    scene.physics.add.overlap(players, this.weaponPickups, this.onPickup, null, this);
  }

  /**
   * Mise à jour chaque frame.
   * Gère le timing des spawns et les animations.
   * 
   * @param {number} time - Temps actuel (ms)
   */
  update(time) {
    // Vérifier si c'est l'heure d'un nouveau spawn
    if (time >= this._nextSpawnTime && this.weaponPickups.countActive() < WEAPON_SPAWN.MAX_ON_MAP) {
      this.spawnRandomWeapon();
      this._nextSpawnTime = time + WEAPON_SPAWN.INTERVAL;
    }

    // Animer les armes au sol (flottement)
    this.weaponPickups.getChildren().forEach(pickup => {
      if (pickup.active) {
        const data = this.pickupData.get(pickup);
        if (data) {
          // Flottement sinusoïdal
          pickup.y = data.baseY + Math.sin(time * 0.003) * 6;
          // Mise à jour du label
          if (data.label) {
            data.label.setPosition(pickup.x, pickup.y - 25);
          }
        }
      }
    });
  }

  /**
   * Fait apparaître une arme aléatoire sur la map.
   * Choisit un emplacement et un type d'arme aléatoires.
   */
  spawnRandomWeapon() {
    // Choisir un type d'arme aléatoire (pas le pistolet)
    const weaponTypes = Object.keys(WEAPONS).filter(t => t !== 'pistol');
    const type = Phaser.Utils.Array.GetRandom(weaponTypes);
    const config = WEAPONS[type];

    // Position aléatoire au-dessus d'une plateforme
    const arenaConfig = this.scene.arenaConfig;
    const platform = Phaser.Utils.Array.GetRandom(arenaConfig.platforms);
    const x = platform.x + Phaser.Math.Between(-platform.width / 3, platform.width / 3);
    const y = platform.y - 50;

    // Créer le sprite pickup
    const pickup = this.scene.add.sprite(x, y, `weapon_${type}`);
    this.scene.physics.add.existing(pickup, false);
    pickup.body.setAllowGravity(false);
    pickup.body.setSize(32, 32);
    pickup.setData('weaponType', type);

    // Label au-dessus
    const label = this.scene.add.text(x, y - 25, config.displayName, {
      fontFamily: 'Outfit',
      fontSize: '11px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);

    // Stocker les données visuelles
    this.pickupData.set(pickup, {
      baseY: y,
      label,
      type,
    });

    this.weaponPickups.add(pickup);

    // Animation d'apparition
    pickup.setScale(0);
    this.scene.tweens.add({
      targets: pickup,
      scale: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });
    label.setAlpha(0);
    this.scene.tweens.add({
      targets: label,
      alpha: 1,
      duration: 300,
      delay: 100,
    });

    // Auto-despawn après un certain temps
    this.scene.time.delayedCall(WEAPON_SPAWN.LIFETIME, () => {
      this.despawnPickup(pickup);
    });
  }

  /**
   * Callback quand un joueur touche un pickup d'arme.
   * 
   * @param {Player} player - Le joueur qui ramasse
   * @param {Phaser.GameObjects.Sprite} pickup - L'arme au sol
   */
  onPickup(player, pickup) {
    if (!pickup.active || !player.isAlive) return;

    const weaponType = pickup.getData('weaponType');
    const newWeapon = new Weapon(weaponType);

    // Équiper l'arme
    player.equipWeapon(newWeapon);

    // Effet visuel de ramassage
    this.createPickupEffect(pickup.x, pickup.y, weaponType);

    // Émettre l'événement
    this.scene.events.emit('weapon-pickup', {
      player,
      weapon: newWeapon,
    });

    // Nettoyer le pickup
    this.despawnPickup(pickup);
  }

  /**
   * Retire un pickup de la map.
   * 
   * @param {Phaser.GameObjects.Sprite} pickup
   */
  despawnPickup(pickup) {
    if (!pickup.active) return;

    const data = this.pickupData.get(pickup);
    if (data && data.label) {
      data.label.destroy();
    }
    this.pickupData.delete(pickup);

    pickup.setActive(false);
    pickup.setVisible(false);
    pickup.body.enable = false;
  }

  /**
   * Effet de particules quand une arme est ramassée.
   * 
   * @param {number} x
   * @param {number} y
   * @param {string} weaponType
   */
  createPickupEffect(x, y, weaponType) {
    const colorMap = {
      shotgun: 0xf97316,
      rocket: 0xef4444,
      smg: 0x38bdf8,
    };

    this.scene.add.particles(x, y, 'impact_particle', {
      speed: { min: 50, max: 150 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.6, end: 0 },
      lifespan: 300,
      tint: colorMap[weaponType] || 0xfbbf24,
      blendMode: 'ADD',
      emitting: false,
    }).explode(8);
  }
}
