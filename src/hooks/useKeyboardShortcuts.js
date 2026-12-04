import { useEffect, useRef, useState } from 'react';

const KEY_PRESS_DURATION_MS = 130;

/**
 * Binds physical keyboard shortcuts to calculator reducer actions and exposes
 * a transient `pressedKeyId` matching button DOM IDs for tactile feedback.
 *
 * @param {(action: object) => void} dispatch
 * @returns {string | null}
 */
export function useKeyboardShortcuts(dispatch) {
  const [pressedKeyId, setPressedKeyId] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    const triggerKeyPress = (keyId) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setPressedKeyId(keyId);
      timerRef.current = setTimeout(() => {
        setPressedKeyId(null);
        timerRef.current = null;
      }, KEY_PRESS_DURATION_MS);
    };

    const handleKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const target = event.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const { key } = event;

      if (/^[0-9]$/.test(key)) {
        event.preventDefault();
        dispatch({ type: 'INPUT_DIGIT', digit: key });
        triggerKeyPress(`btn-digit-${key}`);
        return;
      }

      switch (key) {
        case '.':
          event.preventDefault();
          dispatch({ type: 'INPUT_DECIMAL' });
          triggerKeyPress('btn-decimal');
          break;
        case '+':
          event.preventDefault();
          dispatch({ type: 'INPUT_OPERATOR', operator: '+' });
          triggerKeyPress('btn-op-add');
          break;
        case '-':
          event.preventDefault();
          dispatch({ type: 'INPUT_OPERATOR', operator: '-' });
          triggerKeyPress('btn-op-sub');
          break;
        case '*':
          event.preventDefault();
          dispatch({ type: 'INPUT_OPERATOR', operator: '*' });
          triggerKeyPress('btn-op-mul');
          break;
        case '/':
          event.preventDefault();
          dispatch({ type: 'INPUT_OPERATOR', operator: '/' });
          triggerKeyPress('btn-op-div');
          break;
        case '^':
          event.preventDefault();
          dispatch({ type: 'INPUT_OPERATOR', operator: '^' });
          triggerKeyPress('btn-sci-pow');
          break;
        case '(':
          event.preventDefault();
          dispatch({ type: 'INPUT_PAREN', paren: '(' });
          triggerKeyPress('btn-sci-lparen');
          break;
        case ')':
          event.preventDefault();
          dispatch({ type: 'INPUT_PAREN', paren: ')' });
          triggerKeyPress('btn-sci-rparen');
          break;
        case '%':
          event.preventDefault();
          dispatch({ type: 'INPUT_PERCENT' });
          triggerKeyPress('btn-percent');
          break;
        case '!':
          event.preventDefault();
          dispatch({ type: 'INPUT_UNARY_OP', op: 'factorial' });
          triggerKeyPress('btn-sci-fact');
          break;
        case 'Enter':
        case '=':
          event.preventDefault();
          dispatch({ type: 'EVALUATE' });
          triggerKeyPress('btn-equals');
          break;
        case 'Backspace':
          event.preventDefault();
          dispatch({ type: 'BACKSPACE' });
          triggerKeyPress('btn-backspace');
          break;
        case 'Escape':
        case 'Delete':
          event.preventDefault();
          dispatch({ type: 'CLEAR' });
          triggerKeyPress('btn-clear');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [dispatch]);

  return pressedKeyId;
}
