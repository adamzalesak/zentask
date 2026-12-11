import {useTranslation} from 'react-i18next';
import flower from '@/assets/empty-flower.svg';

/** No open todos (prototype `.empty`). */
export function EmptyState() {
  const {t} = useTranslation();

  return (
    <div className="pt-2 pb-4 text-center">
      <img src={flower} alt="" className="mx-auto w-[150px]" />
      <strong className="mt-2 block text-small">{t('list.empty.title')}</strong>
      <span className="text-xs text-text-secondary">{t('list.empty.text')}</span>
    </div>
  );
}
