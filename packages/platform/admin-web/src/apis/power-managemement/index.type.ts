/** 菜单权限信息 */
export interface MenuPermissionVo {
  permissionList: MenuPermissionItemVo[];
  subjectPermissionList: SubjectMenuPermissionVo[];
}

/** 用户/角色菜单权限信息 */
export interface UserMenuCheckPermissionVo {
  /** 是否可访问 */
  accessible: boolean;
}

/** 菜单权限列表 */
export interface MenuPermissionItemVo {
  /** 权限定义ID */
  id: number;
  /** 权限编码 */
  permissionCode: string;
  /** 权限名称 */
  permissionName: string;
  /** 权限值，例如1、2、4 */
  permissionValue: number;
  /** 权限层级 */
  permissionLevel: number;
  /** 是否作为菜单可见权限：1是，0否 */
  isVisiblePermission: number;
}

/** 用户/角色菜单权限列表 */
export interface SubjectMenuPermissionVo {
  /** 授权记录ID；尚未产生授权记录时为空 */
  id: number;
  /** 1是用户；2是角色 */
  subjectType: number;
  /** 用户ID或角色ID */
  subjectId: number;
  /** 用户昵称或角色名称 */
  subjectName: number;
  /** 权限掩码 */
  permissionMask: number;
  /** 创建时间 */
  createTime: number;
  /** 更新时间 */
  updateTime: number;
}

/** 更新菜单权限参数 */
export interface UpdateSubjectMenuPermissionDto {
  /** 权限列表id */
  id: number;
  /** 权限值 */
  permissionValue: number;
}

/** 新增菜单权限参数 */
export interface AddMenuPermissionDto {
  /** 菜单编码 */
  menuCode: string;
  /** 权限值 */
  permissionValue: number;
  /** 角色ids */
  roleIds: number[];
  /** 用户ids */
  userIds: number[];
}

/** 删除菜单权限参数 */
export interface DeleteMenuPermissionDto {
  /** 菜单编码 */
  menuCode: string;
  /** 角色ids */
  roleIds: number[];
  /** 用户ids */
  userIds: number[];
}
