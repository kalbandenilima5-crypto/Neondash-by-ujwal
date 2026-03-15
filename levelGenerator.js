const GRID_SIZE = 40;
let obstacles = [];
let lastGeneratedX = 0; 
let chunkCounter = 0; 

function generateLevel() {
    obstacles = [];
    let startX = window.innerWidth + 200; 
    lastGeneratedX = startX;
    chunkCounter = 0; 
    generateNextSections(5);
}

function generateNextSections(count) {
    for (let i = 0; i < count; i++) {
        chunkCounter++;
        let diff = 'easy';

        if (chunkCounter <= 2) {
            diff = 'easy';        
        } else if (chunkCounter <= 4) {
            diff = 'medium';      
        } else if (chunkCounter === 5) {
            diff = 'hard';        
        } else if (chunkCounter === 6) {
            diff = 'sci-fi';      
        } else if (chunkCounter === 7) {
            diff = 'easy';        
        } else if (chunkCounter === 8) {
            diff = 'very hard';   
        } else if (chunkCounter === 9) {
            diff = 'boss';        
        } else {
            const hardModes = ['medium', 'hard', 'very hard', 'boss', 'sci-fi'];
            diff = hardModes[Math.floor(Math.random() * hardModes.length)];
        }

        let length = Math.floor(Math.random() * 2000) + 1500; 
        lastGeneratedX = buildSection(lastGeneratedX, length, diff);
    }
}

function buildSection(startX, length, difficulty) {
    let currX = startX;
    while (currX < startX + length) {
        let gap = Math.random() * 300 + 400; 
        let yBase = window.innerHeight - 100;

        if (difficulty === 'easy') {
            obstacles.push({ type: 'spike', x: currX, y: yBase, w: GRID_SIZE, h: GRID_SIZE });
            
        } else if (difficulty === 'medium') {
            obstacles.push({ type: 'spike', x: currX, y: yBase, w: GRID_SIZE, h: GRID_SIZE });
            obstacles.push({ type: 'spike', x: currX + GRID_SIZE, y: yBase, w: GRID_SIZE, h: GRID_SIZE });
            
        } else if (difficulty === 'hard') {
            obstacles.push({ type: 'portalShip', x: currX, y: yBase - 110, w: 40, h: 80 });
            obstacles.push({ type: 'ceilingSpike', x: currX + 500, y: 0, w: GRID_SIZE, h: 250 });
            currX += 400; 
            
        } else if (difficulty === 'very hard') {
            obstacles.push({ type: 'portalWave', x: currX, y: yBase - 110, w: 40, h: 80 });
            for(let i=0; i<4; i++) {
                obstacles.push({ type: 'block', x: currX + 400 + (i*200), y: 0, w: GRID_SIZE, h: yBase - 350 });
                obstacles.push({ type: 'block', x: currX + 400 + (i*200), y: yBase - 100, w: GRID_SIZE, h: GRID_SIZE*4 });
            }
            currX += 1000;
            
        } else if (difficulty === 'boss') {
            obstacles.push({ type: 'bossWheel', x: currX + 600, y: yBase - 200, w: 180, h: 180, angle: 0 });
            currX += 800;
            
        } else if (difficulty === 'sci-fi') {
            obstacles.push({ type: 'laser', x: currX, y: 0, w: 20, h: yBase, phase: currX });
            obstacles.push({ type: 'movingBlock', x: currX + 400, y: yBase - 200, startY: yBase - 200, w: GRID_SIZE*2, h: GRID_SIZE, phase: currX });
            currX += 600;
        }
        
        currX += gap;
    }
    return currX; 
}

function updateInfiniteGeneration(playerX) {
    if (lastGeneratedX - playerX < 3000) {
        generateNextSections(3);
    }
    obstacles = obstacles.filter(obs => obs.x > playerX - 1000);
}

function drawObstacle(ctx, obs, cameraX) {
    let screenX = obs.x - cameraX;
    if (screenX > window.innerWidth || screenX < -300) return;

    ctx.save();
    ctx.shadowBlur = 20; 
    
    switch(obs.type) {
        case 'spike':
        case 'ceilingSpike':
            let throb = Math.abs(Math.sin(Date.now() / 200 + obs.x)) * 0.5 + 0.5;
            ctx.shadowColor = `rgba(255, 0, 0, ${throb})`;
            ctx.fillStyle = '#200';
            ctx.strokeStyle = `rgba(255, 0, 0, ${throb})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            if (obs.type === 'spike') {
                ctx.moveTo(screenX, obs.y);
                ctx.lineTo(screenX + obs.w / 2, obs.y - obs.h);
                ctx.lineTo(screenX + obs.w, obs.y);
            } else {
                ctx.moveTo(screenX, obs.y);
                ctx.lineTo(screenX + obs.w / 2, obs.y + obs.h);
                ctx.lineTo(screenX + obs.w, obs.y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            break;
            
        case 'block':
        case 'movingBlock': 
            ctx.shadowColor = obs.type === 'movingBlock' ? '#f0f' : '#0f0'; 
            ctx.fillStyle = '#020';
            ctx.strokeStyle = obs.type === 'movingBlock' ? '#f0f' : '#0f0';
            ctx.lineWidth = 3;
            ctx.fillRect(screenX, obs.y, obs.w, obs.h);
            ctx.strokeRect(screenX, obs.y, obs.w, obs.h);
            break;

        case 'laser':
            let cycle = Math.sin(Date.now() / 200 + obs.phase);
            let isFiring = cycle > 0.5;
            let isWarning = cycle > 0 && cycle <= 0.5;
            
            ctx.shadowColor = '#f00';
            if (isFiring) {
                ctx.fillStyle = '#f00';
                ctx.shadowBlur = 30;
                ctx.fillRect(screenX, obs.y, obs.w, obs.h);
                ctx.fillStyle = '#fff';
                ctx.fillRect(screenX + 5, obs.y, obs.w - 10, obs.h);
            } else if (isWarning) {
                ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
                ctx.fillRect(screenX, obs.y, obs.w, obs.h);
            }
            break;

        case 'pad':
            let padBounce = Math.sin(Date.now() / 150 + obs.x) * 3;
            ctx.shadowColor = '#ff0';
            ctx.fillStyle = '#ff0';
            ctx.fillRect(screenX, obs.y - 10 + padBounce, obs.w, 10 - padBounce);
            break;

        case 'portalShip':
        case 'portalWave':
        case 'portalCube':
            ctx.save();
            ctx.translate(screenX + obs.w/2, obs.y + obs.h/2);
            ctx.shadowColor = obs.type === 'portalShip' ? '#f0f' : (obs.type === 'portalWave' ? '#0ff' : '#0f0');
            ctx.strokeStyle = ctx.shadowColor;
            ctx.lineWidth = 4;
            
            ctx.rotate(Date.now() / 300);
            ctx.beginPath();
            ctx.ellipse(0, 0, obs.w/2, obs.h/2, 0, 0, Math.PI * 2);
            ctx.stroke();
            
            ctx.rotate(-Date.now() / 150);
            ctx.beginPath();
            ctx.ellipse(0, 0, obs.w/4, obs.h/4, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            break;

        case 'bossWheel':
            obs.angle = (obs.angle || 0) + 0.08;
            ctx.shadowColor = '#f00';
            ctx.strokeStyle = '#f00';
            ctx.lineWidth = 4;
            ctx.translate(screenX + obs.w/2, obs.y + obs.h/2);
            ctx.rotate(obs.angle);
            ctx.beginPath();
            ctx.arc(0, 0, obs.w/2, 0, Math.PI * 2);
            ctx.stroke();
            for(let i=0; i<8; i++) {
                ctx.rotate(Math.PI / 4);
                ctx.moveTo(0, obs.w/2);
                ctx.lineTo(0, obs.w/2 + 40);
                ctx.stroke();
            }
            break;
    }
    ctx.restore();
}
