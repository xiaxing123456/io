import { deleteMenuPermission } from '@admin-web/apis/power-managemement';
import { useApi } from '@admin-web/composables/use-api';
import { useAuth } from '@admin-web/composables/use-auth';
import { useGrid } from '@admin-web/views/power-managemement/composables/use-grid';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { ElMessageBox } from 'element-plus';
import { computed, onMounted, ref } from 'vue';

export const powerManagemement = () => {
  const { validateAuth } = useAuth();

  const pageRef = ref();
  const treeRef = ref();
  const deleteMenuPermissionFetch = ref();
  /** 主页面布局 */
  const layoutMainList = ref([
    { key: 'tree', slot: 'tree', width: 250, minWidth: 80, maxWidth: 400 },
    { key: 'content', slot: 'content' },
  ]);

  const authMenuTreeRef = ref();
  const selectAuthMenuNode = computed(() => authMenuTreeRef.value?.selectNode);

  const {
    powerContainerRef,
    pltGridRef,
    selectedList,
    pltGridOption,
    initTable,
    handleSelectChange,
    isColumnTick,
    isAllColumnTick,
    isSomeColumnTick,
    handleChange,
    handleColumnChange,
  } = useGrid({
    selectNode: selectAuthMenuNode,
  });

  const initPage = async () => {
    deleteMenuPermissionFetch.value = useApi(deleteMenuPermission, powerContainerRef).fetchResource;
  };

  onMounted(async () => {
    await initPage();
  });

  const addPermissionDialogInfo = ref({
    show: false,
    menuCode: '',
  });
  const triggerAddPermissionDialog = () => {
    addPermissionDialogInfo.value.show = true;
    addPermissionDialogInfo.value.menuCode = selectAuthMenuNode.value?.menuCode;
  };

  /** 添加权限弹窗回调 */
  const callbackAddPermissionDialog = async () => {
    if (!addPermissionDialogInfo.value.menuCode) return;
    await initTable(addPermissionDialogInfo.value.menuCode);
  };

  const triggerDeletePermission = async () => {
    await ElMessageBox.confirm('确定删除选中行？', '', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    try {
      const params = {
        menuCode: selectAuthMenuNode.value?.menuCode,
        roleIds:
          selectedList.value.filter(item => item.subjectType === 2).map(item => item.subjectId) ||
          [],
        userIds:
          selectedList.value.filter(item => item.subjectType === 1).map(item => item.subjectId) ||
          [],
      };
      await deleteMenuPermissionFetch.value(params);
      await initTable(selectAuthMenuNode.value?.menuCode);
    } catch (e) {
      logger.error(e);
    }
  };

  const actionButtonList = computed(() => [
    {
      label: '添加',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-tianjiayonghu_Light',
      iconColor: '#29ce74',
      operator: triggerAddPermissionDialog,
      isHide: !validateAuth(2),
    },
    {
      label: '删除',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-yichuyonghu_Light',
      iconColor: '#fc0606',
      operator: triggerDeletePermission,
      isHide: !validateAuth(4),
      disabled: !selectedList.value.length,
    },
  ]);

  return {
    pageRef,
    authMenuTreeRef,
    layoutMainList,

    powerContainerRef,
    pltGridRef,
    pltGridOption,
    initTable,
    handleSelectChange,
    isColumnTick,
    isAllColumnTick,
    isSomeColumnTick,
    handleChange,
    handleColumnChange,

    actionButtonList,
    addPermissionDialogInfo,
    callbackAddPermissionDialog,
  };
};
