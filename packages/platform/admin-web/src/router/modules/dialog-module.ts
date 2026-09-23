import type { RouteMetaCustomizeOptions } from '@admin-web/router/index.type';
import type { RouteRecordRaw } from 'vue-router';

import { RouteMetaCustomizeOpsKey } from '@admin-web/router/index.enum';
import { viewComponent } from '@admin-web/views';

const customizeOps: RouteMetaCustomizeOptions = {
  isIgnoreAuth: true,
};

export const dialogRouters: RouteRecordRaw[] = [
  {
    path: '/file-preview',
    name: 'file-preview',
    component: viewComponent.FilePreview,
    meta: {
      title: '文件预览',
      [RouteMetaCustomizeOpsKey.Name]: customizeOps,
    },
  },
  {
    path: '/resources-reviews-preview',
    name: 'resources-reviews-preview',
    component: viewComponent.ResourcesReviewsPreview,
    meta: {
      title: '资源审批预览',
      [RouteMetaCustomizeOpsKey.Name]: customizeOps,
    },
  },
];
