
let isMale = true; // Variable para determinar el género del jugador
class Pacman extends Phaser.Scene {
    constructor() {
        super({ key: 'Pacman' });
    }
    // Inicialización de variables
    init() {
        this.Pacman = null;
        this.direction = "null";
        this.previousDirection = "left";
        this.blockSize = 60;
        this.board = [];
        this.speed = 240;
        this.currentDirection = 'stop';     // La dirección en la que se mueve ahora mismo
        this.queuedDirection = 'stop';      // La próxima dirección que quieres tomar
        this.monsterSpeed = this.speed * 0.7;
        this.intersections = [];
        this.nextIntersection = null;
        this.oldNextIntersection = null;
        this.gameMode = 'scatter'; // Empezamos en modo dispersión
        this.modeTimer = null;   // Un temporizador para cambiar de modo
        this.gameState = 'ready'; // Estados posibles: 'ready', 'playing', 'paused'
        this.readyText = null;
        this.isMovingUp = false;
        this.isMovingDown = false;
        this.isMovingLeft = false;
        this.isMovingRight = false;

        this.PINKY_SCATTER_TARGET = { x: 432, y: 80 };
        this.BLINKY_SCATTER_TARGET = { x: 32, y: 80 };
        this.INKY_SCATTER_TARGET = { x: 432, y: 528 };
        this.CLYDE_SCATTER_TARGET = { x: 32, y: 528 };
        this.livesIcons = null;
        this.lives = 3;
        this.isPacmanAlive = true;
        this.hasRespawned = false;
        this.isPaused = false;
        this.pauseText = null;

        this.remainingDots = 0; // Para contar los diamantes restantes

        // estrellas
        this.stars = null;               // Grupo para las estrellas
        this.starPoints = 200;           // Puntos que da cada estrella

        // cerraduras

        //IA
        this.monsterEntryDelay = 4000;
        // Renombraremos la variable de Y para que sea más claro y añadimos la de X
        this.ghostExitX = this.physics.world.bounds.width * 0.5; // El centro exacto del mapa
        this.ghostExitY = this.physics.world.bounds.height * 0.41;

        // score
        this.score = 0;
        this.scoreText = null;

        // Definimos los puntos que da cada cosa
        this.dotPoints = 10;
        this.powerPillPoints = 50;
        this.monsterPoints = 200;

        // locks
        this.lockPoints = 500; // Puntos que da cada cerradura
        // ... al final de tus otras variables
        this.locks = null;
        this.tips = [
            // "Consejo 1: ¡No te acorralen en las esquinas!",
            "Consejo 2: Cada fantasma tiene una personalidad. ¡Aprende sus patrones!",
            "Consejo 3: Usa los túneles laterales para escapar rápidamente."
        ];
        this.currentTipIndex = 0;
        // ... al final de tus otras variables
        this.isModalOpen = false;
    }

    //Precarga
    preload() {
        // Carga del mapa
        this.load.image("pacman tileset", "assets/images/tileset2.png");
        this.load.tilemapTiledJSON("map", "aldeas-map.json");
        //carga del jugador
        if (isMale) {
            this.load.spritesheet("pacman", "assets/images/player/male2.png", {
                frameWidth: 60,
                frameHeight: 60,
            });
        }
        else {
            this.load.spritesheet("pacman", "assets/images/player/female2.png", {
                frameWidth: 60,
                frameHeight: 60,
            });
        }
        // cargar de objetos
        //0:stars, 1:diamond, 2:lock
        this.load.spritesheet("objetos", "assets/images/objets/premios-c.png", {
            frameWidth: 60,
            frameHeight: 60,
        });
        // cargar de emociones
        //0-1:mostrito amarillo, 2-3:mostrito , 4-5:mostrito rojo , 6-7:mostrito verde
        this.load.spritesheet("monsters", "assets/images/emotions/mostritos-caminando-c.png", {
            frameWidth: 60,
            frameHeight: 60,
        });
    }

    // Creación de objetos
    create() {
        // Creación del mapa
        this.map = this.make.tilemap({ key: "map" });
        const tileset = this.map.addTilesetImage("pacman tileset");
        this.collisionLayer = this.map.createLayer("Tile Layer 1", [tileset]);
        this.collisionLayer.setCollisionByExclusion(-1, true);
        // Creación del jugador
        const { width, height } = this.physics.world.bounds;
        this.pacman = this.physics.add.sprite(width * 0.5, height * 0.785, "pacman");
        // --- AÑADE ESTAS DOS LÍNEAS ---
        this.pacmanStartX = this.pacman.x;
        this.pacmanStartY = this.pacman.y;
        this.pacman.setCollideWorldBounds(true);
        this.physics.add.collider(this.pacman, this.collisionLayer);
        this.pacman.setScale(0.80); // Ajusta su tamaño.
        //-- Animaciones
        this.createPlayerAnimations(); //lógica de animaciones de jugador
        this.createMonsterAnimations();
        this.createScoreText(); // 
        this.createStars(); // 
        this.createLocks(); // 
        // Habilitar la captura de las teclas de flecha.
        this.cursors = this.input.keyboard.createCursorKeys();
        this.setupMobileControls(); // Tu lógica de D-pad

        // --Mapa y poblado
        this.diamonds = this.physics.add.group();
        this.populateBoardAndTrackEmptyTiles(this.collisionLayer);
        // Creación de animaciones de los mostritos
        // ¡NUEVO! Inicia los modos de juego (chase/scatter)
        this.initializeMosnters(this.collisionLayer);
        this.createLifeIcons();
        this.yellowMonster.play('yellow_walk');
        this.pinkMonster.play('pink_walk');
        this.redMonster.play('red_walk');
        this.greenMonster.play('green_walk');
        this.pacman.setDepth(10);

        // this.startMonstersEntries();
        // Al final de tu función create()
        // this.startGameModes();
        this.physics.add.overlap(this.pacman, this.stars, this.eatStar, null, this);
        this.physics.add.overlap(this.pacman, this.locks, this.eatLock, null, this);

        this.physics.pause(); // Empezamos con la física pausada
        this.showReadyText();
    }

    // ??METODOS
    createPlayerAnimations() {
        this.anims.create({ key: 'arriba', frames: this.anims.generateFrameNumbers('pacman', { start: 0, end: 1 }), frameRate: 8, repeat: -1 });
        this.anims.create({ key: 'abajo', frames: this.anims.generateFrameNumbers('pacman', { start: 2, end: 3 }), frameRate: 8, repeat: -1 });
        this.anims.create({ key: 'izquierda', frames: this.anims.generateFrameNumbers('pacman', { start: 4, end: 5 }), frameRate: 8, repeat: -1 });
        this.anims.create({ key: 'derecha', frames: this.anims.generateFrameNumbers('pacman', { start: 6, end: 7 }), frameRate: 8, repeat: -1 });
    }

    // Agrega esta nueva función a tu clase
    showReadyText() {
        // Si ya existe un texto, lo borramos primero
        if (this.readyText) this.readyText.destroy();

        const x = this.physics.world.bounds.width * 0.5;
        const y = this.physics.world.bounds.height * 0.2 + 80; // Un poco debajo del centro
        const style = { font: 'bold 58px Arial', fill: '#97d49fff' };

        this.readyText = this.add.text(x, y, '¡listo!', style).setOrigin(0.5);
        this.readyText.setDepth(10);

    }
    // Agrega esta nueva función a tu clase
    findBestPathToTarget(monster, target) {
        let bestDirection = null;
        let minDistance = Infinity;

        // Itera sobre las 4 direcciones para encontrar el mejor camino
        ['arriba', 'abajo', 'izquierda', 'derecha'].forEach(dir => {
            // 1. Revisa si la dirección es válida (no es una pared)
            const nextTile = this.collisionLayer.getTileAtWorldXY(
                monster.x + (dir === 'derecha' ? this.blockSize : (dir === 'izquierda' ? -this.blockSize : 0)),
                monster.y + (dir === 'abajo' ? this.blockSize : (dir === 'arriba' ? -this.blockSize : 0))
            );

            if (nextTile === null || !nextTile.collides) {
                // 2. Si es válida, calcula la distancia desde ese punto al objetivo
                const nextX = monster.x + (dir === 'derecha' ? this.blockSize : (dir === 'izquierda' ? -this.blockSize : 0));
                const nextY = monster.y + (dir === 'abajo' ? this.blockSize : (dir === 'arriba' ? -this.blockSize : 0));
                const distance = this.getDistance({ x: nextX, y: nextY }, target);

                // 3. Si esta es la distancia más corta que hemos encontrado, la guardamos
                if (distance < minDistance) {
                    minDistance = distance;
                    bestDirection = dir;
                }
            }
        });

        return bestDirection;
    }

    // Agrega esta nueva función a tu clase
    createScoreText() {
        const { width, height } = this.physics.world.bounds;
        // Definimos la posición y el estilo del texto
        const x = width * 0.95; // En el borde derecho
        const y = height * 0.015;                                  // A la misma altura que las vidas
        const style = {
            font: 'bolder 32px Arial',
            fill: '#ffffff' // Color blanco
        };

        // Creamos el objeto de texto
        this.scoreText = this.add.text(x, y, `Score: ${this.score}`, style);

        // Anclamos el texto a la derecha para que crezca hacia la izquierda
        this.scoreText.setOrigin(1, 0);
    }

    // Reemplaza tu función createStars completa con esta
    createStars() {
        const { width, height } = this.physics.world.bounds;
        // Creamos un grupo físico para las estrellas
        this.stars = this.physics.add.group();


        // --- POSICIONES FIJAS PARA LAS 3 ESTRELLAS ---
        // Puedes cambiar estas coordenadas a las que prefieras.
        // Están calculadas para centrarse en una casilla (suponiendo un tamaño de 60x60).
        const starPositions = [
            { x: width * 0.087, y: height * 0.34 }, // Esquina superior izquierda
            { x: width * 0.794, y: height * 0.53 }, // Esquina superior derecha
            { x: width * 0.087, y: height * 0.9 }  // Cerca del centro inferior
        ];

        // Creamos una estrella en cada una de las posiciones definidas
        starPositions.forEach(pos => {
            this.stars.create(pos.x, pos.y, 'objetos', 0);
            this.stars.setDepth(10);
        });
    }

    createLocks() {
        const { width, height } = this.physics.world.bounds;
        // Creamos un grupo físico para las estrellas
        this.locks = this.physics.add.group();


        // --- POSICIONES FIJAS PARA LAS 3 cerraduras ---
        // Puedes cambiar estas coordenadas a las que prefieras.
        // Están calculadas para centrarse en una casilla (suponiendo un tamaño de 60x60).
        const starPositions = [
            { x: width * 0.2, y: height * 0.225 }, // Esquina superior izquierda
            { x: width * 0.91, y: height * 0.16 }, // Esquina superior derecha
            { x: width * 0.735, y: height * 0.77 }  // Cerca del centro inferior
        ];

        // Creamos una cerradura en cada una de las posiciones definidas
        starPositions.forEach(pos => {
            this.locks.create(pos.x, pos.y, 'objetos', 2);
            this.locks.setDepth(10);
        });
    }
    // Agrega esta nueva función a tu clase
    addScore(points) {
        // Suma los puntos al total
        this.score += points;
        // Actualiza el objeto de texto para mostrar el nuevo puntaje
        this.scoreText.setText(`Score: ${this.score}`);
    }
    // Agrega esta nueva función a tu clase
    // Reemplaza tu función pacmanCaught con esta versión final
    pacmanCaught(pacman, monster) {
        // Si Pacman ya fue atrapado en este turno, no hagas nada más.
        if (!this.isPacmanAlive) {
            return;
        }

        // Marcamos a Pacman como "no vivo" para que no pueda ser atrapado de nuevo.
        this.isPacmanAlive = false;

        // --- LA PAUSA VISUAL ---
        // 1. Pausamos TODO el motor de físicas. Monstruos y jugador se congelan.
        this.physics.pause();

        // 2. Quitamos una vida y actualizamos los íconos.
        this.lives--;
        this.updateLifeIcons();

        // 3. Reproducimos una animación de muerte para Pac-Man.
        // Si no tienes una, puedes crearla o simplemente hacer invisible al personaje.
        // this.pacman.anims.play('muerte'); 
        this.pacman.setVisible(false); // Alternativa si no hay animación

        // 4. Creamos un temporizador para reiniciar la ronda después de 2 segundos.
        this.time.delayedCall(2000, () => {
            this.resetRound();
        });
    }
    // Agrega esta nueva función a tu clase
    updateLifeIcons() {
        // Revisa todos los íconos de vida
        this.livesIcons.children.each((lifeIcon, index) => {
            // Oculta el ícono si su índice es mayor o igual al número de vidas restantes
            // Por ej: si quedan 2 vidas, oculta el ícono 2 (el tercero).
            if (index >= this.lives) {
                lifeIcon.setVisible(false);
            }
        });
    }
    // Agrega esta nueva función a tu clase Pacman
    createLifeIcons() {
        const { width, height } = this.physics.world.bounds;
        // Creamos un grupo para gestionar los íconos de las vidas
        this.livesIcons = this.add.group();

        // Definimos la posición inicial y el espaciado
        const startX = width * 0.06;
        const startY = height * 0.034; // Un poco más abajo del borde superior
        const spacing = 40;

        // Dibujamos los íconos de vida basándonos en la variable this.lives
        for (let i = 0; i < this.lives; i++) {
            const lifeIcon = this.livesIcons.create(
                startX + (i * spacing),
                startY,
                'pacman',
                7
            );
            lifeIcon.setScale(0.6);
        }
    }
    createMonsterAnimations() {
        // Animación para el fantasma amarillo (frames 0 y 1)
        this.anims.create({
            key: 'yellow_walk',
            frames: this.anims.generateFrameNumbers('monsters', { start: 0, end: 1 }),
            frameRate: 6,
            repeat: -1
        });

        // Animación para el fantasma rosa/naranja (frames 2 y 3)
        this.anims.create({
            key: 'pink_walk',
            frames: this.anims.generateFrameNumbers('monsters', { start: 2, end: 3 }),
            frameRate: 6,
            repeat: -1
        });

        // Animación para el fantasma rojo (frames 4 y 5)
        this.anims.create({
            key: 'red_walk',
            frames: this.anims.generateFrameNumbers('monsters', { start: 4, end: 5 }),
            frameRate: 6,
            repeat: -1
        });

        // Animación para el fantasma verde (frames 6 y 7)
        this.anims.create({
            key: 'green_walk',
            frames: this.anims.generateFrameNumbers('monsters', { start: 6, end: 7 }),
            frameRate: 6,
            repeat: -1
        });
    }
    setupMobileControls() {
        const btnUp = document.getElementById('btn-up');
        const btnDown = document.getElementById('btn-down');
        const btnLeft = document.getElementById('btn-left');
        const btnRight = document.getElementById('btn-right');
        if (!btnUp) return; // Si no hay botones, no hagas nada

        const handlePointerDown = (direction) => {
            if (direction === 'up') this.isMovingUp = true;
            if (direction === 'down') this.isMovingDown = true;
            if (direction === 'left') this.isMovingLeft = true;
            if (direction === 'right') this.isMovingRight = true;
        };
        const handlePointerUp = () => {
            this.isMovingUp = false; this.isMovingDown = false; this.isMovingLeft = false; this.isMovingRight = false;
        };

        btnUp.addEventListener('mousedown', () => handlePointerDown('up'));
        btnDown.addEventListener('mousedown', () => handlePointerDown('down'));
        btnLeft.addEventListener('mousedown', () => handlePointerDown('left'));
        btnRight.addEventListener('mousedown', () => handlePointerDown('right'));
        btnUp.addEventListener('touchstart', () => handlePointerDown('up'));
        btnDown.addEventListener('touchstart', () => handlePointerDown('down'));
        btnLeft.addEventListener('touchstart', () => handlePointerDown('left'));
        btnRight.addEventListener('touchstart', () => handlePointerDown('right'));

        document.addEventListener('mouseup', handlePointerUp);
        document.addEventListener('touchend', handlePointerUp);
    }
    // Método para llenar el tablero y rastrear los espacios vacíos
    populateBoardAndTrackEmptyTiles(layer) {
        // Recorre todas las capas del mapa
        const tiles = layer.getTilesWithin(0, 0, layer.width, layer.height);
        tiles.forEach(tile => {
            // Verifica si el tile está vacío (no es colisionable)
            if (!tile.collides) {
                // Crea un objeto vacío en el tablero
                this.board.push({ x: tile.x, y: tile.y });
                // Añade un punto en esa posición
                //tomar los diamantes del object
                const dot = this.diamonds.create(tile.getCenterX(), tile.getCenterY(), 'objetos', 1);
                dot.setOrigin(0.5, 0.5);
                // para acumular los puntos
                this.remainingDots++;
            }
        });
        // Configura la colisión entre el jugador y los puntos
        this.physics.add.overlap(this.pacman, this.diamonds, this.eatDiamond, null, this);
    }
    //??=====LOGICA PARA INICIALIZAR UNA EMOCIÓN========
    // Método para inicializar una emoción
    initializeMosnters(layer) {
        const { width, height } = this.physics.world.bounds;
        const centerX = width * 0.5;
        const centerY = height * 0.5;
        this.yellowMonster = this.initializeMonster(centerX - 50, centerY, 0, layer);
        this.pinkMonster = this.initializeMonster(centerX - 20, centerY, 2, layer);
        this.redMonster = this.initializeMonster(centerX + 20, centerY, 4, layer);
        this.greenMonster = this.initializeMonster(centerX + 50, centerY, 6, layer);

        this.monsters = [this.yellowMonster, this.pinkMonster, this.redMonster, this.greenMonster];
        // this.physics.add.overlap(this.pacman, this.monsters, this.handlePacmanMonsterCollision, null, this);
        this.physics.add.overlap(this.pacman, this.monsters, this.pacmanCaught, null, this);

        this.startMonstersEntries();
    }

    initializeMonster(x, y, monsterFrame, layer) {
        // const monster = this.physics.add.sprite(x, y, 'monsters', monsterFrame);
        // monster.setCollideWorldBounds(true);
        // this.physics.add.collider(monster, layer);
        // monster.originalFrame = monsterFrame; // Guardamos el frame original
        // monster.direction = 'up'; // Empezarán moviéndose hacia arriba para salir
        // monster.enteredMaze = false;
        // monster.setScale(0.8);
        // return monster;
        const monster = this.physics.add.sprite(x, y, 'monsters', monsterFrame);
        // --- AÑADE ESTAS DOS LÍNEAS ---
        monster.startX = x; // Guardamos su X inicial
        monster.startY = y; // Guardamos su Y inicial
        monster.setCollideWorldBounds(true);
        this.physics.add.collider(monster, layer);
        monster.originalFrame = monsterFrame;
        monster.direction = 'up';

        // --- LÍNEAS NUEVAS ---
        // Cada monstruo empieza "en la caja" y sabe a qué altura debe llegar para salir.
        monster.state = 'in_box';
        monster.exitYPosition = y - 80; // La posición a la que debe llegar para salir

        monster.setScale(0.8);
        return monster;
    }

    startMonstersEntries() {
        // this.monsters.forEach((monster, index) => {
        //     if (monster.entryTimer) clearTimeout(monster.entryTimer);
        //     monster.entryTimer = setTimeout(() => {

        //     }, this.entryDelay * index);
        // });
        this.monsters.forEach((monster, index) => {
            // Si ya hay un timer, lo limpiamos por si acaso
            if (monster.entryTimer) clearTimeout(monster.entryTimer);

            // Creamos un nuevo timer para cada monstruo
            monster.entryTimer = setTimeout(() => {
                // Pasado el tiempo, cambiamos su estado para que inicie la secuencia de salida
                console.log("¡Monstruo iniciando salida!");
                monster.state = 'exiting';

            }, this.monsterEntryDelay * index); // El primer monstruo sale a los 0s, el segundo a los 4s, etc.
        });
    }

    // Agrega esta nueva función a tu clase
    // Reemplaza tu función resetRound con esta
    resetRound() {
        if (this.lives === 0) {
            // --- INICIO DE LA LÓGICA DE GAME OVER ---

            // 1. Cambiamos el estado del juego
            this.gameState = 'game_over';

            // 2. Pausamos la física y ocultamos los personajes
            this.physics.pause();
            this.pacman.setVisible(false);
            this.monsters.forEach(m => m.setVisible(false));

            // 3. Mostramos el texto de "Juego Terminado"
            this.add.text(
                this.cameras.main.width / 2,
                this.cameras.main.height / 2,
                '¡Juego Terminado!\n\nPresiona una flecha para reintentar',
                {
                    font: 'bold 42px Arial',
                    fill: '#ff0000',
                    align: 'center' // Para centrar el texto de varias líneas
                }
            ).setOrigin(0.5);

            // --- FIN DE LA LÓGICA DE GAME OVER ---
        } else {
            // La lógica para revivir sigue igual
            this.isPacmanAlive = true;
            this.pacman.setVisible(true);
            this.physics.pause();
            this.pacman.setPosition(this.pacmanStartX, this.pacmanStartY);

            this.monsters.forEach(monster => {
                monster.body.reset(monster.startX, monster.startY);
                monster.state = 'in_box';
                monster.direction = 'up';
            });

            this.showReadyText();
            this.gameState = 'ready';
        }
    }
    // Agrega estas dos nuevas funciones a tu clase

    // Función para saber si un monstruo está en el centro de un tile (una intersección)
    isMonsterAtIntersection(monster) {
        // Usamos el tamaño de bloque que definiste en init()
        const tolerance = 4; // Un pequeño margen de error
        const tileCenterX = (Math.floor(monster.x / this.blockSize) * this.blockSize) + (this.blockSize / 2);
        const tileCenterY = (Math.floor(monster.y / this.blockSize) * this.blockSize) + (this.blockSize / 2);

        return Math.abs(monster.x - tileCenterX) < tolerance &&
            Math.abs(monster.y - tileCenterY) < tolerance;
    }

    // Función para obtener la dirección opuesta
    getOppositeDirection(direction) {
        switch (direction) {
            case 'arriba': return 'abajo';
            case 'abajo': return 'arriba';
            case 'izquierda': return 'derecha';
            case 'derecha': return 'izquierda';
        }
    }
    // Agrega esta nueva función de ayuda a tu clase
    getDistance(obj1, obj2) {
        // Calcula la distancia entre dos objetos usando el teorema de Pitágoras
        const dx = obj1.x - obj2.x;
        const dy = obj1.y - obj2.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    handlePacmanMonsterCollision(pacman, monster) {
        // Lógica para cuando Pac-Man choca con un fantasma
        console.log("¡Choque!");
    }
    // Agrega esta nueva función a tu clase
    startGameModes() {
        // Limpiamos cualquier timer anterior si es que existe
        if (this.modeTimer) this.modeTimer.remove();

        // Ponemos el modo inicial en Scatter
        this.gameMode = 'scatter';

        // Creamos un nuevo evento de tiempo
        this.modeTimer = this.time.addEvent({
            delay: 7000, // 7 segundos en modo Scatter
            callback: () => {
                // Después de 7 segundos, cambiamos a modo Chase
                this.gameMode = 'chase';
                console.log("¡MODO PERSECUCIÓN ACTIVADO!");
            },
            loop: false // Solo se ejecuta una vez
        });
    }
    // Reemplaza tu función handleMonsters con esta versión final y más elegante
    // Reemplaza tu función handleMonsters completa con esta versión
    handleMonsters() {
        this.monsters.forEach(monster => {
            const player = this.pacman;

            switch (monster.state) {
                case 'in_box': break;

                case 'exiting':
                    // ... (esta parte no cambia)
                    const tolerance = 4;
                    if (Math.abs(monster.x - this.ghostExitX) > tolerance) {
                        const moveSpeed = this.monsterSpeed * 0.5;
                        const directionX = (monster.x < this.ghostExitX) ? moveSpeed : -moveSpeed;
                        monster.body.setVelocity(directionX, 0);
                    } else {
                        monster.x = this.ghostExitX;
                        monster.body.setVelocityX(0);
                        monster.body.setVelocityY(-this.monsterSpeed * 0.5);
                        if (monster.y <= this.ghostExitY) {
                            monster.body.setVelocity(0, 0);
                            monster.y = this.ghostExitY;
                            monster.state = 'active';
                            monster.direction = ['izquierda', 'derecha'][Math.floor(Math.random() * 2)];
                        }
                    }
                    break;

                case 'active':
                    if (this.isMonsterAtIntersection(monster)) {

                        let target = {}; // El objetivo se decidirá a continuación

                        // --- NUEVA LÓGICA DE MODO DE JUEGO ---
                        if (this.gameMode === 'scatter') {
                            // MODO DISPERSIÓN: Cada monstruo va a su esquina personal
                            if (monster === this.redMonster) target = this.BLINKY_SCATTER_TARGET;
                            if (monster === this.pinkMonster) target = this.PINKY_SCATTER_TARGET;
                            if (monster === this.greenMonster) target = this.INKY_SCATTER_TARGET;
                            if (monster === this.yellowMonster) target = this.CLYDE_SCATTER_TARGET;
                        } else {
                            // MODO PERSECUCIÓN: Usamos la IA que ya habíamos programado
                            target = { x: player.x, y: player.y }; // Objetivo por defecto
                            if (monster === this.pinkMonster) { // Pinky
                                const offset = 4 * this.blockSize;
                                switch (player.activeDirection) {
                                    case 'arriba': target.y -= offset; break;
                                    case 'abajo': target.y += offset; break;
                                    case 'izquierda': target.x -= offset; break;
                                    case 'derecha': target.x += offset; break;
                                }
                            } else if (monster === this.greenMonster) { // Inky
                                const offset = 2 * this.blockSize;
                                let pivot = { x: player.x, y: player.y };
                                switch (player.activeDirection) {
                                    case 'arriba': pivot.y -= offset; break;
                                    case 'abajo': pivot.y += offset; break;
                                    case 'izquierda': pivot.x -= offset; break;
                                    case 'derecha': pivot.x += offset; break;
                                }
                                const blinky = this.redMonster;
                                const vectorX = pivot.x - blinky.x;
                                const vectorY = pivot.y - blinky.y;
                                target.x = pivot.x + vectorX;
                                target.y = pivot.y + vectorY;
                            } else if (monster === this.yellowMonster) { // Clyde
                                const distance = this.getDistance(monster, player);
                                if (distance <= 8 * this.blockSize) {
                                    target = { x: this.CLYDE_SCATTER_TARGET.x, y: this.CLYDE_SCATTER_TARGET.y };
                                }
                            }
                        }

                        const bestDirection = this.findBestPathToTarget(monster, target);
                        if (bestDirection) {
                            monster.direction = bestDirection;
                        }
                    }

                    // Aplicar velocidad (sin cambios)
                    switch (monster.direction) {
                        case 'arriba': monster.body.setVelocity(0, -this.monsterSpeed); break;
                        case 'abajo': monster.body.setVelocity(0, this.monsterSpeed); break;
                        case 'izquierda': monster.body.setVelocity(-this.monsterSpeed, 0); break;
                        case 'derecha': monster.body.setVelocity(this.monsterSpeed, 0); break;
                    }
                    break;
            }
        });
    }

    handleDirectionInput() {
        // Definimos la velocidad del jugador para poder ajustarla fácilmente.
        const playerSpeed = 160;
        // LÓGICA DE MOVIMIENTO Y ANIMACIÓN
        if (this.cursors.left.isDown || this.isMovingLeft) { // Detecta tanto teclado y botones tactiles
            this.pacman.setVelocityX(-playerSpeed);
            this.pacman.setVelocityY(0);
            this.pacman.anims.play('izquierda', true);
        } else if (this.cursors.right.isDown || this.isMovingRight) {
            this.pacman.setVelocityX(playerSpeed);
            this.pacman.setVelocityY(0);
            this.pacman.anims.play('derecha', true);
        } else if (this.cursors.up.isDown || this.isMovingUp) {
            this.pacman.setVelocityY(-playerSpeed);
            this.pacman.setVelocityX(0);
            this.pacman.anims.play('arriba', true);
        } else if (this.cursors.down.isDown || this.isMovingDown) {
            this.pacman.setVelocityY(playerSpeed);
            this.pacman.setVelocityX(0);
            this.pacman.anims.play('abajo', true);
        } else {
            // Esta parte no necesita cambios. Si ninguna condición se cumple, se detiene.
            this.pacman.setVelocity(0);
            this.pacman.anims.stop();
            this.pacman.setFrame(2);
        }
    }


    //??=====FIN LOGICA PARA INICIALIZAR UNA EMOCIÓN======
    // Método para manejar la colisión entre el jugador y los diamantes
    eatDiamond(pacman, dot) {
        dot.disableBody(true, true);
        this.addScore(this.dotPoints);
        // --- LÓGICA DE VICTORIA ---
        // 1. Restamos uno al contador de diamantes restantes
        this.remainingDots--;

        // 2. Comprobamos si el contador ha llegado a cero
        if (this.remainingDots === 0) {
            // ¡El jugador ha ganado!
            this.playerWins();
        }
    }
    // Agrega esta nueva función a tu clase
    eatStar(pacman, star) {
        // Desactiva la estrella para que no se pueda volver a comer
        star.disableBody(true, true);
        // Suma los 200 puntos
        this.addScore(this.starPoints);

        // Opcional: Puedes añadir un sonido o efecto aquí
    }

    // Reemplaza tu función eatLock con esta
    eatLock(pacman, lock) {
        // Si el juego ya está en pausa, no hagas nada
        if (this.gameState === 'paused') return;

        // Desactiva la cerradura y da puntos
        lock.disableBody(true, true);
        this.addScore(500);

        // --- LÓGICA DE PAUSA ---
        // 1. Cambiamos el estado del juego a 'paused'
        this.gameState = 'paused';

        // 2. Pausamos el motor de físicas. Esto detiene TODO el movimiento.
        this.physics.pause();

        // 3. Mostramos el modal
        this.showTipModal(); // Suponiendo que tienes esta función que muestra tu modal
    }

    // showScorePopup(points, x, y) {
    //     // Crea un texto temporal
    //     const popupText = this.add.text(x, y, points, {
    //         fontSize: '16px',
    //         fill: '#FFFF00', // Un color amarillo brillante para que destaque
    //         fontStyle: 'bold'
    //     }).setOrigin(0.5); // Centra el texto en la posición de Pac-Man

    //     // Crea una animación (tween) para que el texto flote hacia arriba y se desvanezca
    //     this.tweens.add({
    //         targets: popupText,
    //         y: y - 30, // Mueve el texto 30 píxeles hacia arriba
    //         alpha: 0, // Haz que el texto se vuelva transparente
    //         duration: 800, // La animación dura 0.8 segundos
    //         ease: 'Power2',
    //         onComplete: () => {
    //             // Una vez que la animación termina, destruye el objeto de texto para liberar memoria
    //             popupText.destroy();
    //         }
    //     });
    // }

    showTipModal() {
        // Elige el siguiente consejo de la lista
        const tipToShow = this.tips[this.currentTipIndex];
        this.currentTipIndex = (this.currentTipIndex + 1) % this.tips.length; // Avanza al siguiente consejo

        const modalX = this.cameras.main.centerX;
        const modalY = this.cameras.main.centerY;
        const modalWidth = 350;
        const modalHeight = 150;

        // 1. Crea el panel de fondo del modal
        const panel = this.add.graphics();
        panel.fillStyle(0x000033, 0.9); // Color azul oscuro, 90% de opacidad
        panel.fillRoundedRect(modalX - modalWidth / 2, modalY - modalHeight / 2, modalWidth, modalHeight, 16);
        panel.setDepth(10); // Asegura que esté por encima de todo

        // 2. Crea el texto del consejo
        const tipText = this.add.text(modalX, modalY - 10, tipToShow, {
            fontSize: '16px',
            fill: '#FFFFFF',
            align: 'center',
            wordWrap: { width: modalWidth - 40 } // Para que el texto no se salga del panel
        }).setOrigin(0.5).setDepth(11);

        // 3. Crea el botón para cerrar
        const closeButton = this.add.text(modalX, modalY + 50, 'Cerrar', {
            fontSize: '18px',
            fill: '#FFFF00',
            fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(11);

        // 4. Haz que el botón sea interactivo
        closeButton.setInteractive({ useHandCursor: true });

        // 5. Define qué pasa al hacer clic en el botón
        closeButton.on('pointerdown', () => {
            panel.destroy();
            tipText.destroy();
            closeButton.destroy();
            this.gameState = 'playing';
            this.physics.resume();
        });
    }

    // Agrega esta nueva función a tu clase
    playerWins() {
        // 1. Cambiamos el estado del juego para detener toda la acción
        this.gameState = 'game_over';

        // 2. Pausamos la física y ocultamos a los personajes
        this.physics.pause();
        this.monsters.forEach(m => m.setVisible(false));

        // 3. Mostramos el texto de "¡Has Ganado!"
        this.add.text(
            this.cameras.main.width / 2,
            this.cameras.main.height / 2,
            '¡Has Ganado!\n\nPresiona una flecha para jugar de nuevo',
            {
                font: 'bold 48px Arial',
                fill: '#00ff00', // Un color de victoria, como verde brillante
                align: 'center'
            }
        ).setOrigin(0.5);

        // La lógica en update() para el estado 'game_over' se encargará de reiniciar el juego.
    }
    // Agrega esta nueva función a tu clase Pacman
    // handlePlayerMovement() {
    //     const speed = this.speed;
    //     const body = this.pacman.body;

    //     // --- Parte 1: Capturar la intención del jugador ---
    //     if (this.cursors.left.isDown || this.isMovingLeft) {
    //         this.activeDirection = 'izquierda';
    //     } else if (this.cursors.right.isDown || this.isMovingRight) {
    //         this.activeDirection = 'derecha';
    //     } else if (this.cursors.up.isDown || this.isMovingUp) {
    //         this.activeDirection = 'arriba';
    //     } else if (this.cursors.down.isDown || this.isMovingDown) {
    //         this.activeDirection = 'abajo';
    //     }

    //     // --- Parte 2: Mover el personaje ---
    //     switch (this.activeDirection) {
    //         case 'izquierda':
    //             body.setVelocityX(-speed);
    //             body.setVelocityY(0);
    //             break;
    //         case 'derecha':
    //             body.setVelocityX(speed);
    //             body.setVelocityY(0);
    //             break;
    //         case 'arriba':
    //             body.setVelocityX(0);
    //             body.setVelocityY(-speed);
    //             break;
    //         case 'abajo':
    //             body.setVelocityX(0);
    //             body.setVelocityY(speed);
    //             break;
    //         case 'stop':
    //             body.setVelocity(0);
    //             break;
    //     }

    //     // --- Parte 3: La clave para detenerse ---
    //     if (body.blocked.none === false) {
    //         this.activeDirection = 'stop';
    //     }

    //     // --- Parte 4: Decidir la animación ---
    //     if (this.activeDirection === 'stop') {
    //         this.pacman.anims.stop();
    //         this.pacman.setFrame(2);
    //     } else {
    //         this.pacman.anims.play(this.activeDirection, true);
    //     }
    // }

    // Reemplaza tu función handlePlayerMovement completa con esta versión
    handlePlayerMovement() {
        const player = this.pacman;
        const speed = this.speed;
        const body = player.body;

        // --- Parte 1: Capturar tu intención (sin cambios) ---
        if (this.cursors.left.isDown || this.isMovingLeft) {
            this.queuedDirection = 'izquierda';
        } else if (this.cursors.right.isDown || this.isMovingRight) {
            this.queuedDirection = 'derecha';
        } else if (this.cursors.up.isDown || this.isMovingUp) {
            this.queuedDirection = 'arriba';
        } else if (this.cursors.down.isDown || this.isMovingDown) {
            this.queuedDirection = 'abajo';
        }

        // --- Parte 2: Lógica de Decisión (¡LA GRAN MEJORA!) ---
        const oppositeDirection = this.getOppositeDirection(this.currentDirection);

        // Regla 1 (Anti-Atasco): ¿Quieres invertir la dirección? ¡Hazlo ahora mismo!
        if (this.queuedDirection === oppositeDirection) {
            this.currentDirection = this.queuedDirection;
        }
        // Regla 2 (Giro Fluido): ¿Quieres girar en una esquina? Espera a la intersección.
        else if (this.isMonsterAtIntersection(player)) {
            const nextTile = this.collisionLayer.getTileAtWorldXY(
                player.x + (this.queuedDirection === 'derecha' ? this.blockSize : (this.queuedDirection === 'izquierda' ? -this.blockSize : 0)),
                player.y + (this.queuedDirection === 'abajo' ? this.blockSize : (this.queuedDirection === 'arriba' ? -this.blockSize : 0))
            );

            if (this.queuedDirection !== 'stop' && (nextTile === null || !nextTile.collides)) {
                this.currentDirection = this.queuedDirection;
            }
        }

        // --- Parte 3: Aplicar Movimiento (sin cambios) ---
        switch (this.currentDirection) {
            case 'izquierda':
                body.setVelocity(-speed, 0);
                player.anims.play('izquierda', true);
                break;
            case 'derecha':
                body.setVelocity(speed, 0);
                player.anims.play('derecha', true);
                break;
            case 'arriba':
                body.setVelocity(0, -speed);
                player.anims.play('arriba', true);
                break;
            case 'abajo':
                body.setVelocity(0, speed);
                player.anims.play('abajo', true);
                break;
            case 'stop':
                body.setVelocity(0, 0);
                player.anims.stop();
                break;
        }

        // --- Parte 4: Detenerse y Alinear (sin cambios) ---
        if (body.blocked.none === false) {
            const tileCenterX = (Math.floor(player.x / this.blockSize) * this.blockSize) + (this.blockSize / 2);
            const tileCenterY = (Math.floor(player.y / this.blockSize) * this.blockSize) + (this.blockSize / 2);
            player.setPosition(tileCenterX, tileCenterY);
            this.currentDirection = 'stop';
        }
    }
    //?? FIN METODOS
    // Actualización de objetos
    update() {
        if (this.gameState === 'playing') {
            // --- MODO JUGANDO NORMAL ---
            this.handlePlayerMovement();
            this.handleMonsters();

        } else if (this.gameState === 'ready') {
            // --- MODO EN PAUSA, ESPERANDO ACCIÓN ---
            if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown ||
                this.isMovingLeft || this.isMovingRight || this.isMovingUp || this.isMovingDown) {
                this.gameState = 'playing';
                this.readyText.destroy();
                this.physics.resume();
                this.startMonstersEntries();
                this.startGameModes();
            }
        } else if (this.gameState === 'game_over') {
            // --- MODO JUEGO TERMINADO, ESPERANDO REINICIO ---
            if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown ||
                this.isMovingLeft || this.isMovingRight || this.isMovingUp || this.isMovingDown) {
                // Reinicia la escena por completo
                this.scene.restart();
            }
        }
    }
}
// Configuración del juego
const config = {
    type: Phaser.AUTO,
    parent: "container",
    backgroundColor: "#02161c",
    scale: {
        mode: Phaser.Scale.FIT, // Ajusta el juego manteniendo la relación de aspecto
        width: 1020, // Ancho base de tu juego
        height: 960,  // Altura base de tu juego
    },
    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 0 },
            debug: false,
        },
    },
    scene: Pacman,
};
// Creación del juego
const game = new Phaser.Game(config);

