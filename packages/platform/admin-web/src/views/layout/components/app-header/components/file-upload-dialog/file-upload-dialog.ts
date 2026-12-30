import type { PltColumn, PltGridProps } from '@io-platform/core-ui/src';
import type { FileUploadTaskView } from './file-upload-dialog.type';

import { t } from '@admin-web/i18n';
import { uploadTaskStore } from '@admin-web/stores/modules/upload-task';
import { ChunkUploadStatus } from '@admin-web/stores/modules/upload-task/index.type';
import { formatFileSize } from '@io-platform/core-common';
import { computed, ref, watch } from 'vue';
import { FileUploadTabsName } from './file-upload-dialog.type';

export const fileUploadDialog = () => {
  const uploadTask = uploadTaskStore();

  const activeName = ref(FileUploadTabsName.Uploading);
  const activeList = [
    {
      id: FileUploadTabsName.Uploading,
      label: t('file_upload.uploading_tab'), // 正在上传
    },
    {
      id: FileUploadTabsName.Completed,
      label: t('file_upload.completed_tab'), // 已完成
    },
    {
      id: FileUploadTabsName.Failed,
      label: t('file_upload.failed_tab'), // 上传失败
    },
  ];

  const fileColumns = computed<PltColumn[]>(() => {
    return [
      {
        field: 'fullName',
        title: t('global.field_file_name'), // 文件名称
        width: 150,
        slots: {
          default: 'fullName',
        },
      },
      {
        field: 'fileSize',
        title: t('global.field_file_size'), // 文件大小
        slots: {
          default: 'fileSize',
        },
      },
      {
        field: 'progress',
        title: t('global.field_progress'), // 上传进度
        width: 240,
        slots: {
          default: 'progress',
        },
      },
      {
        field: 'status',
        title: t('global.field_status'),
      },
      {
        field: 'operation',
        title: t('global.field_operation'),
        slots: {
          default: 'operation',
        },
      },
    ];
  });

  const activeTableData = computed<FileUploadTaskView[]>(() => {
    switch (activeName.value) {
      case FileUploadTabsName.Completed:
        return uploadTask.tasks.filter(task => task.status === ChunkUploadStatus.Success);
      case FileUploadTabsName.Failed:
        return uploadTask.tasks.filter(task => task.status === ChunkUploadStatus.Error);
      case FileUploadTabsName.Uploading:
      default:
        return uploadTask.tasks.filter(
          task =>
            ![
              ChunkUploadStatus.Success,
              ChunkUploadStatus.Error,
              ChunkUploadStatus.Cancelled,
            ].includes(task.status)
        );
    }
  });

  const pltGridOption = ref<PltGridProps<FileUploadTaskView>>({
    border: 'none',
    stripe: false,
    multipleChoice: false,
    columns: fileColumns.value,
    data: [],
  });

  const syncGrid = () => {
    pltGridOption.value = {
      ...pltGridOption.value,
      columns: fileColumns.value,
      data: activeTableData.value,
    };
  };

  watch(activeTableData, syncGrid, { immediate: true });

  const showDialog = () => {
    syncGrid();
  };

  const handleChangeTab = () => {
    syncGrid();
  };

  const getProgressStatus = (task: FileUploadTaskView): 'success' | 'exception' | undefined => {
    if (task.status === ChunkUploadStatus.Success) return 'success';
    if (task.status === ChunkUploadStatus.Error) return 'exception';
    return undefined;
  };

  /** 触发取消或删除上传任务 */
  const triggerCancelUpload = (row: FileUploadTaskView) => {
    if (activeName.value === FileUploadTabsName.Uploading) {
      void uploadTask.cancelUpload(row.id);
      return;
    }
    uploadTask.removeTask(row.id);
  };

  /** 取消全部上传 */
  const triggerCancelAllUpload = () => {
    const activeTasks = uploadTask.tasks.filter(
      task =>
        ![
          ChunkUploadStatus.Success,
          ChunkUploadStatus.Error,
          ChunkUploadStatus.Cancelled,
        ].includes(task.status)
    );
    activeTasks.forEach(task => void uploadTask.cancelUpload(task.id));
  };

  /** 清除当前结果状态的任务 */
  const triggerClearTasks = () => {
    const status =
      activeName.value === FileUploadTabsName.Completed
        ? ChunkUploadStatus.Success
        : ChunkUploadStatus.Error;
    uploadTask.clearTasksByStatus(status);
  };

  return {
    activeName,
    activeList,
    showDialog,
    handleChangeTab,
    formatFileSize,
    getProgressStatus,
    pltGridOption,
    triggerCancelUpload,
    triggerCancelAllUpload,
    triggerClearTasks,
  };
};
