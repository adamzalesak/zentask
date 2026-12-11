import {clsx, type ClassValue} from 'clsx';
import {extendTailwindMerge} from 'tailwind-merge';

// Teach tailwind-merge the custom tokens from styles/theme.css, so e.g. `text-small`
// (font size) and `text-text-primary` (color) are not treated as conflicting.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['h1', 'h2', 'h3', 'base', 'small'],
      'font-weight': ['h1', 'h2', 'h3', 'base', 'alt'],
      radius: ['button'],
    },
  },
});

/** Merge class names, letting later Tailwind utilities win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
