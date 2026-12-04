import { useEffect, useRef, useState } from 'react';
import { formatExpressionForDisplay, getDisplayFontScale } from '../engine/formatters.js';

export function Display({
  expression,
  lastExpression,
  result,
  livePreview,
  justEvaluated,
  error,
  angleMode,
  hasMemory,
  memory,
  isScientific,
  onToggleAngleMode,
}) {
  const [copied, setCopied] = useState(false);
  const exprScrollRef = useRef(null);
  const copyTimerRef = useRef(null);

  const formattedExpression =
    justEvaluated && lastExpression
      ? `${lastExpression} =`
      : formatExpressionForDisplay(expression);

  const fontScale = getDisplayFontScale(result);

  useEffect(() => {
    const el = exprScrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [formattedExpression]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (error) return;
    const rawCopyValue = String(result ?? '0').replace(/,/g, '');

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(rawCopyValue);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = rawCopyValue;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="display-bezel" aria-label="計算顯示幕">
      <div className="display-screen">
        <div className="display-status-row">
          <div className="display-indicators">
            {isScientific && (
              <button
                type="button"
                id="btn-display-angle"
                className="status-chip status-chip--interactive"
                onClick={onToggleAngleMode}
                title="切換角度單位 (DEG / RAD)"
                aria-label={`目前角度單位 ${angleMode}，點擊切換`}
              >
                {angleMode}
              </button>
            )}
            {hasMemory && (
              <span
                className="status-chip status-chip--memory"
                title={`記憶體暫存值：${memory}`}
                aria-label={`記憶體已儲存數值 ${memory}`}
              >
                M
              </span>
            )}
          </div>

          <button
            type="button"
            id="btn-copy-result"
            className={`copy-btn ${copied ? 'is-copied' : ''}`}
            onClick={handleCopy}
            disabled={Boolean(error)}
            aria-label="複製目前結果"
            title="複製結果"
          >
            {copied ? (
              <span className="copy-btn-label">已複製</span>
            ) : (
              <>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                <span className="copy-btn-label">複製</span>
              </>
            )}
          </button>
        </div>

        <div
          id="display-expression"
          ref={exprScrollRef}
          className="display-expression"
          aria-label="算式顯示"
        >
          {formattedExpression || '\u00A0'}
        </div>

        <div
          id="display-result"
          className={`display-result display-result--${fontScale} ${error ? 'is-error' : ''}`}
          aria-live="polite"
          aria-atomic="true"
        >
          {result}
        </div>

        <div
          id="display-preview"
          className={`display-preview ${error ? 'is-error' : ''}`}
          aria-live="polite"
        >
          {error ? error : livePreview ? `= ${livePreview}` : '\u00A0'}
        </div>
      </div>
    </section>
  );
}
