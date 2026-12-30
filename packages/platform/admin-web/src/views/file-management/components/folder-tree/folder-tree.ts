import { FileFolderNodeVo, OperationTargetType } from '@admin-web/apis/file-management/index.type';
import { useFolderRename } from '@admin-web/views/file-management/components/folder-tree/composables/use-folder-rename';
import { useMenuBtn } from '@admin-web/views/file-management/components/folder-tree/composables/use-menu-btn';
import { useTree } from '@admin-web/views/file-management/components/folder-tree/composables/use-tree';
import { onMounted } from 'vue';
export const folderTree = ({
  emits,
}: {
  emits: (event: 'node-click', data: { res: FileFolderNodeVo; type: OperationTargetType }) => void;
}) => {
  const {
    treeRef,
    selectNode,
    treeOptions,
    initTree,
    addFolderNode,
    removeFolderNode,
    handleCurrentChange,
    handleNodeDragend,
  } = useTree({ emits });

  const {
    renameInputRef,
    editingNodeId,
    renameValue,
    renameError,
    renameSubmitting,
    startRename,
    handleNodeDblclick,
    handleRenameInput,
    submitRename,
  } = useFolderRename();
  const { menuConfig, addFolderDialogInfo, callbackAddFolderNode, triggerMenuClick } = useMenuBtn(
    startRename,
    { addFolderNode, removeFolderNode }
  );

  onMounted(async () => {
    await initTree();
  });

  return {
    treeRef,
    selectNode,
    treeOptions,
    handleCurrentChange,
    handleNodeDragend,

    menuConfig,
    addFolderDialogInfo,
    callbackAddFolderNode,
    triggerMenuClick,

    renameInputRef,
    editingNodeId,
    renameValue,
    renameError,
    renameSubmitting,
    handleNodeDblclick,
    handleRenameInput,
    submitRename,
  };
};
