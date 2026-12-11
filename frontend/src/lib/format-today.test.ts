import {formatToday} from './format-today';

describe('formatToday', () => {
  it('formats as day, full month name and year', () => {
    expect(formatToday(new Date('2026-12-11T10:00:00Z'))).toBe('11 December 2026');
  });

  it('does not pad single-digit days', () => {
    expect(formatToday(new Date('2027-01-05T10:00:00Z'))).toBe('5 January 2027');
  });
});
