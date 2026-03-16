/**
 * Point d'entrée de Gun Mayhem 3.
 * 
 * Crée l'instance Phaser.Game et enregistre toutes les scènes.
 * Ce fichier ne contient aucune logique de jeu — il se contente
 * de tout assembler.
 * 
 * @module main
 */

import Phaser from 'phaser';
import { PHASER_CONFIG } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { ResultScene } from './scenes/ResultScene.js';
import { LobbyScene } from './scenes/LobbyScene.js';
import { ControlsScene } from './scenes/ControlsScene.js';

// On ajoute les scènes à la config Phaser
const config = {
  ...PHASER_CONFIG,
  scene: [BootScene, MenuScene, GameScene, ResultScene, LobbyScene, ControlsScene],
};

// Création du jeu
const game = new Phaser.Game(config);

export default game;
