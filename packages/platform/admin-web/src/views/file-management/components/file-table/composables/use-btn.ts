import type { FileEntryVo, FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type { FileTableProps } from '@admin-web/views/file-management/components/file-table/file-table.type';
import type { DebouncedFunc } from 'lodash';
import type { Ref } from 'vue';

import { deleteFileEntry } from '@admin-web/apis/file-management';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { ElMessageBox } from 'element-plus';
import { computed, ref } from 'vue';

export const useBtn = ({
  props,
  folderNode,
  selectedList,
  initGrid,
}: {
  props: FileTableProps;
  folderNode: Ref<FileFolderNodeVo | undefined>;
  selectedList: Ref<FileEntryVo[]>;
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

  const triggerDeleteDialog = async () => {
    if (!folderNode.value) return;
    const ids = selectedList.value.map(item => item.id);
    try {
      await ElMessageBox.confirm('确定删除选中行吗？', '', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      });
      await deleteFileEntry({ ids });
      initGrid(folderNode.value.id);
    } catch (e) {
      logger.error(e);
    }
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
      disabled: selectedList.value.length === 0,
      operator: triggerDeleteDialog,
    },
  ]);

  return { actionButtonList, multipleUploadDialogInfo, handleMultipleUploadDialogClose };
};
