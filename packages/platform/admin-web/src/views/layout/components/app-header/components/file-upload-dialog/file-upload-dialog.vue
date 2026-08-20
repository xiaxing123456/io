<template>
  <plt-dialog
    :model-value="modelValue"
    :title="t('file_upload.title')"
    width="760"
    height="560"
    :mask="true"
    :mask-closable="false"
    :before-hide-method="handleBeforeHide"
    @update:model-value="handleModelValueUpdate"
  >
    <div class="file-upload-dialog">
      <div class="file-upload-dialog__toolbar">
        <input
          ref="fileInputRef"
          class="file-upload-dialog__input"
          type="file"
          multiple
          @change="handleFileChange"
        />
        <plt-select
          v-model="selectedFolderId"
          class="file-upload-dialog__folder"
          :placeholder="t('file_upload.folder')"
        >
          <el-option
            v-for="folder in folders"
            :key="folder.id"
            :label="folder.folderName"
            :value="folder.id"
          />
        </plt-select>
        <el-button
          type="primary"
          :disabled="selectedFolderId === undefined"
          @click="openFilePicker"
        >
          {{ t('file_upload.select_files') }}
        </el-button>
        <el-button @click="clearFinishedTasks">
          {{ t('file_upload.clear_finished') }}
        </el-button>
      </div>

      <div class="file-upload-dialog__list">
        <div v-if="!tasks.length" class="file-upload-dialog__empty">
          {{ t('file_upload.select_file_required') }}
        </div>
        <div v-for="task in tasks" :key="task.id" class="file-upload-dialog__task">
          <div class="file-upload-dialog__task-header">
            <span class="file-upload-dialog__name" :title="task.file.name">
              {{ task.file.name }}
            </span>
            <span class="file-upload-dialog__size">{{ formatFileSize(task.file.size) }}</span>
          </div>
          <div class="file-upload-dialog__task-body">
            <el-progress :percentage="task.progress" :status="getProgressStatus(task)" />
            <span class="file-upload-dialog__status">{{ getStatusText(task.status) }}</span>
            <el-button
              v-if="task.status === 'error'"
              link
              type="primary"
              @click="retryUpload(task.id)"
            >
              {{ t('file_upload.retry') }}
            </el-button>
            <el-button
              v-else-if="isActiveTask(task)"
              link
              type="danger"
              @click="cancelUpload(task.id)"
            >
              {{ t('file_upload.cancel') }}
            </el-button>
          </div>
          <div v-if="task.errorMessage" class="file-upload-dialog__error">
            {{ task.errorMessage }}
          </div>
        </div>
      </div>
    </div>
  </plt-dialog>
</template>

<script lang="ts" setup>
import type {
  ChunkUploadStatus,
  ChunkUploadTask,
} from '@admin-web/composables/use-chunk-upload/use-chunk-upload';
import type { FileFolderNodeVo } from '@admin-web/apis/file-management/index.type';
import type {
  FileUploadDialogEmits,
  FileUploadDialogProps,
} from '@admin-web/views/layout/components/app-header/components/file-upload-dialog/file-upload-dialog.type';

import { getFileFolderList } from '@admin-web/apis/file-management';
import { useChunkUpload } from '@admin-web/composables/use-chunk-upload/use-chunk-upload';
import { BroadcastType } from '@admin-web/composables/use-global-broadcast/index.type';
import { useGlobalBroadcast } from '@admin-web/composables/use-global-broadcast';
import { t } from '@admin-web/i18n';
import { ElMessageBox } from 'element-plus';
import { computed, ref, shallowRef, watch } from 'vue';

const props = defineProps<FileUploadDialogProps>();
const emits = defineEmits<FileUploadDialogEmits>();
const fileInputRef = ref<HTMLInputElement>();
const folders = shallowRef<FileFolderNodeVo[]>([]);
const selectedFolderId = ref<number>();
const uploadTarget = computed(() =>
  selectedFolderId.value === undefined ? undefined : { folderId: selectedFolderId.value }
);
const { sendBroadcast } = useGlobalBroadcast({ watchTypes: [] });
const { tasks, startUpload, cancelUpload, retryUpload, clearFinishedTasks } = useChunkUpload({
  target: uploadTarget,
  onProgress: task => {
    sendBroadcast(BroadcastType.Upload, {
      businessSource: 'file-upload',
      sourceType: 'platform',
      sourceId: 'platform',
      payload: {
        taskId: task.id,
        fileName: task.file.name,
        status: task.status,
        progress: task.progress,
      },
    });
  },
});

const loadFolders = async () => {
  try {
    const result = await getFileFolderList();
    folders.value = result.data;
    selectedFolderId.value ??= folders.value[0]?.id;
  } catch (error) {
    logger.error(error);
  }
};

watch(
  () => props.modelValue,
  visible => {
    if (visible) void loadFolders();
  },
  { immediate: true }
);

const activeTasks = computed(() => tasks.value.filter(task => isActiveTask(task)));

const handleModelValueUpdate = (value: boolean) => {
  emits('update:modelValue', value);
};

const handleBeforeHide = (next: (close?: boolean) => void) => {
  if (!activeTasks.value.length) {
    next();
    return;
  }
  void ElMessageBox.confirm(t('file_upload.close_confirm'), t('file_upload.title'), {
    type: 'warning',
    confirmButtonText: t('file_upload.cancel'),
    cancelButtonText: t('global.cancel_btn'),
  })
    .then(() => {
      activeTasks.value.forEach(task => void cancelUpload(task.id));
      next();
    })
    .catch(error => {
      if (error !== 'cancel') logger.error(error);
    });
};

const openFilePicker = () => fileInputRef.value?.click();

const handleFileChange = (event: Event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.files) return;
  const selectedFiles = Array.from(input.files);
  input.value = '';
  selectedFiles.forEach((file, index) => {
    const fileItem: FileItem = {
      name: file.name,
      uid: Date.now() + index,
      size: file.size,
      raw: file,
    };
    void startUpload(fileItem);
  });
};

const isActiveTask = (task: ChunkUploadTask) =>
  ['hashing', 'uploading', 'completing', 'binding'].includes(task.status);

const getStatusText = (status: ChunkUploadStatus) => t(`file_upload.${status}`);

const getProgressStatus = (task: ChunkUploadTask) => {
  if (task.status === 'success') return 'success';
  if (task.status === 'error') return 'exception';
  return undefined;
};

const formatFileSize = (size: number) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  if (size < 1024 * 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`;
  return `${(size / 1024 / 1024 / 1024).toFixed(1)} GB`;
};
</script>

<style lang="scss" scoped>
.file-upload-dialog {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: var(--plt-padding-m);

  &__toolbar {
    display: flex;
    gap: var(--plt-padding-s);
  }

  &__input {
    display: none;
  }

  &__folder {
    width: 220px;
  }

  &__list {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }

  &__empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--plt-color-text-secondary);
  }

  &__task {
    padding: var(--plt-padding-s) 0;
    border-bottom: 1px solid var(--plt-color-border-light);
  }

  &__task-header,
  &__task-body {
    display: flex;
    align-items: center;
    gap: var(--plt-padding-s);
  }

  &__task-header {
    margin-bottom: var(--plt-padding-xs);
  }

  &__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__size,
  &__status {
    flex-shrink: 0;
    color: var(--plt-color-text-secondary);
  }

  :deep(.el-progress) {
    flex: 1;
  }

  &__error {
    margin-top: var(--plt-padding-xs);
    color: var(--plt-color-danger);
    font-size: var(--plt-font-size-xxs);
  }
}
</style>
