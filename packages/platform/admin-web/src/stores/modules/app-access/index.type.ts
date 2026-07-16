import type { VxeComponentSizeType } from 'vxe-pc-ui';

import { SystemLanguage } from '@io-platform/core-locales/src';

export type AppTheme = 'light' | 'dark';

/**
 * 应用模块
 */
export interface AppAccessState {
  /** 页面key 用于刷新 */
  pageKey: number;
  /** 主题 */
  theme: AppTheme;
  /** 组件大小 */
  componentsSize: VxeComponentSizeType;
  /** 语言 */
  language: SystemLanguage;
}
