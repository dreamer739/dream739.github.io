// Canvas 설정
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 그리드 설정
const GRID_COLS = 17;
const GRID_ROWS = 10;
const TOTAL_CELLS = GRID_COLS * GRID_ROWS; // 170개

// Canvas 크기 설정 (그리드에 맞춤)
const CELL_SIZE = 45;
const PADDING = 20;
canvas.width = GRID_COLS * CELL_SIZE + PADDING * 2;
canvas.height = GRID_ROWS * CELL_SIZE + PADDING * 2;

// 게임 상태
let gameState = {
    score: 0,
    timeLeft: 120, // 2분 = 120초
    isRunning: false,
    gameOver: false,
    startTime: null,
    clearTime: null
};

// 사과 그리드 (17×10)
let appleGrid = [];

// 사과 이미지
const appleImage = new Image();
appleImage.src = '사과이미지.png';
let appleImageLoaded = false;

appleImage.onload = () => {
    appleImageLoaded = true;
    // 이미지 로드 후 다시 그리기
    draw();
};

appleImage.onerror = () => {
    console.error('사과 이미지를 로드할 수 없습니다.');
};

// 드래그 상태
let dragState = {
    isDragging: false,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0
};

// 그리드 초기화
function initGrid() {
    appleGrid = [];
    for (let row = 0; row < GRID_ROWS; row++) {
        appleGrid[row] = [];
        for (let col = 0; col < GRID_COLS; col++) {
            // 1~9 랜덤 숫자
            appleGrid[row][col] = {
                value: Math.floor(Math.random() * 9) + 1,
                removed: false
            };
        }
    }
}

// 화면 좌표를 그리드 좌표로 변환
function screenToGrid(x, y) {
    const gridX = Math.floor((x - PADDING) / CELL_SIZE);
    const gridY = Math.floor((y - PADDING) / CELL_SIZE);
    return { col: gridX, row: gridY };
}

// 그리드 좌표를 화면 좌표로 변환
function gridToScreen(col, row) {
    return {
        x: col * CELL_SIZE + PADDING,
        y: row * CELL_SIZE + PADDING
    };
}

// 드래그 영역 내의 사과들 가져오기
function getSelectedApples() {
    const startCol = Math.min(
        Math.floor((dragState.startX - PADDING) / CELL_SIZE),
        Math.floor((dragState.currentX - PADDING) / CELL_SIZE)
    );
    const endCol = Math.max(
        Math.floor((dragState.startX - PADDING) / CELL_SIZE),
        Math.floor((dragState.currentX - PADDING) / CELL_SIZE)
    );
    const startRow = Math.min(
        Math.floor((dragState.startY - PADDING) / CELL_SIZE),
        Math.floor((dragState.currentY - PADDING) / CELL_SIZE)
    );
    const endRow = Math.max(
        Math.floor((dragState.startY - PADDING) / CELL_SIZE),
        Math.floor((dragState.currentY - PADDING) / CELL_SIZE)
    );

    const selected = [];
    for (let row = startRow; row <= endRow; row++) {
        for (let col = startCol; col <= endCol; col++) {
            if (row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS) {
                if (!appleGrid[row][col].removed) {
                    selected.push({ row, col, value: appleGrid[row][col].value });
                }
            }
        }
    }
    return selected;
}

// 선택된 사과들의 합 계산
function getSelectedSum() {
    const selected = getSelectedApples();
    return selected.reduce((sum, apple) => sum + apple.value, 0);
}

// 사과 그리기
function drawApple(col, row, value, isSelected = false, isValid = false) {
    const pos = gridToScreen(col, row);
    const centerX = pos.x + CELL_SIZE / 2;
    const centerY = pos.y + CELL_SIZE / 2;
    const appleSize = CELL_SIZE - 8;

    // 선택된 경우 배경색 변경
    if (isSelected) {
        ctx.fillStyle = isValid ? 'rgba(244, 67, 54, 0.2)' : 'rgba(33, 150, 243, 0.15)';
        ctx.fillRect(pos.x, pos.y, CELL_SIZE, CELL_SIZE);
    }

    ctx.save();
    ctx.translate(centerX, centerY);

    // 이미지가 로드되었으면 이미지 사용
    if (appleImageLoaded && appleImage.complete) {
        // 초록색 아오리사과 느낌을 위한 필터 적용
        if (isValid) {
            ctx.globalAlpha = 0.9;
            // 초록색 톤으로 변환 + 약간 어둡게
            ctx.filter = 'brightness(0.85) saturate(1.3) hue-rotate(90deg)';
        } else {
            ctx.globalAlpha = 1.0;
            // 초록색 톤으로 변환
            ctx.filter = 'saturate(1.2) hue-rotate(90deg)';
        }
        
        // 이미지 그리기
        ctx.drawImage(
            appleImage,
            -appleSize / 2,
            -appleSize / 2,
            appleSize,
            appleSize
        );
        
        ctx.globalAlpha = 1.0;
        ctx.filter = 'none';
    } else {
        // 이미지가 로드되지 않았으면 초록색 아오리사과로 그리기 (fallback)
        const appleWidth = appleSize;
        const appleHeight = appleSize;

        // 초록색 아오리사과 본체 (타원형)
        const appleGradient = ctx.createRadialGradient(
            -appleWidth * 0.2, -appleHeight * 0.2, 0,
            0, 0, appleWidth * 0.6
        );
        
        if (isValid) {
            // 합이 10일 때 더 진한 초록색
            appleGradient.addColorStop(0, '#7cb342');
            appleGradient.addColorStop(0.5, '#66bb6a');
            appleGradient.addColorStop(1, '#4caf50');
        } else {
            // 일반 초록색 아오리사과
            appleGradient.addColorStop(0, '#a5d6a7');
            appleGradient.addColorStop(0.5, '#81c784');
            appleGradient.addColorStop(1, '#66bb6a');
        }

        ctx.beginPath();
        // 위가 좁고 아래가 넓은 사과 모양
        ctx.ellipse(0, 0, appleWidth / 2, appleHeight / 2, 0, 0, Math.PI * 2);
        ctx.fillStyle = appleGradient;
        ctx.fill();

        // 사과 하이라이트 (빛 반사 효과)
        const highlightGradient = ctx.createRadialGradient(
            -appleWidth * 0.15, -appleHeight * 0.2, 0,
            -appleWidth * 0.15, -appleHeight * 0.2, appleWidth * 0.25
        );
        highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
        highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.beginPath();
        ctx.ellipse(-appleWidth * 0.15, -appleHeight * 0.2, appleWidth * 0.2, appleHeight * 0.15, -0.3, 0, Math.PI * 2);
        ctx.fillStyle = highlightGradient;
        ctx.fill();

        // 사과 테두리
        ctx.beginPath();
        ctx.ellipse(0, 0, appleWidth / 2, appleHeight / 2, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isValid ? '#388e3c' : '#2e7d32';
        ctx.lineWidth = isValid ? 2.5 : 1.5;
        ctx.stroke();

        // 잎사귀
        ctx.beginPath();
        ctx.ellipse(0, -appleHeight / 2 - 2, appleWidth * 0.15, appleHeight * 0.12, -0.3, 0, Math.PI * 2);
        ctx.fillStyle = '#27ae60';
        ctx.fill();
        
        // 잎사귀 줄기
        ctx.beginPath();
        ctx.moveTo(0, -appleHeight / 2);
        ctx.lineTo(0, -appleHeight / 2 - 4);
        ctx.strokeStyle = '#1e8449';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // 숫자 그리기 (사과 정중앙에)
    ctx.fillStyle = 'white';
    ctx.font = `bold ${appleSize * 0.45}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // 숫자에 그림자 효과
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 1.5;
    ctx.shadowOffsetY = 1.5;
    
    // 정확히 중앙에 배치 (0, 0이 translate된 중심점)
    ctx.fillText(value.toString(), 0, 0);
    
    // 그림자 효과 초기화
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    ctx.restore();
}

// 드래그 박스 그리기
function drawDragBox() {
    if (!dragState.isDragging) return;

    const startCol = Math.floor((dragState.startX - PADDING) / CELL_SIZE);
    const endCol = Math.floor((dragState.currentX - PADDING) / CELL_SIZE);
    const startRow = Math.floor((dragState.startY - PADDING) / CELL_SIZE);
    const endRow = Math.floor((dragState.currentY - PADDING) / CELL_SIZE);

    const minCol = Math.min(startCol, endCol);
    const maxCol = Math.max(startCol, endCol);
    const minRow = Math.min(startRow, endRow);
    const maxRow = Math.max(startRow, endRow);

    const selected = getSelectedApples();
    const sum = getSelectedSum();
    const isValid = sum === 10;

    // 선택된 셀들 그리기
    selected.forEach(apple => {
        drawApple(apple.col, apple.row, apple.value, true, isValid);
    });

    // 드래그 박스 테두리
    const startPos = gridToScreen(minCol, minRow);
    const endPos = gridToScreen(maxCol + 1, maxRow + 1);
    const width = endPos.x - startPos.x;
    const height = endPos.y - startPos.y;

    ctx.strokeStyle = isValid ? '#f44336' : '#2196F3';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(startPos.x, startPos.y, width, height);
    ctx.setLineDash([]);
}

// 게임 렌더링
function draw() {
    // 배경 지우기
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 그리드 그리기
    for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
            if (!appleGrid[row][col].removed) {
                const selected = dragState.isDragging ? getSelectedApples() : [];
                const isSelected = selected.some(a => a.row === row && a.col === col);
                const sum = dragState.isDragging ? getSelectedSum() : 0;
                const isValid = sum === 10 && isSelected;
                
                drawApple(col, row, appleGrid[row][col].value, isSelected, isValid);
            }
        }
    }

    // 드래그 박스 그리기
    drawDragBox();
}

// 마우스 이벤트
function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

function getTouchPos(e) {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0] || e.changedTouches[0];
    return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
    };
}

canvas.addEventListener('mousedown', (e) => {
    if (!gameState.isRunning || gameState.gameOver) return;
    const pos = getMousePos(e);
    dragState.isDragging = true;
    dragState.startX = pos.x;
    dragState.startY = pos.y;
    dragState.currentX = pos.x;
    dragState.currentY = pos.y;
});

canvas.addEventListener('mousemove', (e) => {
    if (!dragState.isDragging) return;
    const pos = getMousePos(e);
    dragState.currentX = pos.x;
    dragState.currentY = pos.y;
});

canvas.addEventListener('mouseup', (e) => {
    if (!dragState.isDragging) return;
    handleDragEnd();
});

canvas.addEventListener('mouseleave', (e) => {
    if (dragState.isDragging) {
        handleDragEnd();
    }
});

// 터치 이벤트
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (!gameState.isRunning || gameState.gameOver) return;
    const pos = getTouchPos(e);
    dragState.isDragging = true;
    dragState.startX = pos.x;
    dragState.startY = pos.y;
    dragState.currentX = pos.x;
    dragState.currentY = pos.y;
});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!dragState.isDragging) return;
    const pos = getTouchPos(e);
    dragState.currentX = pos.x;
    dragState.currentY = pos.y;
});

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (dragState.isDragging) {
        handleDragEnd();
    }
});

// 드래그 종료 처리
function handleDragEnd() {
    if (!dragState.isDragging) return;
    
    const sum = getSelectedSum();
    if (sum === 10) {
        // 합이 10이면 사과 제거
        const selected = getSelectedApples();
        selected.forEach(apple => {
            appleGrid[apple.row][apple.col].removed = true;
            gameState.score += 1;
        });
        updateScore();
        
        // 모든 사과를 제거했는지 확인
        let remainingCount = 0;
        for (let row = 0; row < GRID_ROWS; row++) {
            for (let col = 0; col < GRID_COLS; col++) {
                if (!appleGrid[row][col].removed) {
                    remainingCount++;
                }
            }
        }
        
        if (remainingCount === 0) {
            // 올 클리어!
            gameState.clearTime = Math.floor((Date.now() - gameState.startTime) / 1000);
            endGame();
        }
    }
    
    dragState.isDragging = false;
}

// 점수 업데이트
function updateScore() {
    document.getElementById('score').textContent = gameState.score;
}

// 시간 업데이트
function updateTime() {
    document.getElementById('time').textContent = gameState.timeLeft;
    const percentage = (gameState.timeLeft / 120) * 100;
    document.getElementById('timeBar').style.width = percentage + '%';
}

// 게임 시작
function startGame() {
    gameState.isRunning = true;
    gameState.gameOver = false;
    gameState.score = 0;
    gameState.startTime = Date.now();
    gameState.clearTime = null;
    
    initGrid();
    updateScore();
    updateTime();
    document.getElementById('gameOver').classList.add('hidden');
    document.getElementById('clearTime').classList.add('hidden');
    
    // 타이머 시작
    const timer = setInterval(() => {
        if (!gameState.isRunning || gameState.gameOver) {
            clearInterval(timer);
            return;
        }
        
        // 시스템 시간 기준으로 남은 시간 계산 (실제 초와 동기화)
        const elapsedSeconds = Math.floor((Date.now() - gameState.startTime) / 1000);
        const remaining = 120 - elapsedSeconds;
        gameState.timeLeft = Math.max(0, remaining);
        updateTime();
        
        if (gameState.timeLeft <= 0) {
            clearInterval(timer);
            endGame();
        }
    }, 1000);
}

// 게임 종료
function endGame() {
    gameState.isRunning = false;
    gameState.gameOver = true;
    document.getElementById('finalScore').textContent = gameState.score;
    
    if (gameState.clearTime !== null) {
        document.getElementById('clearTimeValue').textContent = gameState.clearTime;
        document.getElementById('clearTime').classList.remove('hidden');
    }
    
    document.getElementById('gameOver').classList.remove('hidden');
}

// 리셋 (새로운 그리드 생성)
function resetGame() {
    if (!gameState.isRunning || gameState.gameOver) {
        startGame();
        return;
    }
    initGrid();
}

// 버튼 이벤트
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('resetBtn').addEventListener('click', resetGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

// 게임 루프
function gameLoop() {
    draw();
    requestAnimationFrame(gameLoop);
}

// 초기 그리드 생성
initGrid();
gameLoop();
