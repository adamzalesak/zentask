import 'i18next';
import type en from './en.json';

// Translation keys are typed from en.json: a misspelt or missing key fails `typecheck`.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {translation: typeof en};
    keySeparator: false;
  }
}
