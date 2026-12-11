import {Button as ButtonPrimitive} from '@base-ui/react/button';
import {cva, type VariantProps} from 'class-variance-authority';
import {cn} from '@/lib/utils';

/** Prototype `.btn`: pill radius, small medium-weight text. */
const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-button px-5 py-2.5 text-small font-alt whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-fill-brand text-text-white hover:bg-fill-brand-hover',
        ghost: 'bg-fill-gray text-text-primary hover:bg-fill-gray-hover',
        danger: 'bg-fill-gray text-text-danger hover:bg-fill-gray-hover',
      },
    },
    defaultVariants: {
      variant: 'primary',
    },
  }
);

type ButtonProps = ButtonPrimitive.Props & VariantProps<typeof buttonVariants>;

function Button({className, variant, ...props}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({variant}), className)}
      {...props}
    />
  );
}

export {Button, buttonVariants};
