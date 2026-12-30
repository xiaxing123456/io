import type {
  AddSysUserDto,
  DeleteSysUserDto,
  SysUserDetailsVo,
  UpdateSysUserDto,
} from '@admin-web/apis/company-user/index.type';
import type { SysUserInfo } from '@admin-web/apis/users/index.type';

import { envMicrServices } from '@admin-web/utils/env-var';
import { reqGet, reqPost } from '@admin-web/utils/request';

const baseUrl = envMicrServices.managerServer;

/** 获取公司用户列表 */
export const getCompanyUserList = (params: QueryRequest): Vo<PageResult<SysUserInfo>> => {
  return reqPost(`${baseUrl}/sys/user/getCompanyUserList`, params);
};

/** 查询用户详细信息 */
export const getUserInfoByUserId = (id: number): Vo<SysUserDetailsVo> => {
  return reqGet(`${baseUrl}/sys/user/getUserInfoByUserId/${id}`);
};

/** 查询账户是否已注册 */
export const accountNameRepeat = (params: { accountName: string; userId?: number }) => {
  return reqGet(`${baseUrl}/sys/user/accountNameRepeat`, params, {
    pltConfig: {
      hideToast: true,
    },
  });
};

/** 查询用户邮箱是否已注册 */
export const emailRepeat = (params: { email: string; userId?: number }): Vo => {
  return reqGet(`${baseUrl}/sys/user/emailRepeat`, params, {
    pltConfig: {
      hideToast: true,
    },
  });
};

/** 新增系统用户 */
export const addSysUser = (params: AddSysUserDto): Vo<boolean> => {
  return reqPost(`${baseUrl}/sys/user/addSysUser`, params);
};

/** 修改系统用户信息 */
export const editSysUser = (params: UpdateSysUserDto): Vo<boolean> => {
  return reqPost(`${baseUrl}/sys/user/editSysUser`, params);
};

/** 删除系统用户 */
export const deleteSysUser = (params: DeleteSysUserDto): Vo<boolean> => {
  return reqPost(`${baseUrl}/sys/user/deleteSysUser`, params);
};
