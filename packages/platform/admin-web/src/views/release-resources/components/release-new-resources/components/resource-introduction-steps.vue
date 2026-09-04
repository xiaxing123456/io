<template>
  <el-form ref="formRef" :model="formData" label-position="top">
    <el-form-item label="支持平台">
      <el-checkbox-group v-model="formData.supportedPlatforms">
        <el-checkbox label="HTML5" value="HTML5" />
      </el-checkbox-group>
    </el-form-item>
    <el-form-item label="售价">
      <el-input v-model="formData.sellingPrice" type="number"></el-input>
    </el-form-item>
    <el-form-item label="图标">
      <plt-image-cropper :size="150" @crop="callbackIconUpload"></plt-image-cropper>
    </el-form-item>
    <el-form-item label="截图">
      <el-upload
        v-model:file-list="screenshotFileList"
        :class="{ 'is-limit-reached': screenshotFileList.length >= 5 }"
        list-type="picture-card"
        accept="image/*"
        :auto-upload="false"
        :limit="5"
        :on-change="handleScreenshotChange"
        :on-remove="handleScreenshotChange"
        :on-exceed="handleScreenshotExceed"
      />
    </el-form-item>
    <el-form-item label="视频预览地址">
      <el-input v-model="formData.videoPreviewUrl"></el-input>
    </el-form-item>
    <el-form-item label="资源描述">
      <plt-markdown-editor v-model="formData.description" />
    </el-form-item>
  </el-form>
</template>
<script lang="ts" setup>
import type { PltImageCropperResult } from '@io-platform/core-ui/src';
import type { UploadProps, UploadUserFile } from 'element-plus';

import { ElMessage } from 'element-plus';
import { reactive, ref, shallowRef } from 'vue';

const formRef = ref();
const screenshotFileList = shallowRef<UploadUserFile[]>([]);
const formData = reactive({
  supportedPlatforms: [],
  sellingPrice: 0,
  iconFile: null as unknown as File,
  screenshots: [] as File[], // 最多五张
  videoPreviewUrl: '',
  description: '',
});

/** 上传图标回调 */
const callbackIconUpload = (res: PltImageCropperResult) => {
  formData.iconFile = res.file;
};

/** 同步截图文件 */
const handleScreenshotChange: UploadProps['onChange'] = (_uploadFile, uploadFiles) => {
  formData.screenshots = uploadFiles.flatMap(item => (item.raw ? [item.raw] : []));
};

/** 截图数量超限提示 */
const handleScreenshotExceed: UploadProps['onExceed'] = () => {
  ElMessage.warning('截图最多上传 5 张');
};

/** 提交 */
const onSubmit = async () => {
  await formRef.value.validate();

  return { ...formData };
};

defineExpose({
  onSubmit,
});
</script>

<style lang="scss" scoped>
.plt-container {
  overflow: auto;
  .el-input {
    width: 300px;
  }

  :deep(.is-limit-reached .el-upload--picture-card) {
    display: none;
  }
}
</style>
