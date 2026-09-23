import type {
  CreateResourceVersionDto,
  UpdateResourceDraftDto,
} from '@admin-web/apis/release-resources/index.type';
import type { EditReleaseResourcesProps } from '@admin-web/views/release-resources/components/edit-release-resources/edit-release-resources.type';
import { ElMessage, type FormInstance, type FormRules, type UploadInstance } from 'element-plus';

import { createVersion, updateDraft } from '@admin-web/apis/release-resources';
import { useApi } from '@admin-web/composables/use-api';
import { DialogTypeEnum } from '@admin-web/enums/global.enum';
import { onMounted, reactive, ref } from 'vue';
import { useEditResourceUpload } from './use-edit-resource-upload';

export const editReleaseResources = ({
  props,
  emits,
}: {
  props: EditReleaseResourcesProps;
  emits: (event: 'callback', ...args: any[]) => void;
}) => {
  const formRef = ref<FormInstance>();
  const uploadRef = ref<UploadInstance>();
  const formData = reactive<UpdateResourceDraftDto>({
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
  const uploadState = useEditResourceUpload({
    formData,
    formRef,
    initialData: props.data,
  });
  const rules: FormRules<UpdateResourceDraftDto> = {
    name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
    categoryCode: [{ required: true, message: '请选择类别', trigger: 'blur' }],
    supportedPlatforms: [
      {
        required: true,
        type: 'array',
        min: 1,
        message: '请选择支持平台',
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
          callback(new Error('请上传图标'));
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
          callback(new Error('请至少上传一张截图'));
        },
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
    resourcePackSha256: [
      {
        validator: (_rule, _value, callback) => {
          if (formData.resourcePackSha256 || uploadState.resourcePack.value) {
            callback();
            return;
          }
          callback(new Error('请上传资源包'));
        },
        trigger: 'change',
      },
    ],
    versionNo: [{ required: true, message: '请输入版本号', trigger: 'blur' }],
  };
  const initPage = () => {
    formData.name = props.data.name;
    formData.categoryCode = props.data.categoryCode;
    formData.sellingPrice = props.data.sellingPrice;
    formData.videoPreviewUrl = props.data.videoPreviewUrl;
    formData.description = props.data.description;
    formData.versionNo = props.data.versionNo;
    formData.supportedPlatforms = [...props.data.supportedPlatforms];
    formData.releaseNote = props.data.releaseNote;
    uploadState.initUploadState();
  };

  const validateDescription = () => {
    void formRef.value?.validateField('description', () => undefined);
  };

  onMounted(() => {
    initPage();
  });

  let { loading: saveLoading, fetchResource: triggerSave } = useApi(
    async () => {
      try {
        if (!formRef.value) return;
        await formRef.value.validate();

        if (props.type === DialogTypeEnum.Edit) {
          const params: UpdateResourceDraftDto = {
            ...formData,
            screenshotSha256s: [],
            supportedPlatforms: [...formData.supportedPlatforms],
          };
          await uploadState.uploadResourceFiles(params);
          await updateDraft(props.resourceId, props.versionId, params);
        } else {
          const params: CreateResourceVersionDto = {
            ...formData,
            screenshotSha256s: [],
            supportedPlatforms: [...formData.supportedPlatforms],
          };
          await uploadState.uploadResourceFiles(params);
          await createVersion(props.resourceId, params);
        }
        ElMessage.success('操作成功');
        emits('callback', true);
      } catch (error) {
        logger.error(error);
      }
    },
    undefined,
    {
      showLoading: false,
    }
  );

  const triggerClose = () => {
    emits('callback', false);
  };

  return {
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
    triggerClose,
  };
};
