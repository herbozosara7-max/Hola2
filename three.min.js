<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Snake 3D</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      user-select: none;
      -webkit-user-select: none;
    }

    body {
      background-color: #0d0d12;
      color: #ffffff;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      overflow: hidden;
      width: 100vw;
      height: 100vh;
    }

    #game-canvas {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 1;
    }

    #hud {
      position: fixed;
      top: 15px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 2;
      display: flex;
      justify-content: space-between;
      width: 90%;
      max-width: 400px;
      background: rgba(20, 20, 30, 0.75);
      padding: 10px 20px;
      border-radius: 12px;
      border: 1px solid #4caf50;
      font-size: 18px;
      font-weight: bold;
      backdrop-filter: blur(4px);
    }

    .overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(10, 10, 15, 0.85);
      z-index: 10;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 20px;
    }

    .overlay h1 {
      font-size: 36px;
      margin-bottom: 10px;
      text-shadow: 0 0 15px rgba(76, 175, 80, 0.8);
    }

    .action-btn {
      margin-top: 20px;
      padding: 14px 30px;
      font-size: 18px;
      font-weight: bold;
      background-color: #4caf50;
      color: #0d0d12;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      box-shadow: 0 4px 15px rgba(76, 175, 80, 0.4);
    }

    .action-btn:active {
      transform: scale(0.95);
    }

    /* Cruceta táctil flotante */
    #controls {
      position: fixed;
      bottom: 25px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 5;
      display: grid;
      grid-template-columns: repeat(3, 65px);
      grid-template-rows: repeat(3, 65px);
      gap: 8px;
    }

    .btn {
      background: rgba(30, 30, 42, 0.75);
      border: 2px solid #4caf50;
      border-radius: 14px;
      color: white;
      font-size: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      touch-action: manipulation;
      backdrop-filter: blur(4px);
    }

    .btn:active {
      background-color: #4caf50;
      color: #0d0d12;
    }

    #up { grid-column: 2; grid-row: 1; }
    #left { grid-column: 1; grid-row: 2; }
    #right { grid-column: 3; grid-row: 2; }
    #down { grid-column: 2; grid-row: 3; }
  </style>
</head>
<body>

  <div id="hud">
    <span>Puntos: <span id="score">0</span></span>
    <span>Récord: <span id="high-score">0</span></span>
  </div>

  <!-- Pantalla inicial -->
  <div id="start-screen" class="overlay">
    <h1 style="color: #4caf50;">SNAKE 3D</h1>
    <p>Desliza o usa la cruceta para moverte</p>
    <button id="start-btn" class="action-btn">Jugar</button>
  </div>

  <!-- Pantalla Game Over -->
  <div id="game-over" class="overlay" style="display: none;">
    <h1 style="color: #ff5252;">¡Perdiste!</h1>
    <p style="font-size: 20px;">Puntuación: <span id="final-score">0</span></p>
    <button id="restart-btn" class="action-btn">Jugar de nuevo</button>
  </div>

  <!-- Controles táctiles -->
  <div id="controls">
    <div class="btn" id="up">▲</div>
    <div class="btn" id="left">◀</div>
    <div class="btn" id="right">▶</div>
    <div class="btn" id="down">▼</div>
  </div>

  <!-- Librería Three.js -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>

  <script>
    window.addEventListener("load", () => {
      // --- CONFIGURACIÓN DE ESCENA 3D ---
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0d0d12);
      scene.fog = new THREE.Fog(0x0d0d12, 20, 45);

      const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
      // Posición inclinada estilo vista isométrica/perspectiva
      camera.position.set(0, 18, 17);
      camera.lookAt(0, 0, 1.5);

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.domElement.id = "game-canvas";
      document.body.appendChild(renderer.domElement);

      // Luces
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
      scene.add(ambientLight);

      const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
      dirLight.position.set(10, 20, 12);
      dirLight.castShadow = true;
      scene.add(dirLight);

      // --- TABLERO 3D ---
      const gridSize = 17; // 17x17 casillas (de -8 a +8)
      const halfGrid = Math.floor(gridSize / 2);

      // Base del tablero
      const boardGeo = new THREE.BoxGeometry(gridSize, 0.5, gridSize);
      const boardMat = new THREE.MeshStandardMaterial({ color: 0x1a1a24, roughness: 0.7 });
      const board = new THREE.Mesh(boardGeo, boardMat);
      board.position.y = -0.25;
      board.receiveShadow = true;
      scene.add(board);

      // Líneas de cuadrícula
      const gridHelper = new THREE.GridHelper(gridSize, gridSize, 0x2e2e3e, 0x232332);
      gridHelper.position.y = 0.01;
      scene.add(gridHelper);

      // Paredes de borde neón
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x4caf50, emissive: 0x1b5e20 });
      const createWall = (w, h, d, x, z) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
        mesh.position.set(x, h / 2, z);
        scene.add(mesh);
      };
      createWall(gridSize + 0.6, 0.6, 0.3, 0, -halfGrid - 0.65);
      createWall(gridSize + 0.6, 0.6, 0.3, 0, halfGrid + 0.65);
      createWall(0.3, 0.6, gridSize + 0.6, -halfGrid - 0.65, 0);
      createWall(0.3, 0.6, gridSize + 0.6, halfGrid + 0.65, 0);

      // --- ELEMENTOS DEL JUEGO ---
      let snake = [];
      let snakeMeshes = [];
      let foodPos = { x: 0, z: 0 };
      let direction = { x: 1, z: 0 };
      let nextDirection = { x: 1, z: 0 };
      let score = 0;
      let highScore = Number(localStorage.getItem("snake3DHighScore")) || 0;
      let isPlaying = false;
      let moveInterval = 150;
      let lastMoveTime = 0;

      const scoreEl = document.getElementById("score");
      const highScoreEl = document.getElementById("high-score");
      const startScreen = document.getElementById("start-screen");
      const gameOverScreen = document.getElementById("game-over");
      const finalScoreEl = document.getElementById("final-score");

      highScoreEl.textContent = highScore;

      // Materiales de serpiente
      const headMat = new THREE.MeshStandardMaterial({ color: 0x81c784, roughness: 0.3 });
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.4 });
      const segmentGeo = new THREE.BoxGeometry(0.88, 0.88, 0.88);

      // Manzana 3D
      const appleGroup = new THREE.Group();
      const appleGeo = new THREE.SphereGeometry(0.45, 16, 16);
      const appleMat = new THREE.MeshStandardMaterial({
        color: 0xff3d3d,
        emissive: 0x4a0000,
        roughness: 0.2
      });
      const appleMesh = new THREE.Mesh(appleGeo, appleMat);
      appleMesh.castShadow = true;
      appleGroup.add(appleMesh);

      // Tallito de la manzana
      const stemMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.25, 8),
        new THREE.MeshStandardMaterial({ color: 0x8d6e63 })
      );
      stemMesh.position.y = 0.45;
      appleGroup.add(stemMesh);
      scene.add(appleGroup);

      function rebuildSnakeMeshes() {
        snakeMeshes.forEach(m => scene.remove(m));
        snakeMeshes = [];

        snake.forEach((seg, index) => {
          const mesh = new THREE.Mesh(segmentGeo, index === 0 ? headMat : bodyMat);
          mesh.position.set(seg.x, 0.45, seg.z);
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          // Ojos en la cabeza
          if (index === 0) {
            const eyeGeo = new THREE.SphereGeometry(0.11, 8, 8);
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
            const eye1 = new THREE.Mesh(eyeGeo, eyeMat);
            const eye2 = new THREE.Mesh(eyeGeo, eyeMat);
            eye1.position.set(0.22, 0.25, 0.35);
            eye2.position.set(-0.22, 0.25, 0.35);
            mesh.add(eye1);
            mesh.add(eye2);
          }

          scene.add(mesh);
          snakeMeshes.push(mesh);
        });
      }

      function spawnFood() {
        let valid = false;
        while (!valid) {
          foodPos = {
            x: Math.floor(Math
