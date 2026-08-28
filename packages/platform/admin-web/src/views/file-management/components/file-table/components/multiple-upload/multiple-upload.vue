<template>
  <plt-dialog
    :model-value="modelValue"
    title="文件上传"
    width="60%"
    :before-hide-method="handleClose"
  >
    <div class="plt-dialog-container">
      <div class="plt-header">
        <!-- 上传文件 -->
        <el-upload
          ref="uploadRef"
          action=""
          class="model-upload-dialog__upload"
          :multiple="true"
          :show-file-list="false"
          :auto-upload="false"
          :on-change="handleFileChange"
        ></el-upload>
        <plt-action-button-area :actionButtonList="actionButtonList"> </plt-action-button-area>
      </div>
      <div class="plt-main">
        <plt-grid ref="pltGridRef" v-bind="pltGridOption"></plt-grid>
      </div>
    </div>
    <template #footer>
      <span class="dialog-footer flex-center">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleSave">确定</el-button>
      </span>
    </template>
  </plt-dialog>
</template>
<script lang="ts" setup>
import type {
  MultipleUploadEmits,
  MultipleUploadProps,
} from '@admin-web/views/file-management/components/file-table/components/multiple-upload/multiple-upload.type';

import { multipleUpload } from '@admin-web/views/file-management/components/file-table/components/multiple-upload/multiple-upload';

const props = withDefaults(defineProps<MultipleUploadProps>(), {
  modelValue: false,
});

const emits = defineEmits<MultipleUploadEmits>();

const {
  uploadRef,
  pltGridRef,
  pltGridOption,
  handleClose,
  handleSave,
  handleFileChange,
  actionButtonList,
} = multipleUpload({ props, emits });
</script>

<style lang="scss" scoped></style>
