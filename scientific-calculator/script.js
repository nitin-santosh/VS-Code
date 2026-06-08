const display = document.getElementById("display");
const keypad = document.querySelector(".keypad");

let expression = "0";
let mode = "deg";
let memoryValue = 0;

const fnMap = {
  sin: (x) => Math.sin(toRadians(x)),
  cos: (x) => Math.cos(toRadians(x)),
  tan: (x) => Math.tan(toRadians(x)),
  asin: (x) => fromRadians(Math.asin(x)),
  acos: (x) => fromRadians(Math.acos(x)),
  atan: (x) => fromRadians(Math.atan(x)),
  sqrt: (x) => Math.sqrt(x),
  abs: (x) => Math.abs(x),
  log: (x) => Math.log10(x),
  ln: (x) => Math.log(x),
  fact: (x) => factorial(x),
};

function toRadians(value) {
  return mode === "deg" ? (value * Math.PI) / 180 : value;
}

function fromRadians(value) {
  return mode === "deg" ? (value * 180) / Math.PI : value;
}

function factorial(value) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error("Factorial only works with non-negative integers");
  }

  if (value > 170) {
    throw new Error("Value too large for factorial");
  }

  let result = 1;
  for (let i = 2; i <= value; i += 1) {
    result *= i;
  }
  return result;
}

function setExpression(next) {
  expression = next || "0";
  display.value = expression;
}

function appendValue(value) {
  if (expression === "0" && value !== ".") {
    setExpression(value);
    return;
  }

  setExpression(expression + value);
}

function appendFunction(name) {
  if (name === "pow") {
    appendValue("^");
    return;
  }

  if (name === "fact") {
    appendValue("!");
    return;
  }

  appendValue(`${name}(`);
}

function clearAll() {
  setExpression("0");
}

function deleteLast() {
  if (expression.length <= 1) {
    setExpression("0");
    return;
  }

  setExpression(expression.slice(0, -1));
}

function tokenize(input) {
  const tokens = [];
  const sanitized = input.replace(/\s+/g, "");
  let i = 0;

  while (i < sanitized.length) {
    const ch = sanitized[i];

    if (/\d|\./.test(ch)) {
      let number = ch;
      i += 1;
      while (i < sanitized.length && /\d|\./.test(sanitized[i])) {
        number += sanitized[i];
        i += 1;
      }
      if ((number.match(/\./g) || []).length > 1) {
        throw new Error("Invalid number format");
      }
      tokens.push({ type: "number", value: Number(number) });
      continue;
    }

    if (/[a-z]/i.test(ch)) {
      let identifier = ch;
      i += 1;
      while (i < sanitized.length && /[a-z]/i.test(sanitized[i])) {
        identifier += sanitized[i];
        i += 1;
      }

      if (identifier === "PI") {
        tokens.push({ type: "number", value: Math.PI });
      } else if (identifier === "E") {
        tokens.push({ type: "number", value: Math.E });
      } else {
        tokens.push({ type: "func", value: identifier });
      }
      continue;
    }

    if ("+-*/%^(),!".includes(ch)) {
      tokens.push({ type: "symbol", value: ch });
      i += 1;
      continue;
    }

    throw new Error(`Unexpected token: ${ch}`);
  }

  return tokens;
}

function parseAndEvaluate(input) {
  const tokens = tokenize(input);
  let position = 0;

  function peek() {
    return tokens[position];
  }

  function consume(expected) {
    const token = tokens[position];
    if (!token || (expected && token.value !== expected)) {
      throw new Error("Unexpected expression");
    }
    position += 1;
    return token;
  }

  function parsePrimary() {
    const token = peek();

    if (!token) {
      throw new Error("Expression is incomplete");
    }

    if (token.type === "symbol" && token.value === "(") {
      consume("(");
      const value = parseExpression();
      consume(")");
      return value;
    }

    if (token.type === "number") {
      consume();
      return token.value;
    }

    if (token.type === "symbol" && token.value === "-") {
      consume("-");
      return -parsePrimary();
    }

    if (token.type === "func") {
      const fnToken = consume();
      consume("(");
      const arg = parseExpression();
      consume(")");

      const fn = fnMap[fnToken.value];
      if (!fn) {
        throw new Error(`Unknown function: ${fnToken.value}`);
      }
      const result = fn(arg);
      if (!Number.isFinite(result)) {
        throw new Error("Math domain error");
      }
      return result;
    }

    throw new Error("Invalid expression");
  }

  function parsePostfix() {
    let value = parsePrimary();

    while (peek() && peek().type === "symbol" && peek().value === "!") {
      consume("!");
      value = factorial(value);
    }

    return value;
  }

  function parsePower() {
    let left = parsePostfix();

    while (peek() && peek().type === "symbol" && peek().value === "^") {
      consume("^");
      const right = parsePower();
      left = Math.pow(left, right);
      if (!Number.isFinite(left)) {
        throw new Error("Result overflow");
      }
    }

    return left;
  }

  function parseTerm() {
    let value = parsePower();

    while (peek() && peek().type === "symbol" && "*/%".includes(peek().value)) {
      const op = consume().value;
      const rhs = parsePower();

      if ((op === "/" || op === "%") && rhs === 0) {
        throw new Error("Cannot divide by zero");
      }

      if (op === "*") value *= rhs;
      if (op === "/") value /= rhs;
      if (op === "%") value %= rhs;
    }

    return value;
  }

  function parseExpression() {
    let value = parseTerm();

    while (peek() && peek().type === "symbol" && "+-".includes(peek().value)) {
      const op = consume().value;
      const rhs = parseTerm();
      if (op === "+") value += rhs;
      if (op === "-") value -= rhs;
    }

    return value;
  }

  const result = parseExpression();
  if (position < tokens.length) {
    throw new Error("Unexpected trailing tokens");
  }

  if (!Number.isFinite(result)) {
    throw new Error("Calculation overflow");
  }

  return Number(result.toPrecision(12));
}

function evaluateExpression() {
  try {
    const result = parseAndEvaluate(expression);
    setExpression(String(result));
  } catch {
    setExpression("Error");
  }
}

function readCurrentValue() {
  if (expression === "Error") {
    return null;
  }

  try {
    return parseAndEvaluate(expression);
  } catch {
    return null;
  }
}

function handleMemory(action) {
  if (action === "mc") {
    memoryValue = 0;
    return;
  }

  if (action === "mr") {
    setExpression(String(Number(memoryValue.toPrecision(12))));
    return;
  }

  const current = readCurrentValue();
  if (current === null) {
    return;
  }

  if (action === "mplus") {
    memoryValue += current;
  }

  if (action === "mminus") {
    memoryValue -= current;
  }

  if (!Number.isFinite(memoryValue)) {
    memoryValue = 0;
  }
}

function toggleMode(button) {
  mode = mode === "deg" ? "rad" : "deg";
  button.textContent = mode.toUpperCase();
}

keypad.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const action = button.dataset.action;
  const value = button.dataset.value;

  if (expression === "Error" && action !== "clear") {
    clearAll();
  }

  switch (action) {
    case "num":
    case "op":
    case "paren":
      appendValue(value);
      break;
    case "dot": {
      const chunk = expression.split(/[^\d.]/).pop();
      if (!chunk.includes(".")) {
        appendValue(value);
      }
      break;
    }
    case "func":
      appendFunction(value);
      break;
    case "const":
      appendValue(value);
      break;
    case "mode":
      toggleMode(button);
      break;
    case "memory":
      handleMemory(value);
      break;
    case "delete":
      deleteLast();
      break;
    case "clear":
      clearAll();
      break;
    case "equals":
      evaluateExpression();
      break;
    default:
      break;
  }
});

window.addEventListener("keydown", (event) => {
  const { key } = event;

  if (/\d/.test(key)) {
    appendValue(key);
    return;
  }

  if ("+-*/%^()".includes(key)) {
    appendValue(key);
    return;
  }

  if (key === ".") {
    const chunk = expression.split(/[^\d.]/).pop();
    if (!chunk.includes(".")) {
      appendValue(".");
    }
    return;
  }

  if (key === "Backspace") {
    deleteLast();
    return;
  }

  if (key === "Escape") {
    clearAll();
    return;
  }

  if (key === "Enter" || key === "=") {
    event.preventDefault();
    evaluateExpression();
  }
});
