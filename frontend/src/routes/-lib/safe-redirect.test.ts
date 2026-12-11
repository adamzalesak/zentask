import {safeRedirect} from './safe-redirect';

describe('safeRedirect', () => {
  it('keeps in-app paths', () => {
    expect(safeRedirect('/todos/new')).toBe('/todos/new');
    expect(safeRedirect('/todos/ZEN00001?x=1#y')).toBe('/todos/ZEN00001?x=1#y');
  });

  it.each([
    ['//evil.com'],
    ['/\\evil.com'],
    ['https://evil.com'],
    ['javascript:alert(1)'],
    ['evil.com'],
    ['/\nevil'],
    [''],
  ])('rejects %j', (value) => {
    expect(safeRedirect(value)).toBe('/');
  });

  it('rejects non-strings', () => {
    expect(safeRedirect(undefined)).toBe('/');
    expect(safeRedirect(42)).toBe('/');
    expect(safeRedirect(['/x'])).toBe('/');
  });
});
