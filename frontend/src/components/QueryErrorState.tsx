import {useTranslation} from 'react-i18next';
import {Alert} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import {getErrorMessage} from '@/lib/get-error-message';

type QueryErrorStateProps = {
  error: unknown;
  onRetry: () => void;
};

/** Route-level error state with a retry (ADR 0012). */
export function QueryErrorState({error, onRetry}: QueryErrorStateProps) {
  const {t} = useTranslation();

  return (
    <div className="mx-auto flex max-w-[440px] flex-col items-center gap-4 py-16 text-center">
      <Alert className="w-full text-small">{getErrorMessage(error)}</Alert>
      <Button variant="ghost" onClick={onRetry}>
        {t('common.tryAgain')}
      </Button>
    </div>
  );
}
