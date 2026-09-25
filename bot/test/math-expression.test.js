/* math expression.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateArithmetic } from "../src/utils/math-expression.js";
test("safe calculator handles precedence and parentheses", () => {
  assert.equal(evaluateArithmetic("25 * (4 + 2) / 3"), 50);
  assert.equal(evaluateArithmetic("-5 + 2"), -3);
});
test("safe calculator rejects code and division by zero", () => {
  assert.throws(() => evaluateArithmetic("process.exit()"));
  assert.throws(() => evaluateArithmetic("10 / 0"));
});
