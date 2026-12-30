import { t } from '@admin-web/i18n';
import { ref } from 'vue';

export const appHeader = () => {
  const fileUploadDialogVisible = ref(false);
  const uploadTooltip = ref(t('file_upload.transport')); // 传输列表
  const openFileUploadDialog = () => {
    fileUploadDialogVisible.value = true;
  };

  return {
    fileUploadDialogVisible,
    uploadTooltip,
    openFileUploadDialog,
  };
};
