import {useSuspenseQuery} from '@tanstack/react-query';
import {Link, createFileRoute} from '@tanstack/react-router';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {buttonVariants} from '@/components/ui/button';
import {Card} from '@/components/ui/card';
import {formatToday} from '@/lib/format-today';
import {meQueryOptions} from '@/lib/me-query';
import {TodoItem} from './-components/TodoItem';
import {TodoList} from './-components/TodoList';
import {listTodosQueryOptions} from './-lib/list-todos-query';

export const Route = createFileRoute('/_authenticated/')({
  loader: ({context}) => context.queryClient.ensureQueryData(listTodosQueryOptions()),
  component: ListPage,
});

/** The home screen (prototype `viewApp`). */
function ListPage() {
  const {t} = useTranslation();
  const {data: user} = useSuspenseQuery(meQueryOptions());
  const {data: list} = useSuspenseQuery(listTodosQueryOptions());

  return (
    <Card>
      <Helmet>
        <title>{t('home.pageTitle')}</title>
      </Helmet>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-h3 font-h1 [overflow-wrap:anywhere]">
            {t('home.greeting', {firstName: user.firstName})}
          </h1>
          <p className="text-small text-text-tertiary">{formatToday(new Date())}</p>
        </div>
        <Link to="/todos/new" className={buttonVariants({variant: 'primary'})}>
          {t('home.addTask')} +
        </Link>
      </div>
      <TodoList
        todos={list.items}
        renderItem={(todo) => (
          <TodoItem key={todo.key} todo={todo} onToggle={() => {}} actions={null} />
        )}
      />
    </Card>
  );
}
