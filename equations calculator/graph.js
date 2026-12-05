const expression = new URLSearchParams(window.location.search).get("expr") || "";
const canvas = document.querySelector("canvas");

const rect = canvas.getBoundingClientRect();
const availW = document.documentElement.clientWidth - rect.left * 2;
const availH = window.innerHeight - rect.top - 16;

canvas.style.display = "block";
canvas.style.width = availW + "px";
canvas.style.height = availH + "px";
canvas.width = availW;
canvas.height = availH;

const c = canvas.getContext("2d");
const W = canvas.width;
const H = canvas.height;

let tokens = null;

try {
  tokens = tokenize(expression);
} catch (e) {
  tokens = null;
}

const hasTrig = /sin|cos|tan/.test(expression);

let xScale = hasTrig ? W / 720 : 40;
let yScale = hasTrig ? H / 4 : 40;
let centerX = W / 2;
let originY = H / 2;

function curveVisible() {
  let anyFinite = false;

  for (let px = 0; px <= W; px++) {
    const x = (px - centerX) / xScale;
    try {
      const y = evaluate(tokens, x);
      if (!Number.isFinite(y)) continue;
      anyFinite = true;
      const py = originY - y * yScale;
      if (py >= 0 && py <= H) return true;
    } catch (e) {
    }
  }

  return !anyFinite;
}

function sampleYRange() {
  const ys = [];

  for (let px = 0; px <= W; px++) {
    const x = (px - centerX) / xScale;
    try {
      const y = evaluate(tokens, x);
      if (Number.isFinite(y)) ys.push(y);
    } catch (e) {
    }
  }

  if (ys.length === 0) return [-10, 10];

  ys.sort((a, b) => a - b);
  const n = ys.length;

  let lo = ys[Math.floor(0.01 * (n - 1))];
  let hi = ys[Math.ceil(0.99 * (n - 1))];

  lo = Math.min(lo, 0);
  hi = Math.max(hi, 0);

  if (hi - lo < 1e-9) {
    lo = -1;
    hi = 1;
  }

  const pad = (hi - lo) * 0.1;
  return [lo - pad, hi + pad];
}

let autoFit = false;

if (tokens && !curveVisible()) {
  autoFit = true;

  if (!hasTrig) xScale = W / 20;

  const [yLo, yHi] = sampleYRange();
  yScale = H / (yHi - yLo);
  originY = H + yLo * yScale;
}

function convertX(x) {
  return centerX + x * xScale;
}

function convertY(y) {
  return originY - y * yScale;
}

const xMin = -centerX / xScale;
const xMax = (W - centerX) / xScale;
const yMin = (originY - H) / yScale;
const yMax = originY / yScale;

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
  : niceStepFor(xScale, autoFit ? 50 : 40);

const yStep = niceStepFor(yScale, 40);

const fmt = v => String(parseFloat(v.toPrecision(6)));

const axisY = convertY(0);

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

c.beginPath();
c.moveTo(0, axisY);
c.lineTo(W, axisY);
c.moveTo(centerX, 0);
c.lineTo(centerX, H);
c.strokeStyle = "white";
c.lineWidth = 2;
c.stroke();

c.fillStyle = "white";
c.font = "14px Arial";
c.textAlign = "center";

for (let k = kxMin; k <= kxMax; k++) {
  if (k === 0) continue;

  const gx = convertX(k * xStep);

  if (gx < 20 || gx > W - 20) continue;

  c.fillText(fmt(k * xStep), gx, axisY + 20);
}

for (let k = kyMin; k <= kyMax; k++) {
  if (k === 0) continue;

  const gy = convertY(k * yStep);

  if (gy < 12 || gy > H - 6) continue;

  c.fillText(fmt(k * yStep), centerX + 18, gy + 5);
}

c.fillText("0", centerX + 12, axisY + 20);

if (!tokens) {
  c.fillStyle = "#ff6b6b";
  c.font = "20px Arial";
  c.fillText("Invalid expression: " + expression, centerX, 40);
} else {
  let px = 0;
  let penDown = false;
  let prevPx = 0;
  let prevPy = 0;

  const offScreen = py => py < 0 || py > H;

  function animateGraph() {
    c.beginPath();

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

      const asymptote =
        Math.abs(py - prevPy) > H && offScreen(py) && offScreen(prevPy);

      if (!penDown || asymptote) {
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