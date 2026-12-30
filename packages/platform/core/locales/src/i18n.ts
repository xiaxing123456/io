import type { App } from 'vue';
import type { Locale } from 'vue-i18n';

import { createI18n } from 'vue-i18n';
import { loadLocalesMapFromDir } from './tools';
import {
  LocaleMessages,
  LocaleSetupOptions,
  LocaleSource,
  SystemLanguage,
} from './typing';

/** 全局 Vue I18n 实例；语言资源统一由本模块管理。 */
const i18n = createI18n({
  globalInjection: true,
  legacy: false,
  locale: '',
  messages: {},
});

/** 扫描 core-locales 内置语言资源。 */
const modules = import.meta.glob('./langs/**/*.json');
const localesMap = loadLocalesMapFromDir(/\.\/langs\/([^/]+)\/(.*)\.json$/, modules);

/** 保存语言资源源及稳定的注册顺序。 */
const localeSources = new Map<string, LocaleSource>();
const localeSourceOrders = new Map<string, number>();
let localeSourceOrder = 0;

/** 避免较慢的旧请求覆盖较新的语言切换结果。 */
let localeRequestId = 0;

/** 递归合并语言资源，且不修改资源源返回的原始对象。 */
const mergeMessages = (target: LocaleMessages, source: LocaleMessages): LocaleMessages => {
  Object.entries(source).forEach(([key, value]) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const currentValue = target[key];
      const nestedTarget =
        currentValue && typeof currentValue === 'object' && !Array.isArray(currentValue)
          ? (currentValue as LocaleMessages)
          : {};
      target[key] = mergeMessages(nestedTarget, value as LocaleMessages);
      return;
    }
    target[key] = Array.isArray(value) ? [...value] : value;
  });
  return target;
};

/**
 * 注册一个语言资源源。
 *
 * 同名资源源会被替换，因此应用热更新或插件重复安装不会重复累积。
 * 返回注销函数，供按需加载的插件在卸载时移除资源源。
 */
const registerLocaleSource = (source: LocaleSource) => {
  if (!localeSourceOrders.has(source.name)) {
    localeSourceOrders.set(source.name, localeSourceOrder++);
  }
  localeSources.set(source.name, source);

  return () => {
    if (localeSources.get(source.name) !== source) return;
    localeSources.delete(source.name);
    localeSourceOrders.delete(source.name);
  };
};

/** 设置 Vue I18n 当前语言并同步 HTML lang 属性。 */
const setI18nLanguage = (locale: Locale) => {
  i18n.global.locale.value = locale;
  document?.querySelector('html')?.setAttribute('lang', locale);
};

/**
 * 从所有已注册资源源加载目标语言，并一次性提交到 Vue I18n。
 *
 * 所有资源源并行加载，最终按照优先级和注册顺序稳定合并。
 */
const setLocale = async (locale: SystemLanguage) => {
  const requestId = ++localeRequestId;
  const sources = [...localeSources.values()].sort((left, right) => {
    const priorityDifference = (left.priority || 0) - (right.priority || 0);
    if (priorityDifference) return priorityDifference;
    return (localeSourceOrders.get(left.name) || 0) - (localeSourceOrders.get(right.name) || 0);
  });
  const loadedMessages = await Promise.all(
    sources.map(async source => ({ source, messages: await source.load(locale) }))
  );

  // 用户在加载期间再次切换语言时，丢弃本次过期结果。
  if (requestId !== localeRequestId) return;

  const messages = loadedMessages.reduce<LocaleMessages>((result, loaded) => {
    if (loaded.messages) mergeMessages(result, loaded.messages);
    return result;
  }, {});

  i18n.global.setLocaleMessage(locale, messages);
  setI18nLanguage(locale);
};

/** 安装 Vue I18n 并加载初始语言。 */
const setupI18n = async (app: App, options: LocaleSetupOptions = {}) => {
  const { defaultLocale = SystemLanguage.ZhCn } = options;
  app.use(i18n);
  await setLocale(defaultLocale);
};

registerLocaleSource({
  name: 'core-locales',
  priority: -100,
  async load(locale) {
    return (await localesMap[locale]?.())?.default;
  },
});

export { i18n, registerLocaleSource, setLocale, setupI18n };
