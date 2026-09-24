<template>
  <div class="plt-container">
    <div class="plt-header">
      <plt-action-button-area :actionButtonList="actionButtonList"> </plt-action-button-area>
    </div>
    <div class="plt-main" ref="pltMainRef">
      <plt-grid ref="pltGridRef" v-bind="pltGridOption" @select-row="handleSelectChange">
        <template #fullName="{ row }">
          <span class="file-name">
            <plt-icon :svg="getFileSvgIcon(row.fileType)"></plt-icon>
            {{ `${row.fileName}.${row.fileType}` }}
          </span>
        </template>
        <template #fileSize="{ row }">
          {{ formatFileSize(row.fileSize) }}
        </template>
      </plt-grid>
    </div>
    <plt-pagination
      v-model:current-page="pagination.page"
      v-model:page-size="pagination.pageSize"
      :page-sizes="pagination.pageSizes"
      :total="pagination.total"
      @page-change="handlePageChange"
    ></plt-pagination>
  </div>

  <!-- 多文件上传 对话框 -->
  <multiple-upload
    v-if="multipleUploadDialogInfo.show"
    v-model="multipleUploadDialogInfo.show"
    :folder="multipleUploadDialogInfo.folder"
    @callback="handleMultipleUploadDialogClose"
  ></multiple-upload>
</template>
<script lang="ts" setup>
import MultipleUpload from '@admin-web/views/file-management/components/file-table/components/multiple-upload/multiple-upload.vue';

import type { FileTableProps } from '@admin-web/views/file-management/components/file-table/file-table.type';

import { getFileSvgIcon } from '@admin-web/utils/icon/file-icon';
import { fileTable } from '@admin-web/views/file-management/components/file-table/file-table';
import { formatFileSize } from '@io-platform/core-common';

const props = withDefaults(defineProps<FileTableProps>(), {});
const emits = defineEmits(['select-row']);

const {
  pltMainRef,
  pltGridRef,
  pagination,
  selectedList,
  pltGridOption,
  handleSelectChange,
  handlePageChange,

  actionButtonList,
  multipleUploadDialogInfo,
  handleMultipleUploadDialogClose,
} = fileTable({ props, emits });
</script>

<style lang="scss" scoped>
.file-name {
  display: flex;
  align-items: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
