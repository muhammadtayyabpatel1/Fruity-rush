class FruitRushGame {
    constructor() {
        this.gameArea = document.querySelector('.game-area');
        this.basket = document.getElementById('basket');
        this.scoreElement = document.getElementById('score');
        this.livesElement = document.getElementById('lives');
        this.levelElement = document.getElementById('level');
        this.gameOverScreen = document.getElementById('gameOver');
        this.finalScoreElement = document.getElementById('finalScore');
        
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameSpeed = 2;
        this.isPlaying = false;
        this.gameLoop = null;
        this.fruits = [];
        
        this.fruitTypes = [
            { emoji: '🍎', points: 10, probability: 0.3 },
            { emoji: '🍌', points: 15, probability: 0.25 },
            { emoji: '🍒', points: 20, probability: 0.2 },
            { emoji: '🍋', points: 25, probability: 0.15 },
            { emoji: '💣', points: -1, probability: 0.1 }
        ];
        
        this.basketPosition = (this.gameArea.offsetWidth - this.basket.offsetWidth) / 2;
        this.basket.style.left = this.basketPosition + 'px';
        
        this.initializeEventListeners();
        this.setupKeyboardControls();
    }

    initializeEventListeners() {
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('pauseBtn').addEventListener('click', () => this.pauseGame());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetGame());
        document.getElementById('restartBtn').addEventListener('click', () => this.restartGame());
    }

    setupKeyboardControls() {
        document.addEventListener('keydown', (e) => {
            if (!this.isPlaying) return;
            
            const basketWidth = this.basket.offsetWidth;
            const gameWidth = this.gameArea.offsetWidth;
            
            switch(e.key) {
                case 'ArrowLeft':
                    this.basketPosition = Math.max(0, this.basketPosition - 20);
                    break;
                case 'ArrowRight':
                    this.basketPosition = Math.min(gameWidth - basketWidth, this.basketPosition + 20);
                    break;
            }
            
            this.basket.style.left = this.basketPosition + 'px';
        });
    }

    startGame() {
        if (this.isPlaying) return;
        
        this.isPlaying = true;
        this.gameOverScreen.classList.add('hidden');
        this.gameLoop = setInterval(() => this.update(), 16); // ~60fps
        this.fruitSpawnLoop = setInterval(() => this.spawnFruit(), 1000 - (this.level * 100));
    }

    pauseGame() {
        if (!this.isPlaying) return;
        
        this.isPlaying = false;
        clearInterval(this.gameLoop);
        clearInterval(this.fruitSpawnLoop);
    }

    resetGame() {
        this.pauseGame();
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameSpeed = 2;
        this.updateUI();
        
        // Remove all fruits
        this.fruits.forEach(fruit => fruit.element.remove());
        this.fruits = [];
        
        this.gameOverScreen.classList.add('hidden');
    }

    restartGame() {
        this.resetGame();
        this.startGame();
    }

    spawnFruit() {
        if (!this.isPlaying) return;

        const randomFruit = this.getRandomFruit();
        const fruit = document.createElement('div');
        fruit.className = randomFruit.emoji === '💣' ? 'bomb' : 'fruit';
        if (randomFruit.emoji !== '💣') {
            fruit.classList.add(randomFruit.emoji === '🍎' ? 'apple' : 
                              randomFruit.emoji === '🍌' ? 'banana' :
                              randomFruit.emoji === '🍒' ? 'cherry' : 'lemon');
        }
        fruit.textContent = randomFruit.emoji;
        fruit.dataset.points = randomFruit.points;
        
        const x = Math.random() * (this.gameArea.offsetWidth - 50);
        fruit.style.left = x + 'px';
        fruit.style.top = '-50px';
        fruit.style.animationDuration = (3000 - (this.level * 200)) + 'ms';
        
        this.gameArea.appendChild(fruit);
        this.fruits.push({
            element: fruit,
            x: x,
            y: -50,
            speed: this.gameSpeed + Math.random(),
            points: randomFruit.points,
            emoji: randomFruit.emoji
        });
    }

    getRandomFruit() {
        const rand = Math.random();
        let cumulativeProbability = 0;
        
        for (const fruit of this.fruitTypes) {
            cumulativeProbability += fruit.probability;
            if (rand <= cumulativeProbability) {
                return fruit;
            }
        }
        
        return this.fruitTypes[0];
    }

    update() {
        if (!this.isPlaying) return;

        this.updateFruits();
        this.checkCollisions();
    }

    updateFruits() {
        for (let i = this.fruits.length - 1; i >= 0; i--) {
            const fruit = this.fruits[i];
            fruit.y += fruit.speed;
            fruit.element.style.top = fruit.y + 'px';

            // Remove fruits that fall off screen
            if (fruit.y > this.gameArea.offsetHeight) {
                fruit.element.remove();
                this.fruits.splice(i, 1);
                
                if (fruit.emoji !== '💣') {
                    this.loseLife();
                }
            }
        }
    }

    checkCollisions() {
        const basketRect = {
            left: this.basketPosition,
            right: this.basketPosition + this.basket.offsetWidth,
            top: this.gameArea.offsetHeight - this.basket.offsetHeight - 20,
            bottom: this.gameArea.offsetHeight
        };

        for (let i = this.fruits.length - 1; i >= 0; i--) {
            const fruit = this.fruits[i];
            const fruitRect = fruit.element.getBoundingClientRect();
            const gameAreaRect = this.gameArea.getBoundingClientRect();

            const relativeFruitRect = {
                left: fruitRect.left - gameAreaRect.left,
                right: fruitRect.right - gameAreaRect.left,
                top: fruitRect.top - gameAreaRect.top,
                bottom: fruitRect.bottom - gameAreaRect.top
            };

            if (this.isColliding(basketRect, relativeFruitRect)) {
                this.handleCatch(fruit, i);
            }
        }
    }

    isColliding(rect1, rect2) {
        return rect1.left < rect2.right &&
               rect1.right > rect2.left &&
               rect1.top < rect2.bottom &&
               rect1.bottom > rect2.top;
    }

    handleCatch(fruit, index) {
        if (fruit.emoji === '💣') {
            this.loseLife();
            this.createParticles(fruit.element, '#ff4444');
        } else {
            this.score += fruit.points;
            this.createParticles(fruit.element, '#4CAF50');
            
            // Level up every 100 points
            if (this.score >= this.level * 100) {
                this.levelUp();
            }
        }

        fruit.element.remove();
        this.fruits.splice(index, 1);
        this.updateUI();
    }

    createParticles(element, color) {
        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.background = color;
            particle.style.left = element.offsetLeft + 25 + 'px';
            particle.style.top = element.offsetTop + 25 + 'px';
            
            const angle = Math.random() * Math.PI * 2;
            const distance = 50 + Math.random() * 50;
            particle.style.setProperty('--tx', Math.cos(angle) * distance + 'px');
            particle.style.setProperty('--ty', Math.sin(angle) * distance + 'px');
            
            this.gameArea.appendChild(particle);
            setTimeout(() => particle.remove(), 1000);
        }
    }

    loseLife() {
        this.lives--;
        if (this.lives <= 0) {
            this.gameOver();
        }
        this.updateUI();
    }

    levelUp() {
        this.level++;
        this.gameSpeed += 0.5;
        
        // Clear existing spawn interval and set new faster one
        clearInterval(this.fruitSpawnLoop);
        this.fruitSpawnLoop = setInterval(() => this.spawnFruit(), Math.max(200, 1000 - (this.level * 100)));
    }

    gameOver() {
        this.isPlaying = false;
        clearInterval(this.gameLoop);
        clearInterval(this.fruitSpawnLoop);
        
        this.finalScoreElement.textContent = this.score;
        this.gameOverScreen.classList.remove('hidden');
    }

    updateUI() {
        this.scoreElement.textContent = this.score;
        this.livesElement.textContent = this.lives;
        this.levelElement.textContent = this.level;
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new FruitRushGame();
});
