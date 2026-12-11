import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

/** Prototype `.card`: white, 16 px radius, 24 px padding (16 px on phones). */
function Card({className, ...props}: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn(
        'rounded-2xl bg-card p-4 text-card-foreground shadow-[0_1px_2px_rgba(0,17,65,0.05)] sm:p-6',
        className
      )}
      {...props}
    />
  );
}

export {Card};
