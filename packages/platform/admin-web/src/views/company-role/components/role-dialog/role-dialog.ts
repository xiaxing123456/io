import type {
  AddRoleDto,
  RoleMenuPermission,
  UpdateRoleDto,
} from '@admin-web/apis/company-role/index.type';
import type {
  RoleDialogEmit,
  RoleDialogFormData,
  RoleDialogProps,
} from '@admin-web/views/company-role/components/role-dialog/role-dialog.type';

import { addRole, getRoleByRoleId, roleCodeRepeat, updateRole } from '@admin-web/apis/company-role';
import { useApi } from '@admin-web/composables/use-api';
import { DialogTypeEnum } from '@admin-web/enums/global.enum';
import { computed, reactive, ref } from 'vue';

export const roleDialog = (props: RoleDialogProps, emits: RoleDialogEmit) => {
  const dialogRef = ref();
  const initDialogComplete = ref(false);
  const activeName = ref('info');
  const formRef = ref();
  const formData = ref<RoleDialogFormData>({
    roleName: '',
    roleCode: '',
    description: '',
  });

  /** 校验权限编码 */
  const validateRoleCode = async (
    _rule: unknown,
    value: unknown,
    callback: (error?: string | Error) => void
  ) => {
    if (typeof value !== 'string') {
      callback(new Error('角色编码已存在'));
      return;
    }

    try {
      const params = {
        roleCode: value,
        roleId: props.type === DialogTypeEnum.Edit ? props.res?.id : undefined,
      };
      const { data } = await roleCodeRepeat(params);
      callback(data ? new Error('角色编码已存在') : undefined);
    } catch {
      callback(new Error('角色编码已存在'));
    }
  };

  const rules = reactive({
    roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
    roleCode: [
      { required: true, message: '请输入角色编码', trigger: 'blur' },
      { asyncValidator: validateRoleCode, trigger: 'blur' },
    ],
  });

  const authMenuTreeRef = ref();
  const selectAuthMenuNode = computed(() => authMenuTreeRef.value?.selectNode);
  const menuPermissions = ref<RoleMenuPermission[]>([]);
  const initialMenuPermissionMap = new Map<string, number>();

  const initDialog = async () => {
    menuPermissions.value = [];
    initialMenuPermissionMap.clear();
    initDialogComplete.value = false;

    try {
      if (props.type !== DialogTypeEnum.Edit || !props.res) return;
      const { data } = await getRoleByRoleId(props.res.id);

      // 初始化角色信息
      formData.value.roleName = data.roleName;
      formData.value.roleCode = data.roleCode;
      formData.value.description = data.description;

      // 初始化权限数据
      menuPermissions.value = data.menuPermissions;
      data.menuPermissions.forEach(item => {
        initialMenuPermissionMap.set(item.menuCode, item.permissionMask);
      });
    } catch (error) {
      logger.error(error);
    } finally {
      initDialogComplete.value = true;
    }
  };

  /** 关闭弹窗 */
  const handleClose = () => {
    emits('update:modelValue', false);
  };

  /** 确定 */
  const { loading: confirmBtnDisabled, fetchResource: confirm } = useApi(async () => {
    try {
      await formRef.value.validate();

      const baseParams = {
        roleName: formData.value.roleName,
        roleCode: formData.value.roleCode,
        description: formData.value.description,
      };

      if (props.type === DialogTypeEnum.Add) {
        const params: AddRoleDto = {
          ...baseParams,
          menuPermissions: menuPermissions.value,
        };
        await addRole(params);
      } else if (props.res) {
        const currentMenuPermissionMap = new Map(
          menuPermissions.value.map(item => [item.menuCode, item.permissionMask])
        );
        const changedMenuCodes = new Set([
          ...initialMenuPermissionMap.keys(),
          ...currentMenuPermissionMap.keys(),
        ]);
        const changedMenuPermissions: RoleMenuPermission[] = Array.from(changedMenuCodes)
          .filter(
            menuCode =>
              (currentMenuPermissionMap.get(menuCode) ?? 0) !==
              (initialMenuPermissionMap.get(menuCode) ?? 0)
          )
          .map(menuCode => ({
            menuCode,
            permissionMask: currentMenuPermissionMap.get(menuCode) ?? 0,
          }));
        const params: UpdateRoleDto = {
          ...baseParams,
          id: props.res.id,
          menuPermissions: changedMenuPermissions,
        };
        await updateRole(params);
      }

      emits('callback');
      handleClose();
    } catch (error) {
      logger.error(error);
    }
  }, dialogRef);

  return {
    dialogRef,
    initDialogComplete,
    activeName,
    formRef,
    formData,
    rules,
    authMenuTreeRef,
    selectAuthMenuNode,
    menuPermissions,
    initDialog,
    handleClose,
    confirmBtnDisabled,
    confirm,
  };
};
