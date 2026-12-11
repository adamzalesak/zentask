import {revalidateLogic, useForm} from '@tanstack/react-form';
import {Link} from '@tanstack/react-router';
import {useRef, type FormEvent} from 'react';
import {useTranslation} from 'react-i18next';
import type {TodoInput} from '@/api/generated/zentask';
import {FormField} from '@/components/FormField';
import {Alert} from '@/components/ui/alert';
import {Button, buttonVariants} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {firstError, focusFirstInvalid, useSubmitErrors} from '@/lib/form-errors';
import {todoFormSchema, toTodoInput} from '@/lib/form-schemas';

const FIELDS = ['title', 'description'] as const;

type TodoFormProps = {
  initial?: {title: string; description: string | null};
  submitLabel: string;
  cancelLabel: string;
  /** Saves the todo; a rejection is shown in the form (422 under the fields). */
  onSubmit: (input: TodoInput) => Promise<void>;
};

/**
 * Create and edit form (prototype `viewForm`). Validation comes from the schemas generated
 * from the API contract (ADR 0017); values are sent untrimmed — the server trims.
 */
export function TodoForm({initial, submitLabel, cancelLabel, onSubmit}: TodoFormProps) {
  const {t} = useTranslation();
  const submitErrors = useSubmitErrors(FIELDS);
  const formRef = useRef<HTMLFormElement>(null);
  const form = useForm({
    defaultValues: {title: initial?.title ?? '', description: initial?.description ?? ''},
    // Validate on submit, then on every change, so a message disappears only when fixed.
    validationLogic: revalidateLogic(),
    onSubmitInvalid: () => focusFirstInvalid(formRef.current),
    validators: {onDynamic: todoFormSchema},
    onSubmit: async ({value}) => {
      try {
        await onSubmit(toTodoInput(value));
      } catch (error) {
        submitErrors.capture(error);
      }
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (form.state.isSubmitting) {
      return;
    }
    submitErrors.reset();
    void form.handleSubmit();
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit}>
      {submitErrors.form && <Alert className="mb-4">{submitErrors.form}</Alert>}
      <form.Field name="title">
        {(field) => (
          <FormField
            label={t('todo.form.title')}
            htmlFor="todo-title"
            required
            error={firstError(field.state.meta.errors) ?? submitErrors.field(field.name)}
          >
            <Input
              name={field.name}
              value={field.state.value}
              onChange={(e) => {
                field.handleChange(e.target.value);
                submitErrors.clearField(field.name);
              }}
            />
          </FormField>
        )}
      </form.Field>
      <form.Field name="description">
        {(field) => (
          <FormField
            label={t('todo.form.description')}
            htmlFor="todo-description"
            error={firstError(field.state.meta.errors) ?? submitErrors.field(field.name)}
          >
            <Textarea
              name={field.name}
              value={field.state.value}
              onChange={(e) => {
                field.handleChange(e.target.value);
                submitErrors.clearField(field.name);
              }}
            />
          </FormField>
        )}
      </form.Field>
      <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Link to="/" className={buttonVariants({variant: 'ghost'})}>
          {cancelLabel}
        </Link>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              {submitLabel} <span aria-hidden="true">&rarr;</span>
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}
