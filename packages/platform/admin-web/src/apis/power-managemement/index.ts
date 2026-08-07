import type {
  MenuPermissionItemVo,
  MenuPermissionVo,
  UpdateSubjectMenuPermissionDto,
  UserMenuCheckPermissionVo,
} from '@admin-web/apis/power-managemement/index.type';
import type { UserMenuVo } from '@admin-web/apis/sys-menu/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet, reqPut } from '@admin-web/utils/request';

const baseUrl = envMicrServices.managerServer;

/** 获取权限全部菜单 */
export const getAuthMenuTree = (): Vo<UserMenuVo[]> => {
  return reqGet(`${baseUrl}/sys/navMenu/getAuthMenuTree`);
};

/**
 * 根据菜单编码获取权限列表
 * @param menuCode
 * @returns
 */
export const getPermissionConfigByMenuCode = (menuCode: string): Vo<MenuPermissionItemVo[]> => {
  return reqGet(`${baseUrl}/sys/permission/menu/${menuCode}/permissionConfig`, undefined, {
    pltConfig: { cancelPrevious: true },
  });
};

/**
 * 根据菜单编码获取权限列表
 * @param menuCode
 * @returns
 */
export const getPermissionListByMenuCode = (menuCode: string): Vo<MenuPermissionVo> => {
  return reqGet(`${baseUrl}/sys/permission/menu/${menuCode}`, undefined, {
    pltConfig: { cancelPrevious: true },
  });
};

/** 更新菜单权限 */
export const updateMenuPermission = (params: UpdateSubjectMenuPermissionDto[]): Vo<void> => {
  return reqPut(`${baseUrl}/sys/permission/updateMenuPermission`, params);
};

/**
 * 按用户获取查看权限
 * @param menuCode
 * @returns
 */
export const menuCanAccess = (menuCode: string): Vo<UserMenuCheckPermissionVo> => {
  return reqGet(`${baseUrl}/sys/permission/menu/${menuCode}/canAccess`, undefined, {
    pltConfig: { cancelPrevious: true },
  });
};
