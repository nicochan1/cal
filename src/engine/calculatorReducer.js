/**
 * Pure state reducer for the calculator application.
 */

import { evaluateExpression, normalizeNumber } from './expressionParser.js';
import { formatExpressionForDisplay, formatResult } from './formatters.js';

export const HISTORY_STORAGE_KEY = 'cal_history_v1';
const MAX_HISTORY_ITEMS = 50;

const MULTI_CHAR_TOKENS = [
  'asin(',
  'acos(',
  'atan(',
  'sqrt(',
  'sin(',
  'cos(',
  'tan(',
  'log(',
  'ln(',
  'abs(',
];

export const INITIAL_STATE = {
  expression: '',
  lastExpression: '',
  result: '0',
  rawResult: 0,
  livePreview: '',
  justEvaluated: false,
  error: null,
  angleMode: 'DEG',
  memory: 0,
  hasMemory: false,
  history: [],
};

export function loadInitialState() {
  try {
    if (typeof localStorage === 'undefined') {
      return INITIAL_STATE;
    }
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_STATE;
    const validHistory = parsed
      .filter(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.expression === 'string' &&
          typeof item.result === 'string' &&
          typeof item.numericResult === 'number' &&
          Number.isFinite(item.numericResult),
      )
      .slice(0, MAX_HISTORY_ITEMS);
    return {
      ...INITIAL_STATE,
      history: validHistory,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function rawNumericToExprString(num) {
  const n = normalizeNumber(num);
  if (!Number.isFinite(n) || Number.isNaN(n) || n === 0) return '0';
  return String(n);
}

function isTrivialSingleNumber(expr) {
  return /^-?(?:\d+\.?\d*|\.\d+)$/.test(expr.trim());
}

function closeUnmatchedParens(expr) {
  let open = 0;
  for (const ch of expr) {
    if (ch === '(') open += 1;
    else if (ch === ')' && open > 0) open -= 1;
  }
  return open > 0 ? expr + ')'.repeat(open) : expr;
}

function countUnmatchedOpenParens(expr) {
  let open = 0;
  for (const ch of expr) {
    if (ch === '(') open += 1;
    else if (ch === ')' && open > 0) open -= 1;
  }
  return open;
}

function formatInProgressNumber(token) {
  if (!token) return '0';
  if (token === '-') return '-0';
  if (token === '.') return '0.';
  if (token === '-.') return '-0.';

  const isNeg = token.startsWith('-');
  const unsigned = isNeg ? token.slice(1) : token;
  if (unsigned.includes('e') || unsigned.includes('E')) {
    return token;
  }

  const [intPart, decPart] = unsigned.split('.');
  const formattedInt = intPart ? Number(intPart).toLocaleString('en-US') : '0';
  const sign = isNeg ? '-' : '';
  return decPart !== undefined ? `${sign}${formattedInt}.${decPart}` : `${sign}${formattedInt}`;
}

function deriveReadoutFromExpression(expression, fallbackResult = '0') {
  if (!expression) return '0';

  // Trailing number token (including optional leading unary minus)
  const trailingNumMatch = expression.match(/(?:^|(?<=[+\-*/^(]))(-?(?:\d+\.?\d*|\.\d+))$/);
  if (trailingNumMatch) {
    return formatInProgressNumber(trailingNumMatch[1]);
  }

  // Trailing constant
  if (expression.endsWith('π')) {
    return formatResult(Math.PI);
  }
  if (expression.endsWith('e')) {
    return formatResult(Math.E);
  }

  // Trailing postfix percent/factorial
  const trailingPostfixMatch = expression.match(/(-?(?:\d+\.?\d*|\.\d+)[%!]+)$/);
  if (trailingPostfixMatch) {
    return trailingPostfixMatch[1];
  }

  // Fallback to last numeric literal anywhere in expression
  const allNums = expression.match(/-?(?:\d+\.?\d*|\.\d+)/g);
  if (allNums && allNums.length > 0) {
    return formatInProgressNumber(allNums[allNums.length - 1]);
  }

  return fallbackResult;
}

function computeLivePreview(expression, angleMode) {
  if (!expression || isTrivialSingleNumber(expression)) {
    return '';
  }
  const res = evaluateExpression(expression, { angleMode });
  if (!res.ok) return '';
  return formatResult(res.value);
}

function withUpdatedExpression(state, nextExpression, extra = {}) {
  const livePreview = computeLivePreview(nextExpression, state.angleMode);
  const result = deriveReadoutFromExpression(nextExpression, state.result);
  return {
    ...state,
    expression: nextExpression,
    result,
    livePreview,
    justEvaluated: false,
    error: null,
    ...extra,
  };
}

function endsWithValueToken(expr) {
  if (!expr) return false;
  return /[0-9)%!πe]$/.test(expr);
}

function endsWithOperator(expr) {
  if (!expr) return false;
  return /[+\-*/^]$/.test(expr);
}

export function calculatorReducer(state, action) {
  switch (action.type) {
    case 'INPUT_DIGIT': {
      const digit = String(action.digit ?? '');
      if (!/^[0-9]$/.test(digit)) return state;

      if (state.justEvaluated || state.error) {
        return withUpdatedExpression(state, digit, { lastExpression: '' });
      }

      const expr = state.expression;
      // Replace standalone leading zero in the active number token (e.g. "0" -> "5", "2+0" -> "2+5")
      const leadingZeroMatch = expr.match(/(?:^|[+\-*/^(])(-?)0$/);
      if (leadingZeroMatch) {
        if (digit === '0') return state;
        const nextExpr = expr.slice(0, -1) + digit;
        return withUpdatedExpression(state, nextExpr);
      }

      if (/[)%!πe]$/.test(expr)) {
        return withUpdatedExpression(state, `${expr}*${digit}`);
      }

      return withUpdatedExpression(state, `${expr}${digit}`);
    }

    case 'INPUT_DECIMAL': {
      if (state.justEvaluated || state.error) {
        return withUpdatedExpression(state, '0.', { lastExpression: '' });
      }

      const expr = state.expression;
      const trailingNum = expr.match(/(?:\d+\.?\d*|\.\d+)$/);
      if (trailingNum && trailingNum[0].includes('.')) {
        return state;
      }

      if (!expr || endsWithOperator(expr) || expr.endsWith('(')) {
        return withUpdatedExpression(state, `${expr}0.`);
      }

      if (/[)%!πe]$/.test(expr)) {
        return withUpdatedExpression(state, `${expr}*0.`);
      }

      return withUpdatedExpression(state, `${expr}.`);
    }

    case 'INPUT_OPERATOR': {
      const op = action.operator;
      if (!['+', '-', '*', '/', '^'].includes(op)) return state;
      if (state.error) return state;

      if (state.justEvaluated) {
        const base =
          op === '^' && state.rawResult < 0
            ? `(${rawNumericToExprString(state.rawResult)})`
            : rawNumericToExprString(state.rawResult);
        return withUpdatedExpression(state, `${base}${op}`, { lastExpression: '' });
      }

      const expr = state.expression;
      if (!expr) {
        if (op === '-') {
          return withUpdatedExpression(state, '-');
        }
        return withUpdatedExpression(state, `0${op}`);
      }

      if (expr === '-') {
        if (op === '+') {
          return withUpdatedExpression(state, '');
        }
        return state;
      }

      if (expr.endsWith('(')) {
        if (op === '-') {
          return withUpdatedExpression(state, `${expr}-`);
        }
        return state;
      }

      // Allow unary minus after *, /, or ^ (e.g. 2*-3, 2^-3)
      if (/[*/^]$/.test(expr) && op === '-') {
        return withUpdatedExpression(state, `${expr}-`);
      }

      // Replace double operator like "2*-" when user switches to "+"
      if (/[*/^]-$/.test(expr)) {
        return withUpdatedExpression(state, `${expr.slice(0, -2)}${op}`);
      }

      if (endsWithOperator(expr)) {
        return withUpdatedExpression(state, `${expr.slice(0, -1)}${op}`);
      }

      return withUpdatedExpression(state, `${expr}${op}`);
    }

    case 'INPUT_FUNCTION': {
      const rawFn = String(action.fn ?? '');
      const fn = rawFn.endsWith('(') ? rawFn : `${rawFn}(`;

      if (state.error) {
        return withUpdatedExpression(state, fn, { lastExpression: '' });
      }

      if (state.justEvaluated) {
        const argStr = rawNumericToExprString(state.rawResult);
        return withUpdatedExpression(state, `${fn}${argStr})`, { lastExpression: '' });
      }

      const expr = state.expression;
      const cleanedExpr = expr.endsWith('.') ? expr.slice(0, -1) : expr;
      return withUpdatedExpression(state, `${cleanedExpr}${fn}`);
    }

    case 'INPUT_UNARY_OP': {
      if (state.error) return state;
      const op = action.op;

      if (op === 'square') {
        if (state.justEvaluated) {
          const rawStr = rawNumericToExprString(state.rawResult);
          const wrapped = state.rawResult < 0 ? `(${rawStr})` : rawStr;
          return withUpdatedExpression(state, `${wrapped}^2`, { lastExpression: '' });
        }
        if (!state.expression) {
          return withUpdatedExpression(state, '0^2');
        }
        if (/^-(?:\d+\.?\d*|\.\d+)$/.test(state.expression)) {
          return withUpdatedExpression(state, `(${state.expression})^2`);
        }
        if (endsWithValueToken(state.expression)) {
          return withUpdatedExpression(state, `${state.expression}^2`);
        }
        return state;
      }

      if (op === 'reciprocal') {
        if (state.justEvaluated) {
          const rawStr = rawNumericToExprString(state.rawResult);
          return withUpdatedExpression(state, `1/(${rawStr})`, { lastExpression: '' });
        }
        if (!state.expression) return state;

        // Wrap trailing primary/number/parenthesized expression if possible
        const trailingMatch = state.expression.match(/(\([^()]+\)|(?:\d+\.?\d*|\.\d+)|[πe])$/);
        if (trailingMatch) {
          const target = trailingMatch[1];
          const prefix = state.expression.slice(0, -target.length);
          const inner = target.startsWith('(') && target.endsWith(')') ? target.slice(1, -1) : target;
          return withUpdatedExpression(state, `${prefix}1/(${inner})`);
        }
        return state;
      }

      if (op === 'factorial') {
        if (state.justEvaluated) {
          const rawStr = rawNumericToExprString(state.rawResult);
          const wrapped = state.rawResult < 0 ? `(${rawStr})` : rawStr;
          return withUpdatedExpression(state, `${wrapped}!`, { lastExpression: '' });
        }
        if (endsWithValueToken(state.expression)) {
          return withUpdatedExpression(state, `${state.expression}!`);
        }
        return state;
      }

      return state;
    }

    case 'INPUT_CONSTANT': {
      const constant = action.constant;
      if (constant !== 'π' && constant !== 'e') return state;

      if (state.justEvaluated || state.error) {
        return withUpdatedExpression(state, constant, { lastExpression: '' });
      }

      const expr = state.expression;
      const cleaned = expr.endsWith('.') ? expr.slice(0, -1) : expr;

      // Avoid "2e+3" colliding with scientific notation by inserting explicit "*" before Euler's e
      if (constant === 'e' && /[0-9)%!πe]$/.test(cleaned)) {
        return withUpdatedExpression(state, `${cleaned}*e`);
      }

      return withUpdatedExpression(state, `${cleaned}${constant}`);
    }

    case 'INPUT_PAREN': {
      const paren = action.paren;
      if (paren === '(') {
        if (state.justEvaluated || state.error) {
          return withUpdatedExpression(state, '(', { lastExpression: '' });
        }
        const cleaned = state.expression.endsWith('.')
          ? state.expression.slice(0, -1)
          : state.expression;
        return withUpdatedExpression(state, `${cleaned}(`);
      }

      if (paren === ')') {
        if (state.justEvaluated || state.error) return state;
        const openCount = countUnmatchedOpenParens(state.expression);
        if (openCount === 0) return state;
        if (endsWithOperator(state.expression) || state.expression.endsWith('(')) {
          return state;
        }
        return withUpdatedExpression(state, `${state.expression})`);
      }

      return state;
    }

    case 'INPUT_PERCENT': {
      if (state.error) return state;

      if (state.justEvaluated) {
        return withUpdatedExpression(state, `${rawNumericToExprString(state.rawResult)}%`, {
          lastExpression: '',
        });
      }

      if (!endsWithValueToken(state.expression)) {
        return state;
      }

      return withUpdatedExpression(state, `${state.expression}%`);
    }

    case 'TOGGLE_SIGN': {
      if (state.error) return state;

      if (state.justEvaluated) {
        const negated = normalizeNumber(-state.rawResult);
        return {
          ...state,
          rawResult: negated,
          result: formatResult(negated),
          lastExpression: '',
        };
      }

      const expr = state.expression;
      if (!expr) return state;

      // If expression is a single signed/unsigned number
      if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(expr)) {
        const next = expr.startsWith('-') ? expr.slice(1) : `-${expr}`;
        return withUpdatedExpression(state, next);
      }

      // Unwrap trailing "(-123)" -> "123"
      const negParenMatch = expr.match(/\(-((?:\d+\.?\d*|\.\d+))\)$/);
      if (negParenMatch) {
        const prefix = expr.slice(0, -negParenMatch[0].length);
        return withUpdatedExpression(state, `${prefix}${negParenMatch[1]}`);
      }

      // Wrap trailing positive number "123" -> "(-123)"
      const trailingNumMatch = expr.match(/(?:\d+\.?\d*|\.\d+)$/);
      if (trailingNumMatch) {
        const num = trailingNumMatch[0];
        const prefix = expr.slice(0, -num.length);
        if (prefix.endsWith('(')) {
          return withUpdatedExpression(state, `${prefix}-${num}`);
        }
        if (prefix.endsWith('(-')) {
          return withUpdatedExpression(state, `${prefix.slice(0, -1)}${num}`);
        }
        return withUpdatedExpression(state, `${prefix}(-${num})`);
      }

      return state;
    }

    case 'BACKSPACE': {
      if (state.error || state.justEvaluated) {
        return {
          ...state,
          expression: '',
          lastExpression: '',
          result: '0',
          rawResult: 0,
          livePreview: '',
          justEvaluated: false,
          error: null,
        };
      }

      if (!state.expression) return state;

      for (const token of MULTI_CHAR_TOKENS) {
        if (state.expression.endsWith(token)) {
          const next = state.expression.slice(0, -token.length);
          return withUpdatedExpression(state, next);
        }
      }

      return withUpdatedExpression(state, state.expression.slice(0, -1));
    }

    case 'CLEAR': {
      return {
        ...state,
        expression: '',
        lastExpression: '',
        result: '0',
        rawResult: 0,
        livePreview: '',
        justEvaluated: false,
        error: null,
      };
    }

    case 'EVALUATE': {
      if (state.error || !state.expression) {
        return state;
      }

      const closedExpr = closeUnmatchedParens(state.expression);
      const res = evaluateExpression(closedExpr, { angleMode: state.angleMode });

      if (!res.ok) {
        return {
          ...state,
          error: res.errorMessage,
          result: '錯誤',
          livePreview: '',
          justEvaluated: false,
        };
      }

      const formattedResult = formatResult(res.value);
      const formattedExpr = formatExpressionForDisplay(closedExpr);

      let nextHistory = state.history;
      if (!isTrivialSingleNumber(closedExpr)) {
        const entry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          expression: closedExpr,
          formattedExpression: formattedExpr,
          result: formattedResult,
          numericResult: res.value,
          timestamp: Date.now(),
        };
        nextHistory = [entry, ...state.history].slice(0, MAX_HISTORY_ITEMS);
      }

      return {
        ...state,
        expression: '',
        lastExpression: formattedExpr,
        result: formattedResult,
        rawResult: res.value,
        livePreview: '',
        justEvaluated: true,
        error: null,
        history: nextHistory,
      };
    }

    case 'TOGGLE_ANGLE_MODE': {
      const nextMode = state.angleMode === 'DEG' ? 'RAD' : 'DEG';
      return {
        ...state,
        angleMode: nextMode,
        livePreview: computeLivePreview(state.expression, nextMode),
      };
    }

    case 'MEMORY_ACTION': {
      const op = action.op;
      if (op === 'MC') {
        return {
          ...state,
          memory: 0,
          hasMemory: false,
        };
      }

      if (op === 'MR') {
        if (!state.hasMemory) return state;
        const memStr = rawNumericToExprString(state.memory);
        if (state.justEvaluated || state.error || !state.expression) {
          return withUpdatedExpression(state, memStr, { lastExpression: '' });
        }
        if (endsWithOperator(state.expression) || state.expression.endsWith('(')) {
          const insertion =
            state.memory < 0 && /[*/^]$/.test(state.expression) ? `(${memStr})` : memStr;
          return withUpdatedExpression(state, `${state.expression}${insertion}`);
        }
        return withUpdatedExpression(state, memStr);
      }

      if (op === 'M+' || op === 'M-') {
        if (state.error) return state;
        let currentVal = 0;
        if (state.justEvaluated) {
          currentVal = state.rawResult;
        } else if (state.expression) {
          const res = evaluateExpression(state.expression, { angleMode: state.angleMode });
          if (!res.ok) return state;
          currentVal = res.value;
        }
        const delta = op === 'M+' ? currentVal : -currentVal;
        const nextMem = normalizeNumber(state.memory + delta);
        return {
          ...state,
          memory: nextMem,
          hasMemory: true,
        };
      }

      return state;
    }

    case 'LOAD_HISTORY_ITEM': {
      const item = action.item;
      if (!item || typeof item.numericResult !== 'number') return state;
      const valStr = rawNumericToExprString(item.numericResult);

      if (
        !state.justEvaluated &&
        !state.error &&
        (endsWithOperator(state.expression) || state.expression.endsWith('('))
      ) {
        const insertion =
          item.numericResult < 0 && /[*/^]$/.test(state.expression) ? `(${valStr})` : valStr;
        return withUpdatedExpression(state, `${state.expression}${insertion}`);
      }

      return withUpdatedExpression(state, valStr, { lastExpression: '' });
    }

    case 'CLEAR_HISTORY': {
      return {
        ...state,
        history: [],
      };
    }

    default:
      return state;
  }
}
