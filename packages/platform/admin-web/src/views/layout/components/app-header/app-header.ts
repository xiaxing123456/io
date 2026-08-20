import type { ChunkUploadTask } from '@admin-web/composables/use-chunk-upload/use-chunk-upload';

import { useGlobalBroadcast } from '@admin-web/composables/use-global-broadcast';
import { BroadcastType } from '@admin-web/composables/use-global-broadcast/index.type';
import { t } from '@admin-web/i18n';
import { computed, ref } from 'vue';

interface UploadBroadcastPayload {
  taskId: number;
  fileName: string;
  status: ChunkUploadTask['status'];
  progress: number;
}

const isUploadStatus = (value: unknown): value is ChunkUploadTask['status'] =>
  typeof value === 'string' &&
  [
    'pending',
    'hashing',
    'uploading',
    'completing',
    'binding',
    'success',
    'error',
    'cancelled',
  ].includes(value);

export const appHeader = () => {
  const fileUploadDialogVisible = ref(false);
  const remoteUploadTasks = ref<UploadBroadcastPayload[]>([]);

  const handleUploadBroadcast = (message: { msgData: { payload?: unknown } }) => {
    const payloadValue = message.msgData.payload;
    if (!payloadValue || typeof payloadValue !== 'object') return;
    const payload = payloadValue as Record<string, unknown>;
    if (typeof payload.taskId !== 'number' || typeof payload.fileName !== 'string') return;
    const current = remoteUploadTasks.value.filter(item => item.taskId !== payload.taskId);
    remoteUploadTasks.value = [
      ...current,
      {
        taskId: payload.taskId,
        fileName: payload.fileName,
        status: isUploadStatus(payload.status) ? payload.status : 'pending',
        progress: typeof payload.progress === 'number' ? payload.progress : 0,
      },
    ];
  };

  useGlobalBroadcast(
    { watchTypes: [BroadcastType.Upload], isShareWindow: true },
    handleUploadBroadcast
  );

  const openFileUploadDialog = () => {
    fileUploadDialogVisible.value = true;
  };

  const uploadTooltip = computed(() => t('file_upload.transport'));

  return {
    fileUploadDialogVisible,
    remoteUploadTasks,
    uploadTooltip,
    openFileUploadDialog,
  };
};
