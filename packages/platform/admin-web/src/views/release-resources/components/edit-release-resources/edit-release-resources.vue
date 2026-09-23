<template>
  <div class="plt-container">
    <el-card>
      <template #header>
        <span>修改资源信息</span>
      </template>
      <el-form ref="formRef" :model="formData" :rules="rules" label-position="top">
        <el-form-item label="名称" prop="name">
          <el-input
            v-model="formData.name"
            :disabled="props.type === DialogTypeEnum.Add"
          ></el-input>
        </el-form-item>
        <el-form-item label="类别" prop="categoryCode">
          <el-cascader
            v-model="formData.categoryCode"
            :options="categoryOptions"
            :show-all-levels="false"
            :props="{ emitPath: false }"
          ></el-cascader>
        </el-form-item>
        <el-form-item label="支持平台" prop="supportedPlatforms">
          <el-checkbox-group v-model="formData.supportedPlatforms">
            <el-checkbox label="HTML5" value="HTML5" name="type" />
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="售价">
          <el-input v-model="formData.sellingPrice" type="number"></el-input>
        </el-form-item>
        <el-form-item label="图标" prop="iconSha256">
          <plt-image-cropper
            v-model="iconPreviewUrl"
            :imgTypes="['image/jpeg', 'image/png']"
            :aspectRatio="4 / 3"
            :size="150"
            @crop="callbackIconUpload"
          ></plt-image-cropper>
          <ul class="icon-file-tips">
            <li>支持 jpg 或 png 格式，且单张不超过 2048KB</li>
          </ul>
        </el-form-item>
        <el-form-item label="截图" prop="screenshotSha256s">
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
            @blur="validateDescription"
          />
        </el-form-item>
        <el-form-item label="资源包" prop="resourcePackSha256">
          <el-upload
            ref="uploadRef"
            v-model:file-list="resourcePackFileList"
            accept=".zip"
            :limit="1"
            :auto-upload="false"
            :on-change="handleResourcePackChange"
            :on-remove="handleResourcePackRemove"
            :on-exceed="handleExceed"
          >
            <el-button>上传</el-button>
            <template #tip>
              <div class="el-upload__tip">zip 文件不能超过100mb</div>
            </template>
          </el-upload>
        </el-form-item>
        <el-form-item label="版本号" prop="versionNo">
          <el-input v-model="formData.versionNo"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="card-footer">
          <el-button :loading="saveLoading" @click="triggerClose">返回</el-button>
          <el-button :loading="saveLoading" @click="triggerSave">
            {{ props.type === DialogTypeEnum.Edit ? '保存' : '发布新版本' }}
          </el-button>
        </div>
      </template>
    </el-card>
  </div>
</template>
<script lang="ts" setup>
import type { EditReleaseResourcesProps } from '@admin-web/views/release-resources/components/edit-release-resources/edit-release-resources.type';

import { DialogTypeEnum } from '@admin-web/enums/global.enum';
import { editReleaseResources } from '@admin-web/views/release-resources/components/edit-release-resources/edit-release-resources';
import { categoryOptions } from '@admin-web/views/release-resources/composables/common';

const props = withDefaults(defineProps<EditReleaseResourcesProps>(), {});
const emits = defineEmits(['callback']);

const {
  formRef,
  uploadRef,
  formData,
  rules,
  iconPreviewUrl,
  screenshotFileList,
  resourcePackFileList,
  callbackIconUpload,
  handleScreenshotChange,
  handleScreenshotExceed,
  uploadImage,
  validateDescription,
  handleResourcePackChange,
  handleResourcePackRemove,
  handleExceed,
  saveLoading,
  triggerSave,
  triggerClose,
} = editReleaseResources({ props, emits });
</script>

<style lang="scss" scoped>
.plt-container {
  .plt-header {
    flex-direction: column;
  }
}
.card-footer {
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
