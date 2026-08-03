import type { App } from 'vue';

import { setupI18n } from '@admin-web/i18n';
import { initRouter } from '@admin-web/router';
import { initStores } from '@admin-web/stores';
import { appAccessStore } from '@admin-web/stores/modules/app-access';
import { envVariables } from '@admin-web/utils/env-var';

import {
  PlatformComponentSize,
  PlatformTheme,
  platformUI,
} from '@io-platform/core-ui/src';
import { SystemLanguage } from '@io-platform/core-locales/src';

import '@admin-web/assets/style/index.scss';

export const initApp = async (app: App) => {
  const { name, version, isDev } = envVariables;
  const env = isDev ? 'dev' : 'prod';
  const namespace = `${name}-${version}-${env}`;

  // 国际化 i18n 配置
  await setupI18n(app);

  // 统一安装平台自定义组件、Element Plus 和 VXE
  app.use(platformUI, {
    locale: SystemLanguage.ZhCn,
    theme: PlatformTheme.Light,
    size: PlatformComponentSize.Small,
  });

  // 配置 pinia-store
  await initStores(app, { namespace });
  appAccessStore().initializeAppearance();

  // 配置路由
  await initRouter(app);
  return app;
};
