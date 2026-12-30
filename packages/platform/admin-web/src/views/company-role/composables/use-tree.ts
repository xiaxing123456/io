import type { SysRoleEntity } from '@admin-web/apis/company-role/index.type';
import type { PltTreeProps } from '@io-platform/core-ui/src';

import { deleteRole, getAllRoleList } from '@admin-web/apis/company-role';
import { useAuth } from '@admin-web/composables/use-auth';
import { DialogTypeEnum } from '@admin-web/enums/global.enum';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { ElMessageBox } from 'element-plus';
import { computed, nextTick, ref } from 'vue';

export const useTree = () => {
  const { validateAuth } = useAuth();

  const treeRef = ref();
  const selectNode = ref<SysRoleEntity | null>(null);
  const treeOptions = ref<PltTreeProps<SysRoleEntity>>({
    titleField: 'roleName',
    keyField: 'id',
    parentField: 'parentId',
    data: [],
  });

  const initTree = async () => {
    try {
      const { data } = await getAllRoleList();
      treeOptions.value.data = data;
      selectNode.value = treeOptions.value.data[0];
      await nextTick();
      await treeRef.value?.pltTreeRef?.setCurrentNode(selectNode.value);
    } catch (e) {
      logger.error(e);
    }
  };

  /** 选中节点 */
  const handleCurrentChange = ({ node }: { node: SysRoleEntity }) => {
    selectNode.value = node;
  };

  const roleDialogInfo = ref({
    show: false,
    type: DialogTypeEnum.Add,
    data: null as SysRoleEntity | null,
  });

  /** 触发角色对话框 */
  const triggerRoleDialog = (type: DialogTypeEnum) => {
    roleDialogInfo.value.show = true;
    roleDialogInfo.value.type = type;
    roleDialogInfo.value.data = type === DialogTypeEnum.Edit ? selectNode.value : null;
  };

  /** 触发删除角色 */
  const TriggerDeleteRole = async () => {
    await ElMessageBox.confirm('确定删除角色吗？', '', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    try {
      if (!selectNode.value) return;
      const id = selectNode.value.id;
      await deleteRole({ id });
      await initTree();
    } catch (e) {
      logger.error(e);
    }
  };

  const treeActionButtonList = computed(() => [
    {
      label: '新建',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-add',
      iconColor: '#246de6',
      operator: () => triggerRoleDialog(DialogTypeEnum.Add),
      isHide: !validateAuth(2),
    },
    {
      label: '编辑',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-pen',
      iconColor: '#ff9946',
      operator: () => triggerRoleDialog(DialogTypeEnum.Edit),
      isHide: !validateAuth(2),
    },
    {
      label: '删除',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-delete',
      iconColor: '#fc0606',
      operator: TriggerDeleteRole,
      isHide: !validateAuth(4),
    },
  ]);

  return {
    treeRef,
    selectNode,
    treeOptions,
    initTree,
    handleCurrentChange,

    treeActionButtonList,
    roleDialogInfo,
  };
};
