import type { SysRoleEntity } from '@admin-web/apis/company-role/index.type';
import type { AddPermissionDialogProps } from '@admin-web/views/power-managemement/components/add-permission-dialog/add-permission-dialog.type';
import type { PltTreeProps } from '@io-platform/core-ui/src';
import type { VxeTreeDefines, VxeTreeInstance } from 'vxe-pc-ui';

import { getNoPermissionRoleList } from '@admin-web/apis/power-managemement';

import { ref, shallowRef } from 'vue';

type RoleTreeExpose = {
  pltTreeRef: VxeTreeInstance<SysRoleEntity>;
};

export const useRole = ({ props }: { props: AddPermissionDialogProps }) => {
  const roleTreeRef = ref<RoleTreeExpose>();
  const selectRoleNodes = shallowRef<SysRoleEntity[]>([]);
  const roleTreeOptions = shallowRef<PltTreeProps<SysRoleEntity>>({
    titleField: 'roleName',
    keyField: 'id',
    parentField: 'parentId',
    showCheckbox: true,
    checkboxConfig: {
      trigger: 'node',
    },
    data: [],
  });

  const handleRoleCheckboxChange = (
    params: VxeTreeDefines.CheckboxChangeEventParams<SysRoleEntity>
  ) => {
    selectRoleNodes.value = params.$tree.getCheckboxNodes();
  };

  const initTree = async () => {
    selectRoleNodes.value = [];
    try {
      const { data } = await getNoPermissionRoleList(props.menuCode);
      roleTreeOptions.value = {
        ...roleTreeOptions.value,
        data,
      };
      await roleTreeRef.value?.pltTreeRef.clearCheckboxNode();
    } catch (error) {
      logger.error(error);
    }
  };

  const clearSelectedRoles = async () => {
    await roleTreeRef.value?.pltTreeRef.clearCheckboxNode();
    selectRoleNodes.value = [];
  };

  return {
    roleTreeRef,
    selectRoleNodes,
    roleTreeOptions,
    handleRoleCheckboxChange,
    initTree,
    clearSelectedRoles,
  };
};
