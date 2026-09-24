import type {
  CreateResourceDraftDto,
  CreateResourceVersionDto,
  UpdateResourceDraftDto,
} from '@admin-web/apis/release-resources/index.type';
import type { AddReleaseResourcesQuery } from '@admin-web/views/release-resources/components/add-release-resources/add-release-resources.type';
import type { FormInstance, FormRules, UploadInstance } from 'element-plus';

import {
  createDraft,
  createVersion,
  getGameResourceDetail,
  updateDraft,
} from '@admin-web/apis/release-resources';
import { useApi } from '@admin-web/composables/use-api';
import { DialogTypeEnum, PageEventEnum } from '@admin-web/enums/global.enum';
import { t } from '@admin-web/i18n';
import { ElMessage } from 'element-plus';
import { cloneDeep } from 'lodash';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { formatGameResource } from './composables/common';
import { useResourceUpload } from './composables/use-resource-upload';

export const addReleaseResources = () => {
  const route = useRoute();
  const queryParams = computed<AddReleaseResourcesQuery>(() => route.query);
  const isDraftModel = computed(
    () =>
      queryParams.value.type === DialogTypeEnum.Add && queryParams.value.resourceId === undefined
  );
  const isEditModel = computed(() => queryParams.value.type === DialogTypeEnum.Edit);
  const isNewVersionModel = computed(
    () =>
      queryParams.value.type === DialogTypeEnum.Add && queryParams.value.resourceId !== undefined
  );
  const isFirstRelease = ref(false);
  const title = computed(() => {
    if (isDraftModel.value) return t('release_resources.create_draft_title');
    if (isEditModel.value) return t('release_resources.edit_draft_title');
    return t('release_resources.new_version_title');
  });
  const formRef = ref<FormInstance>();
  const uploadRef = ref<UploadInstance>();
  const formData = reactive<CreateResourceDraftDto>({
    name: '',
    categoryCode: '',

    iconSha256: '',
    screenshotSha256s: [],
    sellingPrice: 0,
    videoPreviewUrl: '',
    description: '',

    versionNo: '',
    supportedPlatforms: [],
    releaseNote: '',
    resourcePackSha256: '',
  });

  const uploadState = useResourceUpload({
    formData,
    formRef,
  });

  const rules: FormRules<CreateResourceDraftDto> = {
    name: [{ required: true, message: t('release_resources.required_name'), trigger: 'blur' }],
    categoryCode: [
      { required: true, message: t('release_resources.required_category'), trigger: 'blur' },
    ],
    supportedPlatforms: [
      {
        required: true,
        type: 'array',
        min: 1,
        message: t('release_resources.required_platform'),
        trigger: 'change',
      },
    ],
    iconSha256: [
      {
        validator: (_rule, _value, callback) => {
          if (formData.iconSha256 || uploadState.iconFile.value) {
            callback();
            return;
          }
          callback(new Error(t('release_resources.required_icon')));
        },
        trigger: 'change',
      },
    ],
    screenshotSha256s: [
      {
        validator: (_rule, _value, callback) => {
          if (uploadState.screenshotFileList.value.length > 0) {
            callback();
            return;
          }
          callback(new Error(t('release_resources.required_screenshot')));
        },
        trigger: 'change',
      },
    ],
    description: [
      {
        required: true,
        whitespace: true,
        message: t('release_resources.required_description'),
        trigger: ['blur', 'change'],
      },
    ],
    resourcePackSha256: [
      {
        validator: (_rule, _value, callback) => {
          if (formData.resourcePackSha256 || uploadState.resourcePack.value) {
            callback();
            return;
          }
          callback(new Error(t('release_resources.required_resource_pack')));
        },
        trigger: 'change',
      },
    ],
    versionNo: [
      { required: true, message: t('release_resources.required_version'), trigger: 'blur' },
    ],
  };

  const initPage = async () => {
    try {
      const { resourceCode } = queryParams.value;
      logger.log('initPage', resourceCode);
      if (!isDraftModel.value && resourceCode) {
        const { data } = await getGameResourceDetail(resourceCode);
        const initialData = formatGameResource(data);
        Object.assign(formData, cloneDeep(initialData));
        isFirstRelease.value = data.publishedVersionId === null;
        uploadState.initUploadState(initialData);
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const validateDescription = () => {
    void formRef.value?.validateField('description', () => undefined);
  };

  onMounted(() => {
    initPage();
  });

  /** 创建草稿 */
  const triggercreateDraft = async () => {
    if (!isDraftModel.value) return;
    const params: CreateResourceDraftDto = {
      ...formData,
      screenshotSha256s: [],
      supportedPlatforms: [...formData.supportedPlatforms],
    };
    await uploadState.uploadResourceFiles(params);
    await createDraft(params);
  };

  /** 保存草稿 */
  const triggerSaveDraft = async () => {
    const { resourceId, versionId } = queryParams.value;
    if (!isEditModel.value || resourceId === undefined || versionId === undefined) return;
    const params: UpdateResourceDraftDto = {
      ...formData,
      screenshotSha256s: [],
      supportedPlatforms: [...formData.supportedPlatforms],
    };
    await uploadState.uploadResourceFiles(params);
    await updateDraft(resourceId, versionId, params);
  };

  /** 创建版本 */
  const triggerCreateVersion = async () => {
    const { resourceId } = queryParams.value;
    if (!isNewVersionModel.value || resourceId === undefined) return;
    const params: CreateResourceVersionDto = {
      iconSha256: formData.iconSha256,
      screenshotSha256s: [],
      sellingPrice: formData.sellingPrice,
      videoPreviewUrl: formData.videoPreviewUrl,
      description: formData.description,
      versionNo: formData.versionNo,
      supportedPlatforms: [...formData.supportedPlatforms],
      releaseNote: formData.releaseNote,
      resourcePackSha256: formData.resourcePackSha256,
    };
    await uploadState.uploadResourceFiles(params);
    await createVersion(resourceId, params);
  };

  const notifyParentRefresh = () => {
    window.opener?.postMessage({ type: PageEventEnum.Refresh }, window.location.origin);
  };

  const handleCancel = () => {
    if (window.opener && !window.opener.closed) {
      window.close();
      return;
    }
  };

  const { loading: saveLoading, fetchResource: triggerSave } = useApi(
    async () => {
      try {
        if (!formRef.value) return;
        await formRef.value.validate();

        await triggercreateDraft();
        await triggerSaveDraft();
        await triggerCreateVersion();
        ElMessage.success(t('release_resources.operation_success'));
        notifyParentRefresh();
        handleCancel();
      } catch (error) {
        logger.error(error);
      }
    },
    undefined,
    { showLoading: false }
  );

  return {
    isFirstRelease,
    title,
    formRef,
    uploadRef,
    formData,
    rules,
    iconPreviewUrl: uploadState.iconPreviewUrl,
    screenshotFileList: uploadState.screenshotFileList,
    resourcePackFileList: uploadState.resourcePackFileList,
    callbackIconUpload: uploadState.callbackIconUpload,
    handleScreenshotChange: uploadState.handleScreenshotChange,
    handleScreenshotExceed: uploadState.handleScreenshotExceed,
    uploadImage: uploadState.uploadImage,
    validateDescription,
    handleResourcePackChange: uploadState.handleResourcePackChange,
    handleResourcePackRemove: uploadState.handleResourcePackRemove,
    handleExceed: uploadState.handleExceed(uploadRef),
    saveLoading,
    triggerSave,
  };
};
