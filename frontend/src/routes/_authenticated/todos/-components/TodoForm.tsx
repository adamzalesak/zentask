import {Link} from '@tanstack/react-router';
import {useState, type FormEvent} from 'react';
import {useTranslation} from 'react-i18next';
import {FormField} from '@/components/FormField';
import {Alert} from '@/components/ui/alert';
import {Button, buttonVariants} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {getErrorMessage} from '@/lib/get-error-message';
import {toFieldErrors} from '@/lib/violations';

export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 5000;

export type TodoFormValues = {title: string; description: string | null};

type TodoFormProps = {
  initial?: TodoFormValues;
  submitLabel: string;
  cancelLabel: string;
  onSubmit: (values: TodoFormValues) => void;
  pending: boolean;
  error?: unknown;
};

type ClientErrors = {title?: string; description?: string};

/**
 * Create and edit form (prototype `viewForm`). Mirrors the server limits so a 422 is
 * unexpected; values are sent untrimmed — the server trims.
 */
export function TodoForm({
  initial,
  submitLabel,
  cancelLabel,
  onSubmit,
  pending,
  error,
}: TodoFormProps) {
  const {t} = useTranslation();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [clientErrors, setClientErrors] = useState<ClientErrors>({});

  const serverErrors = toFieldErrors(error);
  const formError = error && Object.keys(serverErrors).length === 0 ? getErrorMessage(error) : null;

  function validate(): ClientErrors {
    const errors: ClientErrors = {};
    const trimmedTitle = title.trim();
    if (trimmedTitle === '') {
      errors.title = t('common.mandatory');
    } else if (Array.from(trimmedTitle).length > TITLE_MAX) {
      errors.title = t('todo.form.titleTooLong', {max: TITLE_MAX});
    }
    if (Array.from(description.trim()).length > DESCRIPTION_MAX) {
      errors.description = t('todo.form.descriptionTooLong', {max: DESCRIPTION_MAX});
    }
    return errors;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) {
      return;
    }
    const errors = validate();
    setClientErrors(errors);
    if (errors.title || errors.description) {
      return;
    }
    onSubmit({title, description: description.trim() === '' ? null : description});
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      {formError && <Alert className="mb-4">{formError}</Alert>}
      <FormField
        label={t('todo.form.title')}
        htmlFor="todo-title"
        required
        error={clientErrors.title ?? serverErrors.title}
      >
        <Input name="title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </FormField>
      <FormField
        label={t('todo.form.description')}
        htmlFor="todo-description"
        error={clientErrors.description ?? serverErrors.description}
      >
        <Textarea
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormField>
      <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Link to="/" className={buttonVariants({variant: 'ghost'})}>
          {cancelLabel}
        </Link>
        <Button type="submit" disabled={pending}>
          {submitLabel} &rarr;
        </Button>
      </div>
    </form>
  );
}
