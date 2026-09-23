<template>
  <el-form ref="formRef" :model="formData" label-position="top" :rules="rules">
    <el-form-item label="支持平台" prop="supportedPlatforms">
      <el-checkbox-group v-model="formData.supportedPlatforms">
        <el-checkbox label="HTML5" value="HTML5" name="type" />
      </el-checkbox-group>
    </el-form-item>
    <el-form-item label="售价">
      <el-input v-model="formData.sellingPrice" type="number"></el-input>
    </el-form-item>
    <el-form-item label="图标" prop="iconFile">
      <plt-image-cropper
        :imgTypes="['image/jpeg', 'image/png']"
        :aspectRatio="4 / 3"
        :size="150"
        @crop="callbackIconUpload"
      ></plt-image-cropper>
      <ul class="icon-file-tips">
        <li>支持 jpg 或 png 格式，且单张不超过 2048KB</li>
      </ul>
    </el-form-item>
    <el-form-item label="截图" prop="screenshots">
      <el-upload
        v-model:file-list="screenshotFileList"
        :class="{ 'is-limit-reached': screenshotFileList.length >= 5 }"
        list-type="picture-card"
        accept="image/jpeg,image/png"
        :auto-upload="false"
        :limit="5"
        :on-change="handleScreenshotChange"
        :on-remove="handleScreenshotChange"
        :on-exceed="handleScreenshotExceed"
      >
        <div class="image-cropper__placeholder">
          <plt-icon icon="el-icon-plus" class="image-cropper__upload-icon" size="30"></plt-icon>
          <span>选择图片</span>
        </div>
      </el-upload>
      <ul class="icon-file-tips">
        <li>最多 5 张截图</li>
        <li>
          尺寸高与宽最小 500px ，最大 2048px （推荐1200 * 900px, 美观起见，比例建议尽量 4:3 ）
        </li>
        <li>支持 jpg 或 png 格式，且单张不超过 2048KB</li>
      </ul>
    </el-form-item>
    <el-form-item label="视频预览地址">
      <el-input v-model="formData.videoPreviewUrl"></el-input>
    </el-form-item>
    <el-form-item label="资源描述" prop="description">
      <plt-markdown-editor
        v-model="formData.description"
        :upload-image="uploadImage"
        @upload-image="handleUploadTriggered"
        @blur="validateDescription"
      />
    </el-form-item>
  </el-form>
</template>
<script lang="ts" setup>
import type {
  PltImageCropperResult,
  PltMarkdownEditorImageUploader,
} from '@io-platform/core-ui/src';
import type { FormInstance, FormRules, UploadProps, UploadUserFile } from 'element-plus';

import { generateImageFileUrl } from '@admin-web/apis/file';
import { uploadTaskStore } from '@admin-web/stores/modules/upload-task';
import { ElMessage } from 'element-plus';
import { reactive, ref, shallowRef } from 'vue';

const uploadTask = uploadTaskStore();

const formRef = ref<FormInstance>();
const screenshotFileList = shallowRef<UploadUserFile[]>([]);
const formData = reactive<{
  supportedPlatforms: string[];
  sellingPrice: number;
  iconFile: File | null;
  screenshots: File[];
  videoPreviewUrl: string;
  description: string;
}>({
  supportedPlatforms: [],
  sellingPrice: 0,
  iconFile: null,
  screenshots: [], // 最多五张
  videoPreviewUrl: '',
  description: '',
});

const rules: FormRules = {
  supportedPlatforms: [
    {
      required: true,
      type: 'array',
      min: 1,
      message: '请选择支持平台',
      trigger: 'change',
    },
  ],
  iconFile: [{ required: true, type: 'any', message: '请上传图标', trigger: 'change' }],
  screenshots: [
    {
      required: true,
      type: 'array',
      min: 1,
      message: '请至少上传一张截图',
      trigger: 'change',
    },
  ],
  description: [
    {
      required: true,
      whitespace: true,
      message: '请输入资源描述',
      trigger: ['blur', 'change'],
    },
  ],
};

const validateFormField = (field: string) => {
  void formRef.value?.validateField(field, () => undefined);
};

const validateDescription = () => {
  validateFormField('description');
};

/** 上传图标回调 */
const callbackIconUpload = (res: PltImageCropperResult) => {
  formData.iconFile = res.file;
  validateFormField('iconFile');
};

/** 同步截图文件 */
const handleScreenshotChange: UploadProps['onChange'] = (_uploadFile, uploadFiles) => {
  formData.screenshots = uploadFiles.flatMap(item => (item.raw ? [item.raw] : []));
  validateFormField('screenshots');
};

/** 截图数量超限提示 */
const handleScreenshotExceed: UploadProps['onExceed'] = () => {
  ElMessage.warning('截图最多上传 5 张');
};

/** 提交 */
const onSubmit = async () => {
  if (!formRef.value) return;
  await formRef.value.validate();

  return { ...formData };
};

const uploadImage: PltMarkdownEditorImageUploader = async file => {
  const data = await uploadTask.startUpload({
    name: file.name,
    uid: 0,
    size: file.size,
    raw: file,
  });

  return {
    url: generateImageFileUrl(data.sha256),
    alt: file.name,
  };
};

const handleUploadTriggered = (file: File) => {
  // 可用于记录上传通知或同步业务状态
  void file;
};

defineExpose({
  onSubmit,
});
</script>

<style lang="scss" scoped>
.plt-container {
  overflow: auto;
  .el-input {
    width: 400px;
  }

  :deep(.is-limit-reached .el-upload--picture-card) {
    display: none;
  }

  .image-cropper__placeholder {
    display: flex;
    width: 100%;
    height: 100%;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--plt-margin-s);
    color: var(--plt-color-text-secondary);
    background-color: var(--plt-color-bg-container);
    transition:
      color 0.2s,
      background-color 0.2s;
  }

  .image-cropper__uploader:hover &__placeholder {
    color: var(--plt-color-primary);
    background-color: var(--plt-color-hover);
  }

  .image-cropper__upload-icon {
    font-size: 30px;
  }

  .icon-file-tips {
    list-style: disc;
    padding-left: 1.5em;
    margin-left: var(--plt-margin-xl);
    color: var(--plt-color-text-secondary);
    li {
      display: list-item;
      list-style: disc outside;
    }
  }
}
</style>
