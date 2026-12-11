import {useQueryClient, useSuspenseQuery} from '@tanstack/react-query';
import {createFileRoute} from '@tanstack/react-router';
import {useRef} from 'react';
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
  // A ref, not mutation state: two clicks in one frame would both see isPending = false.
  const deleting = useRef(false);

  return (
    <Card>
      <TodoDetail
        todo={todo}
        onToggle={() => setCompletion.mutate({key, data: {completed: !todo.completed}})}
        onDelete={() => {
          // One delete only (a double click must not send a second request), applied to
          // the list before leaving, so the list never shows the deleted todo.
          if (deleting.current) {
            return;
          }
          deleting.current = true;
          remove.mutate({key});
          void navigate({to: '/'});
        }}
      />
    </Card>
  );
}
