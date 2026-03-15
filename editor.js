let isEditorMode = false;
let currentObsType = 'spike';

function toggleEditor() {
    isEditorMode = !isEditorMode;
    document.getElementById('editorUI').classList.toggle('hidden');
    if (isEditorMode) {
        player.vx = 0; 
    } else {
        player.vx = 8; 
    }
}

function handleEditorClick(e) {
    if (!isEditorMode) return;
    
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left + cameraX;
    const mouseY = e.clientY - rect.top;
    
    const gridX = Math.floor(mouseX / GRID_SIZE) * GRID_SIZE;
    const gridY = Math.floor(mouseY / GRID_SIZE) * GRID_SIZE;

    const existingIdx = obstacles.findIndex(o => o.x === gridX && o.y === gridY);
    if (existingIdx > -1) {
        obstacles.splice(existingIdx, 1);
        return;
    }

    currentObsType = document.getElementById('obsSelect').value;
    let w = GRID_SIZE, h = GRID_SIZE;
    if(currentObsType.includes('portal')) { w = 40; h = 80; }
    if(currentObsType === 'bossWheel') { w = 150; h = 150; }

    obstacles.push({ type: currentObsType, x: gridX, y: gridY, w: w, h: h });
}

function saveLevel() {
    localStorage.setItem('neonDashLevel', JSON.stringify(obstacles));
    alert("Level Saved!");
}
function loadLevel() {
    let saved = localStorage.getItem('neonDashLevel');
    if (saved) obstacles = JSON.parse(saved);
}
function clearEditor() { obstacles = []; }
