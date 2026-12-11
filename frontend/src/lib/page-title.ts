import i18n from '@/i18n/i18n';

/** Document title of a page: "Tasks - Zentask", or just "Zentask" without a page name. */
export function pageTitle(page?: string): string {
  return page ? i18n.t('app.pageTitle', {page}) : i18n.t('app.title');
}
