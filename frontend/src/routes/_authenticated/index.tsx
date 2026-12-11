import {useSuspenseQuery} from '@tanstack/react-query';
import {Link, createFileRoute} from '@tanstack/react-router';
import {useTranslation} from 'react-i18next';
import {buttonVariants} from '@/components/ui/button';
import {Card} from '@/components/ui/card';
import {formatToday} from './-lib/format-today';
import {meQueryOptions} from '@/lib/me-query';
import {TodoList} from './-components/TodoList';
import {listTodosQueryOptions} from './-lib/list-todos-query';
import i18n from '@/i18n/i18n';
import {pageTitle} from '@/lib/page-title';

export const Route = createFileRoute('/_authenticated/')({
  head: () => ({meta: [{title: pageTitle(i18n.t('home.pageTitle'))}]}),
  loader: ({context}) =>
    context.queryClient.query({...listTodosQueryOptions(), staleTime: 'static'}),
  component: ListPage,
});

/** The home screen (prototype `viewApp`). */
function ListPage() {
  const {t} = useTranslation();
  const {data: user} = useSuspenseQuery(meQueryOptions());
  const {data: list} = useSuspenseQuery(listTodosQueryOptions());

  return (
    <Card>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-h3 font-h1 [overflow-wrap:anywhere]">
            {t('home.greeting', {firstName: user.firstName})}
          </h1>
          <p className="text-small text-text-tertiary">{formatToday(new Date())}</p>
        </div>
        <Link to="/todos/new" className={buttonVariants({variant: 'primary'})}>
          {t('home.addTask')} <span aria-hidden="true">+</span>
        </Link>
      </div>
      <TodoList todos={list.items} />
    </Card>
  );
}
