import {useTranslation} from 'react-i18next';

/** Route-level loading state (shown only after `pendingMs`, ADR 0012). */
export function PendingState() {
  const {t} = useTranslation();

  return (
    <div role="status" className="grid place-items-center py-16">
      <span className="size-6 animate-spin rounded-full border-2 border-fill-gray-hover border-t-fill-brand" />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  );
}
