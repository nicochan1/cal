/**
 * Formatting helpers for calculator readout and expression tape.
 */

import { normalizeNumber } from './expressionParser.js';

/**
 * Formats a numeric value for the primary readout and history tape.
 * Uses locale thousands separators for normal numbers and compact scientific
 * notation for very large (>= 1e12) or very small (< 1e-7) non-zero values.
 *
 * @param {number} num
 * @returns {string}
 */
export function formatResult(num) {
  if (typeof num !== 'number' || Number.isNaN(num)) return 'Error';
  if (!Number.isFinite(num)) return num > 0 ? '∞' : '-∞';

  const normalized = normalizeNumber(num);
  if (normalized === 0) return '0';

  const abs = Math.abs(normalized);

  if (abs >= 1e12 || abs < 1e-7) {
    return normalized
      .toExponential(8)
      .replace(/(\.\d*?[1-9])0+e/, '$1e')
      .replace(/\.0+e/, 'e');
  }

  // Convert numbers between 1e-7 and 1e-6 cleanly from JS exponential string to decimal
  let str = String(normalized);
  if (str.includes('e') || str.includes('E')) {
    str = normalized.toFixed(10).replace(/\.?0+$/, '');
  }

  const isNegative = str.startsWith('-');
  const unsigned = isNegative ? str.slice(1) : str;
  const [intPart, decPart] = unsigned.split('.');

  const formattedInt = Number(intPart).toLocaleString('en-US');
  const sign = isNegative ? '-' : '';

  return decPart !== undefined ? `${sign}${formattedInt}.${decPart}` : `${sign}${formattedInt}`;
}

/**
 * Formats a canonical expression string for UI display with typographic operators
 * and subtle spacing around binary operators while keeping decimals and unary signs intact.
 *
 * @param {string} expr
 * @returns {string}
 */
export function formatExpressionForDisplay(expr) {
  if (!expr) return '';

  const source = String(expr).replace(/sqrt\(/g, '√(');
  let out = '';

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const prev = i > 0 ? source[i - 1] : '';

    // Keep scientific exponent signs (e.g. 1e-5, 1.2e+12) attached without spaces
    if ((ch === '+' || ch === '-') && (prev === 'e' || prev === 'E')) {
      const beforeE = i >= 2 ? source[i - 2] : '';
      if (/[0-9.]/.test(beforeE)) {
        out += ch;
        continue;
      }
    }

    if (ch === '*') {
      out += ' × ';
    } else if (ch === '/') {
      out += ' ÷ ';
    } else if (ch === '+') {
      out += ' + ';
    } else if (ch === '-') {
      const isUnary =
        i === 0 ||
        prev === '(' ||
        prev === '+' ||
        prev === '-' ||
        prev === '*' ||
        prev === '/' ||
        prev === '^';
      if (isUnary) {
        out += '-';
      } else {
        out += ' − ';
      }
    } else {
      out += ch;
    }
  }

  return out.replace(/\s{2,}/g, ' ').trim();
}

/**
 * Returns a responsive font-scale tier ('lg' | 'md' | 'sm' | 'xs') based on text length.
 *
 * @param {string} text
 * @returns {'lg' | 'md' | 'sm' | 'xs'}
 */
export function getDisplayFontScale(text) {
  const len = String(text ?? '').length;
  if (len <= 10) return 'lg';
  if (len <= 14) return 'md';
  if (len <= 19) return 'sm';
  return 'xs';
}
