const buttons = document.getElementsByClassName("buttons");
const display = document.getElementById("display");

let xValue = null;   
let pending = null;  
const re = /\d+\.?\d*|\.\d+|sin|cos|tan|log|ln|[x()+\-*/^!√]/g;

function tokenize(str) {
  const clean = str.replace(/\s+/g, "");
  const t = clean.match(re) || [];
  if (t.join("") !== clean) throw new Error("Invalid input");
  return t.map(s => (isNaN(s) ? s : Number(s)));
}


const toRad = deg => deg * Math.PI / 180;
const clean = v => (Math.abs(v) < 1e-12 ? 0 : v);

const FUNCS = {
  sin: x => clean(Math.sin(toRad(x))),
  cos: x => clean(Math.cos(toRad(x))),
  tan: x => {
    if (x % 180 === 90 || x % 180 === -90) throw new Error("tan undefined");
    return clean(Math.tan(toRad(x)));
  },
  log: Math.log10,
  ln: Math.log,
  "√": Math.sqrt,
};

function factorial(n) {
  if (!Number.isInteger(n) || n < 0) throw new Error("Bad factorial");
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}


function evaluate(tokens, xValue) {
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function expr() {
    let r = term();
    while (peek() === "+" || peek() === "-") {
      const op = next();
      const v = term();
      r = op === "+" ? r + v : r - v;
    }
    return r;
  }

  function term() {
    let r = unary();
    while (true) {
      const t = peek();
      if (t === "*" || t === "/") {
        next();
        const v = unary();
        r = t === "*" ? r * v : r / v;
      } else if (
        typeof t === "number" || t === "x" || t === "(" ||
        (typeof t === "string" && t in FUNCS)
      ) {
        r *= unary(); 
      } else break;
    }
    return r;
  }

  function unary() {
    if (peek() === "-") { next(); return -unary(); }
    if (peek() === "+") { next(); return unary(); }
    return power();
  }

  function power() {
    const base = postfix();
    if (peek() === "^") { next(); return Math.pow(base, unary()); } 
    return base;
  }

  function postfix() {
    let r = primary();
    while (peek() === "!") { next(); r = factorial(r); }
    return r;
  }

  function primary() {
    const t = next();
    if (typeof t === "number") return t;
    if (t === "x") {
      if (xValue === null) throw new Error("x not set");
      return xValue;
    }
    if (t === "(") {
      const r = expr();
      if (next() !== ")") throw new Error("Missing )");
      return r;
    }
    if (typeof t === "string" && t in FUNCS) return FUNCS[t](primary());
    throw new Error("Unexpected token: " + t);
  }

  const result = expr();
  if (pos < tokens.length) throw new Error("Unexpected token: " + peek());
  if (!isFinite(result)) throw new Error("Math error");
  return result;
}

function formatResult(num) {
  return parseFloat(num.toPrecision(12));
}


for (let i = 0; i < buttons.length; i++) {
  buttons[i].addEventListener("click", function () {
    const value = buttons[i].dataset.value;

    if (display.value === "Error") display.value = "";

    if (value === "AC") {
      display.value = "";
      display.placeholder = "Type number here";
      xValue = null;
      pending = null;
      return;
    }

    if (value === "del") {
      display.value = display.value.slice(0, -1);
      return;
    }

    if (value === "graph") {
        const text = display.value.replace(/\s+/g, "");

  
        if (!/x|sin|cos|tan/.test(text) || /^x=/.test(text)) {
            display.placeholder = "Use x, sin, cos or tan to graph";
            return;
            }

         try {
            tokenize(text);   
             } catch (e) {
             display.value = "Error";
             return;
            }

            window.location.href = "graph.html?expr=" + encodeURIComponent(text);
            return;
                        }

    if (value === "=") {
      try {
        const text = display.value.replace(/\s+/g, "");

        const m = text.match(/^x=(.+)$/);
        if (m) {
          xValue = evaluate(tokenize(m[1]), null);

          if (pending !== null) {
    
            display.value = formatResult(evaluate(tokenize(pending), xValue));
            pending = null;
          } else {
            display.value = "";
            display.placeholder = "x = " + formatResult(xValue);
          }
          return;
        }

        const tokens = tokenize(text);

        if (tokens.includes("x") && xValue === null) {
          pending = text;
          display.value = "x=";
          return;
        }

        display.value = formatResult(evaluate(tokens, xValue));
      } catch (e) {
        display.value = "Error";
        pending = null;
      }
      return;
    }

    display.value += value;
  });
}