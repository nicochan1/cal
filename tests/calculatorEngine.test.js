import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_STATE,
  calculatorReducer,
} from '../src/engine/calculatorReducer.js';
import { evaluateExpression } from '../src/engine/expressionParser.js';
import {
  formatExpressionForDisplay,
  formatResult,
  getDisplayFontScale,
} from '../src/engine/formatters.js';

function runActions(actions, initialState = INITIAL_STATE) {
  return actions.reduce(calculatorReducer, initialState);
}

test('basic operations and operator precedence', () => {
  assert.deepEqual(evaluateExpression('2+3*4'), { ok: true, value: 14 });
  assert.deepEqual(evaluateExpression('(2+3)*4'), { ok: true, value: 20 });
  assert.deepEqual(evaluateExpression('18/3-2*2'), { ok: true, value: 2 });
});

test('floating-point precision normalization', () => {
  assert.deepEqual(evaluateExpression('0.1+0.2'), { ok: true, value: 0.3 });
  assert.deepEqual(evaluateExpression('0.3-0.1'), { ok: true, value: 0.2 });
  assert.deepEqual(evaluateExpression('0.1*0.2'), { ok: true, value: 0.02 });
});

test('context-aware percentages', () => {
  assert.deepEqual(evaluateExpression('100+10%'), { ok: true, value: 110 });
  assert.deepEqual(evaluateExpression('100-20%'), { ok: true, value: 80 });
  assert.deepEqual(evaluateExpression('200*15%'), { ok: true, value: 30 });
  assert.deepEqual(evaluateExpression('50%'), { ok: true, value: 0.5 });
  assert.deepEqual(evaluateExpression('200/50%'), { ok: true, value: 400 });
});

test('negative numbers, unary negation, and power precedence', () => {
  assert.deepEqual(evaluateExpression('-5+3'), { ok: true, value: -2 });
  assert.deepEqual(evaluateExpression('-(2+3)'), { ok: true, value: -5 });
  assert.deepEqual(evaluateExpression('2*-3'), { ok: true, value: -6 });
  assert.deepEqual(evaluateExpression('2^-3'), { ok: true, value: 0.125 });
  assert.deepEqual(evaluateExpression('-2^2'), { ok: true, value: -4 });
  assert.deepEqual(evaluateExpression('(-2)^2'), { ok: true, value: 4 });
  assert.deepEqual(evaluateExpression('2^3^2'), { ok: true, value: 512 });
});

test('scientific functions in DEG and RAD modes', () => {
  assert.deepEqual(evaluateExpression('sin(30)', { angleMode: 'DEG' }), {
    ok: true,
    value: 0.5,
  });
  assert.deepEqual(evaluateExpression('sin(180)', { angleMode: 'DEG' }), {
    ok: true,
    value: 0,
  });
  assert.deepEqual(evaluateExpression('cos(90)', { angleMode: 'DEG' }), {
    ok: true,
    value: 0,
  });
  assert.deepEqual(evaluateExpression('sin(π/2)', { angleMode: 'RAD' }), {
    ok: true,
    value: 1,
  });
  assert.deepEqual(evaluateExpression('sqrt(144)'), { ok: true, value: 12 });
  assert.deepEqual(evaluateExpression('log(1000)'), { ok: true, value: 3 });
  assert.deepEqual(evaluateExpression('ln(e)'), { ok: true, value: 1 });
  assert.deepEqual(evaluateExpression('5!'), { ok: true, value: 120 });
  assert.deepEqual(evaluateExpression('0!'), { ok: true, value: 1 });
  assert.deepEqual(evaluateExpression('2^10'), { ok: true, value: 1024 });
  assert.deepEqual(evaluateExpression('sin(30'), { ok: true, value: 0.5 });
  assert.deepEqual(evaluateExpression('1e-5*100000'), { ok: true, value: 1 });
});

test('implicit multiplication', () => {
  assert.deepEqual(evaluateExpression('2(3+4)'), { ok: true, value: 14 });
  assert.deepEqual(evaluateExpression('(1+2)(3+4)'), { ok: true, value: 21 });
  const twoPi = evaluateExpression('2π');
  assert.equal(twoPi.ok, true);
  assert.ok(Math.abs(twoPi.value - 2 * Math.PI) < 1e-10);
  assert.deepEqual(evaluateExpression('3sin(30)', { angleMode: 'DEG' }), {
    ok: true,
    value: 1.5,
  });
  assert.deepEqual(evaluateExpression('2√(9)'), { ok: true, value: 6 });
});

test('error handling for divide by zero, domain, overflow, and syntax', () => {
  const divZero = evaluateExpression('1/0');
  assert.equal(divZero.ok, false);
  assert.equal(divZero.errorCode, 'DIVIDE_BY_ZERO');

  const negSqrt = evaluateExpression('sqrt(-4)');
  assert.equal(negSqrt.ok, false);
  assert.equal(negSqrt.errorCode, 'DOMAIN_ERROR');

  const tan90 = evaluateExpression('tan(90)', { angleMode: 'DEG' });
  assert.equal(tan90.ok, false);
  assert.equal(tan90.errorCode, 'DOMAIN_ERROR');

  const negFact = evaluateExpression('(-2)!');
  assert.equal(negFact.ok, false);
  assert.equal(negFact.errorCode, 'DOMAIN_ERROR');

  const bigFact = evaluateExpression('171!');
  assert.equal(bigFact.ok, false);
  assert.equal(bigFact.errorCode, 'OVERFLOW');

  const badSyntax = evaluateExpression('2+*3');
  assert.equal(badSyntax.ok, false);
  assert.equal(badSyntax.errorCode, 'SYNTAX_ERROR');
});

test('formatters output clean readable values', () => {
  assert.equal(formatResult(1234567.89), '1,234,567.89');
  assert.equal(formatResult(-0), '0');
  assert.equal(formatResult(1e12), '1e+12');
  assert.equal(formatResult(1e-8), '1e-8');
  assert.equal(formatExpressionForDisplay('12*3/4-5+sqrt(9)'), '12 × 3 ÷ 4 − 5 + √(9)');
  assert.equal(formatExpressionForDisplay('-5+2*-3'), '-5 + 2 × -3');
  assert.equal(getDisplayFontScale('12345'), 'lg');
  assert.equal(getDisplayFontScale('123456789012'), 'md');
  assert.equal(getDisplayFontScale('1234567890123456'), 'sm');
  assert.equal(getDisplayFontScale('12345678901234567890'), 'xs');
});

test('reducer workflows: reset on digit after =, continue on operator, backspace, sign, memory, history', () => {
  // 2 + 3 = 5, then digit 9 resets to 9
  const afterEval = runActions([
    { type: 'INPUT_DIGIT', digit: '2' },
    { type: 'INPUT_OPERATOR', operator: '+' },
    { type: 'INPUT_DIGIT', digit: '3' },
    { type: 'EVALUATE' },
  ]);
  assert.equal(afterEval.result, '5');
  assert.equal(afterEval.justEvaluated, true);
  assert.equal(afterEval.history.length, 1);

  const afterDigit = calculatorReducer(afterEval, { type: 'INPUT_DIGIT', digit: '9' });
  assert.equal(afterDigit.expression, '9');
  assert.equal(afterDigit.justEvaluated, false);
  assert.equal(afterDigit.lastExpression, '');

  // Operator after = continues from previous result: 5 * 4 = 20
  const continued = runActions(
    [
      { type: 'INPUT_OPERATOR', operator: '*' },
      { type: 'INPUT_DIGIT', digit: '4' },
      { type: 'EVALUATE' },
    ],
    afterEval,
  );
  assert.equal(continued.result, '20');
  assert.equal(continued.history.length, 2);

  // Backspace removes whole multi-character function token sin(
  const withFn = runActions([
    { type: 'INPUT_DIGIT', digit: '2' },
    { type: 'INPUT_FUNCTION', fn: 'sin(' },
  ]);
  assert.equal(withFn.expression, '2sin(');
  const afterBack = calculatorReducer(withFn, { type: 'BACKSPACE' });
  assert.equal(afterBack.expression, '2');

  // Toggle sign on active number
  const toggled = runActions([
    { type: 'INPUT_DIGIT', digit: '4' },
    { type: 'INPUT_DIGIT', digit: '2' },
    { type: 'TOGGLE_SIGN' },
  ]);
  assert.equal(toggled.expression, '-42');
  const untoggled = calculatorReducer(toggled, { type: 'TOGGLE_SIGN' });
  assert.equal(untoggled.expression, '42');

  // Memory M+, MR, MC
  const memAdded = runActions([
    { type: 'INPUT_DIGIT', digit: '7' },
    { type: 'MEMORY_ACTION', op: 'M+' },
    { type: 'CLEAR' },
    { type: 'MEMORY_ACTION', op: 'MR' },
  ]);
  assert.equal(memAdded.hasMemory, true);
  assert.equal(memAdded.memory, 7);
  assert.equal(memAdded.expression, '7');

  const memCleared = calculatorReducer(memAdded, { type: 'MEMORY_ACTION', op: 'MC' });
  assert.equal(memCleared.hasMemory, false);
  assert.equal(memCleared.memory, 0);

  // History recall after operator appends
  const recalled = runActions(
    [
      { type: 'INPUT_DIGIT', digit: '3' },
      { type: 'INPUT_OPERATOR', operator: '+' },
      { type: 'LOAD_HISTORY_ITEM', item: afterEval.history[0] },
      { type: 'EVALUATE' },
    ],
    afterEval,
  );
  assert.equal(recalled.result, '8');

  // Constant e after digit avoids 2e+3 scientific notation collision
  const eulerExpr = runActions([
    { type: 'INPUT_DIGIT', digit: '2' },
    { type: 'INPUT_CONSTANT', constant: 'e' },
    { type: 'INPUT_OPERATOR', operator: '+' },
    { type: 'INPUT_DIGIT', digit: '3' },
    { type: 'EVALUATE' },
  ]);
  assert.ok(Math.abs(eulerExpr.rawResult - (2 * Math.E + 3)) < 1e-10);
});
