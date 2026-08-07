export interface SysRoleEntity extends BaseEntity {
  /**
   * 角色编码
   */
  roleCode: string;
  /**
   * 角色名称
   */
  roleName: string;
  /**
   * 描述
   */
  description: string;
  /**
   * 状态
   */
  status: number;
}

/** 角色菜单权限 */
export interface RoleMenuPermission {
  /** 菜单编码 */
  menuCode: string;
  /** 权限 */
  permissionMask: number;
}

/** 角色详情 */
export interface RoleDetailVo extends SysRoleEntity {
  /** 菜单权限 */
  menuPermissions: RoleMenuPermission[];
}

/** 添加角色参数 */
export interface AddRoleDto {
  /** 角色名称 */
  roleName: string;
  /** 角色编码 */
  roleCode: string;
  /** 描述 */
  description: string;
  /** 菜单权限 */
  menuPermissions: RoleMenuPermission[];
}

/** 更新角色参数 */
export interface UpdateRoleDto extends AddRoleDto {
  /** 角色id */
  id: number;
}

/** 删除角色参数 */
export interface DeleteRoleDto {
  id: number;
}

/** 添加角色用户参数 */
export interface AddRoleUserDto {
  roleId: number;
  userIds: number[];
}

/** 删除角色用户参数 */
export interface DeleteRoleUserDto {
  roleId: number;
  userIds: number[];
}
