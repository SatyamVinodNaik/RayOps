// ================= UI =================
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  needsUpdate = true;
});

const raySlider = document.getElementById("raySlider");
const shadowToggle = document.getElementById("shadowToggle");
const reflectionToggle = document.getElementById("reflectionToggle");
const rayCountDisplay = document.getElementById("rayCountDisplay");

// ================= UI DRAGGING =================
const uiPanel = document.getElementById("ui");
const uiHeader = document.getElementById("uiHeader");

if (uiPanel && uiHeader) {
  let isDraggingUI = false;
  let offsetX, offsetY;

  uiHeader.addEventListener("mousedown", (e) => {
    isDraggingUI = true;
    offsetX = e.clientX - uiPanel.getBoundingClientRect().left;
    offsetY = e.clientY - uiPanel.getBoundingClientRect().top;
    uiHeader.style.cursor = "grabbing";
    // Prevent text selection while dragging
    e.preventDefault();
  });

  window.addEventListener("mousemove", (e) => {
    if (isDraggingUI) {
      uiPanel.style.left = `${e.clientX - offsetX}px`;
      uiPanel.style.top = `${e.clientY - offsetY}px`;
    }
  });

  window.addEventListener("mouseup", () => {
    isDraggingUI = false;
    uiHeader.style.cursor = "grab";
  });
}

const uiToggleBtn = document.getElementById("uiToggleBtn");
const uiBody = document.getElementById("uiBody");

if (uiToggleBtn && uiBody) {
  // We stop propagation so clicking the button doesn't start dragging the panel
  uiToggleBtn.addEventListener("mousedown", e => e.stopPropagation());
  
  uiToggleBtn.addEventListener("click", () => {
    uiBody.classList.toggle("collapsed");
    
    // Animate arrow rotation (Upwards if collapsed, downwards if open)
    if (uiBody.classList.contains("collapsed")) {
      uiToggleBtn.style.transform = "rotate(180deg)";
    } else {
      uiToggleBtn.style.transform = "rotate(0deg)";
    }
  });
}

// ================= SCENE =================
let light = { x: canvas.width / 2, y: canvas.height / 2 };

let objects = [
  { x: 300, y: 200, r: 40, n: 1.5, orbitSpeed: 0.005, orbitAngle: Math.random() * Math.PI * 2 },
  { x: 600, y: 350, r: 60, n: 1.3, orbitSpeed: 0.008, orbitAngle: Math.random() * Math.PI * 2 },
  { x: 900, y: 150, r: 50, n: 1.7, orbitSpeed: 0.003, orbitAngle: Math.random() * Math.PI * 2 }
];

function calculateOrbitalParams(obj) {
  obj.orbitRadius = Math.hypot(obj.x - light.x, obj.y - light.y);
  obj.orbitAngle = Math.atan2(obj.y - light.y, obj.x - light.x);
}

objects.forEach(calculateOrbitalParams);

// ================= INTERACTION =================
let draggingLight = false;
let draggingObject = null;
let needsUpdate = true;

canvas.addEventListener("mousedown", e => {
  const worldPos = screenToWorld(e.clientX, e.clientY);
  const mx = worldPos.x;
  const my = worldPos.y;

  for (let o of objects) {
    if (Math.hypot(mx - o.x, my - o.y) <= o.r) {
      draggingObject = o;
      return;
    }
  }

  if (Math.hypot(mx - light.x, my - light.y) <= 18) {
    draggingLight = true;
  }
});

canvas.addEventListener("mouseup", () => {
  draggingLight = false;
  draggingObject = null;
});

canvas.addEventListener("mousemove", e => {
  if (draggingLight || draggingObject) {
    needsUpdate = true;
  }

  if (draggingLight) {
    const worldPos = screenToWorld(e.clientX, e.clientY);
    light.x = worldPos.x;
    light.y = worldPos.y;
    // Rebase all objects to new sun position
    objects.forEach(calculateOrbitalParams);
  }
  if (draggingObject) {
    const worldPos = screenToWorld(e.clientX, e.clientY);
    draggingObject.x = worldPos.x;
    draggingObject.y = worldPos.y;
    // Rebase the dragged object's angle and radius
    calculateOrbitalParams(draggingObject);
  }
});

raySlider.addEventListener("input", () => {
  if (rayCountDisplay) rayCountDisplay.innerText = raySlider.value;
  needsUpdate = true;
});
shadowToggle.addEventListener("change", () => needsUpdate = true);
reflectionToggle.addEventListener("change", () => needsUpdate = true);

const addObstacleBtn = document.getElementById("addObstacleBtn");
const removeObstacleBtn = document.getElementById("removeObstacleBtn");
const obstacleCount = document.getElementById("obstacleCount");
const animateToggle = document.getElementById("animateToggle");
const zoomSlider = document.getElementById("zoomSlider");
const zoomCountDisplay = document.getElementById("zoomCountDisplay");

let globalZoom = 1.0;

if (zoomSlider) {
  zoomSlider.addEventListener("input", () => {
    globalZoom = parseInt(zoomSlider.value, 10) / 100;
    if (zoomCountDisplay) zoomCountDisplay.innerText = globalZoom.toFixed(1) + "x";
    needsUpdate = true;
  });
}

function screenToWorld(clientX, clientY) {
  return {
    x: (clientX - canvas.width / 2) / globalZoom + canvas.width / 2,
    y: (clientY - canvas.height / 2) / globalZoom + canvas.height / 2
  };
}

function updateObstacleCount() {
  if (obstacleCount) obstacleCount.innerText = objects.length;
}

// Initial count assignment
updateObstacleCount();

if (addObstacleBtn) {
  addObstacleBtn.addEventListener("click", () => {
    // Add a new random object
    let newObj = {
      x: 100 + Math.random() * (canvas.width - 200),
      y: 100 + Math.random() * (canvas.height - 200),
      r: 30 + Math.random() * 40,
      n: 1.2 + Math.random() * 0.6,
      orbitSpeed: 0.002 + Math.random() * 0.01,
      orbitAngle: Math.random() * Math.PI * 2
    };
    calculateOrbitalParams(newObj);
    objects.push(newObj);
    updateObstacleCount();
    needsUpdate = true;
  });
}

if (removeObstacleBtn) {
  removeObstacleBtn.addEventListener("click", () => {
    if (objects.length > 0) {
      objects.pop(); // Remove the most recently added obstacle
      updateObstacleCount();
      needsUpdate = true;
    }
  });
}

// ================= MATH =================
function normalize(v) {
  let len = Math.hypot(v.x, v.y);
  return { x: v.x / len, y: v.y / len };
}

function dot(a, b) {
  return a.x * b.x + a.y * b.y;
}

function reflect(I, N) {
  let d = dot(I, N);
  return {
    x: I.x - 2 * d * N.x,
    y: I.y - 2 * d * N.y
  };
}

function refract(I, N, n1, n2) {
  let eta = n1 / n2;
  let cosi = -dot(N, I);
  let k = 1 - eta * eta * (1 - cosi * cosi);

  if (k < 0) return null;

  return normalize({
    x: eta * I.x + (eta * cosi - Math.sqrt(k)) * N.x,
    y: eta * I.y + (eta * cosi - Math.sqrt(k)) * N.y
  });
}

// ================= RAY TRACE =================
function traceRay(x, y, dir, depth, rayType = "primary", maxDist = (Math.max(canvas.width, canvas.height) / globalZoom) * 1.5) {
  if (depth <= 0) return;

  const minWorldX = (0 - canvas.width / 2) / globalZoom + canvas.width / 2;
  const maxWorldX = (canvas.width - canvas.width / 2) / globalZoom + canvas.width / 2;
  const minWorldY = (0 - canvas.height / 2) / globalZoom + canvas.height / 2;
  const maxWorldY = (canvas.height - canvas.height / 2) / globalZoom + canvas.height / 2;

  for (let s = 0; s < maxDist; s += 2) {
    x += dir.x * 2;
    y += dir.y * 2;

    if (x < minWorldX || x > maxWorldX || y < minWorldY || y > maxWorldY)
      return;

    for (let o of objects) {
      let dx = x - o.x;
      let dy = y - o.y;
      let dist = Math.hypot(dx, dy);

      if (dist <= o.r) {
        if (!shadowToggle.checked) {
          // If shadows are off, light passes straight through (ignore object)
          continue;
        }

        let normal = normalize({ x: dx, y: dy });

        // 🔁 Reflection (ONLY if toggle ON)
        if (reflectionToggle.checked) {
          let refl = reflect(dir, normal);
          // Offset origin slightly along normal to prevent self-intersection loop
          traceRay(x + normal.x * 3, y + normal.y * 3, normalize(refl), depth - 1, "reflected", 120); 
        }

        // 🔀 Refraction
        let refr = refract(dir, normal, 1.0, o.n);
        if (refr) {
          // Offset origin slightly inward for refraction
          traceRay(x - normal.x * 3, y - normal.y * 3, refr, depth - 1, "refracted", 40);
        }

        return;
      }
    }

    // 🎨 DRAW STYLE
    if (rayType === "reflected") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)"; // Solid white for reflections
      ctx.fillRect(x, y, 1, 1); // Normal thickness (1x1 pixel)
    } else if (rayType === "refracted") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)"; // White for refraction
      ctx.fillRect(x, y, 1, 1);
    } else {
      ctx.fillStyle = "rgba(110, 231, 183, 0.8)"; // Bright neon for direct rays
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

// ================= MAIN DRAW =================
function draw() {
  if (animateToggle && animateToggle.checked) {
    objects.forEach(o => {
      // Allow user to drag objects seamlessly without orbital snap
      if (o !== draggingObject) {
        o.orbitAngle += o.orbitSpeed;
        o.x = light.x + o.orbitRadius * Math.cos(o.orbitAngle);
        o.y = light.y + o.orbitRadius * Math.sin(o.orbitAngle);
      }
    });
    needsUpdate = true; // Constantly redraw
  }

  if (needsUpdate) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(globalZoom, globalZoom);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);

    let rayCount = parseInt(raySlider.value);
    let maxDepth = 4; // Increased to allow multi-bounce reflections

    for (let i = 0; i < rayCount; i++) {
      let angle = i * (2 * Math.PI / rayCount);

      let dir = {
        x: Math.cos(angle),
        y: Math.sin(angle)
      };

      traceRay(light.x, light.y, normalize(dir), maxDepth, "primary");
    }

    // Draw objects
    for (let o of objects) {
      ctx.fillStyle = "rgba(30, 41, 59, 0.8)"; // Dark slate
      ctx.strokeStyle = "rgba(110, 231, 183, 0.6)"; // Neon border
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Draw light
    ctx.fillStyle = "#fff";
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#6ee7b7";
    ctx.beginPath();
    ctx.arc(light.x, light.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0; // Reset shadow

    ctx.restore();
    needsUpdate = false;
  }

  requestAnimationFrame(draw);
}

draw();