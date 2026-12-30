import type {
  PltImageCropperResult,
  PltMarkdownEditorImageUploader,
} from '@io-platform/core-ui/src';
import type {
  FormInstance,
  UploadInstance,
  UploadProps,
  UploadRawFile,
  UploadUserFile,
} from 'element-plus';
import type { Reactive, Ref } from 'vue';

import type {
  ResourceFormData,
  ResourceFormUploadParams,
} from '@admin-web/views/release-resources/components/add-release-resources/add-release-resources.type';

import { generateImageFileUrl } from '@admin-web/apis/file';
import { t } from '@admin-web/i18n';
import { uploadTaskStore } from '@admin-web/stores/modules/upload-task';
import { fileFormatting } from '@admin-web/views/release-resources/composables/common';
import { ElMessage, genFileId } from 'element-plus';
import { ref, shallowRef } from 'vue';

interface ScreenshotUploadFile extends UploadUserFile {
  sha256?: string;
}

interface UseResourceUploadOptions {
  formData: Reactive<ResourceFormData>;
  formRef: Ref<FormInstance | undefined>;
}

export const useResourceUpload = ({ formData, formRef }: UseResourceUploadOptions) => {
  const uploadTask = uploadTaskStore();
  const screenshotFileList = shallowRef<ScreenshotUploadFile[]>([]);
  const screenshotSha256ByUid = new Map<number, string>();
  const resourcePackFileList = shallowRef<UploadUserFile[]>([]);
  const iconFile = ref<File>();
  const resourcePack = ref<File>();
  const iconPreviewUrl = ref('');

  const validateFormField = (field: string) => {
    void formRef.value?.validateField(field, () => undefined);
  };

  const initUploadState = (initialData: {
    iconSha256: string;
    screenshotSha256s: string[];
    resourcePackSha256: string;
  }) => {
    const { iconSha256, screenshotSha256s, resourcePackSha256 } = initialData;

    iconPreviewUrl.value = iconSha256 ? generateImageFileUrl(iconSha256) : '';

    screenshotSha256ByUid.clear();
    screenshotFileList.value = screenshotSha256s.map((sha256, index) => {
      const uid = index + 1;
      screenshotSha256ByUid.set(uid, sha256);
      return {
        name: sha256,
        url: generateImageFileUrl(sha256),
        uid,
        sha256,
      };
    });

    resourcePackFileList.value = resourcePackSha256 ? [{ name: resourcePackSha256, uid: 1 }] : [];
    iconFile.value = undefined;
    resourcePack.value = undefined;
  };

  /** 上传图标回调 */
  const callbackIconUpload = (res: PltImageCropperResult) => {
    iconFile.value = res.file;
    validateFormField('iconSha256');
  };

  /** 同步截图文件 */
  const handleScreenshotChange: UploadProps['onChange'] = (_uploadFile, uploadFiles) => {
    screenshotFileList.value = uploadFiles.map(uploadFile => {
      const sha256 = screenshotSha256ByUid.get(uploadFile.uid);
      return sha256 ? { ...uploadFile, sha256 } : { ...uploadFile };
    });
    formData.screenshotSha256s = screenshotFileList.value.map(uploadFile => {
      return uploadFile.sha256 || uploadFile.name;
    });
    validateFormField('screenshotSha256s');
  };

  /** 截图数量超限提示 */
  const handleScreenshotExceed: UploadProps['onExceed'] = () => {
    ElMessage.warning(t('release_resources.screenshot_maximum'));
  };

  const uploadImage: PltMarkdownEditorImageUploader = async file => {
    const data = await uploadTask.startUpload(fileFormatting(file));

    return {
      url: generateImageFileUrl(data.sha256),
      alt: file.name,
    };
  };

  const handleResourcePackChange: UploadProps['onChange'] = (uploadFile, uploadFiles) => {
    resourcePackFileList.value = uploadFiles;
    resourcePack.value = uploadFile.raw;
    if (uploadFile.raw) formData.resourcePackSha256 = '';
    validateFormField('resourcePackSha256');
  };

  const handleResourcePackRemove: UploadProps['onRemove'] = () => {
    resourcePackFileList.value = [];
    resourcePack.value = undefined;
    formData.resourcePackSha256 = '';
    validateFormField('resourcePackSha256');
  };

  const handleExceed = (uploadRef: Ref<UploadInstance | undefined>): UploadProps['onExceed'] => {
    return files => {
      const file = files[0];
      if (!file || !uploadRef.value) return;
      uploadRef.value.clearFiles();
      const rawFile: UploadRawFile = Object.assign(file, { uid: genFileId() });
      uploadRef.value.handleStart(rawFile);
    };
  };

  const uploadResourceFiles = async (params: ResourceFormUploadParams) => {
    // 1. 提交icon图片
    if (iconFile.value) {
      const iconFileResult = await uploadTask.startUpload(fileFormatting(iconFile.value));
      params.iconSha256 = iconFileResult.sha256;
    }

    // 2. 提交截图图片
    params.screenshotSha256s = [];
    for (const screenshot of screenshotFileList.value) {
      if (screenshot.sha256) {
        params.screenshotSha256s.push(screenshot.sha256);
        continue;
      }
      if (!screenshot.raw) {
        throw new Error(t('release_resources.missing_screenshot_file'));
      }
      const screenshotResult = await uploadTask.startUpload(fileFormatting(screenshot.raw));
      params.screenshotSha256s.push(screenshotResult.sha256);
    }

    // 3. 提交资源包
    if (resourcePack.value) {
      const resourcePackResult = await uploadTask.startUpload(fileFormatting(resourcePack.value));
      params.resourcePackSha256 = resourcePackResult.sha256;
    }
  };

  return {
    iconFile,
    iconPreviewUrl,
    resourcePackFileList,
    resourcePack,
    screenshotFileList,
    initUploadState,
    callbackIconUpload,
    handleScreenshotChange,
    handleScreenshotExceed,
    uploadImage,
    handleResourcePackChange,
    handleResourcePackRemove,
    handleExceed,
    uploadResourceFiles,
  };
};
