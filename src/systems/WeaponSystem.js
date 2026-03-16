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
import { WEAPON_SPAWN } from '../config.js';
import { WEAPONS_DATA } from '../data/weaponsData.js';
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
    // Vérifier si c'est l'heure d'un nouveau spawn (Uniquement en LOCAL)
    if (!this.scene.isOnline) {
      if (time >= this._nextSpawnTime && this.weaponPickups.countActive() < WEAPON_SPAWN.MAX_ON_MAP) {
        this.spawnRandomWeapon();
        this._nextSpawnTime = time + WEAPON_SPAWN.INTERVAL;
      }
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
   */
  spawnRandomWeapon() {
    // Choisir une arme aléatoire (pas le m1911 initial)
    const weaponIds = Object.keys(WEAPONS_DATA).filter(id => id !== 'm1911');
    const id = Phaser.Utils.Array.GetRandom(weaponIds);
    const config = WEAPONS_DATA[id];

    // Position aléatoire au-dessus d'une plateforme
    const platform = Phaser.Utils.Array.GetRandom(this.scene.arenaConfig.platforms);
    const x = platform.x + Phaser.Math.Between(-platform.width / 3, platform.width / 3);
    const y = platform.y - 60;

    // 1. La boîte de pickup (texture générée dans BootScene)
    const catKey = config.category.toLowerCase().replace(' ', '_');
    const box = this.scene.add.sprite(x, y, `pickup_box_${catKey}`);
    this.scene.physics.add.existing(box, false);
    box.body.setAllowGravity(false);
    box.body.setSize(36, 36);
    box.setData('weaponId', id);

    // 2. Le sprite de l'arme (SVG) par-dessus
    const weaponSprite = this.scene.add.image(x, y, config.assetKey);
    weaponSprite.setScale(0.8);
    // On l'oriente un peu pour le style
    weaponSprite.setAngle(-15);

    // Label au-dessus
    const label = this.scene.add.text(x, y - 35, config.displayName, {
      fontFamily: 'Outfit',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    // Stocker les données
    this.pickupData.set(box, {
      baseY: y,
      label,
      weaponSprite,
      id,
    });

    this.weaponPickups.add(box);

    // Animations
    box.setScale(0);
    weaponSprite.setScale(0);
    this.scene.tweens.add({
      targets: [box, weaponSprite],
      scale: 0.8,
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
  }

  /**
   * Fait apparaître une arme spécifique à une position donnée (appelé par le réseau).
   */
  spawnSpecificWeapon(x, y, weaponId, spawnId) {
    const config = WEAPONS_DATA[weaponId];
    if (!config) return;

    // 1. La boîte de pickup
    const catKey = config.category.toLowerCase().replace(' ', '_');
    const box = this.scene.add.sprite(x, y, `pickup_box_${catKey}`);
    this.scene.physics.add.existing(box, false);
    box.body.setAllowGravity(false);
    box.body.setSize(36, 36);
    box.setData('weaponId', weaponId);
    box.setData('spawnId', spawnId);

    // 2. Le sprite de l'arme
    const weaponSprite = this.scene.add.image(x, y, config.assetKey);
    weaponSprite.setScale(0.8);
    weaponSprite.setAngle(-15);

    // Label
    const label = this.scene.add.text(x, y - 35, config.displayName, {
      fontFamily: 'Outfit', fontSize: '12px', fontStyle: 'bold', color: '#ffffff',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);

    this.pickupData.set(box, { baseY: y, label, weaponSprite, id: weaponId, spawnId });
    this.weaponPickups.add(box);

    // Animations d'entrée
    [box, weaponSprite].forEach(obj => {
        obj.setScale(0);
        this.scene.tweens.add({ targets: obj, scale: 0.8, duration: 300, ease: 'Back.easeOut' });
    });
  }

  /**
   * Trouve un pickup par son ID de spawn.
   */
  findPickupById(spawnId) {
    return this.weaponPickups.getChildren().find(p => p.getData('spawnId') === spawnId);
  }

  /**
   * Callback quand un joueur touche un pickup d'arme.
   * 
   * @param {Player} player - Le joueur qui ramasse
   * @param {Phaser.GameObjects.Sprite} pickup - L'arme au sol
   */
  onPickup(player, pickup) {
    if (!pickup.active || !player.isAlive) return;

    // Si on est en ligne, seul le joueur LOCAL déclenche l'envoi au serveur
    if (this.scene.isOnline) {
        if (player !== this.scene.localPlayer) return;

        const weaponId = pickup.getData('weaponId');
        const spawnId = pickup.getData('spawnId');

        // On envoie au serveur, qui nous répondra (par mesure de sécurité, on ne ramasse pas tout de suite localement)
        this.scene.network.sendWeaponPickup({
            socketId: this.scene.network.socket.id,
            weaponId: weaponId,
            spawnId: spawnId
        });
        
        // On détruit localement pour la réactivité (le serveur confirmera)
        this.despawnPickup(pickup);
    } else {
        // Mode local classique
        const weaponId = pickup.getData('weaponId');
        const newWeapon = new Weapon(weaponId);

        player.equipWeapon(newWeapon);
        this.createPickupEffect(pickup.x, pickup.y, newWeapon.category);
        this.scene.events.emit('weapon-pickup', { player, weapon: newWeapon });
        this.despawnPickup(pickup);
    }
  }

  /**
   * Retire un pickup de la map.
   * 
   * @param {Phaser.GameObjects.Sprite} pickup
   */
  despawnPickup(pickup) {
    if (!pickup.active) return;

    const data = this.pickupData.get(pickup);
    if (data) {
        if (data.label) data.label.destroy();
        if (data.weaponSprite) data.weaponSprite.destroy();
    }
    this.pickupData.delete(pickup);

    pickup.setActive(false);
    pickup.setVisible(false);
    pickup.body.enable = false;
    pickup.destroy(); // Détruire l'objet physique aussi
  }

  /**
   * Effet de particules quand une arme est ramassée.
   * 
   * @param {number} x
   * @param {number} y
   * @param {string} weaponType
   */
  createPickupEffect(x, y, category) {
    const categoryColors = {
        'Pistol': 0xfbbf24,
        'Shotgun': 0xf97316,
        'Assault Rifle': 0x10b981,
        'SMG': 0x38bdf8,
        'Sniper': 0xef4444,
        'Special': 0xa855f7,
        'LMG': 0x6366f1
    };

    const color = categoryColors[category] || 0xfbbf24;

    this.scene.add.particles(x, y, 'impact_particle', {
      speed: { min: 50, max: 150 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.8, end: 0 },
      lifespan: 400,
      tint: color,
      blendMode: 'ADD',
      emitting: false,
    }).explode(12);
  }
}
