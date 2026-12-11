import {createFileRoute} from '@tanstack/react-router';
import {Card} from '@/components/ui/card';
import {FormHeader} from '../-components/FormHeader';

// Placeholder so list items can link here type-safely; the detail screen is plan 05.
export const Route = createFileRoute('/_authenticated/todos/$key/')({
  component: TodoDetailPage,
});

function TodoDetailPage() {
  const {key} = Route.useParams();

  return (
    <Card>
      <FormHeader title={key} />
    </Card>
  );
}
