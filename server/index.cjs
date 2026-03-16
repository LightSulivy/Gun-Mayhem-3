console.log("[SERVER] Démarrage...");
console.log("[SERVER] Chargement de Express...");
const express = require('express');
console.log("[SERVER] Chargement de HTTP...");
const { createServer } = require('http');
console.log("[SERVER] Chargement de Socket.io...");
const { Server } = require('socket.io');
console.log("[SERVER] Tous les modules sont chargés.");

// Simuler NetworkEvents puisqu'on ne peut pas facilement importer du ESM dans CJS sans await import
const NETWORK_EVENTS = {
    CONNECTION: 'connection',
    DISCONNECT: 'disconnect',
    INPUT: 'input',
    GAME_STATE: 'game-state',
    PLAYER_JOINED: 'player-joined',
    PLAYER_LEFT: 'player-left',
    PROJECTILE_FIRED: 'projectile-fired',
    MATCH_START: 'match-start',
    HIT: 'hit',
    DEATH: 'death',
    RESPAWN: 'respawn',
    WEAPON_SPAWN: 'weapon-spawn',
    WEAPON_PICKUP: 'weapon-pickup'
};

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"]
    }
});

const PORT = 3000;
const players = new Map();

io.on(NETWORK_EVENTS.CONNECTION, (socket) => {
    console.log(`[SERVER] Nouveau joueur connecté : ${socket.id}`);

    players.set(socket.id, {
        id: socket.id,
        x: 640,
        y: 400,
        facingRight: true,
        knockback: 0,
        lives: 3,
        weaponId: 'm1911'
    });

    socket.broadcast.emit(NETWORK_EVENTS.PLAYER_JOINED, players.get(socket.id));
    socket.emit('current-players', Array.from(players.values()));

    if (players.size >= 2) {
        console.log('[SERVER] 2 joueurs connectés, lancement du match...');
        io.emit(NETWORK_EVENTS.MATCH_START, {
            arena: 'classic',
            players: Array.from(players.keys())
        });

        // Démarrer le cycle des armes
        startWeaponCycle();
    }

    socket.on(NETWORK_EVENTS.INPUT, (inputData) => {
        const player = players.get(socket.id);
        if (player) {
            // Mise à jour de l'état
            player.x = inputData.x || player.x;
            player.y = inputData.y || player.y;
            player.facingRight = inputData.facingRight;
            player.knockback = inputData.knockback !== undefined ? inputData.knockback : player.knockback;
            player.lives = inputData.lives !== undefined ? inputData.lives : player.lives;
            player.isInvincible = inputData.isInvincible;
            player.weaponId = inputData.weaponId || player.weaponId;
        }
    });

    socket.on(NETWORK_EVENTS.PROJECTILE_FIRED, (fireData) => {
        socket.broadcast.emit(NETWORK_EVENTS.PROJECTILE_FIRED, fireData);
    });

    socket.on(NETWORK_EVENTS.WEAPON_PICKUP, (pickupData) => {
        // Un joueur a ramassé une arme
        // On informe TOUT LE MONDE (io.emit au lieu de socket.broadcast)
        // car le joueur qui ramasse a besoin de la confirmation visuelle du changement d'arme
        io.emit(NETWORK_EVENTS.WEAPON_PICKUP, pickupData);
        
        // Retirer de la liste des armes sur la map pour permettre un nouveau spawn
        weaponsOnMap.delete(pickupData.spawnId);
        
        // Mettre à jour l'arme du joueur sur le serveur
        const player = players.get(socket.id);
        if (player) {
            player.weaponId = pickupData.weaponId;
        }
    });

    socket.on('ping', (startTime) => {
        socket.emit('pong', startTime);
    });

    socket.on(NETWORK_EVENTS.DISCONNECT, () => {
        console.log(`[SERVER] Joueur déconnecté : ${socket.id}`);
        players.delete(socket.id);
        io.emit(NETWORK_EVENTS.PLAYER_LEFT, socket.id);
        
        // Si plus aucun joueur, on arrête les cycles de jeu
        if (players.size === 0) {
            console.log("[SERVER] Plus de joueurs connectés. Reset de la partie.");
            if (weaponInterval) {
                clearInterval(weaponInterval);
                weaponInterval = null;
            }
            weaponsOnMap.clear();
        }
    });
});

setInterval(() => {
    if (players.size > 0) {
        io.emit(NETWORK_EVENTS.GAME_STATE, Array.from(players.values()));
    }
}, 1000 / 30);

// --- Système de Spawn d'Armes Autoritaire ---
let weaponInterval = null;
const weaponsOnMap = new Set();
const MAX_WEAPONS = 3;

function startWeaponCycle() {
    // Si un cycle tourne déjà, on le nettoie pour repartir à zéro (nouveau match)
    if (weaponInterval) {
        clearInterval(weaponInterval);
    }
    
    weaponsOnMap.clear();

    // Spawn immédiat d'une arme pour ne pas attendre 10s
    setTimeout(() => {
        spawnWeapon();
    }, 1000);
    
    weaponInterval = setInterval(() => {
        if (weaponsOnMap.size < MAX_WEAPONS) {
            spawnWeapon();
        }
    }, 7000); // Toutes les 7 secondes
}

function spawnWeapon() {
    // Liste des IDs valides de weaponsData.js
    const weaponIds = ['ak47', 'instagib', 'hk', 'famas', 'mini14', 'mp5k', 'minigun', 'p90', 'rpg7', 'ithaca', 'usas', 'ump'];
    const randomId = weaponIds[Math.floor(Math.random() * weaponIds.length)];
    
    // Plateformes de l'arène 'classic' (simplifié pour le serveur)
    const platforms = [
        { x: 640, y: 550, w: 1000 }, // Base
        { x: 340, y: 380, w: 300 },  // Gauche
        { x: 940, y: 380, w: 300 },  // Droite
        { x: 640, y: 220, w: 400 }   // Haut
    ];
    
    const plat = platforms[Math.floor(Math.random() * platforms.length)];
    const x = plat.x + (Math.random() - 0.5) * (plat.w * 0.7);
    const y = plat.y - 60;
    const spawnId = 'weapon_' + Date.now();

    const weaponData = {
        spawnId,
        weaponId: randomId,
        x,
        y
    };

    weaponsOnMap.add(spawnId);
    console.log(`[SERVER] Spawn arme : ${randomId} à (${x.toFixed(0)}, ${y.toFixed(0)})`);
    io.emit(NETWORK_EVENTS.WEAPON_SPAWN, weaponData);

    // Supprimer de la map après la durée de vie pour permettre un nouveau spawn
    // (Durée de vie : 15 secondes par défaut dans config.js)
    setTimeout(() => {
        if (weaponsOnMap.has(spawnId)) {
            weaponsOnMap.delete(spawnId);
            console.log(`[SERVER] Despawn arme : ${spawnId} (temps écoulé)`);
        }
    }, 15000);
}

httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`[ERROR] Le port ${PORT} est déjà utilisé !`);
    } else {
        console.error(`[ERROR] Erreur serveur :`, err);
    }
});

httpServer.listen(PORT, () => {
    console.log(`[SERVER] Gun Mayhem 3 Server (CJS) est lancé sur le port ${PORT}`);
    console.log(`[SERVER] Prêt à recevoir des connexions sur http://localhost:${PORT}`);
});
