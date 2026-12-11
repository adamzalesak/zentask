import {Link} from '@tanstack/react-router';
import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import backIcon from '@/assets/icons/icon-backwards.svg';
import {Icon} from '@/components/Icon';

/** Prototype `.formhead`: round back button to the list, heading, optional extra. */
export function FormHeader({title, children}: {title: string; children?: ReactNode}) {
  const {t} = useTranslation();

  return (
    <div className="mb-6 flex items-center gap-3">
      <Link
        to="/"
        aria-label={t('common.back')}
        className="grid size-7 shrink-0 place-items-center rounded-full bg-fill-gray text-text-primary outline-none hover:bg-fill-gray-hover focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Icon src={backIcon} className="size-3.5" />
      </Link>
      <h1 className="min-w-0 text-h3 font-h1 [overflow-wrap:anywhere]">{title}</h1>
      {children}
    </div>
  );
}
