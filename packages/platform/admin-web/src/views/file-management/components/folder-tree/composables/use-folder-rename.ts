import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { InputInstance } from 'element-plus';
import type { VxeTreeEvents } from 'vxe-pc-ui';

import { checkFileFolderName, renameFileFolder } from '@admin-web/apis/file-management';
import { t } from '@admin-web/i18n';
import { debounce } from 'lodash';
import { nextTick, onBeforeUnmount, ref } from 'vue';

const DUPLICATE_CHECK_DELAY = 500;

export const useFolderRename = () => {
  const renameInputRef = ref<InputInstance>();
  const editingNodeId = ref<number | null>(null);
  const renameValue = ref('');
  const renameError = ref('');
  const renameSubmitting = ref(false);
  let renameSession = 0;
  let validationSession = 0;

  /** 聚焦输入框 */
  const focusRenameInput = async (nodeId: number) => {
    await nextTick();
    if (editingNodeId.value !== nodeId) return;

    renameInputRef.value?.focus();
    renameInputRef.value?.select();
  };

  /** 校验文件夹名称是否重复 */
  const checkNameDuplicated = async (node: FileFolderNodeVo, folderName: string) => {
    const { data } = await checkFileFolderName({
      folderId: node.id,
      folderName,
      parentId: node.parentId,
    });
    return data;
  };

  /** 输入名称时防抖校验重复 */
  const validateNameOnInput = debounce(
    async (
      node: FileFolderNodeVo,
      folderName: string,
      activeRenameSession: number,
      activeValidationSession: number
    ) => {
      try {
        const duplicated = await checkNameDuplicated(node, folderName);
        const isCurrentValidation =
          activeRenameSession === renameSession &&
          activeValidationSession === validationSession &&
          editingNodeId.value === node.id &&
          renameValue.value.trim() === folderName;
        if (!isCurrentValidation) return;

        renameError.value = duplicated
          ? t('file_management.folder_tree.folder_name_duplicated')
          : '';
      } catch (error) {
        logger.error(error);
      }
    },
    DUPLICATE_CHECK_DELAY
  );

  /** 重置名称 */
  const resetRename = () => {
    validateNameOnInput.cancel();
    renameSession += 1;
    validationSession += 1;
    editingNodeId.value = null;
    renameValue.value = '';
    renameError.value = '';
    renameSubmitting.value = false;
    renameInputRef.value = undefined;
  };

  /** 启动文件夹重命名 */
  const startRename = (node: FileFolderNodeVo) => {
    if (!node.canRename || renameSubmitting.value) return;

    validateNameOnInput.cancel();
    renameSession += 1;
    validationSession += 1;
    editingNodeId.value = node.id;
    renameValue.value = node.folderName;
    renameError.value = '';
    void focusRenameInput(node.id);
  };

  /** 双击节点启动重命名 */
  const handleNodeDblclick: VxeTreeEvents.NodeDblclick<FileFolderNodeVo> = ({ node }) => {
    startRename(node);
  };

  /** 输入名称 */
  const handleRenameInput = (node: FileFolderNodeVo, value: string) => {
    if (editingNodeId.value !== node.id || renameSubmitting.value) return;

    validateNameOnInput.cancel();
    validationSession += 1;
    const folderName = value.trim();

    if (!folderName) {
      renameError.value = t('file_management.folder_tree.folder_name_required');
      return;
    }

    if (folderName === node.folderName) {
      renameError.value = '';
      return;
    }

    renameError.value = '';
    validateNameOnInput(node, folderName, renameSession, validationSession);
  };

  /** 失焦后校验并提交文件夹名称 */
  const submitRename = async (node: FileFolderNodeVo) => {
    if (editingNodeId.value !== node.id || renameSubmitting.value) return;

    validateNameOnInput.cancel();
    validationSession += 1;
    const folderName = renameValue.value.trim();
    renameValue.value = folderName;

    if (!folderName || folderName === node.folderName) {
      resetRename();
      return;
    }

    renameSubmitting.value = true;
    const activeSession = renameSession;
    try {
      const duplicated = await checkNameDuplicated(node, folderName);
      if (activeSession !== renameSession || editingNodeId.value !== node.id) return;

      if (duplicated) {
        resetRename();
        return;
      }

      const { data: renamed } = await renameFileFolder({
        folderId: node.id,
        folderName,
      });
      if (activeSession !== renameSession || editingNodeId.value !== node.id) return;

      if (renamed) node.folderName = folderName;
      resetRename();
    } catch (error) {
      logger.error(error);
      if (activeSession === renameSession) resetRename();
    }
  };

  onBeforeUnmount(() => {
    validateNameOnInput.cancel();
  });

  return {
    renameInputRef,
    editingNodeId,
    renameValue,
    renameError,
    renameSubmitting,
    startRename,
    handleNodeDblclick,
    handleRenameInput,
    submitRename,
  };
};
