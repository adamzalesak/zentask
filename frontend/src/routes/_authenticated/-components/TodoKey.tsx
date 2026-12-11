import {cn} from '@/lib/utils';

/** The todo's key badge (`ZEN00001`) wherever a todo is shown. */
export function TodoKey({value, className}: {value: string; className?: string}) {
  return <span className={cn('font-mono text-[11px] text-text-tertiary', className)}>{value}</span>;
}
