import type { RoleMenuPermission } from '@admin-web/apis/company-role/index.type';
import type { MenuPermissionItemVo } from '@admin-web/apis/power-managemement/index.type';

/** 菜单权限配置树节点 */
export interface MenuPermissionConfigNode extends MenuPermissionItemVo {
  parentId: number | null;
  children: MenuPermissionConfigNode[];
}

export interface PermissionTreeCheckboxChangeParams {
  node: MenuPermissionConfigNode;
  checked: boolean;
  value: (string | number | null)[];
}

export interface PermissionTreeProps {
  menuCode?: string;
  menuPermissions: RoleMenuPermission[];
}

export interface PermissionTreeEmit {
  (event: 'update:menuPermissions', menuPermissions: RoleMenuPermission[]): void;
}
