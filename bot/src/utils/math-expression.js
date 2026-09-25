/* math expression: kai commands me use hone wale chhote common helpers. */
const MAX_INPUT_LENGTH = 120;
export function evaluateArithmetic(input) {
  const source = String(input ?? "").trim();
  if (!source || source.length > MAX_INPUT_LENGTH || !/^[0-9+\-*/().%\s]+$/.test(source)) {
    throw new Error("Use only numbers, spaces, parentheses and + - * / % operators.");
  }
  let position = 0;
  const peek = () => source[position];
  const whitespace = () => {
    while (/\s/.test(peek() ?? "")) position += 1;
  };
  function primary() {
    whitespace();
    if (peek() === "(") {
      position += 1;
      const value = expression();
      whitespace();
      if (peek() !== ")") throw new Error("A closing parenthesis is missing.");
      position += 1;
      return value;
    }
    const start = position;
    while (/[0-9.]/.test(peek() ?? "")) position += 1;
    const raw = source.slice(start, position);
    if (!raw || (raw.match(/\./g)?.length ?? 0) > 1) throw new Error("Invalid number in expression.");
    return Number(raw);
  }
  function unary() {
    whitespace();
    if (peek() === "+") {
      position += 1;
      return unary();
    }
    if (peek() === "-") {
      position += 1;
      return -unary();
    }
    return primary();
  }
  function term() {
    let value = unary();
    while (true) {
      whitespace();
      const operator = peek();
      if (!["*", "/", "%"].includes(operator)) break;
      position += 1;
      const right = unary();
      if ((operator === "/" || operator === "%") && right === 0) throw new Error("Division by zero is not allowed.");
      value = operator === "*" ? value * right : operator === "/" ? value / right : value % right;
    }
    return value;
  }
  function expression() {
    let value = term();
    while (true) {
      whitespace();
      const operator = peek();
      if (operator !== "+" && operator !== "-") break;
      position += 1;
      const right = term();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }
  const result = expression();
  whitespace();
  if (position !== source.length || !Number.isFinite(result) || Math.abs(result) > 1e15) {
    throw new Error("Expression is invalid or the result is too large.");
  }
  return result;
}
