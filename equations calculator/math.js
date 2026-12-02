const re = /\d+\.?\d*|\.\d+|sin|cos|tan|log|ln|[x()+\-*/^!√]/g;

function tokenize(str) {
    const text = str.replace(/\s+/g, "");
    const t = text.match(re) || [];
    if (t.join("") !== text) throw new Error("Invalid input");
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
        if (peek() === "-") {
            next();
            return -unary();
        }
        if (peek() === "+") {
            next();
            return unary();
        }
        return power();
    }

    function power() {
        const base = postfix();
        if (peek() === "^") {
            next();
            return Math.pow(base, unary());
        }
        return base;
    }

    function postfix() {
        let r = primary();
        while (peek() === "!") {
            next();
            r = factorial(r);
        }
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