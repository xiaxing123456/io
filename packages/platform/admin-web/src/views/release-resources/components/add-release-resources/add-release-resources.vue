<template>
  <div class="plt-container">
    <el-card>
      <template #header>
        <span>{{ title }}</span>
      </template>
      <div class="plt-main">
        <el-form ref="formRef" :model="formData" :rules="rules" label-position="top">
          <el-form-item :label="t('release_resources.field_name')" prop="name">
            <el-input v-model="formData.name" :disabled="isFirstRelease"></el-input>
          </el-form-item>
          <el-form-item :label="t('release_resources.field_category')" prop="categoryCode">
            <el-cascader
              v-model="formData.categoryCode"
              :options="categoryOptions"
              :show-all-levels="false"
              :props="{ emitPath: false }"
              :disabled="isFirstRelease"
            ></el-cascader>
          </el-form-item>
          <el-form-item
            :label="t('release_resources.field_supported_platforms')"
            prop="supportedPlatforms"
          >
            <el-checkbox-group v-model="formData.supportedPlatforms">
              <el-checkbox
                :label="t('release_resources.platform_html5')"
                value="HTML5"
                name="type"
              />
            </el-checkbox-group>
          </el-form-item>
          <el-form-item :label="t('release_resources.field_price')">
            <el-input v-model="formData.sellingPrice" type="number"></el-input>
          </el-form-item>
          <el-form-item :label="t('release_resources.field_icon')" prop="iconSha256">
            <plt-image-cropper
              v-model="iconPreviewUrl"
              :imgTypes="['image/jpeg', 'image/png']"
              :aspectRatio="4 / 3"
              :size="150"
              @crop="callbackIconUpload"
            ></plt-image-cropper>
            <ul class="icon-file-tips">
              <li>{{ t('release_resources.icon_tip') }}</li>
            </ul>
          </el-form-item>
          <el-form-item :label="t('release_resources.field_screenshots')" prop="screenshotSha256s">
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
                <plt-icon
                  icon="el-icon-plus"
                  class="image-cropper__upload-icon"
                  size="30"
                ></plt-icon>
                <span>{{ t('release_resources.select_image') }}</span>
              </div>
            </el-upload>
            <ul class="icon-file-tips">
              <li>{{ t('release_resources.screenshot_limit_tip') }}</li>
              <li>{{ t('release_resources.screenshot_size_tip') }}</li>
              <li>{{ t('release_resources.icon_tip') }}</li>
            </ul>
          </el-form-item>
          <el-form-item :label="t('release_resources.field_video_preview_url')">
            <el-input v-model="formData.videoPreviewUrl"></el-input>
          </el-form-item>
          <el-form-item :label="t('release_resources.field_description')" prop="description">
            <plt-markdown-editor
              v-model="formData.description"
              :upload-image="uploadImage"
              @blur="validateDescription"
            />
          </el-form-item>
          <el-form-item
            :label="t('release_resources.field_resource_pack')"
            prop="resourcePackSha256"
          >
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
              <el-button>{{ t('release_resources.upload') }}</el-button>
              <template #tip>
                <div class="el-upload__tip">{{ t('release_resources.resource_pack_tip') }}</div>
              </template>
            </el-upload>
          </el-form-item>
          <el-form-item :label="t('release_resources.field_version')" prop="versionNo">
            <el-input v-model="formData.versionNo"></el-input>
          </el-form-item>
          <el-form-item :label="t('release_resources.field_release_note')">
            <el-input v-model="formData.releaseNote" type="textarea"></el-input>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <div class="card-footer">
          <el-button type="primary" :loading="saveLoading" @click="triggerSave"> 确定 </el-button>
        </div>
      </template>
    </el-card>
  </div>
</template>
<script lang="ts" setup>
import { t } from '@admin-web/i18n';
import { addReleaseResources } from '@admin-web/views/release-resources/components/add-release-resources/add-release-resources';
import { categoryOptions } from '@admin-web/views/release-resources/composables/common';

const emits = defineEmits<{
  (event: 'callback', isRefresh: boolean): void;
}>();

const {
  isFirstRelease,
  title,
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
} = addReleaseResources();
</script>

<style lang="scss" scoped>
.plt-container {
  .plt-header {
    flex-direction: column;
  }

  .plt-main {
    overflow: auto;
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

.card-footer {
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
