import { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import { PltActionButtonEnum } from '@io-platform/core-ui/src';
import { computed, ref } from 'vue';

export const useBtn = () => {
  const multipleUploadDialogInfo = ref({
    show: false,
    folder: {} as FileFolderNodeVo,
  });
  const triggerMultipleUploadDialog = () => {
    multipleUploadDialogInfo.value.show = true;
    multipleUploadDialogInfo.value.folder = { id: 1 };
  };

  const actionButtonList = computed(() => [
    {
      label: '上传',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-icon-upload',
      iconColor: '#29ce74',
      operator: () => triggerMultipleUploadDialog(),
    },
    {
      label: '删除',
      buttonType: PltActionButtonEnum.Button,
      type: 'default',
      icon: 'icon-plt-delete',
      iconColor: '#fc0606',
    },
  ]);

  return { actionButtonList, multipleUploadDialogInfo };
};
