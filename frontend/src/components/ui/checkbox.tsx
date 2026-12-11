import {Checkbox as CheckboxPrimitive} from '@base-ui/react/checkbox';
import checkIcon from '@/assets/icons/icon-check.svg';
import {Icon} from '@/components/Icon';
import {cn} from '@/lib/utils';

/** Prototype `.chk`: a round 20 px checkbox, brand-filled when checked. */
function Checkbox({className, ...props}: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer grid size-5 shrink-0 cursor-pointer place-items-center rounded-full border-[1.5px] border-border-gray bg-fill-white transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-checked:border-fill-brand data-checked:bg-fill-brand',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-text-white"
      >
        <Icon src={checkIcon} className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export {Checkbox};
