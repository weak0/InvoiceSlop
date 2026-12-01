import { describe, expect, it } from 'vitest';
import { amountToPolishWords } from './polishWords';

describe('amountToPolishWords', () => {
  it('formats zero and grosze correctly', () => {
    expect(amountToPolishWords(0)).toBe('zero PLN 00/100');
    expect(amountToPolishWords(0.05)).toBe('zero PLN 05/100');
    expect(amountToPolishWords(0.99)).toBe('zero PLN 99/100');
  });

  it('handles negative and non-finite inputs defensively', () => {
    expect(amountToPolishWords(-50)).toBe('zero PLN 00/100');
    expect(amountToPolishWords(Number.NaN)).toBe('zero PLN 00/100');
    expect(amountToPolishWords(Number.POSITIVE_INFINITY)).toBe('zero PLN 00/100');
  });

  it('handles ones, teens, tens, and hundreds', () => {
    expect(amountToPolishWords(1)).toBe('jeden PLN 00/100');
    expect(amountToPolishWords(14.5)).toBe('czternaście PLN 50/100');
    expect(amountToPolishWords(123.45)).toBe('sto dwadzieścia trzy PLN 45/100');
    expect(amountToPolishWords(999.99)).toBe('dziewięćset dziewięćdziesiąt dziewięć PLN 99/100');
  });

  it('uses proper Polish plural forms for thousands and millions', () => {
    expect(amountToPolishWords(1000)).toBe('jeden tysiąc PLN 00/100');
    expect(amountToPolishWords(2000)).toBe('dwa tysiące PLN 00/100');
    expect(amountToPolishWords(5000)).toBe('pięć tysięcy PLN 00/100');
    expect(amountToPolishWords(12000)).toBe('dwanaście tysięcy PLN 00/100');
    expect(amountToPolishWords(22000)).toBe('dwadzieścia dwa tysiące PLN 00/100');
    expect(amountToPolishWords(29520)).toBe('dwadzieścia dziewięć tysięcy pięćset dwadzieścia PLN 00/100');
    expect(amountToPolishWords(1000000)).toBe('jeden milion PLN 00/100');
    expect(amountToPolishWords(2345678.9)).toBe(
      'dwa miliony trzysta czterdzieści pięć tysięcy sześćset siedemdziesiąt osiem PLN 90/100'
    );
  });
});
