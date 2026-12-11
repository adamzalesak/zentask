import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

/** Shared look of text controls (prototype `.inp`). */
export const controlClassName =
  'w-full min-w-0 rounded-[4px] border border-border-gray bg-fill-white px-3 py-2.5 text-small text-text-primary outline-none transition-colors placeholder:text-text-tertiary focus-visible:border-border-brand aria-invalid:border-border-danger disabled:cursor-not-allowed disabled:opacity-50';

function Input({className, type = 'text', ...props}: ComponentProps<'input'>) {
  return (
    <input type={type} data-slot="input" className={cn(controlClassName, className)} {...props} />
  );
}

export {Input};
