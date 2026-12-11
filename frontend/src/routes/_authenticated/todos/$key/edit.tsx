import {useQueryClient, useSuspenseQuery} from '@tanstack/react-query';
import {createFileRoute} from '@tanstack/react-router';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {Card} from '@/components/ui/card';
import {useUpdateTodoMutation} from '../../-hooks/use-todo-mutations';
import {FormHeader} from '../-components/FormHeader';
import {TodoForm} from '../-components/TodoForm';
import {todoOptions} from '../-lib/todo-options';
import {TodoErrorComponent} from './-components/TodoErrorComponent';

export const Route = createFileRoute('/_authenticated/todos/$key/edit')({
  loader: ({context, params}) =>
    context.queryClient.query({
      ...todoOptions(context.queryClient, params.key),
      staleTime: 'static',
    }),
  errorComponent: TodoErrorComponent,
  component: EditTodoPage,
});

/** Prototype `viewForm(t)`: optimistic save, back to the list at once (ADR 0012). */
function EditTodoPage() {
  const {t} = useTranslation();
  const {key} = Route.useParams();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const {data: todo} = useSuspenseQuery(todoOptions(queryClient, key));
  const update = useUpdateTodoMutation(key);

  return (
    <Card>
      <Helmet>
        <title>{t('todo.edit.pageTitle', {title: todo.title})}</title>
      </Helmet>
      <FormHeader title={todo.title}>
        <span className="shrink-0 font-mono text-[11px] text-text-tertiary">{todo.key}</span>
      </FormHeader>
      <TodoForm
        initial={{title: todo.title, description: todo.description}}
        submitLabel={t('todo.edit.submit')}
        cancelLabel={t('todo.edit.cancel')}
        onSubmit={async (input) => {
          update.mutate({key, data: input});
          await navigate({to: '/'});
        }}
      />
    </Card>
  );
}
