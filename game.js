// game.js - Cosmic Cat Minigame Logic

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // UI Elements
    const scoreElement = document.getElementById('scoreValue');
    const healthElement = document.getElementById('healthValue');
    const overlay = document.getElementById('screenOverlay');
    const overlayTitle = document.getElementById('overlayTitle');
    const overlayText = document.getElementById('overlayText');
    const startBtn = document.getElementById('startGameBtn');
    
    const gameOverPanel = document.getElementById('gameOverPanel');
    const finalScoreDisplay = document.getElementById('finalScoreDisplay');
    const finalScoreSpan = finalScoreDisplay.querySelector('span');
    const survivalTimeDisplay = document.getElementById('survivalTimeDisplay');
    const survivalTimeSpan = survivalTimeDisplay.querySelector('span');
    const playerNameInput = document.getElementById('playerNameInput');
    const saveRecordBtn = document.getElementById('saveRecordBtn');
    const leaderboardList = document.getElementById('leaderboardList');
    const globalLeaderboardList = document.getElementById('globalLeaderboardList');
    const soundToggleBtn = document.getElementById('soundToggleBtn');

    // Game State
    let animationId;
    let gameState = 'START'; // START, PLAYING, GAMEOVER
    let score = 0;
    let frames = 0;
    let startTime = 0;
    let survivalTime = 0;
    let isMuted = false;
    
    // Load Leaderboard on init
    loadLeaderboard();
    
    // Player
    const player = {
        x: canvas.width / 2,
        y: canvas.height / 2,
        radius: 20,
        speed: 5,
        targetX: canvas.width / 2,
        targetY: canvas.height / 2,
        hp: 3,
        emoji: '🐱'
    };

    // Arrays for game objects
    let trashes = [];
    let asteroids = [];
    let particles = [];
    let items = [];

    // Keys state for keyboard control
    // ... input code ...
    const keys = {
        ArrowUp: false,
        ArrowDown: false,
        ArrowLeft: false,
        ArrowRight: false,
        w: false,
        a: false,
        s: false,
        d: false
    };

    // --- Input Handling ---
    window.addEventListener('keydown', (e) => {
        // Allow normal typing in the name input field
        if (document.activeElement === playerNameInput) return;

        if (keys.hasOwnProperty(e.key)) {
            keys[e.key] = true;
            // Prevent page scrolling when using arrow keys during gameplay
            if (gameState === 'PLAYING' && e.key.startsWith('Arrow')) {
                e.preventDefault();
            }
        }
        
        // Handle Spacebar
        if (e.code === 'Space') {
            e.preventDefault(); // Prevent page scroll
            if (gameState !== 'PLAYING') {
                startGame();
            }
        }
    });

    window.addEventListener('keyup', (e) => {
        if (keys.hasOwnProperty(e.key)) keys[e.key] = false;
    });

    // Mouse / Touch control
    function updatePlayerTarget(e) {
        const rect = canvas.getBoundingClientRect();
        // Calculate scale since canvas might be responsive
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        
        let clientX, clientY;
        if (e.type.includes('touch')) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }

        player.targetX = (clientX - rect.left) * scaleX;
        player.targetY = (clientY - rect.top) * scaleY;
    }

    canvas.addEventListener('mousedown', (e) => {
        if (gameState !== 'PLAYING') return;
     // ...
        player.isDragging = true;
        updatePlayerTarget(e);
    });
    canvas.addEventListener('mousemove', (e) => {
        if (gameState === 'PLAYING' && player.isDragging) updatePlayerTarget(e);
    });
    window.addEventListener('mouseup', () => player.isDragging = false);
    
    canvas.addEventListener('touchstart', (e) => {
        if (gameState !== 'PLAYING') return;
        player.isDragging = true;
        updatePlayerTarget(e);
        e.preventDefault(); // Prevent scrolling
    }, {passive: false});
    canvas.addEventListener('touchmove', (e) => {
        if (gameState === 'PLAYING' && player.isDragging) updatePlayerTarget(e);
        e.preventDefault();
    }, {passive: false});
    window.addEventListener('touchend', () => player.isDragging = false);

    startBtn.addEventListener('click', startGame);

    // --- High Score Logic ---
    function loadLeaderboard() {
        const records = JSON.parse(localStorage.getItem('yoonjinCatScores') || '[]');
        leaderboardList.innerHTML = '';
        if (globalLeaderboardList) globalLeaderboardList.innerHTML = '';

        if(records.length === 0) {
            leaderboardList.innerHTML = '<li>아직 기록이 없습니다. 첫 기록의 주인공이 되세요!</li>';
            if (globalLeaderboardList) globalLeaderboardList.innerHTML = '<li class="empty-rank">아직 명예의 전당에 오른 고양이가 없습니다.</li>';
            return;
        }
        
        records.sort((a, b) => b.score - a.score); // Sort by highest score
        
        // Internal Mini-board (Top 5)
        records.slice(0, 5).forEach((record, index) => {
            const li = document.createElement('li');
            li.innerHTML = `<span class="rank-name">${index + 1}. ${record.name || '무명 고양이'} </span> 
                            <span class="rank-score">${record.score}점 (${record.time}초)</span>`;
            leaderboardList.appendChild(li);
        });

        // Global Leaderboard (Top 10)
        if (globalLeaderboardList) {
            records.slice(0, 10).forEach((record, index) => {
                const li = document.createElement('li');
                const rankMedal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}위`;
                li.innerHTML = `
                    <div class="global-rank-name">${rankMedal} ${record.name || '무명 고양이'}</div>
                    <div>
                        <span class="global-rank-score">${record.score} 점</span>
                        <span class="global-rank-time">/ ${record.time}초 생존</span>
                    </div>
                `;
                globalLeaderboardList.appendChild(li);
            });
        }
    }

    saveRecordBtn.addEventListener('click', () => {
        const name = playerNameInput.value.trim() || '무명 고양이';
        const newRecord = {
            name: name,
            score: score,
            time: survivalTime,
            date: new Date().toISOString()
        };
        
        const records = JSON.parse(localStorage.getItem('yoonjinCatScores') || '[]');
        records.push(newRecord);
        localStorage.setItem('yoonjinCatScores', JSON.stringify(records));
        
        loadLeaderboard();
        
        // Disable save button to prevent multiple saves
        saveRecordBtn.innerText = '저장 완료!';
        saveRecordBtn.disabled = true;
        playerNameInput.disabled = true;
    });

    soundToggleBtn.addEventListener('click', () => {
        isMuted = !isMuted;
        const icon = soundToggleBtn.querySelector('i');
        if (isMuted) {
            icon.classList.remove('fa-volume-high');
            icon.classList.add('fa-volume-xmark');
            stopBGM();
        } else {
            initAudio(); // Initialize audio context on first interaction if needed
            icon.classList.remove('fa-volume-xmark');
            icon.classList.add('fa-volume-high');
            if (gameState === 'PLAYING') startBGM();
        }
    });

    // --- Game Logic ---

    function resetGame() {
        player.x = canvas.width / 2;
        player.y = canvas.height / 2;
        player.targetX = player.x;
        player.targetY = player.y;
        player.hp = 3;
        player.emoji = '🐱';
        score = 0;
        frames = 0;
        trashes = [];
        asteroids = [];
        particles = [];
        items = [];
        
        // Reset UI
        gameOverPanel.classList.add('hidden');
        playerNameInput.value = '';
        playerNameInput.disabled = false;
        saveRecordBtn.innerText = '기록 저장';
        saveRecordBtn.disabled = false;
        
        updateUI();
    }

    function startGame() {
        if (gameState === 'PLAYING') return;
        if (!isMuted) {
            initAudio(); // Must be triggered by click/interaction
            startBGM();
        }
        resetGame();
        gameState = 'PLAYING';
        startTime = Date.now();
        overlay.classList.add('hidden');
        if (animationId) cancelAnimationFrame(animationId);
        gameLoop();
    }

    function gameOver() {
        gameState = 'GAMEOVER';
        stopBGM();
        if (!isMuted) sfx.gameOver();
        survivalTime = Math.floor((Date.now() - startTime) / 1000); // Calculate survival time
        
        overlay.classList.remove('hidden');
        overlayTitle.innerText = "게임 오버 (야옹!)";
        overlayTitle.style.color = "#ff4d6d";
        overlayTitle.style.textShadow = "0 0 15px #ff4d6d";
        overlayText.innerText = `고양이가 너무 피곤해졌습니다.`;
        
        finalScoreSpan.innerText = score;
        survivalTimeSpan.innerText = survivalTime;
        
        gameOverPanel.classList.remove('hidden');
        startBtn.innerText = "다시 도전하기";
        
        // Refresh leaderboard to show currents
        loadLeaderboard();
    }

    function updatePlayer() {
        // Keyboard movement overrides mouse targets if keys are pressed
        let dx = 0, dy = 0;
        let usingKeys = false;
        if (keys.ArrowLeft || keys.a) { dx = -1; usingKeys = true; }
        if (keys.ArrowRight || keys.d) { dx = 1; usingKeys = true; }
        if (keys.ArrowUp || keys.w) { dy = -1; usingKeys = true; }
        if (keys.ArrowDown || keys.s) { dy = 1; usingKeys = true; }

        if (usingKeys) {
            // Normalize
            const length = Math.sqrt(dx*dx + dy*dy);
            if(length > 0) {
                dx /= length;
                dy /= length;
            }
            player.x += dx * player.speed;
            player.y += dy * player.speed;
            // Sync target
            player.targetX = player.x;
            player.targetY = player.y;
        } else if (player.isDragging) {
            // Move towards mouse target smoothly
            const mx = player.targetX - player.x;
            const my = player.targetY - player.y;
            const dist = Math.sqrt(mx*mx + my*my);
            if (dist > 5) {
                player.x += (mx / dist) * player.speed;
                player.y += (my / dist) * player.speed;
            }
        }

        // Boundary restriction
        player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
        player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));
    }

    function spawnObjects() {
        // Spawn Trash (score)
        if (frames % 60 === 0) {
            const side = Math.random();
            let x, y, vx, vy;
            if (side < 0.25) { x = -20; y = Math.random() * canvas.height; vx = Math.random() * 2 + 1; vy = Math.random() * 2 - 1;} // left
            else if (side < 0.5) { x = canvas.width + 20; y = Math.random() * canvas.height; vx = -Math.random() * 2 - 1; vy = Math.random() * 2 - 1;} // right
            else if (side < 0.75) { x = Math.random() * canvas.width; y = -20; vy = Math.random() * 2 + 1; vx = Math.random() * 2 - 1;} // top
            else { x = Math.random() * canvas.width; y = canvas.height + 20; vy = -Math.random() * 2 - 1; vx = Math.random() * 2 - 1;} // bottom
            
            const types = ['🐟', '📦', '🥎', '🧃', '🔋'];
            trashes.push({
                x, y, vx, vy, radius: 15,
                emoji: types[Math.floor(Math.random() * types.length)],
                rotation: 0,
                rotSpeed: (Math.random() - 0.5) * 0.1
            });
        }

        // Spawn Asteroids (danger)
        let asteroidRate = Math.max(20, 100 - Math.floor(score / 5)); // Gets harder
        if (frames % asteroidRate === 0) {
            const side = Math.random();
            let x, y, vx, vy;
            // Speed increases with score
            const baseSpeed = 2 + (score / 100); 
            if (side < 0.25) { x = -30; y = Math.random() * canvas.height; vx = Math.random() * baseSpeed + 1; vy = Math.random() * baseSpeed - 1;}
            else if (side < 0.5) { x = canvas.width + 30; y = Math.random() * canvas.height; vx = -Math.random() * baseSpeed - 1; vy = Math.random() * baseSpeed - 1;}
            else if (side < 0.75) { x = Math.random() * canvas.width; y = -30; vy = Math.random() * baseSpeed + 1; vx = Math.random() * baseSpeed - 1;}
            else { x = Math.random() * canvas.width; y = canvas.height + 30; vy = -Math.random() * baseSpeed - 1; vx = Math.random() * baseSpeed - 1;}
            
            asteroids.push({
                x, y, vx, vy, radius: 25,
                emoji: '☄️',
                rotation: 0,
                rotSpeed: (Math.random() - 0.5) * 0.05
            });
        }
        
        // Items (Health potion/churu)
        if (frames % 600 === 0 && Math.random() > 0.5) {
            items.push({
                x: Math.random() * (canvas.width - 60) + 30,
                y: -30,
                vx: 0, vy: 1.5, radius: 15,
                emoji: '🍗'
            });
        }
    }

    function createParticles(x, y, color, amount) {
        for(let i=0; i<amount; i++) {
            particles.push({
                x: x, y: y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                life: 1.0,
                color: color,
                size: Math.random() * 4 + 2
            });
        }
    }

    function checkCollisions() {
        // Trash
        for (let i = trashes.length - 1; i >= 0; i--) {
            const t = trashes[i];
            t.x += t.vx; t.y += t.vy; t.rotation += t.rotSpeed;
            
            const dx = player.x - t.x;
            const dy = player.y - t.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist < player.radius + t.radius) {
                // Collect
                score += 10;
                if (!isMuted) sfx.coin();
                createParticles(t.x, t.y, '#9d4edd', 10); // Purple sparkle
                trashes.splice(i, 1);
                updateUI();
                // Change face temporarily
                player.emoji = '😻';
                setTimeout(()=> {if(gameState==='PLAYING' && player.hp > 0) player.emoji='🐱'}, 500);
            } else if (t.x < -50 || t.x > canvas.width + 50 || t.y < -50 || t.y > canvas.height + 50) {
                trashes.splice(i, 1);
            }
        }

        // Asteroids
        for (let i = asteroids.length - 1; i >= 0; i--) {
            const a = asteroids[i];
            a.x += a.vx; a.y += a.vy; a.rotation += a.rotSpeed;
            
            const dx = player.x - a.x;
            const dy = player.y - a.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            // hitbox smaller than visual
            if (dist < player.radius + a.radius * 0.7) { 
                // Hit!
                player.hp--;
                if (!isMuted) sfx.hit();
                createParticles(player.x, player.y, '#ff4d6d', 20); // Red explosion
                asteroids.splice(i, 1);
                updateUI();
                player.emoji = '😿';
                setTimeout(()=> {if(gameState==='PLAYING' && player.hp > 0) player.emoji='🐱'}, 800);
                
                // Screen shake hack
                canvas.style.transform = `translate(${Math.random()*10 - 5}px, ${Math.random()*10 - 5}px)`;
                setTimeout(()=> canvas.style.transform = 'translate(0,0)', 100);

                if (player.hp <= 0) {
                    player.emoji = '👻';
                    setTimeout(gameOver, 300); // Wait a bit to show ghost
                }
            } else if (a.x < -100 || a.x > canvas.width + 100 || a.y < -100 || a.y > canvas.height + 100) {
                asteroids.splice(i, 1);
            }
        }

        // Items
        for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            it.x += it.vx; it.y += it.vy;
            
            const dx = player.x - it.x;
            const dy = player.y - it.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist < player.radius + it.radius) {
                if(player.hp < 3) player.hp++;
                score += 50;
                if (!isMuted) sfx.powerup();
                createParticles(it.x, it.y, '#00ff00', 15); 
                items.splice(i, 1);
                updateUI();
                player.emoji = '✨';
                setTimeout(()=> {if(gameState==='PLAYING') player.emoji='🐱'}, 1000);
            } else if (it.y > canvas.height + 50) {
                items.splice(i, 1);
            }
        }
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.05;
            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }
    }

    function updateUI() {
        scoreElement.innerText = score;
        let hpStr = "";
        for(let i=0; i<3; i++) {
            if(i < player.hp) hpStr += "❤️";
            else hpStr += "🤍";
        }
        healthElement.innerText = hpStr;
    }

    // --- Rendering ---
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height); // Gradient is in CSS

        // Draw Vacuum effect behind player
        if(gameState === 'PLAYING') {
            const gradient = ctx.createRadialGradient(player.x, player.y, 10, player.x, player.y, 80);
            gradient.addColorStop(0, 'rgba(157, 78, 221, 0.3)');
            gradient.addColorStop(1, 'rgba(157, 78, 221, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(player.x, player.y, 80, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Trashes
        trashes.forEach(t => {
            ctx.save();
            ctx.translate(t.x, t.y);
            ctx.rotate(t.rotation);
            ctx.fillText(t.emoji, 0, 0);
            ctx.restore();
        });

        // Asteroids
        asteroids.forEach(a => {
            ctx.save();
            ctx.translate(a.x, a.y);
            ctx.rotate(a.rotation);
            ctx.font = '40px Arial';
            ctx.fillText(a.emoji, 0, 0);
            ctx.restore();
        });

        // Items
        items.forEach(it => {
            ctx.font = '35px Arial';
            ctx.fillText(it.emoji, it.x, it.y);
        });

        // Player
        ctx.font = '40px Arial';
        ctx.fillText(player.emoji, player.x, player.y);

        // Particles
        particles.forEach(p => {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
            ctx.fill();
        });
        ctx.globalAlpha = 1.0;
    }

    function gameLoop() {
        if (gameState === 'PLAYING') {
            frames++;
            updatePlayer();
            spawnObjects();
            checkCollisions();
            updateParticles();
        }
        draw();
        
        if (gameState !== 'IDLE') {
            animationId = requestAnimationFrame(gameLoop);
        }
    }

    // Initial render call to show background
    draw();
});
