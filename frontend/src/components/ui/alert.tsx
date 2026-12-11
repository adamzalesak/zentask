import {cva, type VariantProps} from 'class-variance-authority';
import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

const alertVariants = cva('rounded-lg px-3 py-2 text-xs', {
  variants: {
    variant: {
      info: 'bg-fill-brand/10 text-text-primary',
      error: 'bg-text-danger/10 text-text-danger',
    },
  },
  defaultVariants: {variant: 'error'},
});

function Alert({
  className,
  variant,
  ...props
}: ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role={variant === 'info' ? 'note' : 'alert'}
      className={cn(alertVariants({variant}), className)}
      {...props}
    />
  );
}

export {Alert};
