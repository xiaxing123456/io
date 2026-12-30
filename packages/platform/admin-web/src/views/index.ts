/** 用于普通路由组件 */
export const viewComponent = {
  Login: () => import('@admin-web/views/login/login.vue'),
  PageError403: () => import('@admin-web/views/error/page-error-403.vue'),
  Main: () => import('@admin-web/views/layout/main-layout.vue'),

  CompanyHomepage: () => import('@admin-web/views/company-homepage/company-homepage.vue'), // 公司首页
  CompanyUser: () => import('@admin-web/views/company-user/company-user.vue'), // 公司用户
  CompanyRole: () => import('@admin-web/views/company-role/company-role.vue'), // 公司角色
  PowerManagemement: () => import('@admin-web/views/power-managemement/power-managemement.vue'), // 权限控制
  FileManagement: () => import('@admin-web/views/file-management/file-management.vue'), // 文件管理
  ReleaseResourcesReviews: () =>
    import('@admin-web/views/release-resources-reviews/release-resources-reviews.vue'), // 发布资源审核
  ResourcesReviewsPreview: () =>
    import('@admin-web/views/release-resources-reviews/components/resources-reviews-preview.vue'), // 资源审批预览

  UserHomepage: () => import('@admin-web/views/user-homepage/user-homepage.vue'), // 用户首页
  Notice: () => import('@admin-web/views/notice/notice.vue'), // 通知
  ReleaseResources: () => import('@admin-web/views/release-resources/release-resources.vue'), // 发布资源
  AddReleaseResources: () =>
    import('@admin-web/views/release-resources/components/add-release-resources/add-release-resources.vue'), // 添加发布资源
  ReleaseResourcesPlay: () =>
    import('@admin-web/views/release-resources-play/release-resources-play.vue'), // 发布资源优化
};
