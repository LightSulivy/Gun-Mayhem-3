# 🎮 Gun Mayhem 3 — Architecture & Documentation Technique

> **Dernière mise à jour** : 2026-03-16
> **Phase actuelle** : Phase 7 — UI/UX & Personnalisation (terminée)
> **État du projet** : Menu Premium, Lobby interactif, Remapping de touches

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
│   │   ├── LobbyScene.js    # Configuration du match (Local/Online, Bots)
│   │   ├── ControlsScene.js # Configuration des touches (Remapping + Save)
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
    └── index.cjs            # Point d'entrée serveur (CommonJS) — Express + Socket.io + Autorité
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
HUD.update() (met à jour l'affichage + Ping)
```

### Communication entre objets

Les objets communiquent via le **système d'événements de Phaser** (`this.scene.events`) :

| Événement | Émetteur | Récepteur | Données | Phase |
|-----------|----------|-----------|---------|-------|
| `fire-projectile` | Player.shoot() | GameScene | `{ x, y, angle, weapon, owner }` | ✅ P2 |
| `player-hit` | KnockbackSystem | GameScene | `{ player, attacker, damage, knockback }` | ✅ P2 |
| `player-died` | Player.die() | GameScene | `{ player, livesRemaining }` | ✅ P1 |
| `player-eliminated` | Player.eliminate() | GameScene | `{ player }` | ✅ P1 |
| `weapon-pickup` | WeaponSystem | GameScene | `{ player, weapon }` | ✅ P2 |
| `round-end` | GameScene | ResultScene | `{ winner, scores }` | 🔒 P6 |
| `player-spawn` | GameScene | HUD | `{ player, position }` | 🔒 P4 |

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
| **LobbyScene** | `scenes/LobbyScene.js` | Match setup (Type de joueur, difficulté bots, global diff) | MenuScene | GameScene |
| **ControlsScene** | `scenes/ControlsScene.js` | Remapping des touches avec persistance localStorage | MenuScene | MenuScene |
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
│   ├── weaponSprite     : Phaser.GameObjects.Image (visuel de l'arme en main)
│   ├── stunTimer       : number (ms restantes de perte de contrôle après un coup)
│   ├── playerIndex     : number (0-3, identifie le joueur)
│   ├── isGrounded      : boolean (sur le sol ?)
│   ├── jumpsRemaining  : number (sauts restants, max: 2 pour double saut)
│   ├── facingRight     : boolean (direction regardée)
│   ├── isAlive         : boolean
│   └── offScreenIndicator: Phaser.GameObjects.Graphics (flèche pointeur quand hors map)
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

### Bot (`entities/Bot.js`) — ✅ Implémenté Phase 3

Hérite de `Player` mais remplace les inputs matériels par une Intelligence Artificielle.

```
Bot (extends Player)
├── Propriétés
│   ├── isBot           : boolean (true)
│   ├── state           : string ('IDLE' | 'APPROACH' | 'COLLECT_CRATE')
│   ├── difficulty      : string ('easy' | 'normal' | 'hard')
│   ├── simulatedInput  : Object (simule les touches du clavier)
│   ├── targetPlayer    : Player | null (la cible actuelle)
│   ├── targetCrate     : Sprite | null (crate d'arme ciblée)
│   └── thinkTimer      : Phaser.Time.TimerEvent (boucle de réflexion 10Hz)
│
├── Méthodes
│   ├── think()         → Machine à états simplifiée exécutée 10x/sec.
│   ├── executeCombat() → Logique d'approche, maintien de distance et tir.
│   ├── moveSafely()    → Déplacement avec détection de bord (Edge Detection).
│   ├── manageGrenades()→ Lance des grenades périodiquement vers la cible.
│   └── findNearestCrate()→ Cherche activement l'item le plus proche.
│
└── Comportements IA
    ├── Edge Detection  : Stoppe net au bord d'une plateforme s'il n'y a pas de sol devant.
    ├── Difficulté      : Ajuste la précision et la cadence de tir selon le mode choisi.
    ├── Grenades        : Jet de projectiles paraboliques simple sans calcul de trajectoire.
    └── Stratégie Crate : Abandonne le combat pour ramasser une arme si elle est proche.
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
│   ├── Clavier (configuré pour P1, P2, P3 et P4 simultanément)
│   ├── Manette (Gamepad API - *Prévu*)
│   └── Réseau (commandes reçues du serveur, Phase 5)
│
├── Format de sortie normalisé
│   {
│     left: boolean,      // Se déplacer à gauche
│     right: boolean,     // Se déplacer à droite
│     up: boolean,        // Sauter AND Viser haut
│     down: boolean,      // Descendre (traverser plateforme) AND Viser bas
│     shoot: boolean      // Tirer
│   }
│
└── Le GameScene récupère l'input normalisé pour chaque joueur
    et le passe à Player.update(input)
```

### KnockbackSystem (`systems/KnockbackSystem.js`) — ✅ Implémenté Phase 2

Gère le mécanisme central de Gun Mayhem : le **knockback**.

```
Fonctionnement du Knockback (STYLE GUN MAYHEM) :
1. Projectile overlap avec un joueur (détecté par Phaser physics)
2. **Hitstop** : Le jeu se fige pendant 30ms pour accentuer l'impact.
3. Le knockbackPercent du joueur AUGMENTE (+damage du projectile)
4. **Hitstun** : Le joueur perd le contrôle pendant 250ms (bloqué en l'air).
5. Formule : force = knockbackForce × (1 + knockbackPercent / 100 × SCALING)
   avec **SCALING = 2.8** (très explosif)
6. Direction : Basée sur la **vélocité du projectile** (plus cohérent que la position).
7. Biais vertical : dy ≤ -0.4 (envoie les joueurs plus haut).
8. **Recul du tireur** : Tirer propulse le joueur en arrière (25% de la force de l'arme).
9. Si éjecté hors de la kill zone → Player.die() → respawn avec 0%

Effets visuels au hit :
- Flash blanc du joueur touché (80ms)
- Hitstop physique (physique world pause)
- Burst de particules colorées selon l'arme
- Camera shake agressif (proportionnel à la force)
```

### WeaponSystem (`systems/WeaponSystem.js`) — ✅ Implémenté Phase 2

Gère le spawn et ramassage des armes sur la map.

```
Fonctionnement du WeaponSystem :
1. Après INITIAL_DELAY (5s), des armes apparaissent toutes les INTERVAL (8s)
2. Maximum MAX_ON_MAP (2) armes simultanées
3. Les armes spawnent au-dessus des plateformes, avec animation de flottement
4. Quand un joueur touche un pickup (overlap) → il équipe la nouvelle arme
5. Les pickups disparaissent après LIFETIME (15s)
6. Quand une arme spéciale est vide → retour automatique au pistolet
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

Le **serveur** est la source de vérité. Les clients envoient leurs inputs (position + état + touches), le serveur diffuse l'état global du jeu (~60 snapshots/sec).

**Données synchronisées :**
- **Position & Vitesse** (`x`, `y`, `facingRight`)
- **Combat** (`knockbackPercent`, `lives`, `isInvincible`)
- **Armement** (`weaponId` pour le visuel et les stats des balles)
- **Actions** (Tirs avec `muzzle-flash` synchronisé, ramassage d'armes)

### Mesure du Ping (Latence)
Un système de ping/pong est implémenté entre `NetworkManager.js` et le serveur pour mesurer la latence en temps réel.
- **Affichage** : Menu HUD en haut à gauche (code couleur Vert/Jaune/Rouge).
- **Stabilité** : Mesure toutes les 2 secondes pour une lecture stable.

### Événements Réseau (`NetworkEvents.js`)
| Événement | Source | Description |
|-----------|--------|-------------|
| `INPUT` | Client | Envoie position, inputs et état de santé du joueur |
| `GAME_STATE` | Serveur | Snapshot global de tous les joueurs connectés |
| `PROJECTILE_FIRED` | Client | Informe d'un tir (synchronise les balles et le muzzle-flash) |
| `WEAPON_SPAWN` | Serveur | Ordre d'apparition d'une arme (Autoritaire) |
| `WEAPON_PICKUP` | Client | Demande de ramassage (Confirmé par le serveur à tous) |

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

Toutes les constantes de gameplay sont centralisées dans `src/config.js`.
Les exports principaux sont :

| Export | Description |
|--------|-------------|
| `GAME_WIDTH`, `GAME_HEIGHT` | Dimensions du canvas (1280×720) |
| `PLAYER` | Mouvement, saut, vies, couleurs |
| `PHYSICS` | Gravité (900) |
| `KILL_ZONE` | Limites de l'écran pour l'éjection |
| `ARENAS` | Configuration des plateformes, spawns joueurs et armes |
| `WEAPONS` | Statistiques de chaque arme (damage, knockback, fireRate, ammo...) |
| `KNOCKBACK` | Scaling (2.8), max % (999), vertical (220), stun (250ms), recoil (0.25) |
| `WEAPON_SPAWN` | Timing des spawns d'armes (délai, intervalle, max, durée de vie) |
| `KEY_BINDINGS` | Mapping des touches clavier (5 actions par joueur) |
| `PHASER_CONFIG` | Configuration Phaser passée à `new Phaser.Game()` |

```javascript
// Valeurs actuelles des armes (implémentées)
export const WEAPONS = {
  pistol:  { damage: 8,  knockbackForce: 200, fireRate: 350,  ammo: -1, projectileSpeed: 800, projectileCount: 1 },
  shotgun: { damage: 6,  knockbackForce: 180, fireRate: 700,  ammo: 8,  projectileSpeed: 650, projectileCount: 5, spread: 30 },
  rocket:  { damage: 25, knockbackForce: 450, fireRate: 1100, ammo: 4,  projectileSpeed: 420, projectileCount: 1 },
  smg:     { damage: 4,  knockbackForce: 120, fireRate: 90,   ammo: 30, projectileSpeed: 900, projectileCount: 1, spread: 5 },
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
| 2026-03-11 | Textures procédurales (BootScene) | Permet de prototyper sans dépendre d'assets graphiques externes |
| 2026-03-11 | Object pooling pour les projectiles | Évite le garbage collection, crucial pour le SMG (90ms entre tirs) |
| 2026-03-11 | Événement `fire-projectile` (Player → GameScene) | Découple le Player de la gestion du pool de projectiles |
| 2026-03-11 | Knockback avec biais vertical (dy ≤ -0.3) | Rend les éjections plus spectaculaires et fidèles au genre |
| 2026-03-11 | WeaponSystem spawn sur plateformes | Les armes apparaissent logiquement sur les surfaces accessibles |
| 2026-03-12 | Flèche d'assistance hors-écran (Player) | Amélioration QoL majeure pour aider les joueurs éjectés à se repérer |
| 2026-03-12 | Utilisation de delayedCall() dans ResultScene | Phaser gère mal setTimeout() en cas de redémarrage de Scene |
| 2026-03-12 | Edge Detection proactive (Bots) | L'IA "voit" le vide et s'arrête, évitant les suicides accidentels |
| 2026-03-12 | Écran de chargement simulé (BootScene) | Améliore l'UX en évitant un flash noir au lancement |
| 2026-03-16 | Système d'armes basé sur WEAPONS_DATA | Intégration de 70+ armes avec assets SVG et stats équilibrées |
| 2026-03-16 | Génération procédurale des armes | Pallie l'absence d'assets SVG par des modèles géométriques dynamiques |
| 2026-03-16 | Hitstop & Hitstun (Impact Polish) | Rend le combat viscéral et nerveux (identique au feeling Gun Mayhem) |
| 2026-03-16 | Recul du tireur (Shooter Recoil) | Permet l'utilisation du tir pour le mouvement (Gun Jumping) |
| 2026-03-16 | Synchronisation Authoritaire des Armes | Le serveur décide du spawn et valide les pickups pour éviter les conflits |
| 2026-03-16 | Ping & Monitoring Réseau | Mesure de latence bidirectionnelle pour le confort de jeu |
| 2026-03-16 | Fusion Haut/Saut | Simplification des contrôles (5 touches au lieu de 6) pour un meilleur feeling |
| 2026-03-16 | Persistance localStorage | Les réglages de touches sont conservés entre les sessions |
| 2026-03-16 | Lobby Dynamique | Setup flexible des joueurs (Humain/Bot/Vide) et difficulté |

---

## 📜 Historique des phases

### Phase 1 — Fondations & Prototype
- **Statut** : ✅ Terminée
- **Objectif** : Un personnage qui se déplace et saute sur des plateformes
- **Fichiers créés** :
  - `index.html` — Point d'entrée HTML
  - `vite.config.js` — Configuration Vite
  - `package.json` — Dépendances (Phaser 3, Vite)
  - `src/main.js` — Initialisation Phaser.Game
  - `src/config.js` — Constantes de gameplay (PLAYER, PHYSICS, ARENAS, KEY_BINDINGS)
  - `src/scenes/BootScene.js` — Génération textures procédurales (joueurs, plateformes, fond)
  - `src/scenes/GameScene.js` — Scène de jeu (arène, joueurs, collisions, fin de round)
  - `src/entities/Player.js` — Mouvement, saut, double saut, kill zone, respawn
  - `src/systems/InputManager.js` — Normalisation clavier → format unifié
  - `src/ui/HUD.js` — Panneaux par joueur (vies, knockback %)
  - `.gitignore` — Exclusions git
  - `ARCHITECTURE.md` — Ce fichier

### Phase 2 — Combat & Armes
- **Statut** : ✅ Terminée
- **Objectif** : Système de tir, projectiles, knockback, éjection, spawn d'armes
- **Fichiers créés** :
  - `src/entities/Weapon.js` — Classe arme (4 types, cadence, munitions, spread)
  - `src/entities/Projectile.js` — Projectile avec object pooling et auto-destruction
  - `src/systems/KnockbackSystem.js` — Knockback style Smash Bros (% scaling, effets visuels)
  - `src/systems/WeaponSystem.js` — Spawn/ramassage d'armes sur la map
- **Fichiers modifiés** :
  - `src/config.js` — Ajout WEAPONS, KNOCKBACK, WEAPON_SPAWN, weaponSpawns dans arène
  - `src/scenes/BootScene.js` — Textures pour projectiles, pickups d'armes, muzzle flash
  - `src/entities/Player.js` — Système de tir, équipement d'armes, muzzle flash
  - `src/scenes/GameScene.js` — Pool de projectiles, collisions, intégration knockback+armes
  - `src/ui/HUD.js` — Affichage arme actuelle + compteur de munitions

### Phase 3 — IA & Mode Solo
- **Statut** : ✅ Terminée
- **Objectif** : Bots jouables, comportements avancés (Survie, Poursuite), Menus
- **Fichiers créés** :
  - `src/entities/Bot.js` — IA réécrite (Machine à états, Edge Detection, Grenades, Difficultés)
  - `src/scenes/MenuScene.js` — Menu interactif (Choix modes : Easy 1v1, Normal 1v2, Hard 1v3)
  - `src/scenes/ResultScene.js` — Écran de victoire avec statistiques et bouton "Rejouer"
- **Fichiers modifiés** :
  - `src/main.js` — Enregistrement des nouvelles scènes
  - `src/scenes/GameScene.js` — Support de la difficulté globale et transition équipe/gagnant
  - `src/scenes/BootScene.js` — Ajout d'un écran de chargement visuel avec barre de progression
  - `src/entities/Player.js` — Ajout d'une flèche de repérage hors-écran (`offScreenIndicator`)

### Phase 4 — Multijoueur Local
- **Statut** : ✅ Terminée
- **Objectif** : Support de 2 à 4 joueurs sur le même clavier et manettes.
- **Réalisations** :
  - Extension des `KEY_BINDINGS` pour P3 et P4 dans `config.js`.
  - Refactorisation de l'`InputManager` pour être dynamique et supporter les **Manettes (Gamepads)**.
  - Ajout des modes Duel (1v1) et Mêlée (4J) dans le menu.
  - Mise à jour de la logique de victoire pour gérer le Free-For-All (FFA).
  - Mise à jour du HUD pour supporter 4 panneaux simultanés.

### Phase 5 — Multijoueur En Ligne
- **Statut** : ✅ Terminée
- **Objectif** : Jouer via Internet avec Socket.io.
- **Réalisations** :
  - Création du serveur `server/index.cjs` (CJS pour compatibilité Node).
  - Synchronisation complète du state (Position, Knockback, Vies, Invincibilité).
  - Système de tir synchronisé via `weaponId` pour des visuels/stats identiques.
  - Spawning d'armes géré par le serveur avec timer et limite.
  - Système de Ping/Pong pour mesurer la latence.
  - Correction de la faille de ramassage ( confirmation du ramassage à tous les clients).

### Phase 6 — Polish & Contenu
- **Statut** : ✅ Terminée
- **Objectif** : Jus d'orange (Juiciness), effets visuels, optimisation serveur.
- **Réalisations** :
  - **Game Feel** : Ajout du Squash & Stretch (atterrissage, saut).
  - **Particules** : Fumée de course/saut, douilles d'obus (casings) éjectées.
  - **Combat** : Explosions de roquettes (feu + fumée), impacts de sang colorés (selon la couleur du joueur).
  - **Serveur** : Reset automatique de la partie (arrêt des timers) si 0 joueurs connectés.
  - **Monitoring** : Ping affiché en temps réel avec code couleur.

### Phase 7 — UI/UX & Personnalisation
- **Statut** : ✅ Terminée
- **Objectif** : Menu Premium, configuration avancée et accessibilité.
- **Réalisations** :
  - **Menu Principal** : Refonte totale avec design "Glassmorphism", titres chrome, rayons de lumière et particules additives.
  - **Lobby Interactif** : Système de 4 slots configurables (Humain, Bot, Vide).
  - **Gestion de la Difficulté** : Réglages individuels par bot + bouton de difficulté globale.
  - **Configuration des Touches** : Nouvelle scène `ControlsScene` permettant le remapping complet pour les 4 joueurs.
  - **Persistance** : Sauvegarde automatique des contrôles dans le `localStorage`.
  - **Simplification Gameplay** : Fusion des touches Haut et Saut pour une prise en main plus naturelle.
  - **Navigation** : Bouton "QUITTER" ajouté en jeu pour un retour rapide au menu.

---

## 🗺️ Prochaines Phases (Feuille de route)

### Phase 8 — Audio & Immersion Sonore 🔒
- **Objectif** : Ajouter une dimension sonore pour renforcer le feedback et l'immersion.
- **Tâches** :
  - Musiques dynamiques pour le menu et le combat.
  - Effets sonores (SFX) pour les tirs, impacts, sauts et atterrissages.
  - Feedback audio pour l'interface utilisateur.

### Phase 9 — Expansion du Contenu (Maps & Dangers) 🔒
- **Objectif** : Diversifier les environnements de jeu.
- **Tâches** :
  - Création de nouvelles arènes (Usine, Forteresse volante, Labo).
  - Intégration de dangers environnementaux (plateformes mobiles, zones de dégâts).
  - Arrière-plans dynamiques et parallax.

### Phase 10 — Modes de Jeu Avancés 🔒
- **Objectif** : Augmenter la durée de vie et le challenge.
- **Tâches** :
  - Mode Survie (vagues infinies).
  - Mode Défis (scénarios à objectifs spécifiques).
  - Système de classement (Leaderboards) pour le mode online.

### Phase 11 — Personnalisation & Progression 🔒
- **Objectif** : Fidéliser les joueurs via des récompenses.
- **Tâches** :
  - Système d'XP et déblocage d'armes/skins.
  - Cosmétiques de personnages (chapeaux, couleurs, trainées).
  - Profil joueur avec statistiques détaillées.

### Phase 12 — Refonte Graphique Finale 🔒
- **Objectif** : Passer du prototype géométrique à un style Pixel Art finalisé.
- **Tâches** :
  - Remplacer les formes par des sprites animés complets.
  - Ajouter des animations de recul et des effets visuels avancés.

