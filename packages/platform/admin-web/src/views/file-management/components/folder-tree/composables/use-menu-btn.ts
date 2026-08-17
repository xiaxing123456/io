import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { VxeTreeEvents } from 'vxe-pc-ui';

import { PltIcon } from '@io-platform/core-ui/src';

import { deleteFileFolder } from '@admin-web/apis/file-management';
import { ButtonType } from '@admin-web/enums/button.enum';
import { t } from '@admin-web/i18n';
import { ElMessageBox } from 'element-plus';
import { h, ref } from 'vue';

interface FolderTreeOperations {
  addFolderNode: (node: FileFolderNodeVo) => Promise<void>;
  removeFolderNode: (node: FileFolderNodeVo) => Promise<void>;
}

export const useMenuBtn = (
  startRename: (node: FileFolderNodeVo) => void,
  operations: FolderTreeOperations
) => {
  const renameMenuItem = {
    code: ButtonType.Rename,
    name: t('file_management.folder_tree.rename'), // 重命名
    prefixConfig: {
      icon: () =>
        h(PltIcon, {
          icon: 'icon-plt-pen',
          color: '#ff9946',
        }),
    },
    disabled: false,
  };
  const menuConfig = ref({
    enabled: true,
    options: [
      [
        {
          code: ButtonType.Add,
          name: t('file_management.folder_tree.create'),
          prefixConfig: {
            icon: () =>
              h(PltIcon, {
                icon: 'icon-plt-add',
                color: '#246de6',
              }),
          },
        },
        renameMenuItem,
        {
          code: ButtonType.Delete,
          name: t('file_management.folder_tree.delete'),
          prefixConfig: {
            icon: () =>
              h(PltIcon, {
                icon: 'icon-plt-delete',
                color: '#fc0606',
              }),
          },
        },
      ],
    ],
    visibleMethod: ({ node }: { node: FileFolderNodeVo }) => {
      renameMenuItem.disabled = !node.canRename;
      return true;
    },
  });

  const addFolderDialogInfo = ref({
    show: false,
    folder: null as FileFolderNodeVo | null,
  });

  /** 添加节点回调 */
  const callbackAddFolderNode = async (node: FileFolderNodeVo) => {
    await operations.addFolderNode(node);
  };

  /** 触发删除 */
  const triggerDelete = async (node: FileFolderNodeVo) => {
    try {
      await ElMessageBox.confirm(t('file_management.folder_tree.delete_confirm'), '', {
        confirmButtonText: t('file_management.folder_tree.confirm_btn'),
        cancelButtonText: t('file_management.folder_tree.cancel_btn'),
        type: 'warning',
      });
      await deleteFileFolder(node.id);
      await operations.removeFolderNode(node);
    } catch (error) {
      if (error !== 'cancel') {
        logger.error(error);
      }
    }
  };

  const triggerMenuClick: VxeTreeEvents.MenuClick<FileFolderNodeVo> = ({ node, menu }) => {
    switch (menu.code) {
      case ButtonType.Add:
        addFolderDialogInfo.value.show = true;
        addFolderDialogInfo.value.folder = node;
        break;
      case ButtonType.Rename:
        startRename(node);
        break;
      case ButtonType.Delete:
        void triggerDelete(node);
        break;
      default:
        break;
    }
  };
  return {
    menuConfig,
    addFolderDialogInfo,
    callbackAddFolderNode,
    triggerMenuClick,
  };
};
