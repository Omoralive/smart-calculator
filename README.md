# Scientific Calculator with Graphing

A scientific calculator built with plain HTML, CSS and JavaScript, with no libraries. It has its own expression parser (not `eval`), supports a variable `x`, and can plot any expression on a separate graph page, drawn with the HTML Canvas API.

**Live demo:** [add your link here]

## Features

- **Basic operations:** `+  -  *  /  ^` with correct precedence (`^` is right-associative, so `2^3^2 = 512`)
- **Functions:** `sin  cos  tan  log  ln  √`, and factorial with `!`
- **Trig in degrees:** `sin(30) = 0.5`, `cos(90) = 0` (tiny floating-point errors are cleaned up)
- **Parentheses and unary minus:** `-(2+3)`, `2*-3`
- **Implicit multiplication:** `2x`, `3(4+1)`, `2sin(30)`
- **Variable `x`:** type `x=4` and press `=` to set it, or enter an expression with `x` and the calculator asks for the value and then solves it. `x` can be an expression too, like `x=2+3`
- **Graphing:** the graph button opens a separate page and plots the expression on the display (available when the expression contains `x`, `sin`, `cos` or `tan`)
  - the y-axis automatically fits the curve, so `x^2+4x+16` is always visible
  - trig graphs use a -360° to 360° x-axis
  - gaps and asymptotes (like `tan(90)`) are handled without drawing false lines
  - the curve is drawn with a short animation
- **Error handling:** invalid input shows `Error` instead of crashing

## How it works

Every expression goes through three steps:

1. **Tokenizer:** a regex splits the text into numbers, operators, functions, `x` and parentheses. The tokens are joined back together to check that no character was skipped.
2. **Parser / evaluator:** a recursive-descent parser handles precedence, one function per level: `expr` (`+ -`) → `term` (`* /`, implicit multiplication) → `unary` (`-`) → `power` (`^`) → `postfix` (`!`) → `primary` (numbers, `x`, parentheses, functions).
3. **Evaluation:** the same token list is evaluated for any value of `x`. The graph page tokenizes once, then evaluates it for every pixel column.

## Project structure

```
index.html    calculator page
style.css     styling (use your own file name)
math.js       tokenizer, parser, evaluator (shared by both pages)
script.js     calculator buttons and display logic
graph.html    graph page
graph.js      grid, axes, auto-fit scaling and curve drawing
```

`math.js` must be loaded before `script.js` and `graph.js`:

```html
<script src="math.js"></script>
<script src="script.js"></script>
```

## Running it

No build step. Open `index.html` in a browser, or host the folder on GitHub Pages. Keep all files in the same folder, because the graph button opens `graph.html` and sends the expression in the URL (`graph.html?expr=...`).

Each button needs a `data-value` attribute, for example `data-value="sin"`, `data-value="="`, `data-value="graph"`.

## Known limitations

- No inverse trig functions yet (`asin`, `acos`, `atan`)
- No radians mode
- The graph plots one expression at a time

## Roadmap

- [ ] **Calculus section** (planned): derivatives, integrals and limits
- [ ] Inverse trig functions
- [ ] Degrees / radians toggle
- [ ] Zoom and pan on the graph
- [ ] Plot several expressions on one graph

## What I learned

- Writing a tokenizer and a recursive-descent parser from scratch
- Floating-point errors (`0.1` steps drifting, `sin(180°)` not being exactly `0`) and how to handle them
- The HTML Canvas API: drawing grids, axes, text and curves with paths (`beginPath`, `moveTo`, `lineTo`, `stroke`), converting math coordinates to pixels, handling gaps and asymptotes, and animating with `requestAnimationFrame`
- Passing data between pages through the URL

## Author

Built by Omor.

- LinkedIn: [Omor Faruq](https://www.linkedin.com/in/omor-faruq-207a84298/)
