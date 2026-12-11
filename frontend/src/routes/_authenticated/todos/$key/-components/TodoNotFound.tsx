import {Link} from '@tanstack/react-router';
import {useTranslation} from 'react-i18next';
import {buttonVariants} from '@/components/ui/button';
import {Card} from '@/components/ui/card';

/** Unknown or someone else's key — the API cannot tell them apart, neither do we. */
export function TodoNotFound() {
  const {t} = useTranslation();

  return (
    <Card className="py-10 text-center">
      <h1 className="text-h3 font-h1">{t('todo.notFound.title')}</h1>
      <p className="mt-2 mb-6 text-small text-text-secondary">{t('todo.notFound.text')}</p>
      <Link to="/" className={buttonVariants({variant: 'primary'})}>
        {t('todo.notFound.back')}
      </Link>
    </Card>
  );
}
