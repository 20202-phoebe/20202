const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 遊戲常數
const canvasWidth = canvas.width;
const canvasHeight = canvas.height;
const groundHeight = 50;
const netWidth = 10;
const netHeight = 150;
const playerRadius = 25;
const ballRadius = 15;
const gravity = 0.5;
const playerSpeed = 5;
const playerJump = 12;

// 遊戲物件
const player = {
    x: canvasWidth / 4,
    y: canvasHeight - groundHeight - playerRadius,
    vx: 0,
    vy: 0,
    radius: playerRadius,
    color: 'blue'
};

const ai = {
    x: (canvasWidth / 4) * 3,
    y: canvasHeight - groundHeight - playerRadius,
    vx: 0,
    vy: 0,
    radius: playerRadius,
    color: 'red'
};

const ball = {
    x: canvasWidth / 4,
    y: canvasHeight / 2,
    vx: 0,
    vy: 0,
    radius: ballRadius,
    color: 'yellow'
};

// 遊戲狀態
let gameState = 'START'; // START, PLAYING, GAMEOVER
let winner = null; // '玩家' or 'AI'

// 分數
let playerScore = 0;
let aiScore = 0;
const winningScore = 7;

// 按鍵狀態
const keys = {
    a: false,
    d: false,
    w: false
};

// --- 繪圖函式 ---
function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
}

function drawCircle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // 加上邊框
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function drawText(text, x, y, color, size = '40px', align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `bold ${size} sans-serif`;
    ctx.textAlign = align;
    // 字體陰影
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillText(text, x, y);
    // 重置，避免影響其他繪圖
    ctx.shadowColor = 'transparent';
    ctx.textAlign = 'left'; 
}

function drawGameBackground() {
    // 繪製天空漸層
    const sky = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    sky.addColorStop(0, '#87CEEB'); // 亮天藍
    sky.addColorStop(1, '#ADD8E6'); // 亮藍
    drawRect(0, 0, canvasWidth, canvasHeight, sky);

    // 繪製太陽
    drawCircle(canvasWidth - 100, 100, 40, 'yellow');

    // 繪製沙灘
    drawRect(0, canvasHeight - groundHeight, canvasWidth, groundHeight, '#F4A460'); // 沙灘色
}

function drawNet() {
    // 繪製球網網格
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    for (let i = 0; i < netHeight; i += 15) {
        ctx.beginPath();
        ctx.moveTo(canvasWidth / 2, canvasHeight - groundHeight - netHeight + i);
        ctx.lineTo(canvasWidth / 2, canvasHeight - groundHeight - netHeight + i + 10);
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(canvasWidth / 2, canvasHeight - groundHeight - netHeight);
    ctx.lineTo(canvasWidth / 2, canvasHeight - groundHeight);
    ctx.stroke();
}

function drawStartScreen() {
    drawGameBackground();
    drawNet();
    drawText('簡易排球遊戲', canvasWidth / 2, canvasHeight / 2 - 60, 'white', '50px', 'center');
    drawText('按 Enter 開始遊戲', canvasWidth / 2, canvasHeight / 2 + 10, 'white', '30px', 'center');
    drawText('玩家: WAD 或 ↑←→', canvasWidth / 2, canvasHeight / 2 + 70, 'white', '20px', 'center');
}

function drawGameOverScreen() {
    drawGame(); // 顯示最後一刻的畫面
    drawRect(0, 0, canvasWidth, canvasHeight, 'rgba(0, 0, 0, 0.5)'); // 半透明遮罩
    drawText('遊戲結束', canvasWidth / 2, canvasHeight / 2 - 80, 'white', '50px', 'center');
    drawText(`${winner} 獲勝！`, canvasWidth / 2, canvasHeight / 2 - 20, 'white', '40px', 'center');
    drawText('按 Enter 重新開始', canvasWidth / 2, canvasHeight / 2 + 40, 'white', '30px', 'center');
}

function drawPlayer(x, y, radius, color) {
    const headRadius = radius * 0.45;
    const headY = y - radius * 0.6;
    const bodyY = y - radius * 0.2;
    const legY = y + radius * 0.3;

    // 設定樣式
    ctx.strokeStyle = color;
    ctx.fillStyle = 'white';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';

    // 繪製四肢 (先畫，才會在身體後面)
    // 腿
    ctx.beginPath();
    ctx.moveTo(x, legY);
    ctx.lineTo(x - 10, y + radius * 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, legY);
    ctx.lineTo(x + 10, y + radius * 0.8);
    ctx.stroke();

    // 手臂
    ctx.beginPath();
    ctx.moveTo(x, bodyY);
    ctx.lineTo(x - 20, y + 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, bodyY);
    ctx.lineTo(x + 20, y + 5);
    ctx.stroke();

    // 身體 (用一條粗線)
    ctx.beginPath();
    ctx.moveTo(x, headY);
    ctx.lineTo(x, legY);
    ctx.stroke();

    // 頭部 (白色填充，有色邊框)
    ctx.beginPath();
    ctx.arc(x, headY, headRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5; // 頭部邊框細一點
    ctx.stroke();

    // 眼睛
    ctx.fillStyle = color;
    ctx.beginPath();
    // 根據玩家在左邊還是右邊，決定眼睛方向
    const eyeX = x < canvasWidth / 2 ? x + headRadius * 0.4 : x - headRadius * 0.4;
    ctx.arc(eyeX, headY, 3, 0, Math.PI * 2);
    ctx.fill();
}

function drawGame() {
    drawGameBackground();
    drawNet();

    // 繪製玩家、AI和球
    drawPlayer(player.x, player.y, player.radius, player.color);
    drawPlayer(ai.x, ai.y, ai.radius, ai.color);
    drawCircle(ball.x, ball.y, ball.radius, ball.color);

    // 繪製分數
    drawText(playerScore, canvasWidth / 4, 60, 'white', '40px', 'center');
    drawText(aiScore, (canvasWidth / 4) * 3, 60, 'white', '40px', 'center');
}

// --- 更新遊戲狀態 ---
function update() {
    handlePlayerMovement();
    handleAIMovement();
    handleBallMovement();
    checkCollisions();
    checkScore();
}

function handlePlayerMovement() {
    // 水平移動
    if (keys.a) {
        player.x -= playerSpeed;
    } else if (keys.d) {
        player.x += playerSpeed;
    }

    // 跳躍
    player.vy += gravity;
    player.y += player.vy;

    // 邊界限制 (玩家)
    if (player.x - player.radius < 0) player.x = player.radius;
    if (player.x + player.radius > canvasWidth / 2 - netWidth / 2) player.x = canvasWidth / 2 - netWidth / 2 - player.radius;
    
    // 地面限制
    if (player.y + player.radius > canvasHeight - groundHeight) {
        player.y = canvasHeight - groundHeight - player.radius;
        player.vy = 0;
    }
}

function handleAIMovement() {
    // 簡易 AI：追蹤球的 x 座標
    if (ball.x > canvasWidth / 2) {
        if (ai.x < ball.x - 10) {
            ai.x += playerSpeed * 0.8; // AI 速度稍慢
        } else if (ai.x > ball.x + 10) {
            ai.x -= playerSpeed * 0.8;
        }
    }

    // AI 跳躍邏輯 (當球靠近且在上方時)
    if (ball.x > canvasWidth / 2 && ball.y < canvasHeight - groundHeight - ai.radius - 20 && Math.abs(ai.x - ball.x) < ai.radius * 2) {
        if (ai.y + ai.radius >= canvasHeight - groundHeight) { // 僅在地面時跳躍
             ai.vy = -playerJump;
        }
    }

    // AI 物理
    ai.vy += gravity;
    ai.y += ai.vy;

    // 邊界限制 (AI)
    if (ai.x - ai.radius < canvasWidth / 2 + netWidth / 2) ai.x = canvasWidth / 2 + netWidth / 2 + ai.radius;
    if (ai.x + ai.radius > canvasWidth) ai.x = canvasWidth - ai.radius;

    // 地面限制
    if (ai.y + ai.radius > canvasHeight - groundHeight) {
        ai.y = canvasHeight - groundHeight - ai.radius;
        ai.vy = 0;
    }
}

function handleBallMovement() {
    ball.vy += gravity;
    ball.x += ball.vx;
    ball.y += ball.vy;

    // 牆壁反彈
    if (ball.x - ball.radius < 0 || ball.x + ball.radius > canvasWidth) {
        ball.vx *= -1;
    }
    // 天花板反彈
    if (ball.y - ball.radius < 0) {
        ball.y = ball.radius;
        ball.vy *= -1;
    }
    // 球網碰撞
    if (ball.x + ball.radius > canvasWidth / 2 - netWidth / 2 && 
        ball.x - ball.radius < canvasWidth / 2 + netWidth / 2 &&
        ball.y + ball.radius > canvasHeight - groundHeight - netHeight) {
        
        // 從側面撞到球網
        if (ball.y > canvasHeight - groundHeight - netHeight) {
             ball.vx *= -1;
             // 施加一個小的隨機速度避免卡住
             ball.vx += (Math.random() - 0.5);
        }
    }
}

function checkCollisions() {
    handleBallCollision(player);
    handleBallCollision(ai);
}

function handleBallCollision(p) {
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < ball.radius + p.radius) {
        // 計算反彈角度
        const angle = Math.atan2(dy, dx);
        const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) + 1; // 增加一點速度
        
        ball.vx = Math.cos(angle) * speed * 1.5; // 增加反彈力道
        ball.vy = Math.sin(angle) * speed * 1.5;

        // 避免球卡在玩家體內
        const overlap = ball.radius + p.radius - distance;
        ball.x += Math.cos(angle) * overlap;
        ball.y += Math.sin(angle) * overlap;
    }
}

function checkScore() {
    if (ball.y + ball.radius > canvasHeight - groundHeight) {
        if (ball.x < canvasWidth / 2) {
            aiScore++;
            if (aiScore >= winningScore) {
                winner = 'AI';
                gameState = 'GAMEOVER';
            } else {
                resetRound('player');
            }
        } else {
            playerScore++;
            if (playerScore >= winningScore) {
                winner = '玩家';
                gameState = 'GAMEOVER';
            } else {
                resetRound('ai');
            }
        }
    }
}

function resetRound(servingPlayer) {
    ball.vy = 0;
    ball.vx = 0;

    if (servingPlayer === 'player') {
        ball.x = canvasWidth / 4;
        ball.y = canvasHeight / 2;
    } else {
        ball.x = (canvasWidth / 4) * 3;
        ball.y = canvasHeight / 2;
    }
}

// --- 遊戲主迴圈 ---
function gameLoop() {
    if (gameState === 'PLAYING') {
        update();
        drawGame();
    } else if (gameState === 'START') {
        drawStartScreen();
    } else if (gameState === 'GAMEOVER') {
        drawGameOverScreen();
    }
    requestAnimationFrame(gameLoop);
}

// --- 事件監聽 ---
window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        if (gameState === 'START') {
            gameState = 'PLAYING';
            resetRound('player');
        } else if (gameState === 'GAMEOVER') {
            playerScore = 0;
            aiScore = 0;
            winner = null;
            gameState = 'PLAYING';
            resetRound('player');
        }
        return; // 避免觸發其他按鍵
    }

    if (gameState !== 'PLAYING') return;

    if (e.key === 'a' || e.key === 'ArrowLeft') keys.a = true;
    if (e.key === 'd' || e.key === 'ArrowRight') keys.d = true;
    if (e.key === 'w' || e.key === 'ArrowUp') {
        if (player.y + player.radius >= canvasHeight - groundHeight) {
            player.vy = -playerJump;
        }
    }
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'a' || e.key === 'ArrowLeft') keys.a = false;
    if (e.key === 'd' || e.key === 'ArrowRight') keys.d = false;
});

// 啟動遊戲
gameLoop();
