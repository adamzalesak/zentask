import type {CSSProperties} from 'react';
import {cn} from '@/lib/utils';

type IconProps = {
  /** URL of one of the SVGs in `src/assets/icons/`. */
  src: string;
  className?: string;
};

/**
 * Renders a single-colour SVG icon from `src/assets/icons/` in the current text colour
 * (CSS mask), so icons follow the design tokens like text does. Decorative: the
 * surrounding control carries the accessible name.
 */
export function Icon({src, className}: IconProps) {
  const style = {maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")`} as CSSProperties;

  return (
    <span
      aria-hidden="true"
      data-slot="icon"
      className={cn(
        'inline-block size-4 shrink-0 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]',
        className
      )}
      style={style}
    />
  );
}
