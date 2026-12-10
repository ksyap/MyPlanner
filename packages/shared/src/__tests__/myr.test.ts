import { describe, expect, it } from 'vitest';
import {
  budgetUtilizationPercent,
  formatMYR,
  parseMYRInput,
  rmToSen,
  senToRm,
  sumSen,
} from '../money/myr';

describe('MYR integer sen money helpers', () => {
  it('converts between RM and integer sen without floating-point drift', () => {
    expect(rmToSen(19.99)).toBe(1999);
    expect(rmToSen(0.1 + 0.2)).toBe(30);
    expect(senToRm(1250)).toBe(12.5);
  });

  it('parses user MYR strings accurately', () => {
    expect(parseMYRInput('1250.50')).toBe(125050);
    expect(parseMYRInput('RM 1,250.5')).toBe(125050);
    expect(parseMYRInput('42')).toBe(4200);
    expect(parseMYRInput('-15.25')).toBe(-1525);
    expect(parseMYRInput('12.345')).toBeNull();
    expect(parseMYRInput('abc')).toBeNull();
  });

  it('formats integer sen in Malaysian Ringgit', () => {
    expect(formatMYR(125050)).toBe('RM 1,250.50');
    expect(formatMYR(-5000)).toBe('-RM 50.00');
    expect(formatMYR(5000, { showSign: true })).toBe('+RM 50.00');
    expect(formatMYR(5000, { compact: true })).toBe('RM 50');
  });

  it('sums integer sen and calculates budget utilization', () => {
    expect(sumSen([1050, 2500, 450])).toBe(4000);
    expect(budgetUtilizationPercent(7500, 10000)).toBe(75);
    expect(budgetUtilizationPercent(12000, 10000)).toBe(120);
    expect(budgetUtilizationPercent(0, 0)).toBe(0);
  });
});
