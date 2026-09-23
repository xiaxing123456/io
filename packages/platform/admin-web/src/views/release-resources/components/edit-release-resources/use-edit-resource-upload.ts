import type { UpdateResourceDraftDto } from '@admin-web/apis/release-resources/index.type';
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

import { generateImageFileUrl } from '@admin-web/apis/file';
import { uploadTaskStore } from '@admin-web/stores/modules/upload-task';
import { ElMessage, genFileId } from 'element-plus';
import { ref, shallowRef } from 'vue';
import { fileFormatting } from '../../composables/common';

interface ScreenshotUploadFile extends UploadUserFile {
  sha256?: string;
}

interface UseEditResourceUploadOptions {
  formData: Reactive<UpdateResourceDraftDto>;
  formRef: Ref<FormInstance | undefined>;
  initialData: UpdateResourceDraftDto;
}

export const useEditResourceUpload = ({
  formData,
  formRef,
  initialData,
}: UseEditResourceUploadOptions) => {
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

  const initUploadState = () => {
    formData.iconSha256 = initialData.iconSha256;
    iconPreviewUrl.value = generateImageFileUrl(initialData.iconSha256);
    formData.screenshotSha256s = [...initialData.screenshotSha256s];
    screenshotSha256ByUid.clear();
    screenshotFileList.value = initialData.screenshotSha256s.map((sha256, index) => {
      const uid = index + 1;
      screenshotSha256ByUid.set(uid, sha256);
      return {
        name: sha256,
        url: generateImageFileUrl(sha256),
        uid,
        sha256,
      };
    });
    formData.resourcePackSha256 = initialData.resourcePackSha256;
    resourcePackFileList.value = initialData.resourcePackSha256
      ? [{ name: initialData.resourcePackSha256, uid: 1 }]
      : [];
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
    ElMessage.warning('截图最多上传 5 张');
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

  const handleResourcePackChange: UploadProps['onChange'] = (uploadFile, uploadFiles) => {
    resourcePackFileList.value = uploadFiles;
    resourcePack.value = uploadFile.raw;
    if (uploadFile.raw) formData.resourcePackSha256 = '';
    validateFormField('resourcePackSha256');
  };

  const handleResourcePackRemove: UploadProps['onRemove'] = () => {
    resourcePackFileList.value = [];
    resourcePack.value = undefined;
    formData.resourcePackSha256 = initialData.resourcePackSha256;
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

  const uploadResourceFiles = async (params: {
    iconSha256: string;
    screenshotSha256s: string[];
    resourcePackSha256: string;
  }) => {
    // 1. 提交icon图片
    if (iconFile.value) {
      const iconFileResult = await uploadTask.startUpload(fileFormatting(iconFile.value));
      params.iconSha256 = iconFileResult.sha256;
    }

    // 2. 提交截图图片
    for (const screenshot of screenshotFileList.value) {
      if (screenshot.sha256) {
        params.screenshotSha256s.push(screenshot.sha256);
        continue;
      }
      if (!screenshot.raw) {
        throw new Error('截图文件缺少上传数据');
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
