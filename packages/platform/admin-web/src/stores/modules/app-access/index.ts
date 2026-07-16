import type { AppAccessState, AppTheme } from '@admin-web/stores/modules/app-access/index.type';
import { VxeUI, type VxeComponentSizeType } from 'vxe-pc-ui';

import { PiniaName } from '@admin-web/stores/index.enum';
import { SystemLanguage } from '@io-platform/core-locales/src';
import { defineStore } from 'pinia';

export const appAccessStore = defineStore(PiniaName.AppAccess, {
  state: (): AppAccessState => {
    return {
      pageKey: 0,
      theme: 'light',
      componentsSize: 'small',
      language: SystemLanguage.ZhCn,
    };
  },
  getters: {},
  actions: {
    /**
     * 设置组件大小
     * @param size
     */
    setComponentsSize(size: VxeComponentSizeType) {
      this.componentsSize = size;
      VxeUI.setConfig({ size });
    },
    /**
     * 将主题同步到平台、Element Plus 和 VXE
     */
    applyTheme(theme: AppTheme) {
      const documentElement = document.documentElement;
      documentElement.dataset.pltTheme = theme;
      documentElement.classList.toggle('dark', theme === 'dark');
      VxeUI.setTheme(theme);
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
      VxeUI.setConfig({ size: this.componentsSize });
    },
    /**
     * 设置语言
     */
    setLanguage(language: SystemLanguage) {
      this.language = language;
    },
  },
  persist: {
    pick: ['theme', 'componentsSize'],
  },
});
