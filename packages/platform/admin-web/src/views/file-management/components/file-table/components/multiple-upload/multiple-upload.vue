<template>
  <plt-dialog
    :model-value="modelValue"
    title="文件上传"
    width="60%"
    :before-hide-method="handleClose"
    @show="showDialog"
  >
    <div class="plt-dialog-container">
      <div class="plt-header">
        <!-- 上传文件 -->
        <el-upload
          action=""
          class="model-upload-dialog__upload"
          :multiple="true"
          :show-file-list="false"
          :auto-upload="false"
          :on-change="handleFileChange"
        >
          <el-button class="text-button" type="default">
            <plt-icon class="icon-plt-icon-upload" color="#409eff" />
            {{ $t('pimc-pcm.modelUpload.uploadFile') }}
          </el-button>
        </el-upload>
        <plt-action-button-area :actionButtonList="actionButtonList"> </plt-action-button-area>
      </div>
      <div class="plt-main">
        <plt-grid ref="pltGridRef" v-bind="pltGridOption"></plt-grid>
      </div>
    </div>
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

const { pltGridRef, pltGridOption, handleClose, handleFileChange, actionButtonList } =
  multipleUpload({
    props,
    emits,
  });

const showDialog = () => {};
</script>

<style lang="scss" scoped></style>
