import { PiniaName } from '@admin-web/stores/index.enum';
import { defineStore } from 'pinia';
import { useChunkUpload } from './use-chunk-upload';

export const uploadTaskStore = defineStore(
  PiniaName.UploadTask,
  () => {
    const {
      tasks,
      startUpload,
      cancelUpload,
      retryUpload,
      removeTask,
      clearTasksByStatus,
      clearUnfinishedTasks,
    } = useChunkUpload();

    return {
      tasks,
      startUpload,
      cancelUpload,
      retryUpload,
      removeTask,
      clearTasksByStatus,
      clearUnfinishedTasks,
    };
  },
  {
    persist: {
      pick: ['tasks'],
    },
  }
);
