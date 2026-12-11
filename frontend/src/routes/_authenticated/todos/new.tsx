import {createFileRoute} from '@tanstack/react-router';
import {useTranslation} from 'react-i18next';
import {Card} from '@/components/ui/card';
import {useCreateTodoMutation} from '../-hooks/use-todo-mutations';
import {FormHeader} from './-components/FormHeader';
import {TodoForm} from './-components/TodoForm';
import i18n from '@/i18n/i18n';
import {pageTitle} from '@/lib/page-title';

export const Route = createFileRoute('/_authenticated/todos/new')({
  head: () => ({meta: [{title: pageTitle(i18n.t('todo.new.heading'))}]}),
  component: NewTodoPage,
});

function NewTodoPage() {
  const {t} = useTranslation();
  const navigate = Route.useNavigate();
  const mutation = useCreateTodoMutation();

  return (
    <Card>
      <FormHeader title={t('todo.new.heading')} />
      <TodoForm
        submitLabel={t('todo.new.submit')}
        cancelLabel={t('todo.new.cancel')}
        onSubmit={async (input) => {
          await mutation.mutateAsync({data: input});
          await navigate({to: '/'});
        }}
      />
    </Card>
  );
}
