import type { App } from 'vue';

import { setupI18n } from '@admin-web/i18n';
import { initRouter } from '@admin-web/router';
import { initStores } from '@admin-web/stores';
import { appAccessStore } from '@admin-web/stores/modules/app-access';
import { uploadTaskStore } from '@admin-web/stores/modules/upload-task';
import { userAccessStore } from '@admin-web/stores/modules/user-access';
import { envVariables } from '@admin-web/utils/env-var';

import { SystemLanguage } from '@io-platform/core-locales/src';
import { PlatformComponentSize, PlatformTheme, platformUI } from '@io-platform/core-ui/src';

import '@io-platform/core-ui/src/styles/index.scss';

import '@admin-web/assets/style/index.scss';

export const initApp = async (app: App) => {
  // 1. 配置全局变量
  const { name, version, isDev } = envVariables;
  const env = isDev ? 'dev' : 'prod';
  const namespace = `${name}-${version}-${env}`;

  // 2. 国际化 i18n 配置
  await setupI18n(app);

  // 3. 统一安装平台自定义组件、Element Plus 和 VXE
  app.use(platformUI, {
    locale: SystemLanguage.ZhCn,
    theme: PlatformTheme.Light,
    size: PlatformComponentSize.Medium,
  });

  // 4. 配置 pinia-store
  await initStores(app, { namespace });

  // 5. 清理页面刷新前未完成的上传任务
  uploadTaskStore().clearUnfinishedTasks();

  // 6. 配置路由，确保请求钩子执行时路由实例已初始化
  await initRouter(app);

  // 7. 初始化用户和菜单
  await userAccessStore().initServer();
  // 8. 初始化主题和组件样式
  appAccessStore().initializeAppearance();
  return app;
};
