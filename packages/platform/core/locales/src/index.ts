import type { ComposerTranslation } from 'vue-i18n';

import { i18n, registerLocaleSource, setLocale, setupI18n } from './i18n';
import { loadLocalesMapFromDir } from './tools';
import { SystemLanguage } from './typing';

const $t: ComposerTranslation = i18n.global.t;
const $te: (key: string, locale?: string) => boolean = i18n.global.te;

export {
  $t,
  $te,
  i18n,
  loadLocalesMapFromDir,
  registerLocaleSource,
  setLocale,
  setupI18n,
  SystemLanguage,
};
export type {
  LocaleMessageLoader,
  LocaleMessages,
  LocaleSetupOptions,
  LocaleSource,
} from './typing';
