// Game canvas and context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state
let gameState = 'start'; // 'start', 'playing', 'paused', 'gameover'
let score = 0;
let bestScore = localStorage.getItem('floppyBirdBest') || 0;
document.getElementById('best-score').textContent = bestScore;
let isPaused = false;

// Bird properties
const bird = {
    x: 50,
    y: canvas.height / 2,
    width: 30,
    height: 30,
    velocity: 0,
    gravity: 0.5,
    jumpStrength: -8,
    color: '#FFD700',
    rotation: 0,
    wingAngle: 0,
    wingSpeed: 0.3
};

// Pipes array
const pipes = [];
const pipeWidth = 60;
let pipeGap = 200;
let pipeSpeed = 2;
let basePipeSpeed = 2;
let pipeSpawnTimer = 0;
const pipeSpawnInterval = 150;

// Particles array
const particles = [];

// Audio context for sound effects (lazy initialization)
let audioContext = null;

function getAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Resume audio context if suspended (required by some browsers)
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    return audioContext;
}

// Sound functions
function playSound(frequency, duration, type = 'sine') {
    try {
        const ctx = getAudioContext();
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
        
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + duration);
    } catch (e) {
        // Silently fail if audio is not available
        console.log('Audio not available');
    }
}

// Game overlay elements
const gameOverlay = document.getElementById('gameOverlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayMessage = document.getElementById('overlayMessage');
const startButton = document.getElementById('startButton');
const scoreDisplay = document.getElementById('score');

// Event listeners
canvas.addEventListener('click', handleInput);
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    handleInput();
});
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        handleInput();
    } else if (e.code === 'KeyP' && gameState === 'playing') {
        togglePause();
    }
});
startButton.addEventListener('click', () => {
    if (gameState === 'paused') {
        togglePause();
    } else {
        startGame();
    }
});

// Input handler
function handleInput() {
    if (gameState === 'start') {
        startGame();
    } else if (gameState === 'playing' && !isPaused) {
        bird.velocity = bird.jumpStrength;
        createJumpParticles();
        playSound(400, 0.1, 'square');
    } else if (gameState === 'gameover') {
        resetGame();
        startGame();
    }
}

// Toggle pause
function togglePause() {
    isPaused = !isPaused;
    if (isPaused) {
        gameState = 'paused';
        overlayTitle.textContent = 'Paused';
        overlayMessage.textContent = 'Press P to resume';
        startButton.textContent = 'Resume';
        gameOverlay.classList.remove('hidden');
    } else {
        gameState = 'playing';
        gameOverlay.classList.add('hidden');
        gameLoop();
    }
}

// Create jump particles
function createJumpParticles() {
    for (let i = 0; i < 5; i++) {
        particles.push({
            x: bird.x + bird.width / 2,
            y: bird.y + bird.height / 2,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4 - 2,
            life: 20,
            maxLife: 20,
            size: Math.random() * 3 + 2,
            color: `hsl(${Math.random() * 60 + 30}, 100%, 50%)`
        });
    }
}

// Create crash particles
function createCrashParticles() {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: bird.x + bird.width / 2,
            y: bird.y + bird.height / 2,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 30,
            maxLife: 30,
            size: Math.random() * 4 + 3,
            color: `hsl(${Math.random() * 60 + 30}, 100%, 50%)`
        });
    }
}

// Update particles
function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2; // gravity
        p.life--;
        
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

// Draw particles
function drawParticles() {
    particles.forEach(p => {
        const alpha = p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

// Start game
function startGame() {
    gameState = 'playing';
    isPaused = false;
    gameOverlay.classList.add('hidden');
    score = 0;
    scoreDisplay.textContent = score;
    bird.y = canvas.height / 2;
    bird.velocity = 0;
    bird.rotation = 0;
    pipes.length = 0;
    particles.length = 0;
    pipeSpawnTimer = 0;
    pipeSpeed = basePipeSpeed;
    pipeGap = 200;
    gameLoop();
}

// Reset game
function resetGame() {
    bird.y = canvas.height / 2;
    bird.velocity = 0;
    bird.rotation = 0;
    pipes.length = 0;
    particles.length = 0;
    pipeSpawnTimer = 0;
    score = 0;
    scoreDisplay.textContent = score;
    pipeSpeed = basePipeSpeed;
    pipeGap = 200;
}

// Game over
function gameOver() {
    gameState = 'gameover';
    createCrashParticles();
    playSound(150, 0.3, 'sawtooth');
    
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('floppyBirdBest', bestScore);
        document.getElementById('best-score').textContent = bestScore;
        playSound(600, 0.2, 'sine');
        playSound(800, 0.2, 'sine');
    }
    
    overlayTitle.textContent = 'Game Over!';
    overlayMessage.textContent = `Score: ${score} | Best: ${bestScore}`;
    startButton.textContent = 'Play Again';
    gameOverlay.classList.remove('hidden');
}

// Update bird
function updateBird() {
    bird.velocity += bird.gravity;
    bird.y += bird.velocity;
    
    // Update rotation based on velocity (max 30 degrees)
    bird.rotation = Math.max(-Math.PI / 6, Math.min(Math.PI / 6, bird.velocity * 0.1));
    
    // Update wing animation
    bird.wingAngle += bird.wingSpeed;

    // Check boundaries
    if (bird.y < 0) {
        bird.y = 0;
        bird.velocity = 0;
    }
    if (bird.y + bird.height > canvas.height) {
        gameOver();
    }
}

// Spawn pipes
function spawnPipe() {
    const minHeight = 50;
    const maxHeight = canvas.height - pipeGap - minHeight;
    const topHeight = Math.random() * (maxHeight - minHeight) + minHeight;
    
    pipes.push({
        x: canvas.width,
        topHeight: topHeight,
        bottomY: topHeight + pipeGap,
        passed: false
    });
}

// Update pipes
function updatePipes() {
    pipeSpawnTimer++;
    if (pipeSpawnTimer >= pipeSpawnInterval) {
        spawnPipe();
        pipeSpawnTimer = 0;
    }

    for (let i = pipes.length - 1; i >= 0; i--) {
        const pipe = pipes[i];
        pipe.x -= pipeSpeed;

        // Check if bird passed the pipe
        if (!pipe.passed && pipe.x + pipeWidth < bird.x) {
            pipe.passed = true;
            score++;
            scoreDisplay.textContent = score;
            playSound(500, 0.1, 'square');
            
            // Increase difficulty every 5 points
            if (score % 5 === 0) {
                pipeSpeed += 0.2;
                pipeGap = Math.max(150, pipeGap - 5);
                playSound(600, 0.15, 'sine');
            }
        }

        // Remove pipes that are off screen
        if (pipe.x + pipeWidth < 0) {
            pipes.splice(i, 1);
        }

        // Check collision
        if (checkCollision(pipe)) {
            gameOver();
            return;
        }
    }
}

// Check collision with pipe
function checkCollision(pipe) {
    const birdLeft = bird.x;
    const birdRight = bird.x + bird.width;
    const birdTop = bird.y;
    const birdBottom = bird.y + bird.height;

    const pipeLeft = pipe.x;
    const pipeRight = pipe.x + pipeWidth;

    // Check if bird is within pipe's x range
    if (birdRight > pipeLeft && birdLeft < pipeRight) {
        // Check if bird hits top or bottom pipe
        if (birdTop < pipe.topHeight || birdBottom > pipe.bottomY) {
            return true;
        }
    }

    return false;
}

// Draw bird
function drawBird() {
    ctx.save();
    
    // Translate to bird center and rotate
    ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
    ctx.rotate(bird.rotation);
    
    // Draw body
    ctx.fillStyle = bird.color;
    ctx.beginPath();
    ctx.arc(0, 0, bird.width / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw wing (animated)
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    const wingOffset = Math.sin(bird.wingAngle) * 8;
    ctx.ellipse(-5, wingOffset, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw eye
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(5, -5, 5, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(6, -4, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw beak
    ctx.fillStyle = '#FF8C00';
    ctx.beginPath();
    ctx.moveTo(bird.width / 2, 0);
    ctx.lineTo(bird.width / 2 + 8, -3);
    ctx.lineTo(bird.width / 2 + 8, 3);
    ctx.closePath();
    ctx.fill();
    
    ctx.restore();
}

// Draw pipes
function drawPipes() {
    ctx.fillStyle = '#228B22';
    ctx.strokeStyle = '#006400';
    ctx.lineWidth = 3;

    pipes.forEach(pipe => {
        // Top pipe
        ctx.fillRect(pipe.x, 0, pipeWidth, pipe.topHeight);
        ctx.strokeRect(pipe.x, 0, pipeWidth, pipe.topHeight);
        
        // Bottom pipe
        ctx.fillRect(pipe.x, pipe.bottomY, pipeWidth, canvas.height - pipe.bottomY);
        ctx.strokeRect(pipe.x, pipe.bottomY, pipeWidth, canvas.height - pipe.bottomY);
        
        // Pipe caps
        ctx.fillRect(pipe.x - 5, pipe.topHeight - 20, pipeWidth + 10, 20);
        ctx.fillRect(pipe.x - 5, pipe.bottomY, pipeWidth + 10, 20);
    });
}

// Draw ground
function drawGround() {
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(0, canvas.height - 20, canvas.width, 20);
    
    // Grass
    ctx.fillStyle = '#228B22';
    ctx.fillRect(0, canvas.height - 20, canvas.width, 5);
}

// Cloud positions (for parallax scrolling)
let cloudPositions = [
    { x: 100, y: 80, speed: 0.3 },
    { x: 300, y: 120, speed: 0.2 },
    { x: 200, y: 60, speed: 0.25 }
];

// Draw clouds
function drawClouds() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    
    cloudPositions.forEach(cloud => {
        // Update cloud position (parallax scrolling)
        if (gameState === 'playing' && !isPaused) {
            cloud.x -= cloud.speed;
            if (cloud.x < -50) {
                cloud.x = canvas.width + 50;
            }
        }
        
        // Draw cloud
        ctx.beginPath();
        ctx.arc(cloud.x, cloud.y, 30, 0, Math.PI * 2);
        ctx.arc(cloud.x + 30, cloud.y, 35, 0, Math.PI * 2);
        ctx.arc(cloud.x + 60, cloud.y, 30, 0, Math.PI * 2);
        ctx.fill();
    });
}

// Game loop
function gameLoop() {
    if (gameState !== 'playing' || isPaused) {
        return;
    }

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background elements
    drawClouds();
    drawGround();

    // Update game objects
    updateBird();
    updatePipes();
    updateParticles();

    // Draw game objects
    drawPipes();
    drawParticles();
    drawBird();
    
    // Draw pause indicator
    if (isPaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
    }

    requestAnimationFrame(gameLoop);
}

// Initial render
drawClouds();
drawGround();
drawBird();


