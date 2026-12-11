import {Link} from '@tanstack/react-router';
import {useTranslation} from 'react-i18next';
import type {TodoView} from '@/api/generated/zentask';
import moreIcon from '@/assets/icons/icon-more.svg';
import {Icon} from '@/components/Icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type TodoQuickActionsProps = {
  todo: TodoView;
  onToggle: () => void;
  onDelete: () => void;
};

/** "⋮" menu on a list item (prototype `.menu`): toggle completion, edit, delete. */
export function TodoQuickActions({todo, onToggle, onDelete}: TodoQuickActionsProps) {
  const {t} = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('list.moreActions', {title: todo.title})}
        className="grid cursor-pointer place-items-center rounded-md px-2 py-1 text-text-secondary outline-none hover:bg-fill-gray focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-fill-gray"
      >
        <Icon src={moreIcon} />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={onToggle}>
          {todo.completed ? t('todo.markIncomplete') : t('todo.complete')}
        </DropdownMenuItem>
        <DropdownMenuLinkItem render={<Link to="/todos/$key/edit" params={{key: todo.key}} />}>
          {t('todo.edit')}
        </DropdownMenuLinkItem>
        <DropdownMenuItem variant="danger" onClick={onDelete}>
          {t('todo.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
