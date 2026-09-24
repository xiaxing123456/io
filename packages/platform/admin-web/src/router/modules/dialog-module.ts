import type { RouteMetaCustomizeOptions } from '@admin-web/router/index.type';
import type { RouteRecordRaw } from 'vue-router';

import { RouteMetaCustomizeOpsKey } from '@admin-web/router/index.enum';
import { viewComponent } from '@admin-web/views';

const customizeOps: RouteMetaCustomizeOptions = {
  isIgnoreAuth: true,
};

export const dialogRouters: RouteRecordRaw[] = [
  {
    path: '/add-release-resources',
    name: 'add-release-resources',
    component: viewComponent.AddReleaseResources,
    meta: {
      title: '添加发布资源',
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
  {
    path: '/release-resources-play',
    name: 'release-resources-play',
    component: viewComponent.ReleaseResourcesPlay,
    meta: {
      title: '发布资源游玩',
      [RouteMetaCustomizeOpsKey.Name]: customizeOps,
    },
  },
];
