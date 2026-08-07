import type { ComponentSize } from 'element-plus';
import type { App, Plugin } from 'vue';
import type { VxeComponentSizeType } from 'vxe-pc-ui';
import type { PlatformLocale } from './locale';
import type { AppTheme } from './theme';

import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import { provideGlobalConfig } from 'element-plus/es/components/config-provider/src/hooks/use-global-config';
import 'element-plus/theme-chalk/dark/css-vars.css';

import VxeUIBase, { VxeUI } from 'vxe-pc-ui';
import 'vxe-pc-ui/es/style.css';
import VxeUITable from 'vxe-table';
import 'vxe-table/lib/style.css';

import { computed } from 'vue';
import { platformUIComponents } from './index-components';
import { platformElementLocale, setPlatformLocale, setupPlatformLocales } from './locale';
import { PlatformTheme, setPlatformTheme } from './theme';

export enum PlatformComponentSize {
  Default = '',
  Large = 'large',
  Medium = 'medium',
  Small = 'small',
  Mini = 'mini',
}

/** 平台 UI 插件初始化选项。 */
export interface PlatformUIOptions {
  /** 初始语言，同时作用于平台组件、Element Plus 和 VXE。 */
  locale?: PlatformLocale;
  /** 初始主题，同时同步根节点属性和 VXE 主题。 */
  theme?: AppTheme;
  /** Element Plus 和 VXE 的全局组件尺寸。 */
  size?: PlatformComponentSize;
}

/**
 * 平台 UI 运行时控制器。
 *
 * 供 Pinia 等应用状态层在插件安装后统一切换第三方组件库配置，
 * 避免业务代码分别依赖 Element Plus 和 VXE 的内部 API。
 */
export interface PlatformUIRuntime {
  setLocale: (locale: PlatformLocale) => void;
  setTheme: (theme: AppTheme) => void;
  setSize: (size: VxeComponentSizeType) => void;
}

/** 最近一次安装所创建的运行时控制器。 */
let runtime: PlatformUIRuntime | undefined;

/** 全局注册组件清单中的全部 Plt 组件。 */
const registerComponents = (app: App) => {
  platformUIComponents.forEach(component => {
    // defineOptions 生成的组件名称可能位于 name 或 customOptions.name。
    app.component(component.name || component?.customOptions?.name, component);
  });
};

/** 获取已安装的平台 UI 运行时；插件尚未安装时返回 undefined。 */
export const getPlatformUIRuntime = () => runtime;

/**
 * 平台统一 UI 插件。
 *
 * 业务应用只需安装该插件，即可获得 Element Plus、VXE Table、
 * VXE PC UI、全部 Plt 组件，以及统一的语言、主题和尺寸配置。
 */
export const platformUI = {
  install(app: unknown, options: PlatformUIOptions = {}) {
    const vueApp = app as App;
    // 两套组件库的 size 类型并不完全一致，先归一为 Element Plus 支持的类型。
    const elementSize = (options.size || PlatformComponentSize.Default) as ComponentSize;
    console.log('elementSize', elementSize);
    // 组件注册
    vueApp.use(ElementPlus, { size: elementSize });
    vueApp.use(VxeUITable as unknown as Plugin);
    vueApp.use(VxeUIBase as unknown as Plugin, { size: options.size });
    registerComponents(vueApp);

    // 注册中英文资源，并通过响应式全局配置让 Element Plus 跟随语言切换。
    setupPlatformLocales(options.locale);
    provideGlobalConfig(
      computed(() => ({ locale: platformElementLocale.value })),
      vueApp,
      true
    );

    // 主题和尺寸在首次安装时立即生效，避免应用挂载后的视觉闪烁。
    setPlatformTheme(options.theme || PlatformTheme.Light);
    if (options.size) VxeUI.setConfig({ size: options.size });

    // 状态层通过同一控制器更新配置，不需要了解底层组件库实现。
    runtime = {
      setLocale: setPlatformLocale,
      setTheme: setPlatformTheme,
      setSize: size => VxeUI.setConfig({ size }),
    };
  },
};

export default platformUI;
