import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  formatBankAccount,
  formatMoney,
  formatNip,
  roundCurrency,
} from './format';

describe('format and rounding helpers', () => {
  it('rounds currency to 2 decimal places', () => {
    expect(roundCurrency(10.005)).toBe(10.01);
    expect(roundCurrency(10.004)).toBe(10);
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
  });

  it('formats money in pl-PL locale with 2 fraction digits', () => {
    expect(formatMoney(0)).toBe('0,00');
    expect(formatMoney(1234.5).replace(/\u00A0/g, ' ')).toMatch(/1\s?234,50/);
  });

  it('formats 26-digit Polish bank account and leaves invalid ones untouched', () => {
    expect(formatBankAccount('12345678901234567890123456')).toBe(
      '12 3456 7890 1234 5678 9012 3456'
    );
    expect(formatBankAccount('12 3456 7890 1234 5678 9012 3456')).toBe(
      '12 3456 7890 1234 5678 9012 3456'
    );
    expect(formatBankAccount('PL12345')).toBe('PL12345');
  });

  it('strips non-digits from NIP', () => {
    expect(formatNip('PL 525-267-47-98')).toBe('5252674798');
    expect(formatNip('')).toBe('');
  });

  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<script>"a" & 'b'</script>`)).toBe(
      '&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;'
    );
  });
});
