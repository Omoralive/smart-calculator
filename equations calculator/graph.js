// Needs math.js loaded first in graph.html:
//   <script src="math.js"></script>
//   <script src="graph.js"></script>

const expression = new URLSearchParams(window.location.search).get("expr") || "";
const canvas = document.querySelector("canvas");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const c = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;

// ---------- scales ----------
const hasTrig = /sin|cos|tan/.test(expression);

const xScale = hasTrig ? canvas.width / 720 : 40;   // pixels per x unit
const yScale = hasTrig ? canvas.height / 4 : 40;    // pixels per y unit

// x step: smallest step that leaves at least 60px between lines, so labels never overlap
const xStep = hasTrig
  ? ([30, 45, 90, 180].find(s => s * xScale >= 60) || 180)
  : 1;
const yStep = hasTrig ? 0.5 : 1;

function convertX(x) {
  return centerX + x * xScale;
}

function convertY(y) {
  return centerY - y * yScale;
}

// ---------- tokenize ----------
let tokens = null;

try {
  tokens = tokenize(expression);
} catch (e) {
  tokens = null;
}

// ---------- grid ----------
const xPx = xStep * xScale;   // pixels between vertical lines
const yPx = yStep * yScale;   // pixels between horizontal lines
const countX = Math.floor(centerX / xPx);
const countY = Math.floor(centerY / yPx);

c.strokeStyle = "#b6c8cc";
c.lineWidth = 1;

for (let k = -countX; k <= countX; k++) {
  const px = centerX + k * xPx;
  c.beginPath();
  c.moveTo(px, 0);
  c.lineTo(px, canvas.height);
  c.stroke();
}

for (let k = -countY; k <= countY; k++) {
  const py = centerY - k * yPx;
  c.beginPath();
  c.moveTo(0, py);
  c.lineTo(canvas.width, py);
  c.stroke();
}

// ---------- axes ----------
c.beginPath();
c.moveTo(0, centerY);
c.lineTo(canvas.width, centerY);
c.moveTo(centerX, 0);
c.lineTo(centerX, canvas.height);
c.strokeStyle = "white";
c.lineWidth = 2;
c.stroke();

// ---------- labels ----------
c.fillStyle = "white";
c.font = "14px Arial";
c.textAlign = "center";

for (let k = -countX; k <= countX; k++) {
  if (k === 0) continue;
  const px = centerX + k * xPx;
  if (px < 20 || px > canvas.width - 20) continue;   // skip labels that would be cut off
  c.fillText(String(k * xStep), px, centerY + 20);
}

for (let k = -countY; k <= countY; k++) {
  if (k === 0) continue;
  c.fillText(String(k * yStep), centerX + 18, centerY - k * yPx + 5);
}

c.fillText("0", centerX + 12, centerY + 20);

// ---------- curve (animated) ----------
if (!tokens) {
  c.fillStyle = "#ff6b6b";
  c.font = "20px Arial";
  c.fillText("Invalid expression: " + expression, centerX, 40);
} else {

  let px = 0;
  let penDown = false;
  let prevPx = 0;
  let prevPy = 0;

  function animateGraph() {

    c.beginPath();

    // FIX: every frame starts a new path, so first move to where the last frame ended.
    // Without this, the segment between two frames is never drawn (the dashed look).
    if (penDown) {
      c.moveTo(prevPx, prevPy);
    }

    for (let j = 0; j < 10 && px <= canvas.width; j++, px++) {

      const x = (px - centerX) / xScale;
      let y;

      try {
        y = evaluate(tokens, x);
      } catch (e) {
        penDown = false;
        continue;
      }

      const py = convertY(y);

      if (!Number.isFinite(py)) {
        penDown = false;
        continue;
      }

      // a huge jump means an asymptote (like tan), so don't join across it
      if (!penDown || Math.abs(py - prevPy) > canvas.height) {
        c.moveTo(px, py);
        penDown = true;
      } else {
        c.lineTo(px, py);
      }

      prevPx = px;
      prevPy = py;
    }

    c.strokeStyle = "#4da3ff";
    c.lineWidth = 2.5;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.stroke();

    if (px <= canvas.width) {
      requestAnimationFrame(animateGraph);
    }
  }

  animateGraph();
}