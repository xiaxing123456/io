import type { SysRoleEntity } from '@admin-web/apis/company-role/index.type';
import type { DialogTypeEnum } from '@admin-web/enums/global.enum';

export interface RoleDialogProps {
  modelValue: boolean;
  type: DialogTypeEnum;
  res: SysRoleEntity | null;
}

export interface RoleDialogEmit {
  (event: 'update:modelValue', value: boolean): void;
  (event: 'callback'): void;
}

/** 角色信息 表单数据 */
export interface RoleDialogFormData {
  roleName: string;
  roleCode: string;
  description: string;
}
