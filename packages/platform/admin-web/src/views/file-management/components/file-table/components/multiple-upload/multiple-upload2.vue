<!-- <template>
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
    <div class="multiple-upload">
      <div class="multiple-upload__toolbar">
        <input
          ref="fileInputRef"
          class="multiple-upload__input"
          type="file"
          multiple
          @change="handleFileChange"
        />
        <el-button type="primary" @click="openFilePicker">
          {{ t('file_upload.select_files') }}
        </el-button>
        <el-button @click="clearFinishedTasks">
          {{ t('file_upload.clear_finished') }}
        </el-button>
      </div>

      <div class="multiple-upload__list">
        <div v-if="!tasks.length" class="multiple-upload__empty">
          {{ t('file_upload.select_file_required') }}
        </div>
        <div v-for="task in tasks" :key="task.id" class="multiple-upload__task">
          <div class="multiple-upload__task-header">
            <span class="multiple-upload__name" :title="task.file.name">{{ task.file.name }}</span>
            <span class="multiple-upload__size">{{ formatFileSize(task.file.size) }}</span>
          </div>
          <div class="multiple-upload__task-body">
            <el-progress :percentage="task.progress" :status="getProgressStatus(task)" />
            <span class="multiple-upload__status">{{ getStatusText(task.status) }}</span>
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
          <div v-if="task.errorMessage" class="multiple-upload__error">{{ task.errorMessage }}</div>
        </div>
      </div>
    </div>
  </plt-dialog>
</template>

<script lang="ts" setup>
import type {
  MultipleUploadEmits,
  MultipleUploadProps,
} from '@admin-web/views/file-management/components/file-table/components/multiple-upload/multiple-upload.type';
import type {
  ChunkUploadStatus,
  ChunkUploadTask,
} from '@admin-web/composables/use-chunk-upload/use-chunk-upload';

import { multipleUpload } from '@admin-web/views/file-management/components/file-table/components/multiple-upload/multiple-upload';
import { t } from '@admin-web/i18n';
import { ElMessageBox } from 'element-plus';

const props = withDefaults(defineProps<MultipleUploadProps>(), {
  modelValue: false,
});
const emits = defineEmits<MultipleUploadEmits>();
const {
  fileInputRef,
  tasks,
  openFilePicker,
  handleFileChange,
  isActiveTask,
  cancelUpload,
  retryUpload,
  clearFinishedTasks,
} = multipleUpload({ props, emits });

const handleModelValueUpdate = (value: boolean) => emits('update:modelValue', value);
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
const handleBeforeHide = (next: (close?: boolean) => void) => {
  if (!tasks.value.some(task => isActiveTask(task))) {
    next();
    return;
  }
  void ElMessageBox.confirm(t('file_upload.close_confirm'), t('file_upload.title'), {
    type: 'warning',
    confirmButtonText: t('file_upload.cancel'),
    cancelButtonText: t('global.cancel_btn'),
  })
    .then(() => {
      tasks.value.filter(task => isActiveTask(task)).forEach(task => void cancelUpload(task.id));
      next();
    })
    .catch(error => {
      if (error !== 'cancel') logger.error(error);
    });
};
</script>

<style lang="scss" scoped>
.multiple-upload {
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
</style> -->
