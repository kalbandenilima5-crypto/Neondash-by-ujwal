const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let cameraX = 0;
let isGameOver = false;
let screenShake = 0;
let cameraZoom = 1;

let baseSpeed = 8;
let score = 0;
let scoreMultiplier = 1;
let lastMultiplier = 1; 
let bgHue = 240; 

let highScore = localStorage.getItem('neonDashHighScore') || 0;

let flashAlpha = 0;
let flashColor = '#fff';
let floatingTexts = [];
let playerTrails = [];
let speedLines = [];
let collectibles = []; 
let bgDust = []; 
let lastSpawnX = 0; 

let player = {
    x: 200, y: 0, w: 30, h: 30,
    vy: 0, vx: baseSpeed,
    gravity: 0.8, jumpPower: -12,
    mode: 'Cube', 
    waveDir: 1,
    skinMode: 0,
    angle: 0,
    isGrounded: false,
    invincibleTimer: 0,
    rocketTimer: 0, 
    magnetTimer: 0, 
    hasShield: false, 
    scaleX: 1, 
    scaleY: 1  
};

const skins = ['Neon', 'Fire', 'Pixel', 'Matrix', 'Glitch', 'Rainbow', 'Crystal'];
let particles = [];

for(let i=0; i<30; i++) speedLines.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, length: Math.random() * 100 + 50, speed: Math.random() * 5 + 5 });
for(let i=0; i<60; i++) bgDust.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, size: Math.random() * 2 + 1, speed: Math.random() * 2 + 0.5 });

function resetGame() {
    score = 0;
    scoreMultiplier = 1;
    lastMultiplier = 1;
    lastSpawnX = 0;
    generateLevel();
    resetPlayer();
    cameraX = 0;
    isGameOver = false;
    floatingTexts = [];
    playerTrails = [];
    collectibles = [];
    document.getElementById('gameOver').classList.add('hidden');
    document.getElementById('newHighScoreText').classList.add('hidden');
    
    if (typeof changeMusic === 'function') changeMusic();
}

function resetPlayer() {
    player.x = 200; 
    player.y = canvas.height - 150;
    player.vy = 0;
    player.vx = baseSpeed;
    player.mode = 'Cube';
    player.angle = 0;
    player.scaleX = 1;
    player.scaleY = 1;
    player.invincibleTimer = 120; 
    player.rocketTimer = 0;
    player.magnetTimer = 0;
    player.hasShield = false;
}

let isInputActive = false;

window.addEventListener('keydown', (e) => {
    if (typeof initAudio === 'function') initAudio(); 
    if (e.code === 'Space') handleAction(true);
    if (e.code === 'KeyR') resetGame();
    if (e.code === 'KeyS') player.skinMode = (player.skinMode + 1) % skins.length;
    if (e.code === 'KeyE') toggleEditor();
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') handleAction(false); });
canvas.addEventListener('mousedown', (e) => { if (typeof initAudio === 'function') initAudio(); handleEditorClick(e); handleAction(true); });
canvas.addEventListener('mouseup', () => handleAction(false));
canvas.addEventListener('touchstart', (e) => { if (typeof initAudio === 'function') initAudio(); handleAction(true); });
canvas.addEventListener('touchend', () => handleAction(false));

function handleAction(active) {
    if (isEditorMode || isGameOver || player.rocketTimer > 0) return;
    isInputActive = active;
    
    if (active) {
        if (player.mode === 'Cube' && player.isGrounded) {
            player.vy = player.jumpPower;
            player.isGrounded = false;
            player.scaleX = 0.5;
            player.scaleY = 1.5;
            playSound('jump');
            createParticles(player.x - cameraX, player.y + 15, '#fff', 10, 5);
        } else if (player.mode === 'Wave') {
            player.waveDir *= -1; 
            playSound('jump');
            createParticles(player.x - cameraX, player.y, '#0ff', 4, 3);
        }
    }
}

function createParticles(x, y, color, count, burstPower = 8) {
    for(let i=0; i<count; i++) {
        particles.push({
            x: x, y: y,
            vx: (Math.random() - 0.5) * burstPower, vy: (Math.random() - 0.5) * burstPower, 
            life: 1, color: color, size: Math.random() * 4 + 2
        });
    }
}

function spawnFloatingText(text, x, y, color, size = 24) {
    floatingTexts.push({ text: text, x: x, y: y, life: 1.5, color: color, vy: 2, size: size });
}

function spawnCollectibles() {
    if (isEditorMode) return;
    
    if (cameraX > lastSpawnX + 800) {
        lastSpawnX = cameraX;
        let floorY = canvas.height - 100;
        
        let heightLevel = Math.random() > 0.5 ? 30 : 120; 
        let startY = floorY - heightLevel;
        let startX = cameraX + canvas.width + 100;
        
        if (Math.random() < 0.20) {
            let powerups = ['rocket', 'magnet', 'shield'];
            let type = powerups[Math.floor(Math.random() * powerups.length)];
            collectibles.push({ x: startX, y: floorY - 120, w: 30, h: 30, type: type, collected: false });
        } else {
            let patternType = Math.floor(Math.random() * 3);
            if (patternType === 0) { 
                for(let i=0; i<6; i++) collectibles.push({ x: startX + (i * 45), y: startY, w: 20, h: 20, type: 'points', collected: false });
            } else if (patternType === 1) { 
                for(let i=0; i<8; i++) collectibles.push({ x: startX + (i * 40), y: (floorY - 80) + Math.sin(i) * 50, w: 20, h: 20, type: 'points', collected: false });
            } else if (patternType === 2) { 
                for(let i=0; i<5; i++) {
                    let archY = (floorY - 30) - (1 - Math.abs(i - 2) / 2) * 90;
                    collectibles.push({ x: startX + (i * 45), y: archY, w: 20, h: 20, type: 'points', collected: false });
                }
            }
        }
    }
}

function updateVisualFX() {
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        let ft = floatingTexts[i];
        ft.y -= ft.vy; ft.life -= 0.03;
        if (ft.life <= 0) floatingTexts.splice(i, 1);
        else {
            ctx.save(); ctx.globalAlpha = ft.life; ctx.fillStyle = ft.color;
            ctx.font = `bold ${ft.size}px Courier New`; ctx.shadowBlur = 15; ctx.shadowColor = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
        }
    }

    if (!isGameOver && Math.random() > 0.2) {
        playerTrails.push({x: player.x, y: player.y, angle: player.angle, scaleX: player.scaleX, scaleY: player.scaleY, life: 0.8});
    }
    for (let i = playerTrails.length - 1; i >= 0; i--) {
        let t = playerTrails[i];
        t.life -= 0.08;
        if (t.life <= 0) playerTrails.splice(i, 1);
        else {
            ctx.save(); ctx.globalAlpha = t.life * 0.4; let px = t.x - cameraX;
            ctx.translate(px + player.w/2, t.y + player.h/2);
            ctx.rotate(t.angle); ctx.scale(t.scaleX, t.scaleY);
            if (player.rocketTimer > 0) ctx.fillStyle = '#f50';
            else if (player.magnetTimer > 0) ctx.fillStyle = '#0cf';
            else ctx.fillStyle = `hsl(${bgHue}, 100%, 70%)`;
            ctx.fillRect(-15, -15, 30, 30); ctx.restore();
        }
    }

    for(let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.life -= 0.02;
        if (p.life <= 0) particles.splice(i, 1);
        else {
            ctx.fillStyle = p.color; ctx.globalAlpha = p.life; ctx.shadowBlur = 15;
            ctx.shadowColor = p.color; ctx.fillRect(p.x, p.y, p.size, p.size);
            ctx.globalAlpha = 1; ctx.shadowBlur = 0;
        }
    }
    
    ctx.strokeStyle = player.rocketTimer > 0 ? 'rgba(255,100,0,0.4)' : `hsla(${bgHue}, 100%, 80%, 0.15)`;
    ctx.lineWidth = player.rocketTimer > 0 ? 3 : 1.5;
    speedLines.forEach(line => {
        line.x -= line.speed + (player.vx / 3);
        if (line.x < -line.length) { line.x = canvas.width; line.y = Math.random() * canvas.height; }
        ctx.beginPath(); ctx.moveTo(line.x, line.y); ctx.lineTo(line.x + line.length, line.y); ctx.stroke();
    });
}

function drawPlayer() {
    let px = player.x - cameraX;
    ctx.save();
    ctx.translate(px + player.w/2, player.y + player.h/2);
    
    if (player.rocketTimer > 0) player.angle = Math.PI / 2; 
    else {
        if (player.mode === 'Cube' && !player.isGrounded) player.angle += 0.12;
        if (player.mode === 'Ship') player.angle = player.vy * 0.05;
        if (player.mode === 'Wave') player.angle = player.waveDir > 0 ? 0.6 : -0.6;
    }
    
    ctx.rotate(player.angle);
    ctx.scale(player.scaleX, player.scaleY);
    ctx.shadowBlur = 20;
    
    let s = skins[player.skinMode];
    if (s === 'Neon') { ctx.strokeStyle = '#0ff'; ctx.shadowColor = '#0ff'; ctx.lineWidth=3; ctx.strokeRect(-15, -15, 30, 30); ctx.fillStyle='rgba(0,255,255,0.2)'; ctx.fillRect(-15,-15,30,30); }
    if (s === 'Fire') { ctx.fillStyle = '#f50'; ctx.shadowColor = '#f00'; ctx.fillRect(-15, -15, 30, 30); ctx.fillStyle='#ff0'; ctx.fillRect(-8,-8,16,16); }
    if (s === 'Pixel') { ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.fillRect(-15, -15, 30, 30); ctx.fillStyle='#000'; ctx.fillRect(-5,-5,10,10); }
    if (s === 'Matrix') { ctx.strokeStyle = '#0f0'; ctx.shadowColor = '#0f0'; ctx.strokeRect(-15, -15, 30, 30); ctx.font="10px Arial"; ctx.fillStyle="#0f0"; ctx.fillText("10", -6, 4); }
    if (s === 'Glitch') { ctx.fillStyle = Math.random()>0.5 ? '#f0f' : '#0ff'; ctx.shadowColor = ctx.fillStyle; ctx.fillRect(-15 + (Math.random()*6-3), -15, 30, 30); }
    if (s === 'Rainbow') { let c = `hsl(${Date.now()%360}, 100%, 50%)`; ctx.fillStyle = c; ctx.shadowColor = c; ctx.fillRect(-15, -15, 30, 30); }
    if (s === 'Crystal') { ctx.strokeStyle='#eef'; ctx.shadowColor = '#eef'; ctx.beginPath(); ctx.moveTo(0,-15); ctx.lineTo(15,0); ctx.lineTo(0,15); ctx.lineTo(-15,0); ctx.closePath(); ctx.stroke(); ctx.fillStyle="rgba(255,255,255,0.3)"; ctx.fill(); }

    ctx.restore();
    
    ctx.save();
    ctx.translate(px + player.w/2, player.y + player.h/2);
    if (player.hasShield) {
        ctx.beginPath(); ctx.arc(0, 0, 35 + Math.sin(Date.now() / 150) * 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(0, 255, 0, 0.8)'; ctx.shadowColor = '#0f0'; ctx.shadowBlur = 15;
        ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = 'rgba(0, 255, 0, 0.1)'; ctx.fill();
    }
    if (player.magnetTimer > 0) {
        ctx.beginPath(); ctx.arc(0, 0, 45, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 200, 255, ${Math.abs(Math.sin(Date.now() / 100))})`; 
        ctx.lineWidth = 2; ctx.stroke();
    }
    if (player.invincibleTimer > 0 && !player.hasShield) {
        ctx.beginPath(); ctx.arc(0, 0, 35, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(0, 255, 255, ${Math.abs(Math.sin(Date.now() / 100))})`; 
        ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.restore();
}

function checkCollisions() {
    let floorY = canvas.height - 100;
    
    if (player.y + player.h >= floorY) {
        if (!player.isGrounded && player.mode === 'Cube') {
            player.scaleX = 1.5; player.scaleY = 0.5;
            if(player.vy > 6) {
                screenShake = 4;
                createParticles(player.x - cameraX + player.w/2, floorY, `hsl(${bgHue}, 100%, 70%)`, 8, 4);
            }
        }
        player.y = floorY - player.h; player.vy = 0; player.isGrounded = true;
        if (player.mode === 'Cube') player.angle = Math.round(player.angle / (Math.PI/2)) * (Math.PI/2); 
    } else {
        player.isGrounded = false;
    }

    if (player.y < 0) { player.y = 0; player.vy = 0; }

    for (let i = collectibles.length - 1; i >= 0; i--) {
        let orb = collectibles[i];
        if (!orb.collected && player.x < orb.x + orb.w && player.x + player.w > orb.x && player.y < orb.y + orb.h && player.y + player.h > orb.y) {
                
            orb.collected = true;
            if (orb.type === 'rocket') {
                player.rocketTimer = 180; 
                playSound('rocket'); screenShake = 15; flashAlpha = 0.6; flashColor = '#f50';
                spawnFloatingText(`ROCKET MODE!`, orb.x - cameraX, orb.y - 40, '#f50', 35);
            } else if (orb.type === 'magnet') {
                player.magnetTimer = 300; 
                playSound('powerup'); flashAlpha = 0.3; flashColor = '#0cf';
                spawnFloatingText(`MAGNET!`, orb.x - cameraX, orb.y - 40, '#0cf', 30);
            } else if (orb.type === 'shield') {
                player.hasShield = true;
                playSound('powerup'); flashAlpha = 0.3; flashColor = '#0f0';
                spawnFloatingText(`SHIELD UP!`, orb.x - cameraX, orb.y - 40, '#0f0', 30);
            } else {
                score += 500 * scoreMultiplier;
                playSound('coin');
                createParticles(orb.x - cameraX, orb.y, '#ff0', 10, 5);
                spawnFloatingText(`+${500 * scoreMultiplier}`, orb.x - cameraX, orb.y - 20, '#ff0', 16);
            }
            collectibles.splice(i, 1);
        }
    }

    for (let obs of obstacles) {
        let obsTop = obs.y; let obsBottom = obs.y + obs.h;
        if (obs.type === 'spike') { obsTop = obs.y - obs.h; obsBottom = obs.y; }

        let isColliding = player.x < obs.x + obs.w && player.x + player.w > obs.x && player.y < obsBottom && player.y + player.h > obsTop;
        
        if (obs.type === 'laser' && isColliding) {
            let isFiring = Math.sin(Date.now() / 200 + obs.phase) > 0.5;
            if (!isFiring) isColliding = false; 
        }

        if (isColliding) {
            if(obs.type.includes('portal')) {
                player.mode = obs.type.replace('portal', ''); playSound('jump'); 
                let portalColor = obs.type === 'portalShip' ? '#f0f' : (obs.type === 'portalWave' ? '#0ff' : '#0f0');
                flashAlpha = 0.5; flashColor = portalColor; screenShake = 8;
                spawnFloatingText(`${player.mode.toUpperCase()} MODE!`, player.x - cameraX, player.y - 60, portalColor, 30);
                createParticles(player.x - cameraX, player.y, portalColor, 50, 10);
                obs.y -= 2000; continue;
            }

            if(obs.type === 'pad') {
                player.vy = player.jumpPower * 1.6; player.scaleX = 0.4; player.scaleY = 2.0;
                playSound('jump'); createParticles(player.x - cameraX, player.y + 30, '#ff0', 20, 8);
                continue;
            }

            if (player.rocketTimer > 0) {
                createParticles(obs.x - cameraX, obs.y, '#fff', 20, 10);
                obs.y -= 2000; score += 1000; screenShake = 5;
                spawnFloatingText("SMASH!", player.x - cameraX, player.y - 30, '#f00', 25);
                continue;
            }
            
            if (player.hasShield && !obs.type.includes('portal') && obs.type !== 'pad') {
                player.hasShield = false; player.invincibleTimer = 60; 
                playSound('shieldBreak'); screenShake = 12; flashAlpha = 0.5; flashColor = '#0f0';
                createParticles(obs.x - cameraX, obs.y, '#0f0', 40, 15);
                obs.y -= 2000; spawnFloatingText("DEFLECTED!", player.x - cameraX, player.y - 40, '#0f0', 30);
                continue;
            }

            if (player.invincibleTimer <= 0) die();
        }
    }
}

function die() {
    if(isGameOver) return;
    isGameOver = true;
    screenShake = 35; flashAlpha = 0.8; flashColor = '#f00';
    playSound('crash');
    
    if (typeof playOutMusic === 'function') playOutMusic();

    createParticles(player.x - cameraX, player.y, '#f00', 100, 15); 
    createParticles(player.x - cameraX, player.y, '#ff0', 50, 20); 
    
    let finalScore = Math.floor(score);
    document.getElementById('finalDistance').innerText = finalScore;
    
    if (finalScore > highScore) {
        highScore = finalScore;
        localStorage.setItem('neonDashHighScore', highScore); 
        document.getElementById('newHighScoreText').classList.remove('hidden');
    }
    document.getElementById('bestDistance').innerText = Math.floor(highScore);
    document.getElementById('gameOver').classList.remove('hidden');
}

function updatePhysics() {
    if (isGameOver || isEditorMode) return;

    if (player.invincibleTimer > 0) player.invincibleTimer--;

    player.scaleX += (1 - player.scaleX) * 0.2;
    player.scaleY += (1 - player.scaleY) * 0.2;

    if (player.rocketTimer > 0) {
        player.rocketTimer--;
        player.vx = Math.min(35, baseSpeed + (cameraX / 2000) + 12); 
        player.vy = 0; player.y += ((canvas.height / 2 - 50) - player.y) * 0.1; 
        createParticles(player.x - cameraX, player.y + 15, '#f50', 3, 6);
        if (player.rocketTimer === 1) {
            player.invincibleTimer = 60; 
            spawnFloatingText("SHIELD!", player.x - cameraX, player.y - 40, '#0ff', 20);
        }
    } else {
        player.vx = Math.min(25, baseSpeed + (cameraX / 3000)); 
    }
    
    if (player.isGrounded && Math.random() > 0.6 && player.vx > 0) {
        createParticles(player.x - cameraX, canvas.height - 100, `hsl(${bgHue}, 50%, 50%)`, 1, 3);
    }
    
    if (player.magnetTimer > 0) {
        player.magnetTimer--;
        for (let orb of collectibles) {
            if (orb.type === 'points' && !orb.collected) {
                let dx = (player.x + player.w/2) - (orb.x + orb.w/2);
                let dy = (player.y + player.h/2) - (orb.y + orb.h/2);
                let dist = Math.sqrt(dx*dx + dy*dy);
                if (dist < 400) { 
                    orb.x += dx * 0.15; orb.y += dy * 0.15;
                }
            }
        }
    }
    
    cameraZoom = 1 - (player.vx - baseSpeed) * 0.012;
    cameraZoom = Math.max(0.70, cameraZoom);
    scoreMultiplier = 1 + Math.floor(cameraX / 2500);
    
    if (scoreMultiplier > lastMultiplier) {
        spawnFloatingText(`x${scoreMultiplier} SPEED BOOST!`, player.x - cameraX, player.y - 50, '#0ff', 28);
        flashAlpha = 0.3; flashColor = '#0ff'; lastMultiplier = scoreMultiplier; screenShake = 5;
    }
    
    score += (player.vx / 5) * scoreMultiplier;
    player.x += player.vx;
    cameraX = player.x - 200;

    spawnCollectibles(); 

    if (typeof updateInfiniteGeneration === 'function') updateInfiniteGeneration(player.x);

    for (let obs of obstacles) {
        if (obs.type === 'movingBlock') obs.y = obs.startY + Math.sin(Date.now() / 400 + obs.phase) * 120;
    }

    if (player.rocketTimer <= 0) {
        if (player.mode === 'Cube') player.vy += player.gravity;
        else if (player.mode === 'Ship') { player.vy += isInputActive ? -0.5 : 0.5; player.vy *= 0.94; } 
        else if (player.mode === 'Wave') player.vy = player.waveDir * 8;
    }
    
    player.y += player.vy;
    checkCollisions();
}

function updateUI() {
    let scoreDisplay = document.getElementById('distanceScore');
    scoreDisplay.innerText = Math.floor(score) + ` (x${scoreMultiplier})`;
    if(scoreMultiplier > 2) {
        scoreDisplay.style.color = `hsl(${Date.now()%360}, 100%, 60%)`;
        scoreDisplay.style.textShadow = `0 0 10px hsl(${Date.now()%360}, 100%, 60%)`;
        scoreDisplay.style.fontSize = (18 + Math.sin(Date.now() / 100) * 3) + "px";
    } else {
        scoreDisplay.style.color = "#fff";
        scoreDisplay.style.textShadow = "0 0 5px #0ff";
        scoreDisplay.style.fontSize = "16px";
    }

    document.getElementById('currentMode').innerText = player.mode + ' (' + skins[player.skinMode] + ')';
    document.getElementById('highScoreDisplay').innerText = Math.floor(highScore);

    let diff = 'Easy';
    if (typeof chunkCounter !== 'undefined') {
        if(chunkCounter > 2) diff = 'Medium';
        if(chunkCounter > 4) diff = 'Hard';
        if(chunkCounter > 5) diff = 'Sci-Fi';
        if(chunkCounter > 8) diff = 'BOSS';
    }
    document.getElementById('difficultyLevel').innerText = diff;
}

function drawBackground() {
    bgHue = player.rocketTimer > 0 ? (Date.now() / 5) % 360 : (240 + (cameraX / 40)) % 360;
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    bgDust.forEach(dust => {
        dust.x -= dust.speed + (player.vx * 0.1); 
        if (dust.x < 0) { dust.x = canvas.width; dust.y = Math.random() * canvas.height; }
        ctx.beginPath(); ctx.arc(dust.x, dust.y, dust.size, 0, Math.PI*2); ctx.fill();
    });

    let pulse = Math.abs(Math.sin(Date.now() / 300)) * 0.05 + 0.02;
    ctx.strokeStyle = `hsla(${bgHue}, 100%, 50%, ${pulse})`; 
    ctx.lineWidth = 2;
    let offsetX = (cameraX * 0.5) % 60;
    
    for (let i = -offsetX; i < canvas.width; i += 60) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height - 100); ctx.stroke();
    }
    for (let j = 0; j < canvas.height - 100; j += 60) {
        ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(canvas.width, j); ctx.stroke();
    }
}

function drawOrbs() {
    for (let orb of collectibles) {
        if (orb.collected) continue;
        let screenX = orb.x - cameraX;
        if (screenX > window.innerWidth || screenX < -100) continue;

        let hoverY = orb.y + Math.sin(Date.now() / 200 + orb.x) * 10;
        
        ctx.save();
        ctx.translate(screenX + orb.w/2, hoverY + orb.h/2);
        
        let spinScale = Math.max(0.1, Math.abs(Math.cos((Date.now() / 200) + orb.x)));
        ctx.scale(spinScale, 1);
        
        ctx.beginPath();
        let radius = orb.type === 'points' ? 10 : 15;
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        
        if (orb.type === 'rocket') ctx.fillStyle = '#f50';
        else if (orb.type === 'magnet') ctx.fillStyle = '#0cf'; 
        else if (orb.type === 'shield') ctx.fillStyle = '#0f0'; 
        else ctx.fillStyle = '#ff0'; 
        
        ctx.shadowBlur = 20; ctx.shadowColor = ctx.fillStyle; ctx.fill();
        
        ctx.beginPath();
        ctx.arc(0, 0, orb.type === 'points' ? 4 : 6, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowBlur = 0;
        
        ctx.restore();
    }
    collectibles = collectibles.filter(o => o.x > cameraX - 500);
}

function drawReflection() {
    let floorY = canvas.height - 100;
    if(player.y + player.h > floorY - 150) { 
        ctx.save();
        let px = player.x - cameraX;
        
        ctx.translate(px + player.w/2, floorY + (floorY - (player.y + player.h)) + player.h/2);
        ctx.scale(player.scaleX, -player.scaleY); 
        ctx.rotate(-player.angle);
        
        let heightAlpha = 1 - ((floorY - (player.y + player.h)) / 150);
        ctx.globalAlpha = 0.2 * heightAlpha; 
        
        ctx.fillStyle = `hsl(${bgHue}, 100%, 70%)`;
        ctx.fillRect(-15, -15, 30, 30);
        
        ctx.restore();
    }
}

function loop() {
    ctx.fillStyle = `hsl(${bgHue}, 50%, 4%)`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    let currentShakeX = 0; let currentShakeY = 0;
    if (screenShake > 0) {
        currentShakeX = (Math.random() - 0.5) * screenShake;
        currentShakeY = (Math.random() - 0.5) * screenShake;
        screenShake *= 0.9; 
        if(screenShake < 0.5) screenShake = 0;
    }
    
    ctx.translate(canvas.width/2 + currentShakeX, canvas.height/2 + currentShakeY);
    ctx.scale(cameraZoom, cameraZoom);
    ctx.translate(-canvas.width/2, -canvas.height/2);

    drawBackground();

    if(isEditorMode) {
        ctx.strokeStyle = '#223';
        for(let i=0; i<canvas.width; i+=GRID_SIZE) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,canvas.height); ctx.stroke(); }
        for(let i=0; i<canvas.height; i+=GRID_SIZE) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(canvas.width,i); ctx.stroke(); }
    }

    ctx.fillStyle = `hsl(${bgHue}, 50%, 6%)`;
    ctx.fillRect(0, canvas.height - 100, canvas.width, 200);
    
    ctx.strokeStyle = `hsl(${bgHue}, 100%, 60%)`; 
    ctx.shadowBlur = 15; ctx.shadowColor = `hsl(${bgHue}, 100%, 60%)`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, canvas.height - 100); ctx.lineTo(canvas.width, canvas.height - 100);
    ctx.stroke(); ctx.shadowBlur = 0;

    if (!isGameOver) drawReflection();

    updatePhysics();
    
    for (let obs of obstacles) {
        if (typeof drawObstacle === 'function') drawObstacle(ctx, obs, cameraX);
    }
    
    drawOrbs();
    updateVisualFX();
    if (!isGameOver) drawPlayer();
    
    ctx.restore(); 

    updateUI();

    if (flashAlpha > 0) {
        ctx.fillStyle = flashColor; ctx.globalAlpha = flashAlpha;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1.0; flashAlpha -= 0.04; 
    }

    requestAnimationFrame(loop);
}

resetGame();
loop();
