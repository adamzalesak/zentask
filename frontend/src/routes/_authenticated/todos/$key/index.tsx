import {useQueryClient, useSuspenseQuery} from '@tanstack/react-query';
import {createFileRoute, type ErrorComponentProps} from '@tanstack/react-router';
import {Helmet} from 'react-helmet-async';
import {ProblemType, isApiError} from '@/api/api-error';
import {Card} from '@/components/ui/card';
import {RouteErrorComponent} from '@/router';
import {useDeleteTodoMutation, useSetCompletionMutation} from '../../-hooks/use-todo-mutations';
import {todoOptions} from '../-lib/todo-options';
import {TodoDetail} from './-components/TodoDetail';
import {TodoNotFound} from './-components/TodoNotFound';

export const Route = createFileRoute('/_authenticated/todos/$key/')({
  loader: ({context, params}) =>
    context.queryClient.ensureQueryData(todoOptions(context.queryClient, params.key)),
  errorComponent: TodoErrorComponent,
  component: TodoDetailPage,
});

export function TodoErrorComponent(props: ErrorComponentProps) {
  if (isApiError(props.error) && props.error.type === ProblemType.notFound) {
    return <TodoNotFound />;
  }
  return <RouteErrorComponent {...props} />;
}

function TodoDetailPage() {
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
        onToggle={() => setCompletion.mutate({completed: !todo.completed})}
        onDelete={async () => {
          // Leave first, so the screen never renders a missing todo.
          await navigate({to: '/'});
          remove.mutate();
        }}
      />
    </Card>
  );
}
