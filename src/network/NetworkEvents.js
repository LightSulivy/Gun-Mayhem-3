/**
 * NetworkEvents — Constantes pour les événements Socket.io.
 * 
 * Centralise les noms des événements pour éviter les fautes de frappe
 * entre le client et le serveur.
 */
export const NETWORK_EVENTS = {
    // Événements système
    CONNECTION: 'connection',
    DISCONNECT: 'disconnect',
    
    // Lobby / Matchmaking
    JOIN_LOBBY: 'join-lobby',
    PLAYER_READY: 'player-ready',
    MATCH_START: 'match-start',
    
    // Gameplay (Client -> Serveur)
    INPUT: 'input',              // État des touches du joueur
    
    // Gameplay (Serveur -> Client)
    GAME_STATE: 'game-state',    // Snapshot complet du monde
    PLAYER_JOINED: 'player-joined',
    PLAYER_LEFT: 'player-left',
    
    // Événements ponctuels (Serveur -> Client)
    PROJECTILE_FIRED: 'projectile-fired',
    HIT: 'hit',
    DEATH: 'death',
    RESPAWN: 'respawn',
    
    // Armes
    WEAPON_SPAWN: 'weapon-spawn',
    WEAPON_PICKUP: 'weapon-pickup'
};
