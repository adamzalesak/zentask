import logo from '@/assets/logo.svg';
import {cn} from '@/lib/utils';

export function Logo({className}: {className?: string}) {
  return <img src={logo} alt="Zentask" className={cn('block h-7 w-auto', className)} />;
}
