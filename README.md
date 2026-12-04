# Cal — 現代 React 計算機

使用 **React + Vite + Vanilla CSS** 打造的雙模式計算機網頁應用，靈感源自 Dieter Rams / Braun ET66 的觸感精密硬件美學，提供 **Ceramic Light** 與 **Graphite Dark** 雙外觀，並內建無 `eval()` 的高精度遞迴下降算式引擎。

## 功能特色

- **標準與科學模式**：一鍵切換標準四則運算與完整科學計算（三角函數 `sin` / `cos` / `tan`、`DEG`/`RAD` 切換、對數 `ln` / `log`、平方根 `√`、次方 `xʸ`、階乘 `n!`、倒數 `1/x`、常數 `π` / `e`）。
- **高精度算式引擎**：採用純 ES Module 遞迴下降剖析器（零 `eval`），修正 IEEE-754 浮點誤差（如 `0.1 + 0.2 = 0.3`），支援隱式乘法（如 `2(3+4)`、`3sin(30)`）與直覺百分比計算（如 `100 + 10% = 110`）。
- **即時預覽與記憶體**：輸入多步驟算式時同步顯示即時運算預覽，並支援 `MC` / `MR` / `M+` / `M-` 記憶體暫存。
- **計算紀錄（History Tape）**：自動保存最多 50 筆計算紀錄至 `localStorage`，點擊即可將結果載入目前算式。
- **物理鍵盤快捷操作**：鍵盤輸入時對應按鍵會同步呈現按壓回饋。

## 鍵盤快捷鍵

| 按鍵 | 功能 |
| --- | --- |
| `0`–`9`, `.` | 輸入數字與小數點 |
| `+`, `-`, `*`, `/`, `^` | 四則運算與次方 |
| `(`, `)` | 括號 |
| `%`, `!` | 百分比與階乘 |
| `Enter` / `=` | 計算結果 |
| `Backspace` | 刪除前一個字元或整個函數 |
| `Esc` / `Delete` | 全部清除 (`AC`) |

## 專案結構

```text
src/
├── engine/
│   ├── expressionParser.js   # 詞法與遞迴下降算式引擎
│   ├── formatters.js         # 數值千分位、科學記號與算式排版
│   └── calculatorReducer.js  # 純函數狀態機、記憶體與歷史紀錄管理
├── hooks/
│   └── useKeyboardShortcuts.js
├── components/
│   ├── Display.jsx           # 顯示幕、即時預覽與一鍵複製
│   ├── Keypad.jsx            # 標準 4×5 與科學 5×4 按鍵區
│   └── HistoryPanel.jsx      # 計算紀錄側欄 / 抽屜
├── App.jsx
└── index.css
tests/
└── calculatorEngine.test.js  # Node 原生測試套件
```

## 本地開發與測試

```bash
npm install
npm run dev      # 啟動 Vite 開發伺服器
npm test         # 執行計算機引擎與 Reducer 單元測試
npm run build    # 建置正式版靜態檔案
```
