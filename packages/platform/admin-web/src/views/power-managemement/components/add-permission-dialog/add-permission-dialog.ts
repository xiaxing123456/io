import type {
  AddPermissionDialogEmits,
  AddPermissionDialogProps,
  AddPermissionDialogTab,
} from '@admin-web/views/power-managemement/components/add-permission-dialog/add-permission-dialog.type';
import type { RoleMenuPermission } from '@admin-web/apis/company-role/index.type';

import { addMenuPermission } from '@admin-web/apis/power-managemement';
import { useApi } from '@admin-web/composables/use-api';
import { t } from '@admin-web/i18n';
import { useRole } from '@admin-web/views/power-managemement/components/add-permission-dialog/composables/use-role';
import { useUserGrid } from '@admin-web/views/power-managemement/components/add-permission-dialog/composables/use-user-grid';
import { ElMessage, type TabPaneName } from 'element-plus';
import { computed, ref } from 'vue';

export const addPermissionDialog = ({
  props,
  emits,
}: {
  props: AddPermissionDialogProps;
  emits: AddPermissionDialogEmits;
}) => {
  const dialogRef = ref<HTMLElement>(document.createElement('div'));
  const activeName = ref<AddPermissionDialogTab>('role');
  const menuPermissions = ref<RoleMenuPermission[]>([]);
  const {
    roleTreeRef,
    selectRoleNodes,
    roleTreeOptions,
    handleRoleCheckboxChange,
    initTree,
    clearSelectedRoles,
  } = useRole({ props });
  const {
    pltGridRef,
    selectedUsers,
    pltGridOptions,
    pagination,
    initUserGrid,
    handleUserSelectChange,
    handlePageChange,
    clearSelectedUsers,
    resetUserGrid,
  } = useUserGrid({ props });

  const permissionValue = computed(
    () => menuPermissions.value.find(item => item.menuCode === props.menuCode)?.permissionMask ?? 0
  );

  const initDialog = async () => {
    activeName.value = 'role';
    menuPermissions.value = [];
    resetUserGrid();
    await Promise.all([initTree(), initUserGrid()]);
  };

  const handleTabChange = async (name: TabPaneName) => {
    if (name === 'user') await initUserGrid();
  };

  const clearAllSelected = async () => {
    await clearSelectedRoles();
    clearSelectedUsers();
    menuPermissions.value = [];
  };

  /** 关闭弹窗 */
  const handleClose = () => {
    emits('update:modelValue', false);
  };

  const { loading, fetchResource: confirm } = useApi(async () => {
    if (selectRoleNodes.value.length === 0 && selectedUsers.value.length === 0) {
      ElMessage.warning(t('power_management.add_permission_dialog.select_subject'));
      return;
    }

    try {
      await addMenuPermission({
        menuCode: props.menuCode,
        permissionValue: permissionValue.value,
        roleIds: selectRoleNodes.value.map(role => role.id),
        userIds: selectedUsers.value.map(user => user.id),
      });
      emits('callback');
      handleClose();
    } catch (error) {
      logger.error(error);
    }
  }, dialogRef);

  return {
    dialogRef,
    activeName,
    roleTreeRef,
    selectRoleNodes,
    roleTreeOptions,
    handleRoleCheckboxChange,
    pltGridRef,
    selectedUsers,
    pltGridOptions,
    pagination,
    handleUserSelectChange,
    handlePageChange,
    menuPermissions,
    loading,
    initDialog,
    handleTabChange,
    clearAllSelected,
    handleClose,
    confirm,
  };
};
