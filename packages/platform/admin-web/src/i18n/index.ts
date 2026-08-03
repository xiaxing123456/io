import {
  $t,
  loadLocalesMapFromDir,
  registerLocaleSource,
  setupI18n as coreSetup,
  type LocaleSetupOptions,
  SystemLanguage,
} from '@io-platform/core-locales/src';
import type { App } from 'vue';

const modules = import.meta.glob('./langs/**/*.json');
const localesMap = loadLocalesMapFromDir(/\.\/langs\/([^/]+)\/(.*)\.json$/, modules);

registerLocaleSource({
  name: 'admin-web',
  async load(locale) {
    return (await localesMap[locale]?.())?.default;
  },
});

export const setupI18n = async (app: App, options: LocaleSetupOptions = {}) => {
  await coreSetup(app, {
    defaultLocale: options.defaultLocale || SystemLanguage.ZhCn,
  });
};

export const t = (val: string, params: AnyObj = {}) => {
  return $t(`admin-web.${val}`, params);
};
