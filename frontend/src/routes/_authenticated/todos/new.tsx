import {createFileRoute} from '@tanstack/react-router';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {Card} from '@/components/ui/card';
import {useCreateTodoMutation} from '../-hooks/use-todo-mutations';
import {FormHeader} from './-components/FormHeader';
import {TodoForm} from './-components/TodoForm';

export const Route = createFileRoute('/_authenticated/todos/new')({
  component: NewTodoPage,
});

function NewTodoPage() {
  const {t} = useTranslation();
  const navigate = Route.useNavigate();
  const mutation = useCreateTodoMutation();

  return (
    <Card>
      <Helmet>
        <title>{t('todo.new.heading')}</title>
      </Helmet>
      <FormHeader title={t('todo.new.heading')} />
      <TodoForm
        submitLabel={t('todo.new.submit')}
        cancelLabel={t('todo.new.cancel')}
        pending={mutation.isPending || mutation.isSuccess}
        error={mutation.error}
        onSubmit={(values) => mutation.mutate(values, {onSuccess: () => navigate({to: '/'})})}
      />
    </Card>
  );
}
