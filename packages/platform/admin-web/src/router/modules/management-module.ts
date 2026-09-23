import type { RouteMetaCustomizeOptions } from '@admin-web/router/index.type';
import type { RouteRecordRaw } from 'vue-router';

import { RouteMetaCustomizeOpsKey } from '@admin-web/router/index.enum';
import { viewComponent } from '@admin-web/views';

const customizeOps: RouteMetaCustomizeOptions = {};

export const managementRouters: RouteRecordRaw[] = [
  {
    path: '/homepage-company',
    name: 'homepage-company',
    component: viewComponent.CompanyHomepage,
    meta: {
      title: '首页',
      [RouteMetaCustomizeOpsKey.Name]: {},
    },
  },
  {
    path: '/company-user',
    name: 'company-user',
    component: viewComponent.CompanyUser,
    meta: { title: '公司用户', [RouteMetaCustomizeOpsKey.Name]: customizeOps },
  },
  {
    path: '/company-role',
    name: 'company-role',
    component: viewComponent.CompanyRole,
    meta: { title: '公司角色', [RouteMetaCustomizeOpsKey.Name]: customizeOps },
  },
  {
    path: '/power-management',
    name: 'power-management',
    component: viewComponent.PowerManagemement,
    meta: { title: '权限控制', [RouteMetaCustomizeOpsKey.Name]: customizeOps },
  },
  {
    path: '/file-management',
    name: 'file-management',
    component: viewComponent.FileManagement,
    meta: { title: '文件管理', [RouteMetaCustomizeOpsKey.Name]: customizeOps },
  },
  {
    path: '/release-resources-reviews',
    name: 'release-resources-reviews',
    component: viewComponent.ReleaseResourcesReviews,
    meta: { title: '发布资源审核', [RouteMetaCustomizeOpsKey.Name]: customizeOps },
  },
];
