import type { LoginDto, LoginVo, SysUserInfo } from '@admin-web/apis/users/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet, reqPost, reqPut } from '@admin-web/utils/request';
import { SysRoleEntity } from '../company-role/index.type';

const baseUrl = envMicrServices.managerServer;

/** 获取验证码 */
export const generateValidateCode = () => {
  return reqGet(`${baseUrl}/user/generateValidateCode`);
};

/** 登录 */
export const login = async (params: LoginDto): Vo<LoginVo> => {
  return reqPost(`${baseUrl}/user/login`, params, {
    pltConfig: { cancelPrevious: true },
  });
};

/** 退出登录 */
export const logout = () => {
  return reqPost(`${baseUrl}/user/logout`);
};

/** 更新用户信息资料 */
export const getProfileInfo = (): Vo<SysUserInfo> => {
  return reqGet(`${baseUrl}/user/getProfileInfo`);
};

/** 修改当前用户资料 */
export const updateProfileInfo = (params: FormData) => {
  return reqPut(`${baseUrl}/user/updateProfileInfo`, params);
};

/** 获取当前用户菜单 */
export const currentUserMenu = () => {
  return reqGet(`${baseUrl}/sys/navMenu/currentUserMenu`);
};

/** 按照用户id获取角色列表 */
export const getRoleListByUserId = (params: { userId: number }): Vo<SysRoleEntity[]> => {
  return reqPost(`${baseUrl}/sys/role/getRoleListByUserId`, params);
};
