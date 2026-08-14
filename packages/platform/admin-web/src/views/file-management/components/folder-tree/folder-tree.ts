import { useMenuBtn } from '@admin-web/views/file-management/components/folder-tree/composables/use-menu-btn';
import { useTree } from '@admin-web/views/file-management/components/folder-tree/composables/use-tree';
import { onMounted } from 'vue';
export const folderTree = () => {
  const { treeRef, treeOptions, initTree, handleCurrentChange } = useTree();
  const { menuConfig, addFolderDialogInfo, triggerMenuClick } = useMenuBtn();

  onMounted(async () => {
    await initTree();
  });
  return {
    treeRef,
    treeOptions,
    handleCurrentChange,
    menuConfig,
    addFolderDialogInfo,
    triggerMenuClick,
  };
};
