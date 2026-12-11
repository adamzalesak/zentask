import {useQueryClient, useSuspenseQuery} from '@tanstack/react-query';
import {createFileRoute} from '@tanstack/react-router';
import {Card} from '@/components/ui/card';
import {useDeleteTodoMutation, useSetCompletionMutation} from '../../-hooks/use-todo-mutations';
import {loadTodo, todoOptions} from './-lib/todo-options';
import {TodoDetail} from './-components/TodoDetail';
import {TodoNotFound} from './-components/TodoNotFound';
import {pageTitle} from '@/lib/page-title';

export const Route = createFileRoute('/_authenticated/todos/$key/')({
  loader: ({context, params}) => loadTodo(context.queryClient, params.key),
  head: ({loaderData}) => ({meta: [{title: pageTitle(loaderData?.title)}]}),
  notFoundComponent: TodoNotFound,
  component: TodoDetailPage,
});

function TodoDetailPage() {
  const {key} = Route.useParams();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const {data: todo} = useSuspenseQuery(todoOptions(queryClient, key));
  const setCompletion = useSetCompletionMutation(key);
  const remove = useDeleteTodoMutation(key);

  return (
    <Card>
      <TodoDetail
        todo={todo}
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
