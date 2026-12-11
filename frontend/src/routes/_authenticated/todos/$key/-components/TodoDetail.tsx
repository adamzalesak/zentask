import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import type {TodoView} from '@/api/generated/zentask';
import checkIcon from '@/assets/icons/icon-check.svg';
import {Icon} from '@/components/Icon';
import {Button} from '@/components/ui/button';
import {cn} from '@/lib/utils';
import {FormHeader} from '../../-components/FormHeader';

type TodoDetailProps = {
  todo: TodoView;
  onToggle: () => void;
  onDelete: () => void;
  /** Primary action before the toggle ("Edit →"). */
  editAction?: ReactNode;
};

/** The todo in full (prototype `viewDetail`). */
export function TodoDetail({todo, onToggle, onDelete, editAction}: TodoDetailProps) {
  const {t} = useTranslation();

  return (
    <>
      <FormHeader title={todo.title}>
        <span className="shrink-0 font-mono text-[11px] text-text-tertiary">{todo.key}</span>
      </FormHeader>
      {todo.description ? (
        <p className="mb-6 text-small whitespace-pre-wrap [overflow-wrap:anywhere]">
          {todo.description}
        </p>
      ) : (
        <p className="mb-6 text-small text-text-tertiary">{t('todo.detail.noDescription')}</p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {editAction}
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex cursor-pointer items-center gap-2 rounded-button px-2 py-2.5 text-small font-alt outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span
            aria-hidden="true"
            className={cn(
              'grid size-5 place-items-center rounded-full border-[1.5px] border-border-gray bg-fill-white text-text-white',
              todo.completed && 'border-fill-brand bg-fill-brand'
            )}
          >
            {todo.completed && <Icon src={checkIcon} className="size-3.5" />}
          </span>
          {todo.completed ? t('todo.markIncomplete') : t('todo.markCompleted')}
        </button>
        <Button variant="danger" onClick={onDelete}>
          {t('todo.delete')}
        </Button>
      </div>
    </>
  );
}
