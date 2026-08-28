import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { FileTableProps } from '@admin-web/views/file-management/components/file-table/file-table.type';
import type { DebouncedFunc } from 'lodash';
import type { Ref } from 'vue';

import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { computed, ref } from 'vue';

export const useBtn = ({
  props,
  folderNode,
  initGrid,
}: {
  props: FileTableProps;
  folderNode: Ref<FileFolderNodeVo | undefined>;
  initGrid: DebouncedFunc<(...args: any[]) => Promise<any>>;
}) => {
  const multipleUploadDialogInfo = ref({
    show: false,
    folder: {} as FileFolderNodeVo,
  });
  const triggerMultipleUploadDialog = () => {
    if (!folderNode.value) return;
    multipleUploadDialogInfo.value.show = true;
    multipleUploadDialogInfo.value.folder = folderNode.value;
  };
  const handleMultipleUploadDialogClose = () => {
    if (!folderNode.value) return;
    initGrid(folderNode.value.id);
  };

  const actionButtonList = computed(() => [
    {
      label: '上传',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-icon-upload',
      iconColor: '#29ce74',
      operator: () => triggerMultipleUploadDialog(),
      isHide: folderNode.value?.system,
    },
    {
      label: '删除',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-delete',
      iconColor: '#fc0606',
      isHide: folderNode.value?.system && folderNode.value?.folderCode !== 'RECYCLE_BIN',
    },
  ]);

  return { actionButtonList, multipleUploadDialogInfo, handleMultipleUploadDialogClose };
};
