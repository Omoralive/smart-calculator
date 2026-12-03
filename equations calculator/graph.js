
const expression = new URLSearchParams(window.location.search).get("expr") || "";
const canvas = document.querySelector("canvas");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const c = canvas.getContext("2d");

const centerX = canvas.width / 2;
const centerY = canvas.height / 2;

const hasTrig = /sin|cos|tan/.test(expression);

const xScale = hasTrig ? canvas.width / 720 : 40;
const yScale = hasTrig ? canvas.height / 4 : 40;

const xStep = hasTrig ? 30 : 1;
const yStep = hasTrig ? 0.5 : 1;

function convertX(x) {
  return centerX + x * xScale;
}

function convertY(y) {
  return centerY - y * yScale;
}

let tokens = null;

try {
  tokens = tokenize(expression);
} catch (e) {
  tokens = null;
}

const xPx = xStep * xScale;
const yPx = yStep * yScale;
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

c.beginPath();
c.moveTo(0, centerY);
c.lineTo(canvas.width, centerY);
c.moveTo(centerX, 0);
c.lineTo(centerX, canvas.height);
c.strokeStyle = "white";
c.lineWidth = 2;
c.stroke();

c.fillStyle = "white";
c.font = "14px Arial";
c.textAlign = "center";

for (let k = -countX; k <= countX; k++) {
  if (k === 0) continue;
  c.fillText(String(k * xStep), centerX + k * xPx, centerY + 20);
}

for (let k = -countY; k <= countY; k++) {
  if (k === 0) continue;
  c.fillText(String(k * yStep), centerX + 18, centerY - k * yPx + 5);
}

c.fillText("0", centerX + 12, centerY + 20);

if (!tokens) {
  c.fillStyle = "#ff6b6b";
  c.font = "20px Arial";
  c.fillText("Invalid expression: " + expression, centerX, 40);
} else {

  let px = 0;
  let penDown = false;
  let prevPy = 0;

  function animateGraph() {

    c.beginPath();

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

      if (!penDown || Math.abs(py - prevPy) > canvas.height) {
        c.moveTo(px, py);
        penDown = true;
      } else {
        c.lineTo(px, py);
      }

      prevPy = py;
    }

    c.strokeStyle = "#4da3ff";
    c.lineWidth = 2.5;
    c.stroke();

    if (px <= canvas.width) {
      requestAnimationFrame(animateGraph);
    }
  }

  animateGraph();
}
