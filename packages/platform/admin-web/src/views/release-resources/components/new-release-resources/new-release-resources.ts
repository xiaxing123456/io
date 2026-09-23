import ResourceCategoryStep from '@admin-web/views/release-resources/components/new-release-resources/components/resource-category-step.vue';
import ResourceIntroductionStep from '@admin-web/views/release-resources/components/new-release-resources/components/resource-introduction-step.vue';
import ResourcePackStep from '@admin-web/views/release-resources/components/new-release-resources/components/resource-pack-step.vue';
import ResourceSubmitReviewStep from '@admin-web/views/release-resources/components/new-release-resources/components/resource-submit-review-step.vue';

import type { GameResourceVo } from '@admin-web/apis/release-resources/index.type';

import { createDraft } from '@admin-web/apis/release-resources';
import { ResourcePlatform } from '@admin-web/apis/release-resources/index.type';
import { useApi } from '@admin-web/composables/use-api';
import { uploadTaskStore } from '@admin-web/stores/modules/upload-task';
import { ReleaseNewResourcesStepName } from '@admin-web/views/release-resources/components/new-release-resources/new-release-resources.type';
import { computed, ref } from 'vue';
export const releaseNewResources = ({
  emits,
}: {
  emits: (event: 'callback' | 'check' | 'preview', ...args: any[]) => void;
}) => {
  const uploadTask = uploadTaskStore();

  const activeStep = ref(0);
  const currentStep = computed(() => steps.value[activeStep.value]);
  const isSubmitReviewStep = computed(
    () => currentStep.value.name === ReleaseNewResourcesStepName.submitReview
  );
  const steps = ref([
    {
      id: 0,
      name: ReleaseNewResourcesStepName.resourceCategory,
      title: '资源类别',
      component: ResourceCategoryStep,
    },
    {
      id: 1,
      name: ReleaseNewResourcesStepName.resourceIntroduction,
      title: '资源介绍',
      component: ResourceIntroductionStep,
    },
    {
      id: 2,
      name: ReleaseNewResourcesStepName.uploadResources,
      title: '上传资源',
      component: ResourcePackStep,
    },
    {
      id: 3,
      name: ReleaseNewResourcesStepName.submitReview,
      title: '提交审核',
      component: ResourceSubmitReviewStep,
    },
  ]);
  const formRef = ref<any>({});
  const formData = ref({
    name: '',
    categoryCode: '',

    iconFile: null as File | null,
    supportedPlatforms: [] as ResourcePlatform[],
    sellingPrice: 0,
    screenshots: [] as File[], // 最多五张
    videoPreviewUrl: '',
    description: '',

    resourcePack: null as File | null,
    versionNo: '',
  });
  const gameResourceVo = ref<GameResourceVo>();

  const fileFormatting = (file: File) => {
    return {
      name: file.name,
      uid: 0,
      size: file.size,
      raw: file,
    };
  };
  /** 创建资源草稿 */
  const { loading: createDraftLoading, fetchResource: createResourceDraft } = useApi(
    async () => {
      try {
        const params = {
          name: formData.value.name,
          categoryCode: formData.value.categoryCode,

          iconSha256: '',
          description: formData.value.description,
          sellingPrice: formData.value.sellingPrice,
          supportedPlatforms: formData.value.supportedPlatforms,
          screenshotSha256s: [] as string[],
          videoPreviewUrl: formData.value.videoPreviewUrl,

          versionNo: formData.value.versionNo,
          releaseNote: '',
          resourcePackSha256: '',
        };

        // 1. 提交icon图片
        const iconFile = formData.value.iconFile!;
        const iconFileResult = await uploadTask.startUpload(fileFormatting(iconFile));
        params.iconSha256 = iconFileResult.sha256;

        // 2. 提交截图图片
        const screenshots = formData.value.screenshots;
        for (let i = 0; i < screenshots.length; i++) {
          const file = screenshots[i];
          const fileResult = await uploadTask.startUpload(fileFormatting(file));
          params.screenshotSha256s.push(fileResult.sha256);
        }
        // 3. 提交资源
        const resourcePack = formData.value.resourcePack!;
        const resourcePackResult = await uploadTask.startUpload(fileFormatting(resourcePack));
        params.resourcePackSha256 = resourcePackResult.sha256;

        // 4. 创建资源草稿
        const { data } = await createDraft(params);
        gameResourceVo.value = data;
      } catch (e) {
        logger.error(e);
      }
    },
    undefined,
    { showLoading: false }
  );

  /** 提交资源审核 */
  const { loading: submitReviewLoading, fetchResource: submitResourceReview } = useApi(
    async () => {
      try {
      } catch (e) {
        logger.error(e);
      }
    },
    undefined,
    { showLoading: false }
  );

  /** 触发下一步 */
  const triggerNext = async () => {
    const currentFormRef = formRef.value[currentStep.value.name];
    const data = await currentFormRef.onSubmit();
    formData.value = {
      ...formData.value,
      ...data,
    };

    // 创建资源草稿
    if (currentStep.value.name === ReleaseNewResourcesStepName.uploadResources) {
      await createResourceDraft();
    }

    // 提交资源审核
    if (currentStep.value.name === ReleaseNewResourcesStepName.submitReview) {
      await submitResourceReview();
      emits('callback');
      return;
    }
    activeStep.value++;
  };

  const triggerCheck = () => {
    emits('check', gameResourceVo.value?.resourceCode);
  };

  const triggerPreview = () => {
    emits('preview', gameResourceVo.value?.resourceCode);
  };

  return {
    activeStep,
    isSubmitReviewStep,
    steps,
    formRef,
    triggerNext,
    triggerCheck,
    triggerPreview,
  };
};
