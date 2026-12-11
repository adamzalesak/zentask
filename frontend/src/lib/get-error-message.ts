import i18n from '@/i18n/i18n';

/** Maps any error to a user-facing message. Never leaks internals. */
export function getErrorMessage(error: unknown): string {
  void error;
  return i18n.t('errors.unknown');
}
