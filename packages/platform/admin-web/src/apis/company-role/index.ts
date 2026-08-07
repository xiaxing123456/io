import type {
  AddRoleDto,
  AddRoleUserDto,
  DeleteRoleDto,
  DeleteRoleUserDto,
  RoleDetailVo,
  SysRoleEntity,
  UpdateRoleDto,
} from '@admin-web/apis/company-role/index.type';
import type { SysUserInfo } from '@admin-web/apis/users/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet, reqPost } from '@admin-web/utils/request';

const baseUrl = envMicrServices.managerServer;

/** 根据角色id查询角色信息 */
export const getRoleByRoleId = (id: number): Vo<RoleDetailVo> => {
  return reqGet(`${baseUrl}/sys/role/getRoleByRoleId?roleId=${id}`);
};

/** 查询全部角色列表 */
export const getAllRoleList = (): Vo<SysRoleEntity[]> => {
  return reqGet(`${baseUrl}/sys/role/getAllRoleList`);
};

/** 查询角色编码是否存在 */
export const roleCodeRepeat = (params: { roleCode: string; roleId?: number }) => {
  return reqGet(`${baseUrl}/sys/role/roleCodeRepeat`, params);
};

/** 新增角色 */
export const addRole = (params: AddRoleDto): Vo => {
  return reqPost(`${baseUrl}/sys/role/addRole`, params);
};

/** 更新角色信息 */
export const updateRole = (params: UpdateRoleDto): Vo => {
  return reqPost(`${baseUrl}/sys/role/updateRole`, params);
};

/** 删除角色 */
export const deleteRole = (params: DeleteRoleDto): Vo => {
  return reqPost(`${baseUrl}/sys/role/deleteRole`, params);
};

/** 查询角色拥有的用户 */
export const getRoleUserList = (id: number, params: QueryRequest): Vo<PageResult<SysUserInfo>> => {
  return reqPost(`${baseUrl}/sys/role/getRoleUserList?roleId=${id}`, params, {
    pltConfig: { cancelPrevious: true },
  });
};

/** 查询角色未拥有的用户 */
export const getRoleNotUserList = (
  id: number,
  params: QueryRequest
): Vo<PageResult<SysUserInfo>> => {
  return reqPost(`${baseUrl}/sys/role/getRoleNotUserList?roleId=${id}`, params, {
    pltConfig: { cancelPrevious: true },
  });
};

/** 给角色分配用户 */
export const addRoleUser = (params: AddRoleUserDto): Vo => {
  return reqPost(`${baseUrl}/sys/role/addRoleUser`, params);
};

/** 删除角色用户 */
export const deleteRoleUser = (params: DeleteRoleUserDto): Vo => {
  return reqPost(`${baseUrl}/sys/role/deleteRoleUser`, params);
};
