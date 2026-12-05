// Needs math.js loaded first in graph.html:
//   <script src="math.js"></script>
//   <script src="graph.js"></script>

const expression = new URLSearchParams(window.location.search).get("expr") || "";
const canvas = document.querySelector("canvas");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const c = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;

// ---------- tokenize ----------
let tokens = null;

try {
  tokens = tokenize(expression);
} catch (e) {
  tokens = null;
}

// ---------- x range ----------
// trig is in degrees, so it needs about -360..360. Everything else shows -10..10.
const hasTrig = /sin|cos|tan/.test(expression);
const xHalf = hasTrig ? 360 : 10;
const xMin = -xHalf;
const xMax = xHalf;

const xScale = W / (xMax - xMin);   // pixels per x unit
const centerX = W / 2;

// ---------- y range (auto-fit) ----------
// Sample the function first, then pick a y range that fits the curve,
// so something like x^2+4x+16 is never off the top of the screen.
function sampleYRange() {
  const ys = [];

  if (tokens) {
    for (let px = 0; px <= W; px++) {
      const x = xMin + px / xScale;
      try {
        const y = evaluate(tokens, x);
        if (Number.isFinite(y)) ys.push(y);
      } catch (e) {
        // undefined at this x, skip
      }
    }
  }

  if (ys.length === 0) return [-10, 10];

  ys.sort((a, b) => a - b);
  const n = ys.length;

  // ignore the most extreme 1% on each side, so asymptotes (tan) don't ruin the scale
  let lo = ys[Math.floor(0.01 * (n - 1))];
  let hi = ys[Math.ceil(0.99 * (n - 1))];

  // always keep the x-axis (y = 0) on screen
  lo = Math.min(lo, 0);
  hi = Math.max(hi, 0);

  if (hi - lo < 1e-9) {   // flat line at y = 0
    lo = -1;
    hi = 1;
  }

  const pad = (hi - lo) * 0.1;
  return [lo - pad, hi + pad];
}

const [yMin, yMax] = sampleYRange();
const yScale = H / (yMax - yMin);   // pixels per y unit

function convertX(x) {
  return centerX + x * xScale;
}

function convertY(y) {
  return H - (y - yMin) * yScale;
}

// ---------- grid steps ----------
// smallest "nice" step (1, 2, 5, 10, 20, 50 ...) that leaves at least minPx pixels between lines
function niceStepFor(scale, minPx) {
  for (let p = -4; p <= 8; p++) {
    for (const m of [1, 2, 5]) {
      const s = m * Math.pow(10, p);
      if (s * scale >= minPx) return s;
    }
  }
  return 1;
}

const xStep = hasTrig
  ? ([30, 45, 90, 180].find(s => s * xScale >= 60) || 180)
  : niceStepFor(xScale, 50);
const yStep = niceStepFor(yScale, 40);

const fmt = v => String(parseFloat(v.toPrecision(6)));

const axisY = convertY(0);   // y position of the x-axis

// ---------- grid ----------
c.strokeStyle = "#b6c8cc";
c.lineWidth = 1;

const kxMin = Math.ceil(xMin / xStep);
const kxMax = Math.floor(xMax / xStep);
for (let k = kxMin; k <= kxMax; k++) {
  const gx = convertX(k * xStep);
  c.beginPath();
  c.moveTo(gx, 0);
  c.lineTo(gx, H);
  c.stroke();
}

const kyMin = Math.ceil(yMin / yStep);
const kyMax = Math.floor(yMax / yStep);
for (let k = kyMin; k <= kyMax; k++) {
  const gy = convertY(k * yStep);
  c.beginPath();
  c.moveTo(0, gy);
  c.lineTo(W, gy);
  c.stroke();
}

// ---------- axes ----------
c.beginPath();
c.moveTo(0, axisY);
c.lineTo(W, axisY);
c.moveTo(centerX, 0);
c.lineTo(centerX, H);
c.strokeStyle = "white";
c.lineWidth = 2;
c.stroke();

// ---------- labels ----------
c.fillStyle = "white";
c.font = "14px Arial";
c.textAlign = "center";

for (let k = kxMin; k <= kxMax; k++) {
  if (k === 0) continue;
  const gx = convertX(k * xStep);
  if (gx < 20 || gx > W - 20) continue;   // skip labels that would be cut off
  c.fillText(fmt(k * xStep), gx, axisY + 20);
}

for (let k = kyMin; k <= kyMax; k++) {
  if (k === 0) continue;
  const gy = convertY(k * yStep);
  if (gy < 12 || gy > H - 6) continue;
  c.fillText(fmt(k * yStep), centerX + 18, gy + 5);
}

c.fillText("0", centerX + 12, axisY + 20);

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

    // every frame is a new path, so start from where the last frame ended
    if (penDown) {
      c.moveTo(prevPx, prevPy);
    }

    for (let j = 0; j < 10 && px <= W; j++, px++) {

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
      if (!penDown || Math.abs(py - prevPy) > H) {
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

    if (px <= W) {
      requestAnimationFrame(animateGraph);
    }
  }

  animateGraph();
}