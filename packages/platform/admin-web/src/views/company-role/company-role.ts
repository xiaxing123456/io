import { useGrid } from '@admin-web/views/company-role/composables/use-grid';
import { useTree } from '@admin-web/views/company-role/composables/use-tree';
import { onMounted, ref } from 'vue';

export const companyRole = () => {
  const pageRef = ref();
  /** 主页面布局 */
  const layoutMainList = ref([
    { key: 'tree', slot: 'tree', width: 280, minWidth: 80, maxWidth: 300 },
    { key: 'content', slot: 'content' },
  ]);

  const {
    treeRef,
    selectNode,
    treeOptions,
    initTree,
    handleCurrentChange,
    treeActionButtonList,
    roleDialogInfo,
  } = useTree();

  const {
    gridWrapRef,
    pltGridRef,
    pltGridOption,
    pagination,
    handleSelectChange,
    handlePageChange,

    gridActionButtonList,
    roleAddUserDialogInfo,
    callbackAddUserDialog,
  } = useGrid({
    selectNode,
  });

  const initPage = async () => {
    await initTree();
  };

  /** 角色弹窗回调 */
  const callbackRoleDialog = () => {
    initPage();
  };

  onMounted(async () => {
    await initPage();
  });
  return {
    pageRef,
    layoutMainList,
    treeRef,
    selectNode,
    treeOptions,
    handleCurrentChange,

    treeActionButtonList,
    roleDialogInfo,
    callbackRoleDialog,

    gridWrapRef,
    pltGridRef,
    pltGridOption,
    pagination,
    handleSelectChange,
    handlePageChange,

    gridActionButtonList,
    roleAddUserDialogInfo,
    callbackAddUserDialog,
  };
};
