import { describe, expect, it } from 'vitest';
import { neutralizeSpreadsheetFormula, neutralizeSpreadsheetFormulas } from './csv-safety';

describe('CSV spreadsheet formula protection', () => {
  it.each(['=SUM(1,1)', '+1+1', '-1+1', '@SUM(1,1)', '  =SUM(1,1)'])(
    'prefixes formula-leading text %s',
    (value) => {
      expect(neutralizeSpreadsheetFormula(value)).toBe(`'${value}`);
    },
  );

  it('leaves ordinary text and numeric cells unchanged', () => {
    expect(neutralizeSpreadsheetFormula('Virat Kohli')).toBe('Virat Kohli');
    expect(neutralizeSpreadsheetFormula(123)).toBe(123);
  });

  it('protects every text cell in an exported row', () => {
    expect(neutralizeSpreadsheetFormulas({ Name: '=1+1', Age: 28 })).toEqual({
      Name: "'=1+1",
      Age: 28,
    });
  });
});