import { describe, expect, it } from 'vitest';
import {
  getDueDateIso,
  getFirstDayOfCurrentMonth,
  getMonthYearFromIssueDate,
  getTodayIso,
} from './dates';

describe('date helpers', () => {
  const fixedNow = new Date('2026-11-15T12:00:00.000Z');

  it('returns ISO date for today and due date offset', () => {
    expect(getTodayIso(fixedNow)).toBe('2026-11-15');
    expect(getDueDateIso(14, fixedNow)).toBe('2026-11-29');
    expect(getDueDateIso(20, fixedNow)).toBe('2026-12-05');
  });

  it('returns first day of current month', () => {
    expect(getFirstDayOfCurrentMonth(new Date(2026, 2, 18))).toBe('2026-03-01');
    expect(getFirstDayOfCurrentMonth(new Date(2026, 10, 15))).toBe('2026-11-01');
  });

  it('extracts month and year from ISO date or falls back to current date', () => {
    expect(getMonthYearFromIssueDate('2026-04-30', fixedNow)).toEqual({
      month: '04',
      year: '2026',
    });
    expect(getMonthYearFromIssueDate('', fixedNow)).toEqual({
      month: '11',
      year: '2026',
    });
  });
});
