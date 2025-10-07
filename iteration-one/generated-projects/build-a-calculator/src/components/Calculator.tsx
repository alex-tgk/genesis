import { useState } from 'react';
import Display from './Display';
import Button from './Button';
import { evaluate } from '../utils/calculator';

const Calculator = () => {
  const [display, setDisplay] = useState<string>('0');
  const [previousValue, setPreviousValue] = useState<string | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const [resetDisplay, setResetDisplay] = useState<boolean>(false);
  const [history, setHistory] = useState<string>('');

  const handleNumber = (num: string) => {
    if (resetDisplay) {
      setDisplay(num);
      setResetDisplay(false);
    } else {
      setDisplay(display === '0' ? num : display + num);
    }
  };

  const handleDecimal = () => {
    if (resetDisplay) {
      setDisplay('0.');
      setResetDisplay(false);
    } else if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handleOperation = (op: string) => {
    if (previousValue !== null && operation !== null && !resetDisplay) {
      handleEquals();
    }
    setPreviousValue(display);
    setOperation(op);
    setHistory(`${display} ${op}`);
    setResetDisplay(true);
  };

  const handleEquals = () => {
    if (previousValue === null || operation === null) return;

    try {
      const result = evaluate(previousValue, display, operation);
      setHistory(`${previousValue} ${operation} ${display} =`);
      setDisplay(result);
      setPreviousValue(null);
      setOperation(null);
      setResetDisplay(true);
    } catch (error) {
      setDisplay('Error');
      setPreviousValue(null);
      setOperation(null);
      setResetDisplay(true);
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setPreviousValue(null);
    setOperation(null);
    setResetDisplay(false);
    setHistory('');
  };

  const handleBackspace = () => {
    if (display.length === 1 || resetDisplay) {
      setDisplay('0');
      setResetDisplay(false);
    } else {
      setDisplay(display.slice(0, -1));
    }
  };

  const handlePercent = () => {
    const value = parseFloat(display);
    if (!isNaN(value)) {
      setDisplay((value / 100).toString());
    }
  };

  const handleToggleSign = () => {
    const value = parseFloat(display);
    if (!isNaN(value)) {
      setDisplay((value * -1).toString());
    }
  };

  return (
    <div className="card bg-base-100 shadow-xl w-full max-w-md">
      <div className="card-body p-6">
        <Display value={display} history={history} />

        <div className="grid grid-cols-4 gap-2 mt-4">
          {/* Row 1 */}
          <Button onClick={handleClear} variant="secondary" className="col-span-2">
            AC
          </Button>
          <Button onClick={handleBackspace} variant="secondary">
            ⌫
          </Button>
          <Button onClick={() => handleOperation('÷')} variant="operator">
            ÷
          </Button>

          {/* Row 2 */}
          <Button onClick={() => handleNumber('7')}>7</Button>
          <Button onClick={() => handleNumber('8')}>8</Button>
          <Button onClick={() => handleNumber('9')}>9</Button>
          <Button onClick={() => handleOperation('×')} variant="operator">
            ×
          </Button>

          {/* Row 3 */}
          <Button onClick={() => handleNumber('4')}>4</Button>
          <Button onClick={() => handleNumber('5')}>5</Button>
          <Button onClick={() => handleNumber('6')}>6</Button>
          <Button onClick={() => handleOperation('-')} variant="operator">
            -
          </Button>

          {/* Row 4 */}
          <Button onClick={() => handleNumber('1')}>1</Button>
          <Button onClick={() => handleNumber('2')}>2</Button>
          <Button onClick={() => handleNumber('3')}>3</Button>
          <Button onClick={() => handleOperation('+')} variant="operator">
            +
          </Button>

          {/* Row 5 */}
          <Button onClick={handleToggleSign}>±</Button>
          <Button onClick={() => handleNumber('0')}>0</Button>
          <Button onClick={handleDecimal}>.</Button>
          <Button onClick={handleEquals} variant="equals">
            =
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-2">
          <Button onClick={handlePercent} variant="secondary" className="text-sm">
            %
          </Button>
          <Button onClick={handleClear} variant="secondary" className="text-sm">
            Clear All
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Calculator;
