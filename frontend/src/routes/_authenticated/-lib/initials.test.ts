import {initials} from './initials';

describe('initials', () => {
  it('takes the first letter of first and last name', () => {
    expect(initials('Anette', 'Black')).toBe('AB');
  });

  it('uppercases non-ASCII letters', () => {
    expect(initials('élise', 'ørsted')).toBe('ÉØ');
  });

  it('ignores surrounding whitespace and handles astral characters', () => {
    expect(initials(' anette ', '𝒳avier')).toBe('A𝒳');
  });
});
