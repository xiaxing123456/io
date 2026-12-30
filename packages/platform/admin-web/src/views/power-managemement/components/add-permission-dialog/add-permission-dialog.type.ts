import type { SysUserInfo } from '@admin-web/apis/users/index.type';

export type AddPermissionDialogProps = {
  modelValue: boolean;
  menuCode: string;
};

export type AddPermissionDialogEmits = {
  (event: 'update:modelValue', value: boolean): void;
  (event: 'callback'): void;
};

export type AddPermissionDialogTab = 'role' | 'user' | 'permission';

export interface SelectablePermissionUser extends SysUserInfo {
  selected: boolean;
}
