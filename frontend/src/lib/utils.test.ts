import {cn} from './utils';

describe('cn', () => {
  it('keeps a custom font size next to a custom text color', () => {
    expect(cn('text-small text-text-primary')).toBe('text-small text-text-primary');
  });

  it('lets a later font size win', () => {
    expect(cn('text-small', 'text-h3')).toBe('text-h3');
  });

  it('keeps a custom font weight next to the font family', () => {
    expect(cn('font-sans font-alt')).toBe('font-sans font-alt');
  });
});
