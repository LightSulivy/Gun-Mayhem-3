# 🎮 Gun Mayhem 3 — Architecture & Documentation Technique

> **Dernière mise à jour** : 2026-03-11
> **Phase actuelle** : Phase 1 — Fondations & Prototype (non démarrée)
> **État du projet** : Initialisation

---

## 📖 Table des matières

1. [Vue d'ensemble du projet](#-vue-densemble-du-projet)
2. [Stack technique](#-stack-technique)
3. [Structure du projet](#-structure-du-projet)
4. [Architecture du code](#-architecture-du-code)
5. [Scènes Phaser](#-scènes-phaser)
6. [Entités du jeu](#-entités-du-jeu)
7. [Systèmes](#-systèmes)
8. [Réseau & Multijoueur](#-réseau--multijoueur)
9. [Assets & Ressources](#-assets--ressources)
10. [Configuration & Constantes](#-configuration--constantes)
11. [Comment lancer le projet](#-comment-lancer-le-projet)
12. [Conventions de code](#-conventions-de-code)
13. [Journal des décisions](#-journal-des-décisions)
14. [Historique des phases](#-historique-des-phases)

---

## 🌍 Vue d'ensemble du projet

**Gun Mayhem 3** est un **jeu de plateforme/combat 2D** multijoueur en ligne inspiré de la série Gun Mayhem.

### Principe de jeu
- 2 à 4 joueurs s'affrontent sur une arène composée de plateformes
- Chaque joueur possède une arme et peut tirer des projectiles
- Les projectiles infligent du **knockback** (recul) aux adversaires
- Un joueur est **éliminé** quand il est éjecté hors de l'écran
- Le dernier joueur debout gagne le round
- Les joueurs ont un nombre limité de vies (par défaut : 3)

### Modes de jeu prévus
| Mode | Description | Phase |
|------|-------------|-------|
| Entraînement | Joueur seul contre des bots | Phase 3 |
| Versus Local | 2-4 joueurs, même écran | Phase 4 |
| Versus En Ligne | 2-4 joueurs, via Internet | Phase 5 |
| Campagne | Succession de combats solo | Phase 3 |
| Survie | Vagues infinies de bots | Phase 3 |

---

## 🛠 Stack technique

| Composant | Technologie | Version | Rôle |
|-----------|-------------|---------|------|
| Moteur de jeu | **Phaser 3** | ^3.80+ | Rendu 2D, physique arcade, gestion des sprites, animations, input, audio |
| Bundler | **Vite** | ^6+ | Serveur de développement avec hot-reload, build de production |
| Serveur multi | **Node.js** | ^20+ | Serveur backend pour le multijoueur |
| WebSockets | **Socket.io** | ^4+ | Communication bidirectionnelle temps réel client ↔ serveur |
| Langage | **JavaScript ES6+** | — | Module system (import/export), classes, arrow functions |
| Gestion de paquet | **npm** | — | Dépendances et scripts |

### Pourquoi ces choix ?
- **Phaser 3** : Le framework de jeu 2D le plus mature en JavaScript. Physique arcade intégrée, parfaite pour un platformer. Grande communauté et documentation abondante.
- **Vite** : Drastiquement plus rapide que Webpack. Hot Module Replacement ultra-rapide pour le développement itératif.
- **Socket.io** : Abstraction robuste au-dessus des WebSockets. Gère automatiquement les reconnexions, les rooms, et les fallbacks.

---

## 📁 Structure du projet

```
Gun-Mayhem-3/
├── ARCHITECTURE.md          # CE FICHIER — Documentation complète du projet
├── README.md                # Description rapide du projet
├── package.json             # Dépendances et scripts npm
├── vite.config.js           # Configuration Vite (alias, plugins)
├── index.html               # Point d'entrée HTML
│
├── public/                  # Fichiers statiques (copiés tels quels au build)
│   └── assets/
│       ├── sprites/         # Spritesheets des personnages, armes, projectiles
│       │   ├── player/      # Sprites joueur (idle, run, jump, fall, shoot)
│       │   └── weapons/     # Sprites des armes
│       ├── maps/            # Données des arènes (format JSON tilemap ou config)
│       ├── audio/           # Musique (format .ogg/.mp3) et effets sonores
│       ├── ui/              # Éléments d'interface (boutons, icônes, HUD)
│       └── particles/       # Textures de particules (fumée, explosion, etc.)
│
├── src/                     # Code source du client (jeu)
│   ├── main.js              # Point d'entrée JS — crée l'instance Phaser.Game
│   ├── config.js            # Configuration Phaser + constantes du jeu
│   │
│   ├── scenes/              # Scènes Phaser (chaque écran du jeu est une scène)
│   │   ├── BootScene.js     # Chargement des assets, barre de progression
│   │   ├── MenuScene.js     # Menu principal (jouer, options, crédits)
│   │   ├── GameScene.js     # LA scène de jeu — cœur du gameplay
│   │   ├── LobbyScene.js    # Lobby multijoueur (créer/rejoindre partie)
│   │   └── ResultScene.js   # Écran de résultats (victoire/défaite)
│   │
│   ├── entities/            # Objets du jeu (tout ce qui "existe" dans l'arène)
│   │   ├── Player.js        # Classe joueur (mouvement, vies, état)
│   │   ├── Bot.js           # IA des bots (hérite de Player)
│   │   ├── Weapon.js        # Classe arme (type, dégâts, cadence, sprite)
│   │   ├── Projectile.js    # Classe projectile (vélocité, dégâts, knockback)
│   │   └── Platform.js      # Classe plateforme (statique ou mobile)
│   │
│   ├── systems/             # Systèmes transversaux (logique partagée)
│   │   ├── InputManager.js  # Abstraction des inputs (clavier, manette, réseau)
│   │   ├── WeaponSystem.js  # Gestion du spawn d'armes, munitions
│   │   ├── KnockbackSystem.js  # Calcul et application du knockback
│   │   └── PhysicsHelper.js # Utilitaires physique (vérification de sol, etc.)
│   │
│   ├── ui/                  # Composants d'interface en jeu
│   │   ├── HUD.js           # Affichage vies, arme, score pendant le jeu
│   │   └── DamageIndicator.js  # Indicateur de dégâts/knockback
│   │
│   └── network/             # Communication réseau (Phase 5)
│       ├── NetworkManager.js   # Singleton gérant la connexion Socket.io
│       └── NetworkEvents.js    # Constantes des événements réseau
│
└── server/                  # Code source du serveur (Phase 5)
    ├── index.js             # Point d'entrée serveur — Express + Socket.io
    ├── GameRoom.js          # Logique d'une room de jeu
    ├── ServerPlayer.js      # État d'un joueur côté serveur
    └── ServerPhysics.js     # Validation physique côté serveur (anti-triche)
```

> **Note** : Tous les fichiers ne sont pas encore créés. Ils seront ajoutés phase par phase. Les fichiers existants sont marqués dans la section [Historique des phases](#-historique-des-phases).

---

## 🏗 Architecture du code

### Patron architectural : Scènes + Entités + Systèmes

Le jeu suit une architecture inspirée de l'**Entity-Component-System (ECS)** simplifiée :

```
┌─────────────────────────────────────────────────────┐
│                    Phaser.Game                       │
│  ┌───────────────────────────────────────────────┐  │
│  │              Scene Manager                     │  │
│  │  ┌─────────┐ ┌──────────┐ ┌───────────────┐  │  │
│  │  │BootScene│→│MenuScene │→│  GameScene     │  │  │
│  │  └─────────┘ └──────────┘ │               │  │  │
│  │                            │  ┌──────────┐ │  │  │
│  │                            │  │ Entities │ │  │  │
│  │                            │  │ Player   │ │  │  │
│  │                            │  │ Bot      │ │  │  │
│  │                            │  │ Weapon   │ │  │  │
│  │                            │  │ Bullet   │ │  │  │
│  │                            │  └──────────┘ │  │  │
│  │                            │  ┌──────────┐ │  │  │
│  │                            │  │ Systems  │ │  │  │
│  │                            │  │ Input    │ │  │  │
│  │                            │  │ Weapons  │ │  │  │
│  │                            │  │ Knockbck │ │  │  │
│  │                            │  └──────────┘ │  │  │
│  │                            │  ┌──────────┐ │  │  │
│  │                            │  │   UI     │ │  │  │
│  │                            │  │  HUD     │ │  │  │
│  │                            │  └──────────┘ │  │  │
│  │                            └───────────────┘  │  │
│  └───────────────────────────────────────────────┘  │
│                                                      │
│  ┌────────────────────────────────────────────────┐  │
│  │          Phaser Arcade Physics Engine           │  │
│  │  Gravité ↓ | Collisions | Vélocité | Overlap   │  │
│  └────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### Flux de données principal

```
Input (clavier/manette/réseau)
    ↓
InputManager (normalise les inputs en actions)
    ↓
Player.update() (applique mouvement, saut, tir)
    ↓
Phaser Physics (résout collisions, gravité)
    ↓
KnockbackSystem (applique recul si touché)
    ↓
GameScene.update() (vérifie éliminations, score, fin de round)
    ↓
HUD.update() (met à jour l'affichage)
```

### Communication entre objets

Les objets communiquent via le **système d'événements de Phaser** (`this.scene.events`) :

| Événement | Émetteur | Récepteur | Données |
|-----------|----------|-----------|---------|
| `player-hit` | Projectile | KnockbackSystem | `{ player, knockback, direction }` |
| `player-eliminated` | GameScene | HUD, ResultScene | `{ player, eliminatedBy }` |
| `weapon-pickup` | Player | WeaponSystem, HUD | `{ player, weapon }` |
| `round-end` | GameScene | ResultScene | `{ winner, scores }` |
| `player-spawn` | GameScene | HUD | `{ player, position }` |

---

## 🎬 Scènes Phaser

Chaque "écran" du jeu est une **Scene** Phaser. Les scènes ont un cycle de vie standardisé :

```
init(data)     → Initialisation avec données de la scène précédente
preload()      → Chargement des assets (images, sons, etc.)
create()       → Création des objets de jeu (sprites, groupes, collisions)
update(time, delta) → Boucle de jeu, appelée ~60 fois/seconde
```

| Scène | Fichier | Rôle | Précédée par | Suivie par |
|-------|---------|------|-------------|------------|
| **BootScene** | `scenes/BootScene.js` | Charge tous les assets avec barre de progression | — | MenuScene |
| **MenuScene** | `scenes/MenuScene.js` | Menu principal, sélection du mode de jeu | BootScene | GameScene ou LobbyScene |
| **GameScene** | `scenes/GameScene.js` | Cœur du gameplay, toute l'action se passe ici | MenuScene | ResultScene |
| **LobbyScene** | `scenes/LobbyScene.js` | Création/rejoindre une partie en ligne | MenuScene | GameScene |
| **ResultScene** | `scenes/ResultScene.js` | Affiche les résultats, propose de rejouer | GameScene | MenuScene ou GameScene |

---

## 🧩 Entités du jeu

### Player (`entities/Player.js`)

Représente un joueur (humain ou bot) dans l'arène.

```
Player
├── Propriétés
│   ├── sprite          : Phaser.Physics.Arcade.Sprite (le visuel + physique)
│   ├── lives           : number (vies restantes, défaut: 3)
│   ├── knockbackPercent: number (0-999%, augmente quand touché, augmente le recul)
│   ├── currentWeapon   : Weapon (arme actuellement équipée)
│   ├── playerIndex     : number (0-3, identifie le joueur)
│   ├── isGrounded      : boolean (sur le sol ?)
│   ├── jumpsRemaining  : number (sauts restants, max: 2 pour double saut)
│   ├── facingRight     : boolean (direction regardée)
│   └── isAlive         : boolean
│
├── Méthodes
│   ├── update(input)        → Appelée chaque frame, applique les inputs
│   ├── moveLeft()           → Déplacement gauche
│   ├── moveRight()          → Déplacement droite
│   ├── jump()               → Saut (ou double saut si en l'air)
│   ├── shoot()              → Tire avec l'arme actuelle
│   ├── applyKnockback(force, direction) → Applique un recul
│   ├── takeDamage(amount)   → Augmente knockbackPercent
│   ├── die()                → Perd une vie, respawn ou élimination
│   ├── respawn(position)    → Réapparaît à une position de spawn
│   └── equipWeapon(weapon)  → Change d'arme
│
└── Constantes
    ├── MOVE_SPEED      : 300 (pixels/seconde)
    ├── JUMP_FORCE       : -500 (vélocité Y négative = vers le haut)
    ├── MAX_JUMPS         : 2
    ├── BASE_KNOCKBACK    : 200
    └── KNOCKBACK_SCALING : 1.5 (multiplicateur basé sur knockbackPercent)
```

### Weapon (`entities/Weapon.js`)

Représente une arme que le joueur peut équiper.

```
Weapon
├── Propriétés
│   ├── type            : string ('pistol' | 'shotgun' | 'rocket' | 'smg')
│   ├── damage          : number (knockback % ajouté par tir)
│   ├── knockbackForce  : number (force de recul du projectile)
│   ├── fireRate        : number (ms entre chaque tir)
│   ├── ammo            : number (-1 = infini pour le pistolet de base)
│   ├── projectileSpeed : number (pixels/seconde)
│   ├── projectileCount : number (1 pour la plupart, 5 pour le shotgun)
│   └── spread          : number (angle de dispersion en degrés)
│
└── Types d'armes
    ├── Pistol  : { damage: 8,  knockback: 200,  fireRate: 400,  ammo: -1, projectiles: 1 }
    ├── Shotgun : { damage: 5,  knockback: 150,  fireRate: 800,  ammo: 8,  projectiles: 5, spread: 30° }
    ├── Rocket  : { damage: 25, knockback: 500,  fireRate: 1200, ammo: 4,  projectiles: 1 }
    └── SMG     : { damage: 4,  knockback: 100,  fireRate: 100,  ammo: 30, projectiles: 1 }
```

### Projectile (`entities/Projectile.js`)

Un projectile tiré par une arme.

```
Projectile
├── Propriétés
│   ├── sprite          : Phaser.Physics.Arcade.Sprite
│   ├── owner           : Player (qui a tiré)
│   ├── damage          : number
│   ├── knockbackForce  : number
│   ├── speed           : number
│   └── direction       : {x, y} (vecteur normalisé)
│
├── Méthodes
│   ├── fire(x, y, direction) → Lance le projectile
│   ├── onHitPlayer(player)   → Inflige dégâts + knockback
│   ├── onHitPlatform()       → Destruction ou rebond
│   └── onOutOfBounds()       → Désactivation (retour au pool)
│
└── Notes
    └── Les projectiles utilisent un OBJECT POOL pour éviter de créer/détruire
        des objets en continu (performance). Phaser.Group gère ça nativement.
```

---

## ⚙️ Systèmes

### InputManager (`systems/InputManager.js`)

Normalise tous les types d'input en un format unifié.

```
InputManager
│
├── Entrées supportées
│   ├── Clavier (joueur 1: ZQSD/Espace, joueur 2: Flèches/Enter)
│   ├── Manette (Gamepad API)
│   └── Réseau (commandes reçues du serveur, Phase 5)
│
├── Format de sortie normalisé
│   {
│     left: boolean,      // Se déplacer à gauche
│     right: boolean,     // Se déplacer à droite
│     jump: boolean,      // Sauter (appui unique détecté)
│     shoot: boolean,     // Tirer
│     down: boolean       // Descendre d'une plateforme (traverse)
│   }
│
└── Le GameScene récupère l'input normalisé pour chaque joueur
    et le passe à Player.update(input)
```

### KnockbackSystem (`systems/KnockbackSystem.js`)

Gère le mécanisme central de Gun Mayhem : le **knockback**.

```
Fonctionnement du Knockback :
1. Un projectile touche un joueur
2. Le knockbackPercent du joueur AUGMENTE (+damage du projectile)
3. Le recul appliqué = knockbackForce × (1 + knockbackPercent/100) × KNOCKBACK_SCALING
4. Plus le knockbackPercent est élevé, plus le joueur est envoyé loin
5. Si le joueur sort de l'écran → perte d'une vie → respawn avec knockbackPercent remis à 0

C'est le même système que dans Super Smash Bros :
- Pas de "points de vie" traditionnels
- Le pourcentage ne tue pas directement
- Il rend le joueur plus vulnérable à l'éjection
```

---

## 🌐 Réseau & Multijoueur

> **Note** : Le multijoueur sera implémenté en Phase 5. Cette section décrit l'architecture prévue.

### Architecture réseau

```
┌──────────┐         WebSocket          ┌──────────────┐
│ Client 1 │ ←─────────────────────────→│              │
├──────────┤                            │              │
│ Client 2 │ ←─────────────────────────→│   Serveur    │
├──────────┤                            │   Node.js    │
│ Client 3 │ ←─────────────────────────→│   (autorite) │
├──────────┤                            │              │
│ Client 4 │ ←─────────────────────────→│              │
└──────────┘                            └──────────────┘
```

### Modèle : Serveur Autoritaire

Le **serveur** est la source de vérité. Les clients envoient leurs inputs, le serveur simule la physique et renvoie l'état du jeu. Cela empêche la triche.

```
Client → Serveur : { type: 'input', data: { left, right, jump, shoot } }
Serveur → Tous   : { type: 'state', data: { players: [...], projectiles: [...] } }
```

### Techniques de compensation réseau
- **Client-side prediction** : Le client applique les inputs localement sans attendre le serveur
- **Server reconciliation** : Quand le serveur corrige, le client rejoue ses inputs
- **Interpolation** : Les positions des AUTRES joueurs sont interpolées entre les snapshots

---

## 🎨 Assets & Ressources

### Convention de nommage des assets
```
sprites/player/player_{action}_{frame}.png
sprites/weapons/{weapon_type}.png
audio/sfx/{action}_{variant}.ogg
audio/music/{scene}_{mood}.ogg
```

### Sprites joueur (prévus)
| Animation | Frames | Taille cible | Description |
|-----------|--------|--------------|-------------|
| idle | 4 | 64×64 px | Personnage immobile, respiration |
| run | 6 | 64×64 px | Course |
| jump | 2 | 64×64 px | Montée en l'air |
| fall | 2 | 64×64 px | Descente |
| shoot | 3 | 64×64 px | Tir (overlay avec arme) |
| hit | 2 | 64×64 px | Touché par un projectile |

### Format des maps/arènes
Les arènes sont définies dans des fichiers de configuration JSON :
```json
{
  "name": "Classic Arena",
  "width": 1280,
  "height": 720,
  "platforms": [
    { "x": 640, "y": 600, "width": 400, "type": "main" },
    { "x": 300, "y": 450, "width": 200, "type": "floating" },
    { "x": 980, "y": 450, "width": 200, "type": "floating" },
    { "x": 640, "y": 300, "width": 150, "type": "floating" }
  ],
  "spawnPoints": [
    { "x": 300, "y": 350 },
    { "x": 980, "y": 350 },
    { "x": 200, "y": 500 },
    { "x": 1080, "y": 500 }
  ],
  "weaponSpawns": [
    { "x": 640, "y": 250, "interval": 10000 }
  ],
  "killZone": { "top": -100, "bottom": 820, "left": -100, "right": 1380 }
}
```

---

## ⚡ Configuration & Constantes

Toutes les constantes de gameplay sont centralisées dans `src/config.js` :

```javascript
// Exemple de structure (sera implémenté en Phase 1)
export const GAME_CONFIG = {
  width: 1280,
  height: 720,
  gravity: 800,
  
  player: {
    moveSpeed: 300,
    jumpForce: -500,
    maxJumps: 2,
    lives: 3,
    respawnInvincibilityMs: 2000,
  },
  
  knockback: {
    baseForce: 200,
    scaling: 1.5,       // Multiplicateur : force × (1 + percent/100 × scaling)
    maxPercent: 999,
  },
  
  weapons: {
    pistol:  { damage: 8,  knockback: 200, fireRate: 400,  ammo: -1, speed: 800  },
    shotgun: { damage: 5,  knockback: 150, fireRate: 800,  ammo: 8,  speed: 600  },
    rocket:  { damage: 25, knockback: 500, fireRate: 1200, ammo: 4,  speed: 400  },
    smg:     { damage: 4,  knockback: 100, fireRate: 100,  ammo: 30, speed: 900  },
  },
};
```

---

## 🚀 Comment lancer le projet

```bash
# Installer les dépendances
npm install

# Lancer le serveur de développement (client uniquement)
npm run dev

# Le jeu s'ouvre sur http://localhost:5173

# --- Phase 5+ uniquement ---
# Lancer le serveur multijoueur
npm run server
```

---

## 📏 Conventions de code

| Convention | Règle |
|-----------|-------|
| **Nommage fichiers** | PascalCase pour les classes (`Player.js`), camelCase pour les utilitaires (`config.js`) |
| **Nommage variables** | camelCase (`playerSpeed`, `isGrounded`) |
| **Nommage constantes** | UPPER_SNAKE_CASE pour les constantes globales (`MAX_JUMPS`) |
| **Classes** | PascalCase (`class Player extends Phaser.Physics.Arcade.Sprite`) |
| **Événements** | kebab-case (`'player-hit'`, `'round-end'`) |
| **Modules** | ES6 import/export (`import { Player } from './entities/Player.js'`) |
| **Commentaires** | En français, JSDoc pour les classes et méthodes publiques |

---

## 📝 Journal des décisions

| Date | Décision | Raison |
|------|----------|--------|
| 2026-03-11 | Phaser 3 comme moteur de jeu | Meilleur framework 2D JS, grande communauté, physique arcade intégrée |
| 2026-03-11 | Vite comme bundler | Plus rapide que Webpack, HMR instantané, config minimale |
| 2026-03-11 | Socket.io pour le multijoueur | Robuste, gère les reconnexions, rooms intégrées, largement utilisé |
| 2026-03-11 | Serveur autoritaire | Prévention de la triche, source de vérité unique |
| 2026-03-11 | Système de knockback % (style Smash Bros) | Gameplay plus dynamique que des HP classiques, fidèle à Gun Mayhem |
| 2026-03-11 | Architecture Scènes + Entités + Systèmes | Séparation des responsabilités, extensible, facile à débugger |
| 2026-03-11 | Inputs normalisés via InputManager | Permet de supporter clavier, manette, et réseau avec le même code |

---

## 📜 Historique des phases

### Phase 1 — Fondations & Prototype
- **Statut** : ⏳ Non démarrée
- **Objectif** : Un personnage qui se déplace et saute sur des plateformes
- **Fichiers créés** : *(aucun pour l'instant)*
- **Fichiers modifiés** : *(aucun pour l'instant)*

### Phase 2 — Combat & Armes
- **Statut** : 🔒 Non démarrée
- **Objectif** : Système de tir, projectiles, knockback, éjection

### Phase 3 — IA & Mode Solo
- **Statut** : 🔒 Non démarrée
- **Objectif** : Bots jouables, campagne, survie

### Phase 4 — Multijoueur Local
- **Statut** : 🔒 Non démarrée
- **Objectif** : 2-4 joueurs même écran

### Phase 5 — Multijoueur En Ligne
- **Statut** : 🔒 Non démarrée
- **Objectif** : Jouer via Internet avec Socket.io

### Phase 6 — Polish & Contenu
- **Statut** : 🔒 Non démarrée
- **Objectif** : Menus, audio, contenu, optimisation
