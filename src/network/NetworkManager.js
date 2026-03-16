/**
 * NetworkManager — Gestionnaire de connexion Socket.io côté client.
 * 
 * Ce singleton gère :
 * - La connexion au serveur
 * - L'émission des inputs
 * - La réception de l'état du jeu (snapshots)
 * 
 * @class NetworkManager
 */

import { io } from 'socket.io-client';
import { NETWORK_EVENTS } from './NetworkEvents.js';

export class NetworkManager {
    constructor(scene) {
        this.scene = scene;
        this.socket = null;
        this.isConnected = false;
        this.gameId = null;
        this.latency = 0;
        this.pingInterval = null;
    }

    /**
     * Change la scène de référence pour les événements.
     * @param {Phaser.Scene} newScene 
     */
    setScene(newScene) {
        this.scene = newScene;
    }

    /**
     * Se connecte au serveur et configure les écouteurs.
     * @param {string} url - URL du serveur (ex: http://localhost:3000)
     */
    connect(url = 'http://localhost:3000') {
        if (this.socket) return;

        console.log(`[NETWORK] Tentative de connexion à ${url}...`);
        this.socket = io(url);

        this.setupListeners();
    }

    setupListeners() {
        this.socket.on('connect', () => {
            this.isConnected = true;
            console.log(`[NETWORK] Connecté ! ID : ${this.socket.id}`);
        });

        this.socket.on('disconnect', () => {
            this.isConnected = false;
            console.log('[NETWORK] Déconnecté du serveur');
        });

        // Mise à jour de l'état du jeu
        this.socket.on(NETWORK_EVENTS.GAME_STATE, (state) => {
            this.scene.events.emit('network-game-state', state);
        });

        // Mesure du PING
        this.socket.on('pong', (startTime) => {
            this.latency = Date.now() - startTime;
        });

        this.startPingLoop();

        // Nouveau projectile tiré par un autre joueur
        this.socket.on(NETWORK_EVENTS.PROJECTILE_FIRED, (data) => {
            this.scene.events.emit('network-fire-projectile', data);
        });

        // Spawn d'arme (Serveur -> Client)
        this.socket.on(NETWORK_EVENTS.WEAPON_SPAWN, (data) => {
            this.scene.events.emit('network-weapon-spawn', data);
        });

        // Ramassage d'arme par un autre joueur (Serveur -> Client)
        this.socket.on(NETWORK_EVENTS.WEAPON_PICKUP, (data) => {
            this.scene.events.emit('network-weapon-pickup', data);
        });
    }

    /**
     * Envoie la notification de ramassage d'arme.
     */
    sendWeaponPickup(pickupData) {
        if (!this.isConnected) return;
        this.socket.emit(NETWORK_EVENTS.WEAPON_PICKUP, pickupData);
    }

    /**
     * Envoie les inputs du joueur au serveur.
     * @param {Object} input - État normalisé des touches
     */
    sendInput(input) {
        if (!this.isConnected) return;
        this.socket.emit(NETWORK_EVENTS.INPUT, input);
    }

    /**
     * Envoie un événement de tir.
     * @param {Object} fireData 
     */
    sendFire(fireData) {
        if (!this.isConnected) return;
        this.socket.emit(NETWORK_EVENTS.PROJECTILE_FIRED, fireData);
    }

    sendWeaponPickup(pickupData) {
        if (!this.isConnected) return;
        this.socket.emit(NETWORK_EVENTS.WEAPON_PICKUP, pickupData);
    }

    startPingLoop() {
        if (this.pingInterval) clearInterval(this.pingInterval);
        this.pingInterval = setInterval(() => {
            if (this.isConnected) {
                this.socket.emit('ping', Date.now());
            }
        }, 2000);
    }
}
