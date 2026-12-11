import {useState, type ComponentProps} from 'react';
import {useTranslation} from 'react-i18next';
import hideIcon from '@/assets/icons/icon-hide.svg';
import showIcon from '@/assets/icons/icon-show.svg';
import {Icon} from '@/components/Icon';
import {cn} from '@/lib/utils';

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'>;

/** Password field with a show/hide toggle (prototype `#eye`). */
export function PasswordInput({className, ...props}: PasswordInputProps) {
  const {t} = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <div
      className={cn(
        'flex items-center rounded-[4px] border border-border-gray bg-fill-white transition-colors focus-within:border-border-brand has-[input[aria-invalid=true]]:border-border-danger',
        className
      )}
    >
      <input
        type={visible ? 'text' : 'password'}
        className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-small text-text-primary outline-none"
        {...props}
      />
      <button
        type="button"
        className="grid cursor-pointer place-items-center self-stretch px-3 text-text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
        onClick={() => setVisible((v) => !v)}
      >
        <Icon src={visible ? hideIcon : showIcon} />
      </button>
    </div>
  );
}
