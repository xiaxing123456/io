import type { AppAccessState, AppTheme } from '@admin-web/stores/modules/app-access/index.type';
import { VxeUI, type VxeComponentSizeType } from 'vxe-pc-ui';

import { PiniaName } from '@admin-web/stores/index.enum';
import { setLocale, SystemLanguage } from '@io-platform/core-locales/src';
import {
  getPlatformUIRuntime,
  PlatformComponentSize,
  PlatformTheme,
  setPlatformLocale,
  setPlatformTheme,
} from '@io-platform/core-ui/src';
import { defineStore } from 'pinia';

export const appAccessStore = defineStore(PiniaName.AppAccess, {
  state: (): AppAccessState => {
    return {
      pageKey: 0,
      theme: PlatformTheme.Light,
      componentsSize: PlatformComponentSize.Medium,
      language: SystemLanguage.ZhCn,
    };
  },
  getters: {},
  actions: {
    /** 重新加载当前页面 */
    reloadPage() {
      this.pageKey += 1;
    },
    /**
     * 设置组件大小
     * @param size
     */
    setComponentsSize(size: VxeComponentSizeType) {
      this.componentsSize = size;
      getPlatformUIRuntime()?.setSize(size) ?? VxeUI.setConfig({ size });
    },
    /**
     * 将主题同步到平台、Element Plus 和 VXE
     */
    applyTheme(theme: AppTheme) {
      setPlatformTheme(theme);
    },
    /**
     * 设置主题
     */
    setTheme(theme: AppTheme) {
      this.theme = theme;
      this.applyTheme(theme);
    },
    /**
     * 应用持久化恢复后的外观配置
     */
    initializeAppearance() {
      const theme: AppTheme = this.theme === 'dark' ? 'dark' : 'light';
      this.theme = theme;
      this.applyTheme(theme);
      getPlatformUIRuntime()?.setSize(this.componentsSize) ??
        VxeUI.setConfig({ size: this.componentsSize });
      setPlatformLocale(this.language);
    },
    /**
     * 设置语言
     */
    async setLanguage(language: SystemLanguage) {
      this.language = language;
      await setLocale(language);
      setPlatformLocale(language);
    },
  },
  persist: {
    pick: ['theme', 'componentsSize'],
  },
});
