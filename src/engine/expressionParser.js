/**
 * Pure, zero-eval recursive-descent expression parser and evaluator.
 */

export const ERROR_MESSAGES = {
  DIVIDE_BY_ZERO: '不能除以 0',
  DOMAIN_ERROR: '數值超出定義域',
  OVERFLOW: '數值溢位',
  SYNTAX_ERROR: '算式格式錯誤',
};

class EvalError extends Error {
  constructor(code) {
    super(ERROR_MESSAGES[code] || ERROR_MESSAGES.SYNTAX_ERROR);
    this.code = code;
  }
}

/**
 * Normalizes floating-point values to avoid IEEE-754 representation artifacts
 * (e.g. 0.1 + 0.2 -> 0.3, -0 -> 0).
 */
export function normalizeNumber(num) {
  if (typeof num !== 'number' || Number.isNaN(num) || !Number.isFinite(num)) {
    return num;
  }
  if (num === 0) return 0;
  const rounded = Number(num.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'log',
  'ln',
  'abs',
]);

function tokenize(raw) {
  const input = String(raw ?? '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt')
    .trim();

  if (!input) {
    throw new EvalError('SYNTAX_ERROR');
  }

  const tokens = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Numbers: integer, decimal, leading dot (.5), or scientific notation (1e-5, 1.2e+3)
    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < input.length && /[0-9]/.test(input[i + 1]))) {
      const start = i;
      while (i < input.length && /[0-9]/.test(input[i])) i += 1;
      if (i < input.length && input[i] === '.') {
        i += 1;
        while (i < input.length && /[0-9]/.test(input[i])) i += 1;
      }
      // Scientific notation only when e/E is followed by optional +/- and at least one digit
      if (
        i < input.length &&
        (input[i] === 'e' || input[i] === 'E') &&
        /^[eE][+-]?\d/.test(input.slice(i))
      ) {
        i += 1;
        if (input[i] === '+' || input[i] === '-') {
          i += 1;
        }
        while (i < input.length && /[0-9]/.test(input[i])) i += 1;
      }

      const rawNum = input.slice(start, i);
      const value = Number(rawNum);
      if (Number.isNaN(value)) {
        throw new EvalError('SYNTAX_ERROR');
      }
      if (!Number.isFinite(value)) {
        throw new EvalError('OVERFLOW');
      }
      tokens.push({ type: 'NUMBER', value });
      continue;
    }

    if (ch === '.') {
      // Standalone dot with no trailing digits (e.g. "5." is valid only? No, treat bare "." as syntax error, or "5."? Wait: regex above handles "5." because it starts with digit 5)
      throw new EvalError('SYNTAX_ERROR');
    }

    if (ch === 'π') {
      tokens.push({ type: 'CONST', value: 'π' });
      i += 1;
      continue;
    }

    // Identifiers: functions or constant e / pi
    if (/[a-zA-Z]/.test(ch)) {
      const start = i;
      while (i < input.length && /[a-zA-Z]/.test(input[i])) i += 1;
      const word = input.slice(start, i).toLowerCase();

      if (word === 'pi') {
        tokens.push({ type: 'CONST', value: 'π' });
      } else if (word === 'e') {
        tokens.push({ type: 'CONST', value: 'e' });
      } else if (FUNCTIONS.has(word)) {
        tokens.push({ type: 'FUNC', value: word });
      } else {
        throw new EvalError('SYNTAX_ERROR');
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'OP', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i += 1;
      continue;
    }

    if (ch === '%' || ch === '!') {
      tokens.push({ type: 'POSTFIX', value: ch });
      i += 1;
      continue;
    }

    throw new EvalError('SYNTAX_ERROR');
  }

  // Auto-close unmatched trailing open parentheses (e.g., "sin(30" -> "sin(30)")
  let openParens = 0;
  for (const tok of tokens) {
    if (tok.type === 'LPAREN') openParens += 1;
    else if (tok.type === 'RPAREN') {
      if (openParens === 0) {
        throw new EvalError('SYNTAX_ERROR');
      }
      openParens -= 1;
    }
  }
  while (openParens > 0) {
    tokens.push({ type: 'RPAREN', value: ')' });
    openParens -= 1;
  }

  return tokens;
}

function factorial(n) {
  const normalized = normalizeNumber(n);
  if (!Number.isInteger(normalized) || normalized < 0) {
    throw new EvalError('DOMAIN_ERROR');
  }
  if (normalized > 170) {
    throw new EvalError('OVERFLOW');
  }
  let res = 1;
  for (let k = 2; k <= normalized; k += 1) {
    res *= k;
  }
  return res;
}

function evalFunction(name, arg, angleMode) {
  if (Number.isNaN(arg)) throw new EvalError('DOMAIN_ERROR');

  switch (name) {
    case 'sin': {
      if (angleMode === 'DEG') {
        const deg = normalizeNumber(arg);
        const mod = ((deg % 360) + 360) % 360;
        if (mod === 0 || mod === 180) return 0;
        if (mod === 90) return 1;
        if (mod === 270) return -1;
        return normalizeNumber(Math.sin((deg * Math.PI) / 180));
      }
      const res = Math.sin(arg);
      if (Math.abs(arg) >= 1 && Math.abs(res) < 1e-15) return 0;
      return normalizeNumber(res);
    }

    case 'cos': {
      if (angleMode === 'DEG') {
        const deg = normalizeNumber(arg);
        const mod = ((deg % 360) + 360) % 360;
        if (mod === 90 || mod === 270) return 0;
        if (mod === 0) return 1;
        if (mod === 180) return -1;
        return normalizeNumber(Math.cos((deg * Math.PI) / 180));
      }
      const res = Math.cos(arg);
      if (Math.abs(arg) >= 1 && Math.abs(res) < 1e-15) return 0;
      return normalizeNumber(res);
    }

    case 'tan': {
      if (angleMode === 'DEG') {
        const deg = normalizeNumber(arg);
        const mod = ((deg % 360) + 360) % 360;
        if (mod === 90 || mod === 270) {
          throw new EvalError('DOMAIN_ERROR');
        }
        if (mod === 0 || mod === 180) return 0;
        if (mod === 45 || mod === 225) return 1;
        if (mod === 135 || mod === 315) return -1;
        return normalizeNumber(Math.tan((deg * Math.PI) / 180));
      }
      if (Math.abs(Math.cos(arg)) < 1e-15) {
        throw new EvalError('DOMAIN_ERROR');
      }
      const res = Math.tan(arg);
      if (Math.abs(arg) >= 1 && Math.abs(res) < 1e-15) return 0;
      return normalizeNumber(res);
    }

    case 'asin': {
      const clamped = normalizeNumber(arg);
      if (clamped < -1 || clamped > 1) throw new EvalError('DOMAIN_ERROR');
      const rad = Math.asin(clamped);
      return normalizeNumber(angleMode === 'DEG' ? (rad * 180) / Math.PI : rad);
    }

    case 'acos': {
      const clamped = normalizeNumber(arg);
      if (clamped < -1 || clamped > 1) throw new EvalError('DOMAIN_ERROR');
      const rad = Math.acos(clamped);
      return normalizeNumber(angleMode === 'DEG' ? (rad * 180) / Math.PI : rad);
    }

    case 'atan': {
      const rad = Math.atan(arg);
      return normalizeNumber(angleMode === 'DEG' ? (rad * 180) / Math.PI : rad);
    }

    case 'sqrt': {
      if (arg < 0) throw new EvalError('DOMAIN_ERROR');
      return normalizeNumber(Math.sqrt(arg));
    }

    case 'log': {
      if (arg <= 0) throw new EvalError('DOMAIN_ERROR');
      return normalizeNumber(Math.log10(arg));
    }

    case 'ln': {
      if (arg <= 0) throw new EvalError('DOMAIN_ERROR');
      return normalizeNumber(Math.log(arg));
    }

    case 'abs': {
      return normalizeNumber(Math.abs(arg));
    }

    default:
      throw new EvalError('SYNTAX_ERROR');
  }
}

/**
 * Evaluates a mathematical expression string cleanly.
 *
 * @param {string} rawExpression
 * @param {{ angleMode?: 'DEG' | 'RAD' }} [options]
 * @returns {{ ok: true, value: number } | { ok: false, errorCode: string, errorMessage: string }}
 */
export function evaluateExpression(rawExpression, options = {}) {
  const angleMode = options.angleMode === 'RAD' ? 'RAD' : 'DEG';

  try {
    const tokens = tokenize(rawExpression);
    let pos = 0;

    const peek = () => tokens[pos] || null;
    const consume = () => {
      const tok = tokens[pos];
      pos += 1;
      return tok;
    };

    const canStartImplicitFactor = (tok) => {
      if (!tok) return false;
      return (
        tok.type === 'LPAREN' ||
        tok.type === 'FUNC' ||
        tok.type === 'CONST' ||
        tok.type === 'NUMBER'
      );
    };

    function parseExpr() {
      let left = parseTermMeta().value;

      while (true) {
        const tok = peek();
        if (!tok || tok.type !== 'OP' || (tok.value !== '+' && tok.value !== '-')) {
          break;
        }
        const op = consume().value;
        const rightTerm = parseTermMeta();

        if (rightTerm.isStandalonePercent) {
          const delta = left * rightTerm.percentFactor;
          left = op === '+' ? left + delta : left - delta;
        } else {
          left = op === '+' ? left + rightTerm.value : left - rightTerm.value;
        }
      }

      return left;
    }

    function parseTermMeta() {
      const first = parseUnaryMeta();
      let left = first.value;
      let isStandalonePercent = first.isStandalonePercent;
      const percentFactor = first.percentFactor;

      while (true) {
        const tok = peek();
        if (tok && tok.type === 'OP' && (tok.value === '*' || tok.value === '/')) {
          isStandalonePercent = false;
          const op = consume().value;
          const right = parseUnaryMeta().value;
          if (op === '*') {
            left *= right;
          } else {
            if (right === 0) throw new EvalError('DIVIDE_BY_ZERO');
            left /= right;
          }
        } else if (canStartImplicitFactor(tok)) {
          isStandalonePercent = false;
          const right = parseUnaryMeta().value;
          left *= right;
        } else {
          break;
        }
      }

      return {
        value: left,
        isStandalonePercent,
        percentFactor,
      };
    }

    function parseUnaryMeta() {
      const tok = peek();
      if (tok && tok.type === 'OP' && (tok.value === '+' || tok.value === '-')) {
        const op = consume().value;
        const inner = parseUnaryMeta();
        return {
          value: op === '-' ? -inner.value : inner.value,
          isStandalonePercent: inner.isStandalonePercent,
          percentFactor: op === '-' ? -inner.percentFactor : inner.percentFactor,
        };
      }
      return parsePowerMeta();
    }

    function parsePowerMeta() {
      const baseMeta = parsePostfixMeta();
      const tok = peek();
      if (tok && tok.type === 'OP' && tok.value === '^') {
        consume();
        const exponent = parseUnaryMeta().value;
        if (baseMeta.value === 0 && exponent < 0) {
          throw new EvalError('DIVIDE_BY_ZERO');
        }
        const powered = Math.pow(baseMeta.value, exponent);
        if (Number.isNaN(powered)) {
          throw new EvalError('DOMAIN_ERROR');
        }
        if (!Number.isFinite(powered)) {
          throw new EvalError('OVERFLOW');
        }
        return {
          value: powered,
          isStandalonePercent: false,
          percentFactor: 0,
        };
      }
      return baseMeta;
    }

    function parsePostfixMeta() {
      let value = parsePrimary();
      let percentCount = 0;
      let lastPostfix = null;

      while (true) {
        const tok = peek();
        if (!tok || tok.type !== 'POSTFIX') break;
        consume();
        lastPostfix = tok.value;
        if (tok.value === '%') {
          percentCount += 1;
          value = value / 100;
        } else if (tok.value === '!') {
          value = factorial(value);
        }
      }

      const isStandalonePercent = lastPostfix === '%' && percentCount === 1;
      return {
        value,
        isStandalonePercent,
        percentFactor: isStandalonePercent ? value : 0,
      };
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) {
        throw new EvalError('SYNTAX_ERROR');
      }

      if (tok.type === 'NUMBER') {
        consume();
        return tok.value;
      }

      if (tok.type === 'CONST') {
        consume();
        return tok.value === 'π' ? Math.PI : Math.E;
      }

      if (tok.type === 'LPAREN') {
        consume();
        const inner = parseExpr();
        const closing = peek();
        if (!closing || closing.type !== 'RPAREN') {
          throw new EvalError('SYNTAX_ERROR');
        }
        consume();
        return inner;
      }

      if (tok.type === 'FUNC') {
        const fnName = consume().value;
        const nextTok = peek();
        if (nextTok && nextTok.type === 'LPAREN') {
          consume();
          const arg = parseExpr();
          const closing = peek();
          if (!closing || closing.type !== 'RPAREN') {
            throw new EvalError('SYNTAX_ERROR');
          }
          consume();
          return evalFunction(fnName, arg, angleMode);
        }
        // Allow shorthand √9 without parentheses
        if (fnName === 'sqrt') {
          const arg = parseUnaryMeta().value;
          return evalFunction('sqrt', arg, angleMode);
        }
        throw new EvalError('SYNTAX_ERROR');
      }

      throw new EvalError('SYNTAX_ERROR');
    }

    const rawResult = parseExpr();

    if (pos < tokens.length) {
      throw new EvalError('SYNTAX_ERROR');
    }

    if (Number.isNaN(rawResult)) {
      throw new EvalError('DOMAIN_ERROR');
    }

    if (!Number.isFinite(rawResult)) {
      throw new EvalError('OVERFLOW');
    }

    return {
      ok: true,
      value: normalizeNumber(rawResult),
    };
  } catch (err) {
    if (err instanceof EvalError) {
      return {
        ok: false,
        errorCode: err.code,
        errorMessage: ERROR_MESSAGES[err.code] || ERROR_MESSAGES.SYNTAX_ERROR,
      };
    }
    return {
      ok: false,
      errorCode: 'SYNTAX_ERROR',
      errorMessage: ERROR_MESSAGES.SYNTAX_ERROR,
    };
  }
}
