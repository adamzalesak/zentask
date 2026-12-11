import {useSuspenseQuery} from '@tanstack/react-query';
import {createFileRoute} from '@tanstack/react-router';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {Card} from '@/components/ui/card';
import {formatToday} from '@/lib/format-today';
import {meQueryOptions} from '@/lib/me-query';

// Temporary home (greeting + date); the todo list arrives in plans 03/04.
export const Route = createFileRoute('/_authenticated/')({
  component: HomePage,
});

function HomePage() {
  const {t} = useTranslation();
  const {data: user} = useSuspenseQuery(meQueryOptions());

  return (
    <Card>
      <Helmet>
        <title>{t('home.pageTitle')}</title>
      </Helmet>
      <h1 className="text-h3 font-h1 [overflow-wrap:anywhere]">
        {t('home.greeting', {firstName: user.firstName})}
      </h1>
      <p className="text-small text-text-tertiary">{formatToday(new Date())}</p>
    </Card>
  );
}
