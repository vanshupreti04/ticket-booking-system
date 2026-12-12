import { calculateTotal, hasAtMostTwoDecimals, toCents } from '../../src/utils/money';

describe('money utils', () => {
  it('multiplies price by tickets without floating point drift', () => {
    expect(calculateTotal(0.1, 3)).toBe(0.3); // naive 0.1 * 3 = 0.30000000000000004
    expect(calculateTotal(19.99, 3)).toBe(59.97);
  });

  it('converts to cents with rounding', () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.07)).toBe(7); // 0.07 * 100 = 7.000000000000001 without rounding
  });

  it('detects more than two decimal places', () => {
    expect(hasAtMostTwoDecimals(10)).toBe(true);
    expect(hasAtMostTwoDecimals(10.25)).toBe(true);
    expect(hasAtMostTwoDecimals(10.255)).toBe(false);
  });
});
