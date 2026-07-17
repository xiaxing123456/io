// 优先注册全局变量
import '@admin-web/utils/global-var';

import { initApp } from '@admin-web/utils/app-init';
import { createApp } from 'vue';
import App from './App.vue';

const app = createApp(App);

const installAll = async () => {
  const $_app = await initApp(app);
  $_app.mount('#app');
};
installAll();
