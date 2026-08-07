import type { SysUserInfo } from '@admin-web/apis/users/index.type';

/** 过滤用户列表请求参数 */
export interface FiltrateUserDto {
  andList?: string[];

  param: String;
}

/** 添加系统用户 */
export interface AddSysUserDto {
  /** 账号名称 */
  accountName: string;
  /** 密码 */
  password: string;
  /** 昵称 */
  nickname: string;
  /** 邮箱 */
  email: string;
  /** 手机号码 */
  phone: string;
  /** 状态 */
  status: number;
  /** 角色id */
  roleIds: number[];
}

/** 修改系统用户 */
export interface UpdateSysUserDto extends Omit<AddSysUserDto, 'password'> {
  /** 用户id */
  id: number;
}

/** 删除系统用户 */
export interface DeleteSysUserDto {
  /** 用户id */
  ids: number[];
}

/** 用户详细信息 */
export interface SysUserDetailsVo extends SysUserInfo {
  /** 角色列表 */
  roleIds: number[];
}
