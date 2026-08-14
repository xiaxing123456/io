import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { VxeTreeEvents } from 'vxe-pc-ui';

import { PltIcon } from '@io-platform/core-ui/src';

import { ButtonType } from '@admin-web/enums/button.enum';
import { h, ref } from 'vue';

export const useMenuBtn = () => {
  const menuConfig = ref({
    enabled: true,
    options: [
      [
        {
          code: ButtonType.Add,
          name: '新建',
          prefixConfig: {
            icon: () =>
              h(PltIcon, {
                icon: 'icon-plt-add',
                color: '#246de6',
              }),
          },
          slots: {
            content: 'prefixConfig',
          },
        },
        { code: 'edit', name: '移动' },
        { code: 'delete', name: '重命名' },
        { code: 'delete', name: '删除' },
      ],
    ],
  });

  const addFolderDialogInfo = ref({
    show: false,
    folder: null as FileFolderNodeVo | null,
  });

  const triggerMenuClick: VxeTreeEvents.MenuClick<FileFolderNodeVo> = ({ node, menu }) => {
    console.log(node, menu);
    switch (menu.code) {
      case ButtonType.Add:
        addFolderDialogInfo.value.show = true;
        addFolderDialogInfo.value.folder = node;
        break;
      default:
        break;
    }
  };
  return {
    menuConfig,
    addFolderDialogInfo,
    triggerMenuClick,
  };
};
