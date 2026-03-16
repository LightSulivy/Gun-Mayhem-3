/**
 * MenuScene — Le menu principal avec un design PREMIUM.
 * 
 * @class MenuScene
 * @extends Phaser.Scene
 */

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    // Entrée en fondu
    this.cameras.main.fadeIn(800, 0, 0, 0);
    
    // Background et particules
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'background').setAlpha(0.8);
    this.createAmbientParticles();
    this.createLightRays();

    // ── Titre avec Design "Heavy Metal" ──
    this.createPremiumTitle();

    // ── Menus Centraux ──
    const startY = GAME_HEIGHT * 0.6;
    
    // Grille de boutons
    const buttons = [
        { label: 'SOLO', icon: '👤', color: 0x3b82f6, x: -320, action: () => this.scene.start('LobbyScene', { isOnline: false }) },
        { label: 'MULTI', icon: '👥', color: 0xec4899, x: 0, action: () => this.scene.start('LobbyScene', { isOnline: true }) },
        { label: 'OPTIONS', icon: '⚙️', color: 0x64748b, x: 320, action: () => this.scene.start('ControlsScene') }
    ];

    buttons.forEach(btn => {
        this.createPremiumButton(
            GAME_WIDTH / 2 + btn.x,
            startY,
            btn.label,
            btn.icon,
            btn.color,
            btn.action
        );
    });

    // Version Footer
    this.add.text(GAME_WIDTH - 20, GAME_HEIGHT - 20, 'v1.0.0-PREMIUM', {
        fontFamily: 'Outfit',
        fontSize: '14px',
        color: '#475569'
    }).setOrigin(1);
  }

  createPremiumTitle() {
    const titleContainer = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT * 0.3);

    // Glow arrière
    const glow = this.add.text(0, 0, 'GUN MAYHEM 3', {
        fontFamily: 'Outfit',
        fontSize: '110px',
        fontStyle: '900',
        color: '#6366f1',
    }).setOrigin(0.5).setAlpha(0.2).setBlendMode('ADD');

    // Texte principal avec dégradé simulé (stroke + shadow)
    const title = this.add.text(0, 0, 'GUN MAYHEM 3', {
        fontFamily: 'Outfit',
        fontSize: '110px',
        fontStyle: '900',
        color: '#ffffff',
        stroke: '#1e1b4b',
        strokeThickness: 12,
        shadow: { color: '#ef4444', fill: true, offsetX: 5, offsetY: 5, blur: 10 }
    }).setOrigin(0.5);

    // Reflet "Chrome" (petit décalage blanc)
    const reflex = this.add.text(0, -4, 'GUN MAYHEM 3', {
        fontFamily: 'Outfit',
        fontSize: '110px',
        fontStyle: '900',
        color: '#ffffff',
    }).setOrigin(0.5).setAlpha(0.15);

    titleContainer.add([glow, title, reflex]);

    // Animation de flottement et de pulsation
    this.tweens.add({
        targets: titleContainer,
        y: titleContainer.y - 20,
        duration: 2500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
    });

    this.tweens.add({
        targets: glow,
        alpha: 0.5,
        scale: 1.1,
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: 'Quad.easeInOut'
    });
  }

  createPremiumButton(x, y, text, icon, accentColor, onClick) {
    const container = this.add.container(x, y);
    
    // Panel de fond (Glassmorphism)
    const bg = this.add.graphics();
    this.drawButtonShape(bg, accentColor, 0.1);

    const iconText = this.add.text(0, -25, icon, { fontSize: '56px' }).setOrigin(0.5);
    const label = this.add.text(0, 45, text, {
        fontFamily: 'Outfit',
        fontSize: '28px',
        fontStyle: '900',
        color: '#f8fafc',
        letterSpacing: 2
    }).setOrigin(0.5);

    // Soulignement décoratif
    const line = this.add.graphics();
    line.lineStyle(2, accentColor, 0.5);
    line.lineBetween(-60, 65, 60, 65);

    container.add([bg, iconText, label, line]);

    const hitZone = this.add.zone(0, 0, 260, 180).setInteractive({ cursor: 'pointer' });
    container.add(hitZone);

    // Hover Effects
    hitZone.on('pointerover', () => {
        this.tweens.add({
            targets: container,
            scale: 1.1,
            y: y - 10,
            duration: 200,
            ease: 'Back.easeOut'
        });
        bg.clear();
        this.drawButtonShape(bg, accentColor, 0.3, true);
        label.setColor('#ffffff');
    });

    hitZone.on('pointerout', () => {
        this.tweens.add({
            targets: container,
            scale: 1,
            y: y,
            duration: 200,
            ease: 'Power2'
        });
        bg.clear();
        this.drawButtonShape(bg, accentColor, 0.1, false);
        label.setColor('#f8fafc');
    });

    hitZone.on('pointerdown', () => {
        this.cameras.main.fadeOut(400, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', onClick);
    });
  }

  drawButtonShape(graphics, color, alpha, active = false) {
    const width = 260;
    const height = 180;
    
    // Glow extérieur si actif
    if (active) {
        graphics.lineStyle(3, color, 1);
        graphics.fillStyle(color, alpha);
    } else {
        graphics.lineStyle(2, color, 0.3);
        graphics.fillStyle(0x0f172a, 0.7);
    }

    graphics.fillRoundedRect(-width/2, -height/2, width, height, 20);
    graphics.strokeRoundedRect(-width/2, -height/2, width, height, 20);
    
    // Petit point de design dans les coins
    graphics.fillStyle(color, 0.8);
    graphics.fillCircle(-width/2 + 15, -height/2 + 15, 3);
  }

  createLightRays() {
      // Bonus: Ajout de rayons de lumière subtils qui tournent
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
            duration: 5000 + i * 1000,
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
      frequency: 150,
      blendMode: 'ADD'
    });
  }
}
