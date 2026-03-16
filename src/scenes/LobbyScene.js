/**
 * LobbyScene — Scène de configuration du match (Local ou En Ligne).
 * 
 * Permet de configurer les 4 slots de joueurs :
 * - Humain
 * - Bot (Easy, Normal, Hard)
 * - Vide
 * 
 * @class LobbyScene
 * @extends Phaser.Scene
 */

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, PLAYER } from '../config.js';
import { NetworkManager } from '../network/NetworkManager.js';

export class LobbyScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LobbyScene' });
  }

  init(data) {
    this.isOnline = data.isOnline || false;
    this.slots = [
        { type: 'human', difficulty: 'normal' }, // Slot 1 est Humain par défaut
        { type: 'empty', difficulty: 'normal' },
        { type: 'empty', difficulty: 'normal' },
        { type: 'empty', difficulty: 'normal' }
    ];
    this.globalDiff = 'normal';

    if (this.isOnline) {
        this.network = data.network || new NetworkManager(this);
    }
  }

  create() {
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'background').setAlpha(0.8);
    this.createAmbientParticles();
    this.createLightRays();

    // Titre
    this.add.text(GAME_WIDTH / 2, 80, this.isOnline ? 'LOBBY EN LIGNE' : 'CONFIGURATION DU MATCH', {
      fontFamily: 'Outfit',
      fontSize: '56px',
      color: '#ffffff',
      fontStyle: '900',
      stroke: '#1e1b4b',
      strokeThickness: 8,
      shadow: { color: '#6366f1', fill: true, offsetX: 3, offsetY: 3, blur: 10 }
    }).setOrigin(0.5);

    // Container pour les slots
    this.createSlotsUI();

    // Boutons de contrôle
    this.createBottomButtons();

    if (this.isOnline) {
        this.setupNetwork();
    }
  }

  createSlotsUI() {
    const startX = GAME_WIDTH / 2 - 450;
    const spacing = 300;
    const y = GAME_HEIGHT / 2;

    this.slotUI = [];

    for (let i = 0; i < 4; i++) {
        const container = this.add.container(startX + i * spacing, y);
        
        // Fond du slot
        const bg = this.add.graphics();
        this.updateSlotGraphics(bg, i);
        
        // Image du joueur
        const playerImg = this.add.image(0, -60, `player_${i}`).setScale(1.5);
        
        // Texte du type
        const typeText = this.add.text(0, 40, '', {
            fontFamily: 'Outfit',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        // Bouton de changement
        const changeBtn = this.add.text(0, 100, 'CHANGER', {
            fontFamily: 'Outfit',
            fontSize: '18px',
            backgroundColor: '#334155',
            padding: { x: 15, y: 8 }
        }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });

        changeBtn.on('pointerdown', () => this.cycleSlot(i));
        changeBtn.on('pointerover', () => changeBtn.setBackgroundColor('#475569'));
        changeBtn.on('pointerout', () => changeBtn.setBackgroundColor('#334155'));

        // Cacher le bouton si online et pas son slot (plus tard)
        if (this.isOnline && i > 0) {
            changeBtn.setVisible(false);
        }

        container.add([bg, playerImg, typeText, changeBtn]);
        this.slotUI.push({ container, bg, typeText, playerImg, changeBtn });
        
        this.refreshSlot(i);
    }
  }

  updateSlotGraphics(graphics, index) {
    graphics.clear();
    const isSelected = this.slots[index].type !== 'empty';
    const color = isSelected ? PLAYER.COLORS[index] : 0x1e293b;
    
    graphics.fillStyle(0x0f172a, 0.8);
    graphics.fillRoundedRect(-130, -180, 260, 360, 15);
    
    graphics.lineStyle(4, color, 1);
    graphics.strokeRoundedRect(-130, -180, 260, 360, 15);

    if (isSelected) {
        graphics.fillStyle(color, 0.1);
        graphics.fillRoundedRect(-130, -180, 260, 360, 15);
    }
  }

  cycleSlot(index) {
    if (this.isOnline) return; // Gestion spéciale online plus tard

    const currentType = this.slots[index].type;
    const currentDiff = this.slots[index].difficulty;

    if (currentType === 'empty') {
        this.slots[index].type = 'human';
    } else if (currentType === 'human') {
        this.slots[index].type = 'bot';
        this.slots[index].difficulty = this.globalDiff; // Utilise la difficulté globale actuelle
    } else if (currentType === 'bot') {
        if (currentDiff === 'easy') this.slots[index].difficulty = 'normal';
        else if (currentDiff === 'normal') this.slots[index].difficulty = 'hard';
        else {
            this.slots[index].type = 'empty';
        }
    }

    this.refreshSlot(index);
  }

  refreshSlot(index) {
    const slot = this.slots[index];
    const ui = this.slotUI[index];
    
    this.updateSlotGraphics(ui.bg, index);
    
    if (slot.type === 'empty') {
        ui.typeText.setText('VIDE');
        ui.typeText.setColor('#64748b');
        ui.playerImg.setAlpha(0.2);
    } else if (slot.type === 'human') {
        ui.typeText.setText(`JOUEUR ${index + 1}`);
        ui.typeText.setColor('#f8fafc');
        ui.playerImg.setAlpha(1);
    } else {
        ui.typeText.setText(`BOT (${slot.difficulty.toUpperCase()})`);
        ui.typeText.setColor('#fbbf24');
        ui.playerImg.setAlpha(1);
    }
  }

  createBottomButtons() {
    const startBtn = this.add.container(GAME_WIDTH / 2 + 150, GAME_HEIGHT - 100);
    const startBg = this.add.graphics();
    startBg.fillStyle(0x10b981, 1);
    startBg.fillRoundedRect(-150, -30, 300, 60, 10);
    const startTxt = this.add.text(0, 0, 'COMMENCER', {
        fontFamily: 'Outfit',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#ffffff'
    }).setOrigin(0.5);
    startBtn.add([startBg, startTxt]);
    
    const startZone = this.add.zone(0, 0, 300, 60).setInteractive({ cursor: 'pointer' });
    startBtn.add(startZone);
    startZone.on('pointerdown', () => this.startMatch());

    const backBtn = this.add.container(GAME_WIDTH / 2 - 150, GAME_HEIGHT - 100);
    const backBg = this.add.graphics();
    backBg.fillStyle(0xef4444, 1);
    backBg.fillRoundedRect(-150, -30, 300, 60, 10);
    const backTxt = this.add.text(0, 0, 'RETOUR', {
        fontFamily: 'Outfit',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#ffffff'
    }).setOrigin(0.5);
    backBtn.add([backBg, backTxt]);
    
    const backZone = this.add.zone(0, 0, 300, 60).setInteractive({ cursor: 'pointer' });
    backBtn.add(backZone);
    backZone.on('pointerdown', () => this.scene.start('MenuScene'));

    // Bouton Difficulté Globale
    this.globalBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 170, `DIFFICULTÉ GLOBALE : ${this.globalDiff.toUpperCase()}`, {
        fontFamily: 'Outfit',
        fontSize: '18px',
        color: '#fbbf24',
        backgroundColor: '#1e293b',
        padding: { x: 15, y: 8 }
    }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });

    this.globalBtn.on('pointerdown', () => {
        if (this.globalDiff === 'normal') this.globalDiff = 'hard';
        else if (this.globalDiff === 'hard') this.globalDiff = 'easy';
        else this.globalDiff = 'normal';
        
        this.globalBtn.setText(`DIFFICULTÉ GLOBALE : ${this.globalDiff.toUpperCase()}`);
        
        // Appliquer à tous les slots déjà configurés en BOT
        this.slots.forEach((slot, i) => {
            if (slot.type === 'bot') {
                slot.difficulty = this.globalDiff;
                this.refreshSlot(i);
            }
        });
    });
  }

  startMatch() {
    const playersConfig = this.slots
        .filter(s => s.type !== 'empty')
        .map(s => ({
            type: s.type,
            difficulty: s.difficulty
        }));

    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('GameScene', {
            players: playersConfig,
            isOnline: this.isOnline,
            network: this.network
        });
    });
  }

  setupNetwork() {
      if (!this.network.isConnected) {
          this.network.connect();
      }
      
      this.network.socket.on('current-players', (players) => {
          // Sync slots based on online players
          // TODO: Logic for online slots
      });
  }

  createLightRays() {
      for (let i = 0; i < 2; i++) {
        const ray = this.add.graphics();
        ray.fillStyle(0x6366f1, 0.05);
        ray.beginPath();
        ray.moveTo(0, 0);
        ray.lineTo(200, 1500);
        ray.lineTo(-200, 1500);
        ray.closePath();
        ray.fillPath();
        ray.setPosition(GAME_WIDTH / 2, -100);
        ray.setAngle(i === 0 ? -20 : 20);
        this.tweens.add({
            targets: ray,
            angle: i === 0 ? 20 : -20,
            duration: 6000 + i * 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
      }
  }

  createAmbientParticles() {
    this.add.particles(0, 0, 'ambient_particle_menu', {
      x: { min: 0, max: GAME_WIDTH },
      y: { min: 0, max: GAME_HEIGHT },
      lifespan: 8000,
      speedY: { min: -20, max: -5 },
      speedX: { min: -15, max: 15 },
      scale: { start: 0.6, end: 0 },
      alpha: { start: 0.3, end: 0 },
      frequency: 200,
      blendMode: 'ADD'
    });
  }
}
