/**
 * Evaluates a mathematical operation between two numbers
 * @param prev - The first operand as a string
 * @param current - The second operand as a string
 * @param operation - The operation to perform (+, -, ×, ÷)
 * @returns The result as a string
 * @throws Error if division by zero or invalid operation
 */
export const evaluate = (prev: string, current: string, operation: string): string => {
  const prevNum = parseFloat(prev);
  const currentNum = parseFloat(current);

  if (isNaN(prevNum) || isNaN(currentNum)) {
    throw new Error('Invalid number');
  }

  let result: number;

  switch (operation) {
    case '+':
      result = prevNum + currentNum;
      break;
    case '-':
      result = prevNum - currentNum;
      break;
    case '×':
      result = prevNum * currentNum;
      break;
    case '÷':
      if (currentNum === 0) {
        throw new Error('Division by zero');
      }
      result = prevNum / currentNum;
      break;
    default:
      throw new Error('Invalid operation');
  }

  // Round to avoid floating point precision issues
  const rounded = Math.round(result * 100000000) / 100000000;

  // Remove trailing zeros and unnecessary decimal point
  return rounded.toString();
};
