<template>
  <plt-dialog
    :model-value="modelValue"
    :title="t('file_upload.title')"
    width="760"
    height="560"
    :lock-view="false"
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div class="plt-dialog-container">
      <el-tabs v-model="activeName" @tab-change="handleChangeTab">
        <el-tab-pane v-for="item in activeList" :key="item.id" :label="item.label" :name="item.id">
        </el-tab-pane>
      </el-tabs>

      <div class="plt-header">
        <!-- 取消全部 上传 -->
        <el-button
          v-if="activeName === FileUploadTabsName.Uploading"
          class="text-button"
          @click="triggerCancelAllUpload"
        >
          <plt-icon icon="icon-plt-qingkong_Light" color="#fc0606"></plt-icon>
          {{ t('file_upload.cancel_all') }}
        </el-button>
        <!-- 全部清空 -->
        <el-button
          v-if="[FileUploadTabsName.Completed, FileUploadTabsName.Failed].includes(activeName)"
          class="text-button"
          @click="triggerClearTasks"
        >
          <plt-icon icon="icon-plt-qingkong_Light" color="#fc0606"></plt-icon>
          {{ t('file_upload.clear_all') }}
        </el-button>
      </div>
      <div class="plt-main">
        <plt-grid v-bind="pltGridOption">
          <template #fullName="{ row }">
            <span class="file-name" :title="row.file.name">
              <plt-icon :svg="getFileSvgIcon(getFileType(row.file.name))"></plt-icon>
              {{ row.file.name }}
            </span>
          </template>
          <template #fileSize="{ row }">
            {{ formatFileSize(row.file.size) }}
          </template>
          <template #progress="{ row }">
            <el-progress
              :percentage="row.progress"
              :status="getProgressStatus(row)"
              :stroke-width="8"
            ></el-progress>
          </template>
          <template #operation="{ row }">
            <!-- 恢复上传 -->
            <!-- 取消上传 -->
            <el-button
              v-if="activeName === FileUploadTabsName.Uploading"
              class="icon-button"
              @click="triggerCancelUpload(row)"
            >
              <plt-icon icon="icon-plt-danchuang-guanbi_Light"></plt-icon>
            </el-button>
            <!-- 删除 -->
            <el-button
              v-if="[FileUploadTabsName.Completed, FileUploadTabsName.Failed].includes(activeName)"
              class="icon-button"
              @click="triggerCancelUpload(row)"
            >
              <plt-icon icon="icon-plt-delete" color="#fc0606"></plt-icon>
            </el-button>
          </template>
        </plt-grid>
      </div>
    </div>
  </plt-dialog>
</template>

<script lang="ts" setup>
import type { FileUploadDialogEmits, FileUploadDialogProps } from './file-upload-dialog.type';

import { t } from '@admin-web/i18n';
import { getFileSvgIcon } from '@admin-web/utils/icon/file-icon';
import { getFileType } from '@io-platform/core-common';
import { fileUploadDialog } from './file-upload-dialog';
import { FileUploadTabsName } from './file-upload-dialog.type';

defineProps<FileUploadDialogProps>();
const emits = defineEmits<FileUploadDialogEmits>();

const {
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
} = fileUploadDialog();

const handleClose = () => {
  emits('update:modelValue', false);
};
</script>

<style lang="scss" scoped>
.plt-dialog-container {
  .el-tabs {
    .el-tabs__content {
      flex: 0;
    }
  }

  .file-name {
    display: flex;
    align-items: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :deep(.el-progress) {
    width: 100%;
  }
}
</style>
