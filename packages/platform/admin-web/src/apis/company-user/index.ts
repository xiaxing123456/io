import { SysUserInfo } from '@admin-web/apis/users/index.type';
import { envMicrServices } from '@admin-web/utils/env-var';
import { reqPost } from '@admin-web/utils/request';

const baseUrl = envMicrServices.managerServer;

/** 获取公司用户列表 */
export const getCompanyUserList = (params: QueryRequest): Vo<PageResult<SysUserInfo>> => {
  return reqPost(`${baseUrl}/sys/user/getCompanyUserList`, params);
};
