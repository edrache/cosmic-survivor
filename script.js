/**
 * Space Emoji Survivors
 * Main Game Script
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
console.log("Game script loaded!");

// --- Settings & State ---
const GAME_STATE = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    LEVEL_UP: 'LEVEL_UP',
    GAME_OVER: 'GAME_OVER'
};

let currentState = GAME_STATE.MENU;
let lastTime = 0;
let gameTime = 0;

// --- Input Handling ---
const keys = {};
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

// --- Assets (Sound Synthesis) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    switch (type) {
        case 'shoot':
            osc.type = 'square';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.exponentialRampToValueAtTime(110, now + 0.1);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start();
            osc.stop(now + 0.1);
            break;
        case 'hit':
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(100, now);
            osc.frequency.linearRampToValueAtTime(10, now + 0.1);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
            osc.start();
            osc.stop(now + 0.1);
            break;
        case 'levelUp':
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.exponentialRampToValueAtTime(880, now + 0.3);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start();
            osc.stop(now + 0.3);
            break;
    }
}

// --- Player & Entities ---
class Entity {
    constructor(x, y, emoji, size) {
        this.x = x;
        this.y = y;
        this.emoji = emoji;
        this.size = size;
        this.radius = size / 2;
    }

    draw(camera) {
        ctx.font = `${this.size}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.emoji, this.x - camera.x + canvas.width / 2, this.y - camera.y + canvas.height / 2);
    }
}

class Player extends Entity {
    constructor() {
        super(0, 0, '🚀', 40);
        this.speed = 250;
        this.hp = 100;
        this.maxHp = 100;
        this.xp = 0;
        this.level = 1;
        this.xpToNextLevel = 100;
        this.direction = { x: 0, y: -1 };

        // Upgradeable stats
        this.damage = 25;
        this.attackSpeed = 0.5;
        this.projectileCount = 1;
        this.projectileLife = 2;
    }

    update(dt) {
        let dx = 0;
        let dy = 0;

        if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

        if (dx !== 0 || dy !== 0) {
            const length = Math.sqrt(dx * dx + dy * dy);
            dx /= length;
            dy /= length;

            this.x += dx * this.speed * dt;
            this.y += dy * this.speed * dt;

            this.direction.x = dx;
            this.direction.y = dy;
        }
    }

    addXp(amount) {
        this.xp += amount;
        if (this.xp >= this.xpToNextLevel) {
            this.levelUp();
        }
        // updateHUD(); // Assuming this function will be defined later
    }

    levelUp() {
        this.xp -= this.xpToNextLevel;
        this.level++;
        this.xpToNextLevel = Math.floor(this.xpToNextLevel * 1.2 + 50);
        currentState = GAME_STATE.LEVEL_UP;
        playSound('levelUp');
        showUpgradeMenu();
    }
}

const UPGRADES = [
    { name: 'Laser Power', desc: '+5 Damage', action: (p) => p.damage += 10 },
    { name: 'Thrusters', desc: '+15% Speed', action: (p) => p.speed *= 1.15 },
    { name: 'Rapid Fire', desc: '-10% Attack Cooldown', action: (p) => p.attackSpeed *= 0.9 },
    { name: 'Hull Reinforcement', desc: '+20 Max HP & Heal', action: (p) => { p.maxHp += 20; p.hp += 20; } },
    { name: 'Long Range', desc: '+1s Projectile Life', action: (p) => p.projectileLife += 1 }
];

function showUpgradeMenu() {
    const overlay = document.getElementById('level-up-overlay');
    const container = document.getElementById('upgrade-options');
    container.innerHTML = '';

    // Pick 3 random upgrades
    const choices = [...UPGRADES].sort(() => 0.5 - Math.random()).slice(0, 3);

    choices.forEach(upg => {
        const btn = document.createElement('div');
        btn.className = 'upgrade-card';
        btn.innerHTML = `<h3>${upg.name}</h3><p>${upg.desc}</p>`;
        btn.onclick = () => {
            upg.action(player);
            currentState = GAME_STATE.PLAYING;
            overlay.classList.add('hidden');
            // updateHUD(); // Assuming this function will be defined later
        };
        container.appendChild(btn);
    });

    overlay.classList.remove('hidden');
}

class Projectile extends Entity {
    constructor(x, y, targetX, targetY) {
        super(x, y, '💠', 20);
        this.speed = 500;
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
        this.damage = 25;
        this.life = 2; // seconds
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
    }
}

class Pickup extends Entity {
    constructor(x, y, type) {
        let emoji = '⭐';
        let amount = 20;
        if (type === 'health') { emoji = '🔋'; amount = 25; }

        super(x, y, emoji, 20);
        this.type = type;
        this.amount = amount;
        this.attractDist = 150;
        this.collected = false;
    }

    update(dt, player) {
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < this.attractDist) {
            const speed = 400;
            this.x += (dx / dist) * speed * dt;
            this.y += (dy / dist) * speed * dt;
        }

        if (dist < player.radius + this.radius) {
            this.collected = true;
            if (this.type === 'xp') {
                player.addXp(this.amount);
            } else if (this.type === 'health') {
                player.hp = Math.min(player.maxHp, player.hp + this.amount);
            }
            playSound('levelUp'); // Simple feedback for pickup
        }
    }
}

class Enemy extends Entity {
    constructor(x, y, type) {
        let emoji = '👽';
        let speed = 100;
        let hp = 50;
        let size = 30;

        if (type === 'fast') { emoji = '👾'; speed = 160; hp = 30; }
        if (type === 'tank') { emoji = '🛸'; speed = 60; hp = 150; size = 45; }

        super(x, y, emoji, size);
        this.speed = speed;
        this.hp = hp;
        this.maxHp = hp;
        this.type = type;
    }

    update(dt, player) {
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
            this.x += (dx / dist) * this.speed * dt;
            this.y += (dy / dist) * this.speed * dt;
        }

        // Damage player on contact
        if (dist < this.radius + player.radius) {
            player.hp -= 10 * dt;
        }
    }
}

class FloatingText {
    constructor(x, y, text, color) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.life = 1.0;
        this.vy = -50;
    }

    update(dt) {
        this.y += this.vy * dt;
        this.life -= dt;
    }

    draw(camera) {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.font = 'bold 20px Arial';
        ctx.fillText(this.text, this.x - camera.x + canvas.width / 2, this.y - camera.y + canvas.height / 2);
        ctx.globalAlpha = 1.0;
    }
}

const player = new Player();
const camera = { x: 0, y: 0, shake: 0 };
const enemies = [];
const projectiles = [];
const pickups = [];
const floatingTexts = [];
let spawnTimer = 0;
let shootTimer = 0;

function screenShake(amount) {
    camera.shake = amount;
}

function spawnEnemy() {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.max(canvas.width, canvas.height) * 0.7;
    const x = player.x + Math.cos(angle) * dist;
    const y = player.y + Math.sin(angle) * dist;

    const rand = Math.random();
    let type = 'normal';
    if (rand > 0.8) type = 'fast';
    if (rand > 0.95) type = 'tank';

    enemies.push(new Enemy(x, y, type));
}

// --- Starfield (Background) ---
const stars = [];
for (let i = 0; i < 200; i++) {
    stars.push({
        x: Math.random() * 2000 - 1000,
        y: Math.random() * 2000 - 1000,
        size: Math.random() * 2 + 1
    });
}

function drawBackground() {
    ctx.fillStyle = '#ffffff';
    stars.forEach(star => {
        // Simple parallax / wrapping stars would be better, but for now fixed stars
        const sx = (star.x - camera.x * 0.2) % canvas.width;
        const sy = (star.y - camera.y * 0.2) % canvas.height;
        ctx.fillRect(sx < 0 ? sx + canvas.width : sx, sy < 0 ? sy + canvas.height : sy, star.size, star.size);
    });
}

// --- Initialization ---
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

window.addEventListener('resize', resize);
resize();

// --- Main Loop ---
function update(dt) {
    if (currentState !== GAME_STATE.PLAYING) return;

    gameTime += dt;
    player.update(dt);

    // Spawning
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
        spawnEnemy();
        // Difficulty increases over time
        spawnTimer = Math.max(0.2, 1.5 - gameTime / 60);
    }

    // Auto-shooting
    shootTimer -= dt;
    if (shootTimer <= 0 && enemies.length > 0) {
        // Find nearest enemy
        let nearest = null;
        let minDist = Infinity;
        enemies.forEach(e => {
            const d = Math.sqrt((e.x - player.x) ** 2 + (e.y - player.y) ** 2);
            if (d < minDist) {
                minDist = d;
                nearest = e;
            }
        });

        if (nearest && minDist < 600) {
            const p = new Projectile(player.x, player.y, nearest.x, nearest.y);
            p.damage = player.damage;
            p.life = player.projectileLife;
            projectiles.push(p);
            playSound('shoot');
            shootTimer = player.attackSpeed;
        }
    }

    // Update Entities
    enemies.forEach((e, i) => {
        e.update(dt, player);
    });

    projectiles.forEach((p, i) => {
        p.update(dt);
        if (p.life <= 0) projectiles.splice(i, 1);
    });

    pickups.forEach((p, i) => {
        p.update(dt, player);
        if (p.collected) pickups.splice(i, 1);
    });

    // Collision detection (Projectile vs Enemy)
    projectiles.forEach((p, pi) => {
        enemies.forEach((e, ei) => {
            const d = Math.sqrt((p.x - e.x) ** 2 + (p.y - e.y) ** 2);
            if (d < p.radius + e.radius) {
                e.hp -= p.damage;
                floatingTexts.push(new FloatingText(e.x, e.y, Math.floor(p.damage), '#ffffff'));
                projectiles.splice(pi, 1);
                playSound('hit');
                if (e.hp <= 0) {
                    // Drop reward
                    if (Math.random() > 0.1) {
                        pickups.push(new Pickup(e.x, e.y, 'xp'));
                    } else if (Math.random() > 0.9) {
                        pickups.push(new Pickup(e.x, e.y, 'health'));
                    }
                    enemies.splice(ei, 1);
                }
            }
        });
    });

    floatingTexts.forEach((ft, i) => {
        ft.update(dt);
        if (ft.life <= 0) floatingTexts.splice(i, 1);
    });

    // Smooth camera tracking
    camera.x += (player.x - camera.x) * 0.1;
    camera.y += (player.y - camera.y) * 0.1;

    if (camera.shake > 0) {
        camera.shake -= dt * 10;
        if (camera.shake < 0) camera.shake = 0;
    }

    // Update HUD
    document.getElementById('timer-display').innerText = formatTime(gameTime);
    updateHUD();

    if (player.hp <= 0) {
        currentState = GAME_STATE.GAME_OVER;
        document.getElementById('game-over-overlay').classList.remove('hidden');
        document.getElementById('final-stats').innerText = `Time: ${formatTime(gameTime)} | Level: ${player.level}`;
    }
}

function formatTime(s) {
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function draw() {
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    if (camera.shake > 0) {
        ctx.translate(Math.random() * camera.shake - camera.shake / 2, Math.random() * camera.shake - camera.shake / 2);
    }

    drawBackground();

    if (currentState === GAME_STATE.PLAYING || currentState === GAME_STATE.GAME_OVER || currentState === GAME_STATE.LEVEL_UP) {
        pickups.forEach(p => p.draw(camera));
        enemies.forEach(e => e.draw(camera));
        projectiles.forEach(p => p.draw(camera));
        player.draw(camera);
        floatingTexts.forEach(ft => ft.draw(camera));
    }
    ctx.restore();
}

function gameLoop(timestamp) {
    const dt = (timestamp - lastTime) / 1000;
    if (dt > 0.1) { // Prevent huge jumps when switching tabs
        lastTime = timestamp;
        requestAnimationFrame(gameLoop);
        return;
    }
    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

// --- UI Controls ---
document.getElementById('start-button').addEventListener('click', () => {
    resetGame();
    currentState = GAME_STATE.PLAYING;
    document.getElementById('menu-overlay').classList.add('hidden');
    audioCtx.resume();
});

document.getElementById('restart-button').addEventListener('click', () => {
    resetGame();
    currentState = GAME_STATE.PLAYING;
    document.getElementById('game-over-overlay').classList.add('hidden');
});

function resetGame() {
    player.x = 0; player.y = 0;
    player.hp = player.maxHp;
    player.xp = 0;
    player.level = 1;
    enemies.length = 0;
    projectiles.length = 0;
    gameTime = 0;
    spawnTimer = 0;
    shootTimer = 0;
    updateHUD();
}

function updateHUD() {
    const xpPercent = (player.xp / player.xpToNextLevel) * 100;
    document.getElementById('xp-bar').style.width = `${xpPercent}%`;
    document.getElementById('level-display').innerText = `Level: ${player.level}`;
    document.getElementById('hp-display').innerText = `HP: ${Math.ceil(player.hp)}/${player.maxHp}`;
}

requestAnimationFrame(gameLoop);
