export function Keypad({
  isScientific,
  angleMode,
  hasMemory,
  pressedKeyId,
  dispatch,
}) {
  const keyClass = (baseClass, id) =>
    `${baseClass}${pressedKeyId === id ? ' is-pressed' : ''}`;

  const handleDigit = (digit) => dispatch({ type: 'INPUT_DIGIT', digit });
  const handleOp = (operator) => dispatch({ type: 'INPUT_OPERATOR', operator });
  const handleFn = (fn) => dispatch({ type: 'INPUT_FUNCTION', fn });
  const handleUnary = (op) => dispatch({ type: 'INPUT_UNARY_OP', op });
  const handleMemory = (op) => dispatch({ type: 'MEMORY_ACTION', op });

  return (
    <section
      className={`keypad-layout ${isScientific ? 'keypad-layout--scientific' : ''}`}
      aria-label="計算機按鍵區"
    >
      {isScientific && (
        <div className="keypad-grid keypad-grid--scientific" role="group" aria-label="科學函數鍵">
          {/* Row 1 */}
          <button
            type="button"
            id="btn-angle-mode"
            className={keyClass('key key--sci key--mode', 'btn-angle-mode')}
            onClick={() => dispatch({ type: 'TOGGLE_ANGLE_MODE' })}
            aria-label={`角度模式 ${angleMode}，點擊切換`}
          >
            {angleMode}
          </button>
          <button
            type="button"
            id="btn-sci-lparen"
            className={keyClass('key key--sci', 'btn-sci-lparen')}
            onClick={() => dispatch({ type: 'INPUT_PAREN', paren: '(' })}
            aria-label="左括號"
          >
            (
          </button>
          <button
            type="button"
            id="btn-sci-rparen"
            className={keyClass('key key--sci', 'btn-sci-rparen')}
            onClick={() => dispatch({ type: 'INPUT_PAREN', paren: ')' })}
            aria-label="右括號"
          >
            )
          </button>
          <button
            type="button"
            id="btn-mem-mc"
            className={keyClass('key key--sci key--mem', 'btn-mem-mc')}
            onClick={() => handleMemory('MC')}
            disabled={!hasMemory}
            aria-label="清除記憶體"
          >
            MC
          </button>
          <button
            type="button"
            id="btn-mem-mr"
            className={keyClass('key key--sci key--mem', 'btn-mem-mr')}
            onClick={() => handleMemory('MR')}
            disabled={!hasMemory}
            aria-label="讀取記憶體"
          >
            MR
          </button>

          {/* Row 2 */}
          <button
            type="button"
            id="btn-sci-sin"
            className={keyClass('key key--sci', 'btn-sci-sin')}
            onClick={() => handleFn('sin(')}
            aria-label="正弦函數 sin"
          >
            sin
          </button>
          <button
            type="button"
            id="btn-sci-cos"
            className={keyClass('key key--sci', 'btn-sci-cos')}
            onClick={() => handleFn('cos(')}
            aria-label="餘弦函數 cos"
          >
            cos
          </button>
          <button
            type="button"
            id="btn-sci-tan"
            className={keyClass('key key--sci', 'btn-sci-tan')}
            onClick={() => handleFn('tan(')}
            aria-label="正切函數 tan"
          >
            tan
          </button>
          <button
            type="button"
            id="btn-mem-mplus"
            className={keyClass('key key--sci key--mem', 'btn-mem-mplus')}
            onClick={() => handleMemory('M+')}
            aria-label="記憶體累加 M+"
          >
            M+
          </button>
          <button
            type="button"
            id="btn-mem-mminus"
            className={keyClass('key key--sci key--mem', 'btn-mem-mminus')}
            onClick={() => handleMemory('M-')}
            aria-label="記憶體累減 M-"
          >
            M-
          </button>

          {/* Row 3 */}
          <button
            type="button"
            id="btn-sci-ln"
            className={keyClass('key key--sci', 'btn-sci-ln')}
            onClick={() => handleFn('ln(')}
            aria-label="自然對數 ln"
          >
            ln
          </button>
          <button
            type="button"
            id="btn-sci-log"
            className={keyClass('key key--sci', 'btn-sci-log')}
            onClick={() => handleFn('log(')}
            aria-label="常用對數 log"
          >
            log
          </button>
          <button
            type="button"
            id="btn-sci-sqrt"
            className={keyClass('key key--sci', 'btn-sci-sqrt')}
            onClick={() => handleFn('sqrt(')}
            aria-label="平方根"
          >
            √
          </button>
          <button
            type="button"
            id="btn-sci-sq"
            className={keyClass('key key--sci', 'btn-sci-sq')}
            onClick={() => handleUnary('square')}
            aria-label="平方 x²"
          >
            x²
          </button>
          <button
            type="button"
            id="btn-sci-pow"
            className={keyClass('key key--sci', 'btn-sci-pow')}
            onClick={() => handleOp('^')}
            aria-label="次方 xʸ"
          >
            xʸ
          </button>

          {/* Row 4 */}
          <button
            type="button"
            id="btn-sci-pi"
            className={keyClass('key key--sci', 'btn-sci-pi')}
            onClick={() => dispatch({ type: 'INPUT_CONSTANT', constant: 'π' })}
            aria-label="圓周率 π"
          >
            π
          </button>
          <button
            type="button"
            id="btn-sci-e"
            className={keyClass('key key--sci', 'btn-sci-e')}
            onClick={() => dispatch({ type: 'INPUT_CONSTANT', constant: 'e' })}
            aria-label="自然常數 e"
          >
            e
          </button>
          <button
            type="button"
            id="btn-sci-fact"
            className={keyClass('key key--sci', 'btn-sci-fact')}
            onClick={() => handleUnary('factorial')}
            aria-label="階乘 n!"
          >
            n!
          </button>
          <button
            type="button"
            id="btn-sci-recip"
            className={keyClass('key key--sci', 'btn-sci-recip')}
            onClick={() => handleUnary('reciprocal')}
            aria-label="倒數 1/x"
          >
            1/x
          </button>
          <button
            type="button"
            id="btn-sci-abs"
            className={keyClass('key key--sci', 'btn-sci-abs')}
            onClick={() => handleFn('abs(')}
            aria-label="絕對值 abs"
          >
            abs
          </button>
        </div>
      )}

      <div className="keypad-grid keypad-grid--standard" role="group" aria-label="標準數字與運算鍵">
        {/* Row 1 */}
        <button
          type="button"
          id="btn-clear"
          className={keyClass('key key--fn key--clear', 'btn-clear')}
          onClick={() => dispatch({ type: 'CLEAR' })}
          aria-label="全部清除 AC"
        >
          AC
        </button>
        <button
          type="button"
          id="btn-backspace"
          className={keyClass('key key--fn', 'btn-backspace')}
          onClick={() => dispatch({ type: 'BACKSPACE' })}
          aria-label="倒退刪除"
        >
          ⌫
        </button>
        <button
          type="button"
          id="btn-percent"
          className={keyClass('key key--fn', 'btn-percent')}
          onClick={() => dispatch({ type: 'INPUT_PERCENT' })}
          aria-label="百分比"
        >
          %
        </button>
        <button
          type="button"
          id="btn-op-div"
          className={keyClass('key key--op', 'btn-op-div')}
          onClick={() => handleOp('/')}
          aria-label="除以"
        >
          ÷
        </button>

        {/* Row 2 */}
        <button
          type="button"
          id="btn-digit-7"
          className={keyClass('key key--digit', 'btn-digit-7')}
          onClick={() => handleDigit('7')}
          aria-label="7"
        >
          7
        </button>
        <button
          type="button"
          id="btn-digit-8"
          className={keyClass('key key--digit', 'btn-digit-8')}
          onClick={() => handleDigit('8')}
          aria-label="8"
        >
          8
        </button>
        <button
          type="button"
          id="btn-digit-9"
          className={keyClass('key key--digit', 'btn-digit-9')}
          onClick={() => handleDigit('9')}
          aria-label="9"
        >
          9
        </button>
        <button
          type="button"
          id="btn-op-mul"
          className={keyClass('key key--op', 'btn-op-mul')}
          onClick={() => handleOp('*')}
          aria-label="乘以"
        >
          ×
        </button>

        {/* Row 3 */}
        <button
          type="button"
          id="btn-digit-4"
          className={keyClass('key key--digit', 'btn-digit-4')}
          onClick={() => handleDigit('4')}
          aria-label="4"
        >
          4
        </button>
        <button
          type="button"
          id="btn-digit-5"
          className={keyClass('key key--digit', 'btn-digit-5')}
          onClick={() => handleDigit('5')}
          aria-label="5"
        >
          5
        </button>
        <button
          type="button"
          id="btn-digit-6"
          className={keyClass('key key--digit', 'btn-digit-6')}
          onClick={() => handleDigit('6')}
          aria-label="6"
        >
          6
        </button>
        <button
          type="button"
          id="btn-op-sub"
          className={keyClass('key key--op', 'btn-op-sub')}
          onClick={() => handleOp('-')}
          aria-label="減"
        >
          −
        </button>

        {/* Row 4 */}
        <button
          type="button"
          id="btn-digit-1"
          className={keyClass('key key--digit', 'btn-digit-1')}
          onClick={() => handleDigit('1')}
          aria-label="1"
        >
          1
        </button>
        <button
          type="button"
          id="btn-digit-2"
          className={keyClass('key key--digit', 'btn-digit-2')}
          onClick={() => handleDigit('2')}
          aria-label="2"
        >
          2
        </button>
        <button
          type="button"
          id="btn-digit-3"
          className={keyClass('key key--digit', 'btn-digit-3')}
          onClick={() => handleDigit('3')}
          aria-label="3"
        >
          3
        </button>
        <button
          type="button"
          id="btn-op-add"
          className={keyClass('key key--op', 'btn-op-add')}
          onClick={() => handleOp('+')}
          aria-label="加"
        >
          +
        </button>

        {/* Row 5 */}
        <button
          type="button"
          id="btn-toggle-sign"
          className={keyClass('key key--digit', 'btn-toggle-sign')}
          onClick={() => dispatch({ type: 'TOGGLE_SIGN' })}
          aria-label="正負號切換"
        >
          ±
        </button>
        <button
          type="button"
          id="btn-digit-0"
          className={keyClass('key key--digit', 'btn-digit-0')}
          onClick={() => handleDigit('0')}
          aria-label="0"
        >
          0
        </button>
        <button
          type="button"
          id="btn-decimal"
          className={keyClass('key key--digit', 'btn-decimal')}
          onClick={() => dispatch({ type: 'INPUT_DECIMAL' })}
          aria-label="小數點"
        >
          .
        </button>
        <button
          type="button"
          id="btn-equals"
          className={keyClass('key key--equals', 'btn-equals')}
          onClick={() => dispatch({ type: 'EVALUATE' })}
          aria-label="等於"
        >
          =
        </button>
      </div>
    </section>
  );
}
