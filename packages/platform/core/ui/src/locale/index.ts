import type { Language } from 'element-plus/es/locale';

import elementEn from 'element-plus/es/locale/lang/en';
import elementZhCn from 'element-plus/es/locale/lang/zh-cn';

import { VxeUI } from 'vxe-pc-ui';
import vxePcEn from 'vxe-pc-ui/es/language/en-US';
import vxePcZhCn from 'vxe-pc-ui/es/language/zh-CN';
import vxeTableEn from 'vxe-table/es/locale/lang/en-US';
import vxeTableZhCn from 'vxe-table/es/locale/lang/zh-CN';

import enUS from '../langs/en-US/index.json';
import zhCN from '../langs/zh-CN/index.json';

import { $t, registerLocaleSource, SystemLanguage } from '@io-platform/core-locales/src';
import { shallowRef } from 'vue';

export type PlatformLocale = SystemLanguage;
export type PlatformTranslateParams = Record<string, unknown>;

/** 平台组件语言包 */
const platformMessages = {
  [SystemLanguage.EnUs]: enUS,
  [SystemLanguage.ZhCn]: zhCN,
};

/** element-plus 语言包 */
const elementLocales: Record<PlatformLocale, Language> = {
  [SystemLanguage.EnUs]: elementEn,
  [SystemLanguage.ZhCn]: elementZhCn,
};

/** vxe-pc 语言包 */
const vxeLocales = {
  [SystemLanguage.EnUs]: [vxePcEn, vxeTableEn],
  [SystemLanguage.ZhCn]: [vxePcZhCn, vxeTableZhCn],
};

/** 当前平台语言 */
export const platformLocale = shallowRef<PlatformLocale>(SystemLanguage.ZhCn);
/** 当前 Element Plus 语言包 */
export const platformElementLocale = shallowRef<Language>(elementZhCn);

/** 递归合并嵌套的语言包内容 */
const mergeLocaleMessages = (
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> => {
  Object.entries(source).forEach(([key, value]) => {
    const currentValue = target[key];
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      currentValue &&
      typeof currentValue === 'object' &&
      !Array.isArray(currentValue)
    ) {
      mergeLocaleMessages(
        currentValue as Record<string, unknown>,
        value as Record<string, unknown>
      );
      return;
    }
    target[key] = value;
  });
  return target;
};

registerLocaleSource({
  name: 'core-ui',
  load: locale => platformMessages[locale as PlatformLocale],
});

/** 合并并注册 VXE 组件语言包 */
const registerVxeMessages = () => {
  (Object.keys(vxeLocales) as PlatformLocale[]).forEach(locale => {
    const messages = vxeLocales[locale].reduce<Record<string, unknown>>(
      (result, message) => mergeLocaleMessages(result, message as Record<string, unknown>),
      {}
    );
    VxeUI.setI18n(locale, messages);
  });
};

/** 注册组件语言包并设置初始语言 */
export const setupPlatformLocales = (locale: PlatformLocale = SystemLanguage.ZhCn) => {
  registerVxeMessages();
  setPlatformLocale(locale);
};

/** 同步切换平台及组件库语言 */
export const setPlatformLocale = (locale: PlatformLocale) => {
  platformLocale.value = locale;
  platformElementLocale.value = elementLocales[locale];
  VxeUI.setLanguage(locale);
};

/** 翻译 core-ui 命名空间下的平台文案 */
export const translatePlatform = (key: string, params: PlatformTranslateParams = {}): string => {
  platformLocale.value;
  return $t(`core-ui.${key}`, params) as string;
};
