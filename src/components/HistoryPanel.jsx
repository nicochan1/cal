export function HistoryPanel({
  isOpen,
  history,
  onSelectItem,
  onClearHistory,
  onClose,
}) {
  if (!isOpen) return null;

  return (
    <>
      <div
        className="history-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="history-panel"
        className="history-panel"
        aria-label="計算紀錄"
      >
        <div className="history-header">
          <div className="history-title-group">
            <h2 className="history-title">計算紀錄</h2>
            {history.length > 0 && (
              <span className="history-count">{history.length}</span>
            )}
          </div>
          <div className="history-actions">
            {history.length > 0 && (
              <button
                type="button"
                id="btn-clear-history"
                className="history-action-btn"
                onClick={onClearHistory}
                aria-label="清除所有計算紀錄"
              >
                清除
              </button>
            )}
            <button
              type="button"
              id="btn-close-history"
              className="history-close-btn"
              onClick={onClose}
              aria-label="關閉計算紀錄"
              title="關閉"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="history-body">
          {history.length === 0 ? (
            <div className="history-empty">
              <div className="history-empty-glyph" aria-hidden="true">
                ≡
              </div>
              <p className="history-empty-text">尚無計算紀錄</p>
              <p className="history-empty-hint">按下 = 後會自動記錄於此</p>
            </div>
          ) : (
            <ul className="history-list">
              {history.map((item) => (
                <li key={item.id} className="history-item-row">
                  <button
                    type="button"
                    className="history-item-btn"
                    onClick={() => onSelectItem(item)}
                    aria-label={`載入算式 ${item.formattedExpression} 的結果 ${item.result}`}
                  >
                    <span className="history-item-expr">
                      {item.formattedExpression} =
                    </span>
                    <span className="history-item-result">{item.result}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}
