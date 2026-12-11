import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

function Label({className, ...props}: ComponentProps<'label'>) {
  // Callers pass `htmlFor` (FormField does); the rule cannot see it through the spread.
  // eslint-disable-next-line jsx-a11y/label-has-associated-control
  return <label data-slot="label" className={cn('mb-1 block text-xs', className)} {...props} />;
}

export {Label};
