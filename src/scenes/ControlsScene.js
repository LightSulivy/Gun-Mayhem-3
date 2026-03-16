/**
 * ControlsScene — Menu de configuration des touches.
 * 
 * Permet de remapper les commandes clavier pour les 4 joueurs.
 */

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, KEY_BINDINGS } from '../config.js';

export class ControlsScene extends Phaser.Scene {
    constructor() {
        super({ key: 'ControlsScene' });
    }

    create() {
        this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'background');
        this.createAmbientParticles();

        this.add.text(GAME_WIDTH / 2, 60, 'CONFIGURATION DES TOUCHES', {
            fontFamily: 'Outfit',
            fontSize: '48px',
            fontStyle: '900',
            color: '#f8fafc',
            stroke: '#0f172a',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.currentPlayerTabs = [];
        this.activePlayerIndex = 0;
        this.rebindingAction = null;

        this.createTabs();
        this.createMappingsUI();

        // Bouton Retour
        const backBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 60, 'RETOUR AU MENU', {
            fontFamily: 'Outfit',
            fontSize: '24px',
            fontStyle: 'bold',
            backgroundColor: '#ef4444',
            padding: { x: 30, y: 15 }
        }).setOrigin(0.5).setInteractive({ cursor: 'pointer' });

        backBtn.on('pointerdown', () => this.scene.start('MenuScene'));
    }

    createTabs() {
        const startX = GAME_WIDTH / 2 - 300;
        const spacing = 200;

        for (let i = 0; i < 4; i++) {
            const btn = this.add.container(startX + i * spacing, 140);
            const bg = this.add.graphics();
            const text = this.add.text(0, 0, `JOUEUR ${i + 1}`, {
                fontFamily: 'Outfit',
                fontSize: '20px',
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0.5);

            btn.add([bg, text]);
            
            const hitZone = this.add.zone(0, 0, 180, 50).setInteractive({ cursor: 'pointer' });
            btn.add(hitZone);

            hitZone.on('pointerdown', () => {
                this.activePlayerIndex = i;
                this.refreshTabs();
                this.refreshMappings();
            });

            this.currentPlayerTabs.push({ btn, bg, text });
        }
        this.refreshTabs();
    }

    refreshTabs() {
        this.currentPlayerTabs.forEach((tab, i) => {
            const isActive = i === this.activePlayerIndex;
            tab.bg.clear();
            tab.bg.fillStyle(isActive ? 0x3b82f6 : 0x1e293b, 1);
            tab.bg.fillRoundedRect(-90, -25, 180, 50, 10);
            if (isActive) {
                tab.bg.lineStyle(2, 0xffffff, 1);
                tab.bg.strokeRoundedRect(-90, -25, 180, 50, 10);
            }
        });
    }

    createMappingsUI() {
        this.mappingContainer = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
        this.mappingRows = [];
        this.refreshMappings();
    }

    refreshMappings() {
        // Nettoyer l'ancien UI
        this.mappingRows.forEach(row => row.container.destroy());
        this.mappingRows = [];

        const actions = [
            { key: 'left', label: 'GAUCHE' },
            { key: 'right', label: 'DROITE' },
            { key: 'up', label: 'MONTER / SAUTER' },
            { key: 'down', label: 'DESCENDRE' },
            { key: 'shoot', label: 'TIRER' }
        ];

        const playerKey = `player${this.activePlayerIndex + 1}`;
        const bindings = KEY_BINDINGS[playerKey];

        actions.forEach((action, i) => {
            const yOffset = -150 + i * 65;
            const container = this.add.container(0, yOffset);
            
            const labelText = this.add.text(-250, 0, action.label, {
                fontFamily: 'Outfit',
                fontSize: '22px',
                color: '#94a3b8'
            }).setOrigin(0, 0.5);

            const keyName = bindings[action.key];
            const isRebinding = this.rebindingAction === action.key;

            const keyBtn = this.add.container(150, 0);
            const keyBg = this.add.graphics();
            keyBg.fillStyle(isRebinding ? 0xfbbf24 : 0x334155, 1);
            keyBg.fillRoundedRect(-120, -25, 240, 50, 8);
            
            const keyText = this.add.text(0, 0, isRebinding ? 'APPUYEZ...' : keyName, {
                fontFamily: 'Outfit',
                fontSize: '20px',
                fontStyle: 'bold',
                color: isRebinding ? '#000000' : '#ffffff'
            }).setOrigin(0.5);

            keyBtn.add([keyBg, keyText]);
            
            const zone = this.add.zone(0, 0, 240, 50).setInteractive({ cursor: 'pointer' });
            keyBtn.add(zone);

            zone.on('pointerdown', () => this.startRebinding(action.key));

            container.add([labelText, keyBtn]);
            this.mappingContainer.add(container);
            this.mappingRows.push({ container, keyText, actionKey: action.key });
        });
    }

    startRebinding(actionKey) {
        if (this.rebindingAction) return;

        this.rebindingAction = actionKey;
        this.refreshMappings();

        // Écouter la prochaine touche
        this.input.keyboard.once('keydown', (event) => {
            // Convertir event.code ou event.key en format Phaser
            let newKey = event.code;
            
            // Mapper quelques touches spéciales pour le format attendu par config/Phaser
            if (newKey.startsWith('Key')) newKey = newKey.replace('Key', '');
            if (newKey.startsWith('Digit')) newKey = newKey.replace('Digit', '');
            if (newKey === 'Space') newKey = 'SPACE';
            if (newKey === 'Enter') newKey = 'ENTER';
            if (newKey === 'ArrowLeft') newKey = 'LEFT';
            if (newKey === 'ArrowRight') newKey = 'RIGHT';
            if (newKey === 'ArrowUp') newKey = 'UP';
            if (newKey === 'ArrowDown') newKey = 'DOWN';
            if (newKey.startsWith('Numpad')) {
                // Convert NumpadDigitX to NUMPAD_X
                newKey = newKey.replace('Numpad', 'NUMPAD_');
                if (newKey === 'NUMPAD_Enter') newKey = 'NUMPAD_ENTER';
            }
            if (newKey === 'ShiftLeft' || newKey === 'ShiftRight') newKey = 'SHIFT';
            if (newKey === 'ControlLeft' || newKey === 'ControlRight') newKey = 'CTRL';
            
            const playerKey = `player${this.activePlayerIndex + 1}`;
            KEY_BINDINGS[playerKey][this.rebindingAction] = newKey.toUpperCase();
            
            // Sauvegarder dans localStorage
            localStorage.setItem('gm3_controls', JSON.stringify(KEY_BINDINGS));

            this.rebindingAction = null;
            this.refreshMappings();
        });
    }

    createAmbientParticles() {
        this.add.particles(0, 0, 'ambient_particle_menu', {
            x: { min: 0, max: GAME_WIDTH },
            y: { min: 0, max: GAME_HEIGHT },
            lifespan: 6000,
            speedY: { min: -15, max: -5 },
            speedX: { min: -10, max: 10 },
            scale: { start: 0.5, end: 0 },
            alpha: { start: 0.4, end: 0 },
            frequency: 240,
        });
    }
}
