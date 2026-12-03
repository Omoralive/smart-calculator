const expression = new URLSearchParams(window.location.search).get("expr");
let canvas = document.querySelector("canvas");
const tokens = tokenize(expression);  

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let c = canvas.getContext("2d");

let centerX = canvas.width / 2;
let centerY = canvas.height / 2;

let scale = 40; 

function convertX(x) {
    return centerX + x * scale;
}

function convertY(y) {
    return centerY - y * scale;
}

c.strokeStyle = "#b6c8cc";
c.lineWidth = 1;

//vertical grid lines (right side)
for (let x = centerX; x <= canvas.width; x += scale) {

    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, canvas.height);
    c.stroke();
}

//vertical grid lines (left side)
for (let x = centerX - scale; x >= 0; x -= scale) {

    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, canvas.height);
    c.stroke();
}

//horizontal grid lines (bottom side)
for (let y = centerY; y <= canvas.height; y += scale) {

    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(canvas.width, y);
    c.stroke();
}

//horizontal grid lines (top side)
for (let y = centerY - scale; y >= 0; y -= scale) {

    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(canvas.width, y);
    c.stroke();
}

//drawing X and Y axis

// X-axis
c.beginPath();
c.moveTo(0, centerY);
c.lineTo(canvas.width, centerY);

// Y-axis
c.moveTo(centerX, 0);
c.lineTo(centerX, canvas.height);

c.strokeStyle = "white";
c.lineWidth = 2;
c.stroke();

c.fillStyle = "white";
c.font = "14px Arial";
c.textAlign = "center";

// X-axis labels
let maxX = Math.floor(centerX / scale);

for (let x = -maxX; x <= maxX; x++) {

    let canvasX = convertX(x);

    c.fillText(x, canvasX, centerY + 20); //display co ordinates number

}

// Y-axis labels
let maxY = Math.floor(centerY / scale);

for (let y = -maxY; y <= maxY; y++) {

    let canvasY = convertY(y);

    c.fillText(y, centerX + 15, canvasY);

}

c.beginPath();

let i = 0;
let maxSteps = maxX * 20;

function animateGraph() {

    if (i > maxSteps) return;

    const x = -maxX + i * 0.1;
    const y = evaluate(tokens, x);

    if (i === 0) {
        c.beginPath();
        c.moveTo(convertX(x), convertY(y));
    } else {
        c.lineTo(convertX(x), convertY(y));
    }

    c.strokeStyle = "blue";
    c.lineWidth = 2;
    c.stroke();

    i++;

    requestAnimationFrame(animateGraph);
}

animateGraph();