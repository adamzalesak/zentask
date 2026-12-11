import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';

import enTranslations from './en.json';

// English only (other languages are a non-goal): a browser-language detector would set
// <html lang> to e.g. cs-CZ on English content.
i18n
  .use(initReactI18next)
  .init({
    lng: 'en',
    fallbackLng: 'en',
    defaultNS: 'translation',
    resources: {
      en: {
        translation: enTranslations,
      },
    },
    debug: false,
    showSupportNotice: false,
    keySeparator: false,
    interpolation: {
      escapeValue: false,
      formatSeparator: ',',
    },
    react: {
      useSuspense: true,
    },
  })
  .catch((ex) => {
    throw new Error(ex);
  });

export default i18n;
