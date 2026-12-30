import { userAccessStore } from '@admin-web/stores/modules/user-access';
import { hasAllPermissions } from '@io-platform/core-common';
import { useRoute } from 'vue-router';
export const useAuth = () => {
  const route = useRoute();
  const userAccess = userAccessStore();

  /**
   * 验证权限
   * @param authVal 权限码
   * @param routeName 路由名称
   */
  const validateAuth = (authVal: number, routeName: string = '') => {
    routeName = routeName ? routeName : (route.name as string);
    if (!routeName) return false;
    const menuPermissionMask = userAccess.getMenuPermissionMask(routeName);
    return hasAllPermissions(menuPermissionMask, authVal);
  };
  return { validateAuth };
};
