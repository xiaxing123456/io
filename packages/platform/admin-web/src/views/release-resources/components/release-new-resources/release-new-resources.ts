import ResourceCategorySteps from '@admin-web/views/release-resources/components/release-new-resources/components/resource-category-steps.vue';
import ResourceIntroductionSteps from '@admin-web/views/release-resources/components/release-new-resources/components/resource-introduction-steps.vue';
import ResourcePackSteps from '@admin-web/views/release-resources/components/release-new-resources/components/resource-pack-steps.vue';
import { ref } from 'vue';

export const releaseNewResources = () => {
  const activeStep = ref(0);
  const steps = ref([
    {
      id: 0,
      refName: 'resourceCategoryRef',
      title: '资源类别',
      component: ResourceCategorySteps,
    },
    {
      id: 1,
      refName: 'ResourceIntroductionRef',
      title: '资源介绍',
      component: ResourceIntroductionSteps,
    },
    {
      id: 2,
      refName: 'ResourceIntroductionRef',
      title: '上传资源',
      component: ResourcePackSteps,
    },
    {
      id: 3,
      refName: 'ResourceIntroductionRef',
      title: '提交',
      component: ResourceIntroductionSteps,
    },
  ]);
  const formRef = ref<any>({});
  const formData = ref({
    name: '',
    category: '',

    supportedPlatforms: [],
    sellingPrice: 0,
    iconFile: null as File | null,
    screenshots: [] as File[], // 最多五张
    videoPreviewUrl: '',
    description: '',

    resourcePack: null as File | null,
    version: '',
  });

  const triggerNext = async () => {
    try {
      const currentFormRef = formRef.value[activeStep.value];
      const data = await currentFormRef.onSubmit();
      formData.value = {
        ...formData.value,
        ...data,
      };
      activeStep.value++;
    } catch (e) {
      logger.error(e);
    }
  };
  return {
    activeStep,
    steps,
    formRef,
    triggerNext,
  };
};
