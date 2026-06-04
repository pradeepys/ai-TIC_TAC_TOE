'use strict';

// --- GAME STATE ---
let board = ['', '', '', '', '', '', '', '', ''];
let gameActive = true;
let currentPlayer = 'X';
let gameMode = 'pvp'; // 'pvp' or 'ai'
let aiDifficulty = 'impossible'; // 'easy', 'medium', 'impossible'
let soundEnabled = true;

// Scores tracking
let scores = {
    X: 0,
    O: 0,
    Ties: 0
};

// --- DOM ELEMENTS ---
const cells = document.querySelectorAll('.cell');
const statusBanner = document.getElementById('status-banner');
const statusText = document.getElementById('status-text');
const modeSelect = document.getElementById('mode-select');
const difficultySelect = document.getElementById('difficulty-select');
const difficultyGroup = document.getElementById('difficulty-group');
const soundToggle = document.getElementById('sound-toggle');
const soundOnIcon = document.getElementById('sound-on-icon');
const soundOffIcon = document.getElementById('sound-off-icon');

const scoreX = document.getElementById('score-x');
const scoreO = document.getElementById('score-o');
const scoreTies = document.getElementById('score-ties');

const scoreCardX = document.getElementById('score-card-x');
const scoreCardO = document.getElementById('score-card-o');
const scoreCardTie = document.getElementById('score-card-tie');

const playerOLabel = document.getElementById('player-o-label');
const playerOTurnIndicator = document.getElementById('player-o-turn-indicator');
const gameBoard = document.getElementById('game-board');

const winningLine = document.getElementById('winning-line');
const resetBoardBtn = document.getElementById('reset-board-btn');
const resetGameBtn = document.getElementById('reset-game-btn');

// Effects Canvas Setup
const canvas = document.getElementById('effects-canvas');
const ctx = canvas.getContext('2d');
let confettiParticles = [];
let ambientParticles = [];

// Constants
const WINNING_COMBINATIONS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

const WINNING_LINE_COORDS = {
    '0,1,2': { x1: 20, y1: 50, x2: 280, y2: 50 },
    '3,4,5': { x1: 20, y1: 150, x2: 280, y2: 150 },
    '6,7,8': { x1: 20, y1: 250, x2: 280, y2: 250 },
    '0,3,6': { x1: 50, y1: 20, x2: 50, y2: 280 },
    '1,4,7': { x1: 150, y1: 20, x2: 150, y2: 280 },
    '2,5,8': { x1: 250, y1: 20, x2: 250, y2: 280 },
    '0,4,8': { x1: 30, y1: 30, x2: 270, y2: 270 },
    '2,4,6': { x1: 270, y1: 30, x2: 30, y2: 270 }
};

// --- AUDIO SYNTHESIZER ---
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSound(type) {
    if (!soundEnabled) return;
    try {
        initAudio();
        if (!audioCtx) return;

        const now = audioCtx.currentTime;

        if (type === 'click') {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(650, now);
            osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
            
            gainNode.gain.setValueAtTime(0.12, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            
            osc.start(now);
            osc.stop(now + 0.08);
        } else if (type === 'hover') {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(900, now);
            
            gainNode.gain.setValueAtTime(0.015, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
            
            osc.start(now);
            osc.stop(now + 0.02);
        } else if (type === 'win') {
            // Uplifting arpeggiated retro major chord
            const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
            notes.forEach((freq, idx) => {
                const noteOsc = audioCtx.createOscillator();
                const noteGain = audioCtx.createGain();
                noteOsc.connect(noteGain);
                noteGain.connect(audioCtx.destination);

                noteOsc.type = 'triangle';
                noteOsc.frequency.setValueAtTime(freq, now + idx * 0.07);
                
                noteGain.gain.setValueAtTime(0.08, now + idx * 0.07);
                noteGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
                
                noteOsc.start(now + idx * 0.07);
                noteOsc.stop(now + idx * 0.07 + 0.3);
            });
        } else if (type === 'tie') {
            // Retro descending tone
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.setValueAtTime(146.83, now + 0.12);
            
            gainNode.gain.setValueAtTime(0.12, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            
            osc.start(now);
            osc.stop(now + 0.3);
        } else if (type === 'toggle') {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(350, now);
            osc.frequency.exponentialRampToValueAtTime(500, now + 0.05);
            
            gainNode.gain.setValueAtTime(0.05, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
            
            osc.start(now);
            osc.stop(now + 0.05);
        }
    } catch (e) {
        console.warn('Audio Context initialization/play failed:', e);
    }
}

// --- PARTICLE SYSTEMS ---
class ConfettiParticle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 8 + 4;
        this.color = color;
        this.speedX = Math.random() * 6 - 3;
        this.speedY = Math.random() * -10 - 4; // Upward speed
        this.gravity = 0.25;
        this.rotation = Math.random() * 360;
        this.rotationSpeed = Math.random() * 8 - 4;
        this.opacity = 1;
        this.fadeSpeed = Math.random() * 0.01 + 0.006;
    }

    update() {
        this.x += this.speedX;
        this.speedY += this.gravity;
        this.y += this.speedY;
        this.rotation += this.rotationSpeed;
        this.opacity -= this.fadeSpeed;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        ctx.restore();
    }
}

class AmbientParticle {
    constructor() {
        this.reset();
        // Start scattered vertically initially
        this.y = Math.random() * canvas.height;
    }

    reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + 10;
        this.size = Math.random() * 2 + 0.5;
        this.speedX = Math.random() * 0.2 - 0.1;
        this.speedY = Math.random() * -0.6 - 0.1; // slow drift upward
        this.opacity = Math.random() * 0.35 + 0.05;
        this.color = Math.random() > 0.5 ? '#00f3ff' : '#ff007f';
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.y < -10 || this.x < -10 || this.x > canvas.width + 10) {
            this.reset();
        }
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Initialize Canvas Dimensions & Tick Loop
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function initParticles() {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Create background ambient stars
    ambientParticles = [];
    for (let i = 0; i < 30; i++) {
        ambientParticles.push(new AmbientParticle());
    }

    // Single ticker loop
    function tick() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Update & Render Ambient
        ambientParticles.forEach(p => {
            p.update();
            p.draw();
        });

        // Update & Render Confetti
        for (let i = confettiParticles.length - 1; i >= 0; i--) {
            const p = confettiParticles[i];
            p.update();
            p.draw();
            if (p.opacity <= 0) {
                confettiParticles.splice(i, 1);
            }
        }

        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

function triggerConfetti(winner) {
    let colors = [];
    if (winner === 'X') {
        colors = ['#00f3ff', '#a200ff', '#ffffff', '#007fa3'];
    } else if (winner === 'O') {
        colors = ['#ff007f', '#a200ff', '#ffffff', '#800040'];
    } else {
        colors = ['#facc15', '#ffffff', '#f59e0b', '#78350f'];
    }

    const w = canvas.width;
    const h = canvas.height;

    // Burst from bottom corners
    for (let i = 0; i < 65; i++) {
        const p1 = new ConfettiParticle(40, h - 40, colors[Math.floor(Math.random() * colors.length)]);
        p1.speedX = Math.random() * 10 + 2;
        p1.speedY = Math.random() * -14 - 8;
        confettiParticles.push(p1);

        const p2 = new ConfettiParticle(w - 40, h - 40, colors[Math.floor(Math.random() * colors.length)]);
        p2.speedX = Math.random() * -10 - 2;
        p2.speedY = Math.random() * -14 - 8;
        confettiParticles.push(p2);
    }

    // Burst from center of board
    const rect = gameBoard.getBoundingClientRect();
    const boardCenterX = rect.left + rect.width / 2;
    const boardCenterY = rect.top + rect.height / 2;

    for (let i = 0; i < 40; i++) {
        const p3 = new ConfettiParticle(boardCenterX, boardCenterY, colors[Math.floor(Math.random() * colors.length)]);
        p3.speedX = Math.random() * 8 - 4;
        p3.speedY = Math.random() * -10 - 4;
        confettiParticles.push(p3);
    }
}

// --- GAME LOGIC ---

// LocalStorage functions
function loadScores() {
    const saved = localStorage.getItem('neon_tic_tac_toe_scores');
    if (saved) {
        try {
            scores = JSON.parse(saved);
            updateScoreboardUI(false); // don't animate initial load
        } catch (e) {
            console.error('Failed to parse saved scores:', e);
        }
    }
}

function saveScores() {
    localStorage.setItem('neon_tic_tac_toe_scores', JSON.stringify(scores));
}

function updateScoreboardUI(bump = true) {
    scoreX.textContent = scores.X;
    scoreO.textContent = scores.O;
    scoreTies.textContent = scores.Ties;

    if (bump) {
        // Find which values changed and play bump anim
        scoreX.classList.remove('bump');
        scoreO.classList.remove('bump');
        scoreTies.classList.remove('bump');

        // simple trick: trigger reflow then re-add
        void scoreX.offsetWidth;

        if (currentPlayer === 'X') {
            scoreX.classList.add('bump');
        } else if (currentPlayer === 'O') {
            scoreO.classList.add('bump');
        } else {
            scoreTies.classList.add('bump');
        }
    }
}

function updateTurnIndicator() {
    if (!gameActive) return;

    if (currentPlayer === 'X') {
        scoreCardX.classList.add('active');
        scoreCardO.classList.remove('active');
        statusText.textContent = "Player X's Turn";
        statusBanner.className = 'status-banner';
    } else {
        scoreCardX.classList.remove('active');
        scoreCardO.classList.add('active');
        if (gameMode === 'ai') {
            statusText.textContent = "Neural Link Thinking...";
        } else {
            statusText.textContent = "Player O's Turn";
        }
        statusBanner.className = 'status-banner';
    }

    // Refresh hover preview markers on cells
    cells.forEach(cell => {
        cell.classList.remove('preview-x', 'preview-o');
        if (cell.innerHTML === '' && gameActive) {
            if (currentPlayer === 'X') {
                cell.classList.add('preview-x');
            } else if (currentPlayer === 'O' && gameMode === 'pvp') {
                cell.classList.add('preview-o');
            }
        }
    });
}

function handleCellClick(e) {
    const clickedCell = e.target;
    const clickedCellIndex = parseInt(clickedCell.getAttribute('data-index'));

    if (board[clickedCellIndex] !== '' || !gameActive) return;
    
    // Prevent clicking O's turn in AI mode
    if (gameMode === 'ai' && currentPlayer === 'O') return;

    makeMove(clickedCellIndex);
}

function makeMove(index) {
    board[index] = currentPlayer;
    
    // Play Click Synth Audio
    playSound('click');

    const cell = cells[index];
    cell.classList.remove('preview-x', 'preview-o');
    
    // Render modern animated SVGs
    if (currentPlayer === 'X') {
        cell.innerHTML = `
            <svg class="symbol symbol-x" viewBox="0 0 100 100" aria-hidden="true">
                <path d="M 25,25 L 75,75" />
                <path d="M 75,25 L 25,75" />
            </svg>
        `;
        cell.setAttribute('aria-label', `Cell ${index + 1}, Mark X`);
    } else {
        cell.innerHTML = `
            <svg class="symbol symbol-o" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="28" />
            </svg>
        `;
        cell.setAttribute('aria-label', `Cell ${index + 1}, Mark O`);
    }

    checkResult();
}

function checkResult() {
    let roundWon = false;
    let winCombo = null;

    for (let i = 0; i < WINNING_COMBINATIONS.length; i++) {
        const winCondition = WINNING_COMBINATIONS[i];
        let a = board[winCondition[0]];
        let b = board[winCondition[1]];
        let c = board[winCondition[2]];
        
        if (a === '' || b === '' || c === '') {
            continue;
        }
        if (a === b && b === c) {
            roundWon = true;
            winCombo = winCondition;
            break;
        }
    }

    if (roundWon) {
        gameActive = false;
        
        // Dynamic Glow winning cells
        winCombo.forEach(idx => {
            cells[idx].classList.add(currentPlayer === 'X' ? 'win-cell-x' : 'win-cell-o');
        });

        // Draw and animate Winning SVG Line
        const key = winCombo.join(',');
        const coords = WINNING_LINE_COORDS[key];
        if (coords) {
            winningLine.setAttribute('x1', coords.x1);
            winningLine.setAttribute('y1', coords.y1);
            winningLine.setAttribute('x2', coords.x2);
            winningLine.setAttribute('y2', coords.y2);
            winningLine.className = currentPlayer === 'X' ? 'x-win' : 'o-win';
            winningLine.style.display = 'block';
        }

        // Play victory synthesizer sound
        playSound('win');

        // Spray particles
        triggerConfetti(currentPlayer);

        // Update score
        scores[currentPlayer]++;
        saveScores();
        updateScoreboardUI(true);

        // Update UI Text Banner
        statusText.textContent = `${currentPlayer === 'X' ? 'Player X' : (gameMode === 'ai' ? 'Neural Link' : 'Player O')} Dominates!`;
        statusBanner.className = `status-banner win-${currentPlayer.toLowerCase()}`;
        
        // Remove turn active markers
        scoreCardX.classList.remove('active');
        scoreCardO.classList.remove('active');
        return;
    }

    // Check for draw/tie
    const roundDraw = !board.includes('');
    if (roundDraw) {
        gameActive = false;
        
        playSound('tie');
        triggerConfetti('tie');

        scores.Ties++;
        saveScores();
        updateScoreboardUI(true);

        statusText.textContent = "Quantum Tie!";
        statusBanner.className = 'status-banner tie';
        
        scoreCardX.classList.remove('active');
        scoreCardO.classList.remove('active');
        return;
    }

    // Toggle turn
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateTurnIndicator();

    // Trigger AI move if enabled
    if (gameMode === 'ai' && currentPlayer === 'O') {
        triggerAIMove();
    }
}

// --- MINIMAX AI ALGORITHM ---
function getEmptyIndices(tempBoard) {
    const indices = [];
    for (let i = 0; i < 9; i++) {
        if (tempBoard[i] === '') indices.push(i);
    }
    return indices;
}

function checkBoardWin(tempBoard, player) {
    return WINNING_COMBINATIONS.some(combo => {
        return combo.every(idx => tempBoard[idx] === player);
    });
}

function checkBoardTie(tempBoard) {
    return tempBoard.every(cell => cell !== '');
}

function minimax(tempBoard, depth, isMaximizing) {
    // Score terminal states (AI is O, Player is X)
    if (checkBoardWin(tempBoard, 'O')) return 10 - depth;
    if (checkBoardWin(tempBoard, 'X')) return depth - 10;
    if (checkBoardTie(tempBoard)) return 0;

    if (isMaximizing) {
        let bestScore = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (tempBoard[i] === '') {
                tempBoard[i] = 'O';
                let score = minimax(tempBoard, depth + 1, false);
                tempBoard[i] = '';
                bestScore = Math.max(score, bestScore);
            }
        }
        return bestScore;
    } else {
        let bestScore = Infinity;
        for (let i = 0; i < 9; i++) {
            if (tempBoard[i] === '') {
                tempBoard[i] = 'X';
                let score = minimax(tempBoard, depth + 1, true);
                tempBoard[i] = '';
                bestScore = Math.min(score, bestScore);
            }
        }
        return bestScore;
    }
}

function getBestMove() {
    let bestScore = -Infinity;
    let bestMove = -1;
    
    for (let i = 0; i < 9; i++) {
        if (board[i] === '') {
            board[i] = 'O';
            let score = minimax(board, 0, false);
            board[i] = '';
            if (score > bestScore) {
                bestScore = score;
                bestMove = i;
            }
        }
    }
    return bestMove;
}

function getAIMove() {
    const emptyIndices = getEmptyIndices(board);
    if (emptyIndices.length === 0) return -1;

    const roll = Math.random();

    if (aiDifficulty === 'easy') {
        // 80% Random choice, 20% Minimax choice
        if (roll < 0.8) {
            return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        }
    } else if (aiDifficulty === 'medium') {
        // 45% Random choice, 55% Minimax choice
        if (roll < 0.45) {
            return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        }
    }

    // Otherwise standard unbeatable minimax
    return getBestMove();
}

function triggerAIMove() {
    // Disable user clicks during thinking delay
    gameBoard.style.pointerEvents = 'none';

    // Highlight scorecard O turn
    scoreCardO.classList.add('active');

    // Simulate "thinking" delay for visual pacing
    setTimeout(() => {
        if (!gameActive) {
            gameBoard.style.pointerEvents = 'auto';
            return;
        }

        const move = getAIMove();
        if (move !== -1) {
            makeMove(move);
        }

        // Restore clicks
        gameBoard.style.pointerEvents = 'auto';
    }, Math.random() * 400 + 400); // 400ms - 800ms natural delay
}

// --- CONFIG PANEL EVENT LISTENERS ---

function updateModeUI() {
    if (gameMode === 'ai') {
        playerOLabel.textContent = 'NEURAL LINK';
        playerOTurnIndicator.textContent = 'AI THINKING';
        difficultyGroup.style.display = 'flex';
    } else {
        playerOLabel.textContent = 'PLAYER O';
        playerOTurnIndicator.textContent = "O's TURN";
        difficultyGroup.style.display = 'none';
    }
}

modeSelect.addEventListener('change', (e) => {
    gameMode = e.target.value;
    updateModeUI();
    playSound('toggle');
    resetBoard();
});

difficultySelect.addEventListener('change', (e) => {
    aiDifficulty = e.target.value;
    playSound('toggle');
    resetBoard();
});

soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) {
        soundOnIcon.style.display = 'block';
        soundOffIcon.style.display = 'none';
        playSound('toggle');
    } else {
        soundOnIcon.style.display = 'none';
        soundOffIcon.style.display = 'block';
    }
});

// Sound feedback for hovering settings
const controls = [modeSelect, difficultySelect, soundToggle, resetBoardBtn, resetGameBtn];
controls.forEach(control => {
    control.addEventListener('mouseenter', () => {
        playSound('hover');
    });
});

cells.forEach(cell => {
    cell.addEventListener('mouseenter', () => {
        if (cell.innerHTML === '' && gameActive) {
            // Prevent hover clicks sound during thinking AI phase
            if (!(gameMode === 'ai' && currentPlayer === 'O')) {
                playSound('hover');
            }
        }
    });
});

// --- BOARD RESET CONTROLS ---

function resetBoard() {
    board = ['', '', '', '', '', '', '', '', ''];
    gameActive = true;
    currentPlayer = 'X';
    
    // Clear elements
    cells.forEach(cell => {
        cell.innerHTML = '';
        cell.className = 'cell';
        cell.setAttribute('aria-label', `Cell ${parseInt(cell.getAttribute('data-index')) + 1}, Empty`);
    });

    // Reset winning line attributes
    winningLine.style.display = 'none';
    winningLine.className = '';
    winningLine.removeAttribute('x1');
    winningLine.removeAttribute('y1');
    winningLine.removeAttribute('x2');
    winningLine.removeAttribute('y2');

    // Update Indicators
    updateTurnIndicator();
}

function resetGame() {
    playSound('toggle');
    scores = { X: 0, O: 0, Ties: 0 };
    saveScores();
    updateScoreboardUI(false);
    resetBoard();
}

resetBoardBtn.addEventListener('click', () => {
    playSound('toggle');
    resetBoard();
});

resetGameBtn.addEventListener('click', resetGame);

// --- INITIALIZATION ---
function init() {
    loadScores();
    updateModeUI();
    updateTurnIndicator();
    initParticles();
    
    cells.forEach(cell => {
        cell.addEventListener('click', handleCellClick);
    });
}

// Kickoff
document.addEventListener('DOMContentLoaded', init);
// Backup launch if DOM already parsed
if (document.readyState === 'interactive' || document.readyState === 'complete') {
    init();
}
