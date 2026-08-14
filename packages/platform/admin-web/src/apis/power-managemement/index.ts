import type { SysRoleEntity } from '@admin-web/apis/company-role/index.type';
import type { SysUserInfo } from '@admin-web/apis/users/index.type';
import type {
  AddMenuPermissionDto,
  DeleteMenuPermissionDto,
  MenuPermissionItemVo,
  MenuPermissionVo,
  UpdateSubjectMenuPermissionDto,
  UserMenuCheckPermissionVo,
} from '@admin-web/apis/power-managemement/index.type';
import type { UserMenuVo } from '@admin-web/apis/sys-menu/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet, reqPost, reqPut } from '@admin-web/utils/request';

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

/** 根据菜单Code查询没有授权的角色 */
export const getNoPermissionRoleList = (menuCode: string): Vo<SysRoleEntity[]> => {
  return reqPost(`${baseUrl}/sys/permission/getNoPermissionRoleList/${menuCode}`);
};

/** 根据菜单Code查询没有授权的用户 */
export const getNoPermissionUserList = (
  menuCode: string,
  params: QueryRequest
): Vo<PageResult<SysUserInfo>> => {
  return reqPost(`${baseUrl}/sys/permission/getNoPermissionUserList/${menuCode}`, params);
};

/** 添加菜单权限 */
export const addMenuPermission = (params: AddMenuPermissionDto): Vo => {
  return reqPost(`${baseUrl}/sys/permission/addMenuPermission`, params);
};

/** 更新菜单权限 */
export const updateMenuPermission = (params: UpdateSubjectMenuPermissionDto[]): Vo => {
  return reqPut(`${baseUrl}/sys/permission/updateMenuPermission`, params);
};

/** 删除菜单权限 */
export const deleteMenuPermission = (params: DeleteMenuPermissionDto): Vo => {
  return reqPost(`${baseUrl}/sys/permission/deleteMenuPermission`, params);
};
