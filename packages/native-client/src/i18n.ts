import { initReactI18next } from 'react-i18next';

import i18n from 'i18next';

// The text in the code is the English translation and the key at once, just
// like in the web app, so other languages can use the same translation files
void i18n.use(initReactI18next).init({
  lng: 'en',
  nsSeparator: false,
  keySeparator: false,
  fallbackLng: false,
  interpolation: { escapeValue: false },
  react: { transSupportBasicHtmlNodes: false, useSuspense: false },
});
