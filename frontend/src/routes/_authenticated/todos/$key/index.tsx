import {useQueryClient, useSuspenseQuery} from '@tanstack/react-query';
import {Link, createFileRoute} from '@tanstack/react-router';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {Card} from '@/components/ui/card';
import {buttonVariants} from '@/components/ui/button';
import {useDeleteTodoMutation, useSetCompletionMutation} from '../../-hooks/use-todo-mutations';
import {todoOptions} from '../-lib/todo-options';
import {TodoDetail} from './-components/TodoDetail';
import {TodoErrorComponent} from './-components/TodoErrorComponent';

export const Route = createFileRoute('/_authenticated/todos/$key/')({
  loader: ({context, params}) =>
    context.queryClient.query({
      ...todoOptions(context.queryClient, params.key),
      staleTime: 'static',
    }),
  errorComponent: TodoErrorComponent,
  component: TodoDetailPage,
});

function TodoDetailPage() {
  const {t} = useTranslation();
  const {key} = Route.useParams();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const {data: todo} = useSuspenseQuery(todoOptions(queryClient, key));
  const setCompletion = useSetCompletionMutation(key);
  const remove = useDeleteTodoMutation(key);

  return (
    <Card>
      <Helmet>
        <title>{todo.title}</title>
      </Helmet>
      <TodoDetail
        todo={todo}
        editAction={
          <Link
            to="/todos/$key/edit"
            params={{key}}
            className={buttonVariants({variant: 'primary'})}
          >
            {t('todo.edit')} &rarr;
          </Link>
        }
        onToggle={() => setCompletion.mutate({key, data: {completed: !todo.completed}})}
        onDelete={async () => {
          // Leave first, so the screen never renders a missing todo.
          await navigate({to: '/'});
          remove.mutate({key});
        }}
      />
    </Card>
  );
}
