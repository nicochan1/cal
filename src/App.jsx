import { useEffect, useReducer, useState } from 'react';
import { Display } from './components/Display.jsx';
import { HistoryPanel } from './components/HistoryPanel.jsx';
import { Keypad } from './components/Keypad.jsx';
import {
  HISTORY_STORAGE_KEY,
  calculatorReducer,
  loadInitialState,
} from './engine/calculatorReducer.js';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts.js';

const THEME_STORAGE_KEY = 'cal_theme_v1';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export default function App() {
  const [state, dispatch] = useReducer(calculatorReducer, undefined, loadInitialState);
  const [calcMode, setCalcMode] = useState('standard');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);

  const pressedKeyId = useKeyboardShortcuts(dispatch);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(state.history));
    } catch {
      // Ignore storage quota errors
    }
  }, [state.history]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const isScientific = calcMode === 'scientific';

  const handleSelectHistoryItem = (item) => {
    dispatch({ type: 'LOAD_HISTORY_ITEM', item });
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsHistoryOpen(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-mark">
          <span className="brand-dot" aria-hidden="true" />
          <h1 className="brand-title">Cal</h1>
        </div>

        <nav className="header-controls" aria-label="計算機工具列">
          <div className="mode-switch" role="group" aria-label="計算機模式切換">
            <button
              type="button"
              id="btn-mode-standard"
              className={`mode-btn ${!isScientific ? 'is-active' : ''}`}
              onClick={() => setCalcMode('standard')}
              aria-pressed={!isScientific}
            >
              標準
            </button>
            <button
              type="button"
              id="btn-mode-scientific"
              className={`mode-btn ${isScientific ? 'is-active' : ''}`}
              onClick={() => setCalcMode('scientific')}
              aria-pressed={isScientific}
            >
              科學
            </button>
          </div>

          <button
            type="button"
            id="btn-toggle-history"
            className={`icon-btn ${isHistoryOpen ? 'is-active' : ''}`}
            onClick={() => setIsHistoryOpen((prev) => !prev)}
            aria-expanded={isHistoryOpen}
            aria-controls="history-panel"
            aria-label={`計算紀錄${state.history.length > 0 ? `，共 ${state.history.length} 筆` : ''}`}
            title="計算紀錄"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
              <path d="M12 7v5l3 2" />
            </svg>
            {state.history.length > 0 && (
              <span className="icon-btn-badge">{state.history.length}</span>
            )}
          </button>

          <button
            type="button"
            id="btn-toggle-theme"
            className="icon-btn"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? '切換至深色石墨外觀' : '切換至淺色陶瓷外觀'}
            title={theme === 'light' ? '深色外觀' : '淺色外觀'}
          >
            {theme === 'light' ? (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            )}
          </button>
        </nav>
      </header>

      <main className={`workspace ${isHistoryOpen ? 'workspace--with-history' : ''}`}>
        <div
          className={`calculator-chassis ${isScientific ? 'calculator-chassis--scientific' : ''}`}
        >
          <Display
            expression={state.expression}
            lastExpression={state.lastExpression}
            result={state.result}
            livePreview={state.livePreview}
            justEvaluated={state.justEvaluated}
            error={state.error}
            angleMode={state.angleMode}
            hasMemory={state.hasMemory}
            memory={state.memory}
            isScientific={isScientific}
            onToggleAngleMode={() => dispatch({ type: 'TOGGLE_ANGLE_MODE' })}
          />

          <Keypad
            isScientific={isScientific}
            angleMode={state.angleMode}
            hasMemory={state.hasMemory}
            pressedKeyId={pressedKeyId}
            dispatch={dispatch}
          />
        </div>

        <HistoryPanel
          isOpen={isHistoryOpen}
          history={state.history}
          onSelectItem={handleSelectHistoryItem}
          onClearHistory={() => dispatch({ type: 'CLEAR_HISTORY' })}
          onClose={() => setIsHistoryOpen(false)}
        />
      </main>

      <footer className="app-footer">
        <p>支援鍵盤輸入 · Enter 計算 · Esc 清除</p>
      </footer>
    </div>
  );
}
