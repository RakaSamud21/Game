// game.js (ganti file lama)
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const joystick = document.getElementById("joystick");
const joystickKnob = document.getElementById("joystick-knob");
const startAudio = new Audio("AudioCut.mp4");
const imgSize = canvas.width / 8;


// Joystick logic (touch + mouse)
let joyCenter = { x: 60, y: 60 }; // akan diupdate oleh updateJoyCenter()
let dx = 0, dy = 0;
let dragging = false;
let currentIndex = 0;
let gameState = "start";
let countdown = 3;
let player = { x: 200, y: 350, radius: 20 };
let objects = [];
let blueScore = 0;
let redScore = 0;
let loopCount = 0;

let fallSpeed = 0.5;           // akan di-set sesuai ukuran canvas
let spawnInterval = null;    // supaya bisa clear interval saat restart



// Resize canvas sesuai device & recompute fallSpeed
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  player.x = canvas.width / 2;
  player.y = canvas.height - 80;
  // fallSpeed per FRAME -> agar total waktu jatuh ≈ 4 detik (60fps * 4s = 240 frames)
  fallSpeed = canvas.height / (60 * 4);
  updateJoyCenter();
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function updateJoyCenter() {
  // hitung center knob berdasarkan ukuran container joystick
  const rect = joystick.getBoundingClientRect();
  joyCenter.x = rect.width / 2;
  joyCenter.y = rect.height / 2;
  // set knob default pos
  joystickKnob.style.left = (joyCenter.x - joystickKnob.offsetWidth/2) + "px";
  joystickKnob.style.top = (joyCenter.y - joystickKnob.offsetHeight/2) + "px";
}

// Mouse events
joystick.addEventListener("mousedown", (e) => {
  dragging = true;
  handleJoyMouse(e);
});
window.addEventListener("mousemove", (e) => {
  if (dragging) handleJoyMouse(e);
});
window.addEventListener("mouseup", () => {
  dragging = false;
  resetJoy();
});

// Touch events
joystick.addEventListener("touchstart", (e) => handleJoyTouch(e), { passive: false });
joystick.addEventListener("touchmove", (e) => handleJoyTouch(e), { passive: false });
joystick.addEventListener("touchend", () => resetJoy(), { passive: false });

function handleJoyMouse(e) {
  const rect = joystick.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  moveKnob(x, y);
}

function handleJoyTouch(e) {
  e.preventDefault();
  const rect = joystick.getBoundingClientRect();
  const touch = e.touches[0];
  const x = touch.clientX - rect.left;
  const y = touch.clientY - rect.top;
  moveKnob(x, y);
}

function moveKnob(x, y) {
  dx = x - joyCenter.x;
  dy = y - joyCenter.y;

  const dist = Math.hypot(dx, dy);
  const maxDist = Math.min(joyCenter.x, joyCenter.y) - 10; // safety bound
  if (dist > maxDist) {
    dx = (dx / dist) * maxDist;
    dy = (dy / dist) * maxDist;
  }

  // set knob center position (posisi knob adalah top-left of knob element)
  joystickKnob.style.left = (joyCenter.x - joystickKnob.offsetWidth/2 + dx) + "px";
  joystickKnob.style.top = (joyCenter.y - joystickKnob.offsetHeight/2 + dy) + "px";
}

function resetJoy() {
  dx = dy = 0;
  // reset knob to center
  joystickKnob.style.left = (joyCenter.x - joystickKnob.offsetWidth/2) + "px";
  joystickKnob.style.top = (joyCenter.y - joystickKnob.offsetHeight/2) + "px";
}

// Start / Restart handlers
startBtn.addEventListener("click", () => {
  startAudio.currentTime = 0;   
  startAudio.play();            
  startBtn.style.display = "none";
  countdown = 3;
  gameState = "countdown";
  const timer = setInterval(() => {
    countdown--;
    if (countdown === 0) {
      clearInterval(timer);
      gameState = "playing";
      startSpawnLoop();
    }
  }, 1000);
});

restartBtn.addEventListener("click", () => {
  startAudio.currentTime = 0;
  startAudio.play();   // juga play audio pas restart

  restartBtn.style.display = "none";
  blueScore = redScore = 0;
  loopCount = 0;
  objects = [];
  player.x = canvas.width / 2;
  player.y = canvas.height - 80;
  gameState = "countdown";
  countdown = 3;
  if (spawnInterval) { clearInterval(spawnInterval); spawnInterval = null; }
  const timer = setInterval(() => {
    countdown--;
    if (countdown === 0) {
      clearInterval(timer);
      gameState = "playing";
      startSpawnLoop();
    }
  }, 1000);
});

// Spawn objects: two fixed lanes, contents random (either number or letter each lane)
  const images = [
  "AllahSeeU.jpg",
  "Cerdas.jpg",
  "HTS.jpg",
  "Walid.jpg",
  "Solat.jpg",
];
const images1 = [
  "Dongo.jpg",
  "Gminat.jpg",
  "Kelahi.jpg",
  "Turu.jpg",
  "Najisnye.jpg"
];

 // global, buat ngelacak index
function spawnObjectPair() {
  const xLeft = canvas.width / 2;
  const xRight = canvas.width / 4;

  if (currentIndex < images.length && currentIndex < images1.length) {
    // kiri
    let imgLeft = new Image();
    imgLeft.src = images[currentIndex];
    objects.push({
      x: xLeft,
      y: -20,
      img: imgLeft,
      w: canvas.width / 5,
      h: canvas.width / 5,
      type: "blue"
    });

    // kanan
    let imgRight = new Image();
    imgRight.src = images1[currentIndex];
    objects.push({
      x: xRight,
      y: -20,
      img: imgRight,
      w: canvas.width / 5,
      h: canvas.width / 5,
      type: "red"
    });

    currentIndex++; // next pair untuk spawn berikutnya
  }
}



// start spawn loop (5 rounds)
function startSpawnLoop() {
  if (spawnInterval) {
    clearInterval(spawnInterval);
    spawnInterval = null;
  }
  loopCount = 0;
  currentIndex = 0; // reset ke awal

  spawnInterval = setInterval(() => {
    if (currentIndex >= images.length || currentIndex >= images1.length) {
      clearInterval(spawnInterval);
      spawnInterval = null;
      setTimeout(() => {
        gameState = "end";
        restartBtn.style.display = "block";
      }, 4000);
    } else {
      spawnObjectPair();
      loopCount++;
    }
  }, 4000);
}


// Update game state each frame
function update() {
  if (gameState === "playing") {
    // --- Gerakin player ---
    const maxDist = Math.min(joyCenter.x, joyCenter.y) - 10 || 40;
    const vx = (dx / maxDist) * 4;
    const vy = (dy / maxDist) * 4;
    player.x += vx;
    player.y += vy;

    // batas layar
    player.x = Math.max(20, Math.min(canvas.width - 20, player.x));
    player.y = Math.max(20, Math.min(canvas.height - 20, player.y));

    // --- Gerakin objek ---
    objects.forEach(obj => obj.y += fallSpeed);
    

    // --- Collision & cleanup ---
    const padding = 20; // makin gede makin gampang kena

    objects = objects.filter(obj => {
      // cek overlap antara lingkaran player dan kotak objek
      const hitX = player.x + player.radius > obj.x - padding &&
                   player.x - player.radius < obj.x + obj.w + padding;
      const hitY = player.y + player.radius > obj.y - padding &&
                   player.y - player.radius < obj.y + obj.h + padding;

      if (hitX && hitY) {
        // kena
        if (obj.type === "blue") blueScore++;
        else redScore++;
        return false; // hapus object
      }

      // keep kalau masih di layar
      return obj.y < canvas.height + 30;
    });
  }
}


// Draw everything
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (gameState === "start") {
    ctx.fillStyle = "black";
    ctx.font = "24px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Press Start", canvas.width / 2, canvas.height / 2);
  }
  else if (gameState === "countdown") {
    ctx.fillStyle = "black";
    ctx.font = "64px Arial";
    ctx.textAlign = "center";
    ctx.fillText(countdown, canvas.width / 2, canvas.height / 2);
  }
  else if (gameState === "playing") {
    // player
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = "black";
    ctx.fill();

    // objects (center text)
    ctx.fillStyle = "black";
    ctx.font = Math.max(16, Math.floor(Math.min(canvas.width, canvas.height) * 0.04)) + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    objects.forEach(obj => {
      // different color for type to help visibility
      ctx.fillStyle = obj.type === "number" ? "#ffffffff" : "#000000ff";
      ctx.drawImage(obj.img, obj.x, obj.y, obj.w, obj.h); // ukuran bisa disesuaikan
    });

    // score bars (top-left)
    ctx.fillStyle = "rgba(0, 0, 0, 0.9)";
    ctx.fillRect(10, 10, Math.min(canvas.width * 0.4, blueScore * 30), 16);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.fillRect(10, 34, Math.min(canvas.width * 0.4, redScore * 30), 16);
    ctx.fillStyle = "#000";
    ctx.font = "12px Arial";
    ctx.fillText("Blue (): " + blueScore, 10 + 4, 10 + 12);
    ctx.fillText("Red (): " + redScore, 10 + 4, 34 + 12);
  }
  else if (gameState === "end") {
    ctx.fillStyle = "black";
    ctx.font = "32px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Game Over!", canvas.width / 2, canvas.height / 2 - 20);
    ctx.font = "20px Arial";
    ctx.fillText("Blue: " + blueScore + "  |  Red: " + redScore, canvas.width / 2, canvas.height / 2 + 20);
    // message
    let msg = "Nice!";
    if (blueScore > redScore) msg = "Great!";
    else if (redScore > blueScore) msg = "Try Again!";
    ctx.fillText(msg, canvas.width / 2, canvas.height / 2 + 60);
  }
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}
gameLoop();